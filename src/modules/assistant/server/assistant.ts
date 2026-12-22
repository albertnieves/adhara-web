import 'server-only';
import type { Permission } from '@/modules/auth';
import { isAllowed } from '@/modules/auth';
import type { StaffContext } from '@/modules/auth/server';
import { MOVEMENT_PERMISSIONS } from '@/modules/inventory';
import { getDefaultLocation, listStock } from '@/modules/inventory/server';
import type { PriceIssueCode } from '@/modules/pricing';
import { PRICE_ISSUE_LABELS } from '@/modules/pricing';
import { madridDay } from '@/modules/reports';
import type {
  ActionPlan,
  AssistantReply,
  Hints,
  ParsedCommand,
} from '../domain/commands';
import { interpret } from '../domain/interpret';
import { invertStockPlan } from '../domain/undo';
import { loadDirectory } from './directory';
import { answerFromManual } from './guides';
import type { CommandStatus } from './history';
import {
  encodePlan,
  historyAvailable,
  lastUndoable,
  logCommand,
} from './history';
import { executePrices, previewPriceUndo, previewSale } from './price-actions';
import { runQuery } from './queries';
import type { StockPlan } from './stock-actions';
import { executeStock, previewStock } from './stock-actions';

/*
 * Ayudante del panel sin IA de pago (DECISIONS §201): entiende la frase con
 * reglas (interpret), responde con plantillas o propone un plan que solo se
 * ejecuta al confirmarlo. Todo con la sesión y los permisos de quien escribe.
 */

const FAILED = 'No se pudo completar. Inténtalo de nuevo en un momento.';

function canFor(staff: StaffContext) {
  return (permission: Permission) =>
    isAllowed({ role: staff.role, aal: 'aal2' }, permission);
}

function statusOf(reply: AssistantReply): CommandStatus {
  switch (reply.kind) {
    case 'preview':
      return 'previewed';
    case 'not_understood':
      return 'not_understood';
    case 'error':
      return 'failed';
    default:
      return 'answered';
  }
}

function plain(title: string, text: string): AssistantReply {
  return { kind: 'answer', title, blocks: [{ kind: 'text', text }] };
}

async function previewStockUndo(
  staff: StaffContext,
  plan: StockPlan,
  commandId: number,
): Promise<AssistantReply> {
  const can = canFor(staff);
  // Deshacer stock es un ajuste manual; el aviso, también inventory.adjust.
  if (!can('inventory.adjust'))
    return { kind: 'error', message: 'No tienes permiso para deshacer esto.' };
  const location = await getDefaultLocation(staff.supabase);
  if (!location)
    return { kind: 'error', message: 'No hay ninguna ubicación activa.' };
  const levels = await listStock(staff.supabase, location.id);
  const inverse = invertStockPlan(
    plan,
    commandId,
    new Map(levels.map((r) => [r.variantId, r.onHand])),
  );
  if (inverse.kind === 'reorder_point')
    return {
      kind: 'preview',
      summary:
        inverse.after === null
          ? `Deshacer: quitar el aviso de ${inverse.label}.`
          : `Deshacer: volver a avisar con ${inverse.after} de ${inverse.label}.`,
      plan: inverse,
    };
  if (inverse.kind !== 'stock' || !inverse.lines.length)
    return plain(
      'Deshacer',
      'No hay nada que deshacer: aquella orden no cambió el stock.',
    );
  const negative = inverse.lines.find((l) => l.onHandAfter < 0);
  if (negative)
    return {
      kind: 'error',
      message: `No se puede deshacer: de ${negative.label} quedan ${negative.onHandBefore} y habría que quitar ${negative.quantity}.`,
    };
  return {
    kind: 'preview',
    summary:
      inverse.lines.length === 1
        ? `Deshacer: ${inverse.lines[0]?.label} pasa de ${inverse.lines[0]?.onHandBefore} a ${inverse.lines[0]?.onHandAfter}.`
        : `Deshacer: ajuste de ${inverse.lines.length} formatos.`,
    plan: inverse,
  };
}

async function undo(staff: StaffContext, now: Date): Promise<AssistantReply> {
  if (!(await historyAvailable(staff)))
    return plain(
      'Deshacer',
      'Deshacer necesita el historial, que aún no está activado.',
    );
  const last = await lastUndoable(staff, now);
  if (!last)
    return plain(
      'Deshacer',
      'No hay nada que deshacer en los últimos 30 minutos.',
    );
  if (last.plan.kind === 'prices')
    return previewPriceUndo(
      staff,
      last.plan,
      last.id,
      await loadDirectory(staff.supabase),
      now,
    );
  return previewStockUndo(staff, last.plan, last.id);
}

async function reply(
  staff: StaffContext,
  command: ParsedCommand,
  text: string,
  hints: Hints,
  openProductId: string | undefined,
  now: Date,
): Promise<AssistantReply> {
  switch (command.kind) {
    case 'stock_query':
    case 'movements_query':
    case 'sales_query':
    case 'reorder_query':
    case 'daily_report':
    case 'order_query':
    case 'orders_pending':
    case 'catalog_pending':
      return runQuery(staff, command, hints, now);
    case 'receive':
    case 'remove':
    case 'stocktake':
    case 'reorder_point':
      return previewStock(
        staff,
        command,
        hints,
        await loadDirectory(staff.supabase),
      );
    case 'sale':
    case 'end_sale':
      return previewSale(
        staff,
        command,
        hints,
        await loadDirectory(staff.supabase),
        now,
      );
    case 'undo':
      return undo(staff, now);
    case 'invalid':
      return { kind: 'error', message: command.message };
    case 'help':
      return answerFromManual(staff, command.question, { openProductId });
    case 'product_query':
      return answerFromManual(staff, command.question, {
        openProductId,
        preferProduct: true,
      });
    case 'unknown':
      return answerFromManual(staff, text, { openProductId, strict: true });
  }
}

export async function handleMessage(
  staff: StaffContext,
  input: { text: string; hints?: Hints; productId?: string },
  now: Date,
): Promise<AssistantReply> {
  const hints: Hints = input.hints ?? { pins: {} };
  const command = interpret(input.text, madridDay(now), hints);
  let result: AssistantReply;
  try {
    result = await reply(
      staff,
      command,
      input.text,
      hints,
      input.productId,
      now,
    );
  } catch (cause) {
    console.error('assistant message', cause);
    result = { kind: 'error', message: FAILED };
  }
  await logCommand(staff, {
    text: input.text,
    intent: command.kind,
    status: statusOf(result),
    payload: {
      reply: result.kind,
      ...(result.kind === 'preview' ? { summary: result.summary } : {}),
    },
  });
  return result;
}

/** Permiso para confirmar el plan, antes de tocar SQL. */
function planPermission(plan: ActionPlan): Permission | null {
  switch (plan.kind) {
    case 'stock':
      return MOVEMENT_PERMISSIONS[plan.movement];
    case 'stocktake':
      return 'inventory.stocktake';
    case 'reorder_point':
      return 'inventory.adjust';
    case 'prices':
      return 'pricing.edit_retail';
  }
}

/** Lo que de verdad se hizo, para el historial y para poder deshacerlo. */
function appliedPlan(
  plan: ActionPlan,
  done: (index: number, variantId: string) => boolean,
): ActionPlan {
  switch (plan.kind) {
    case 'stock':
    case 'stocktake':
      return {
        ...plan,
        lines: plan.lines.filter((l, i) => done(i, l.variantId)),
      };
    case 'prices':
      return {
        ...plan,
        excluded: [],
        rows: plan.rows.filter((r, i) => done(i, r.variantId)),
      };
    case 'reorder_point':
      return plan;
  }
}

export async function handleConfirm(
  staff: StaffContext,
  input: { plan: ActionPlan; confirmed: PriceIssueCode[] },
): Promise<AssistantReply> {
  const { plan, confirmed } = input;
  const permission = planPermission(plan);
  if (!permission || !canFor(staff)(permission))
    return { kind: 'error', message: 'No tienes permiso para hacer esto.' };
  if (plan.kind === 'prices') {
    const missing = plan.confirm.filter((c) => !confirmed.includes(c.code));
    if (missing.length)
      return {
        kind: 'error',
        message: `Falta confirmar: ${missing.map((c) => PRICE_ISSUE_LABELS[c.code]).join(' ')}`,
      };
  }

  let ok: boolean;
  let message: string;
  let done: ActionPlan;
  try {
    if (plan.kind === 'prices') {
      const result = await executePrices(staff, plan, confirmed);
      const applied = new Set(result.applied);
      ok = result.applied.length > 0;
      message = [result.message, ...result.failures].join(' ');
      done = appliedPlan(plan, (_, id) => applied.has(id));
    } else {
      const result = await executeStock(staff, plan);
      ok = result.results.some((r) => r.ok);
      message = [
        result.message,
        ...result.results.flatMap((r) =>
          r.ok ? [] : [`${r.label}: ${r.error ?? 'no se registró'}.`],
        ),
      ].join(' ');
      done = appliedPlan(plan, (index) => result.results[index]?.ok === true);
    }
  } catch (cause) {
    console.error('assistant confirm', cause);
    return { kind: 'error', message: FAILED };
  }

  const undoes = 'undoes' in plan ? plan.undoes : null;
  const commandId = await logCommand(staff, {
    text: plan.kind === 'prices' ? plan.title : `Confirmar: ${plan.kind}`,
    intent: undoes === null ? `confirm_${plan.kind}` : 'undo',
    status: ok ? 'executed' : 'failed',
    payload: encodePlan(done),
    undoesId: undoes,
  });
  if (!ok) return { kind: 'error', message };
  return {
    kind: 'done',
    message,
    commandId,
    // Un deshacer no se deshace a su vez: se vuelve a pedir la acción.
    undoable: commandId !== null && undoes === null,
  };
}

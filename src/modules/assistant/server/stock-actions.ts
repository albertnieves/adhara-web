import 'server-only';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { describeDbError } from '@/modules/admin';
import type { Permission } from '@/modules/auth';
import { isAllowed } from '@/modules/auth';
import type { StaffContext } from '@/modules/auth/server';
import type { MovementType } from '@/modules/inventory';
import {
  MOVEMENT_LABELS,
  MOVEMENT_PERMISSIONS,
  applyMovement,
} from '@/modules/inventory';
import type { StockRow } from '@/modules/inventory/server';
import { getDefaultLocation, listStock } from '@/modules/inventory/server';
import type {
  ActionPlan,
  AssistantMovement,
  AssistantReply,
  Hints,
  ParsedCommand,
  RemovalReason,
  StockLine,
  StockLineRef,
} from '../domain/commands';
import { refClarification } from '../domain/clarify';
import type {
  Directory,
  DirectoryProduct,
  DirectoryVariant,
} from '../domain/directory';
import { resolveRef, variantLabel } from '../domain/directory';

/*
 * Entradas, retiradas, recuentos y avisos de reposición desde el ayudante.
 * previewStock solo lee y propone un plan; executeStock lo registra con las
 * mismas funciones SQL que el panel (idempotentes por requestId), con la
 * sesión y los permisos de quien confirma.
 */

export type StockCommand = Extract<
  ParsedCommand,
  { kind: 'receive' | 'remove' | 'stocktake' | 'reorder_point' }
>;
export type StockPlan = Extract<
  ActionPlan,
  { kind: 'stock' | 'stocktake' | 'reorder_point' }
>;

export type StockResult = {
  label: string;
  ok: boolean;
  onHandAfter: number | null;
  error: string | null;
};

export type StockExecution = {
  ok: boolean;
  message: string;
  results: StockResult[];
};

const REMOVAL_MOVEMENTS: Record<RemovalReason, AssistantMovement> = {
  damage: 'DAMAGE_LOSS',
  tester: 'TESTER_ALLOCATION',
  other: 'MANUAL_ADJUSTMENT',
};
const REMOVAL_REASONS: Record<RemovalReason, string> = {
  damage: 'Retirada (ayudante): rotura',
  tester: 'Retirada (ayudante): tester',
  other: 'Retirada (ayudante): otro',
};
const REMOVAL_OPTIONS: { label: string; reason: RemovalReason }[] = [
  { label: 'Rotura o merma', reason: 'damage' },
  { label: 'Tester', reason: 'tester' },
  { label: 'Otro motivo', reason: 'other' },
];

const RECEIVE_REASON = 'Entrada (ayudante)';
const STOCKTAKE_REASON = 'Recuento (ayudante)';

function error(message: string): AssistantReply {
  return { kind: 'error', message };
}

function can(staff: StaffContext, permission: Permission): boolean {
  return isAllowed({ role: staff.role, aal: 'aal2' }, permission);
}

function units(n: number): string {
  return `${n} ${n === 1 ? 'unidad' : 'unidades'}`;
}

type Resolved = { product: DirectoryProduct; variant: DirectoryVariant };

/** Resuelve todas las líneas o devuelve la primera pregunta. */
function resolveLines(
  lines: readonly StockLineRef[],
  directory: Directory,
  hints: Hints,
):
  | { kind: 'ok'; lines: (Resolved & { quantity: number })[] }
  | { kind: 'reply'; reply: AssistantReply } {
  const resolved: (Resolved & { quantity: number })[] = [];
  for (const line of lines) {
    const found = resolveRef(line.ref, directory, hints.pins);
    if (found.kind !== 'ok')
      return { kind: 'reply', reply: refClarification(line.ref, found, hints) };
    resolved.push({
      product: found.product,
      variant: found.variant,
      quantity: line.quantity,
    });
  }
  return { kind: 'ok', lines: resolved };
}

async function stockLevels(
  staff: StaffContext,
): Promise<Map<string, StockRow> | null> {
  const location = await getDefaultLocation(staff.supabase);
  if (!location) return null;
  const rows = await listStock(staff.supabase, location.id);
  return new Map(rows.map((r) => [r.variantId, r]));
}

const NO_LOCATION = error(
  'No hay ninguna ubicación activa: actívala en Inventario.',
);

function movementPlan(
  movement: AssistantMovement,
  reason: string,
  resolved: (Resolved & { quantity: number })[],
  levels: Map<string, StockRow>,
): AssistantReply {
  // Un mismo formato dos veces en la orden suma sus cantidades.
  const merged = new Map<string, Resolved & { quantity: number }>();
  for (const line of resolved) {
    const seen = merged.get(line.variant.variantId);
    merged.set(
      line.variant.variantId,
      seen ? { ...seen, quantity: seen.quantity + line.quantity } : line,
    );
  }
  const lines: StockLine[] = [];
  for (const line of merged.values()) {
    const label = variantLabel(line.product, line.variant);
    const level = levels.get(line.variant.variantId) ?? {
      onHand: 0,
      reserved: 0,
    };
    // El ajuste manual es con signo: aquí siempre resta (retirada).
    const quantity =
      movement === 'MANUAL_ADJUSTMENT' ? -line.quantity : line.quantity;
    const result = applyMovement(
      { onHand: level.onHand, reserved: level.reserved },
      { type: movement, quantity, reason },
    );
    if (!result.ok)
      return error(
        `${label}: ${describeDbError({ message: result.error })} Hay ${level.onHand} en tienda y ${level.reserved} reservadas.`,
      );
    lines.push({
      variantId: line.variant.variantId,
      label,
      quantity: line.quantity,
      onHandBefore: level.onHand,
      onHandAfter: result.level.onHand,
      requestId: crypto.randomUUID(),
    });
  }
  const total = lines.reduce((sum, l) => sum + l.quantity, 0);
  const what = MOVEMENT_LABELS[movement];
  const summary =
    lines.length === 1
      ? `${what}: ${units(total)} de ${lines[0]?.label}.`
      : `${what}: ${units(total)} en ${lines.length} formatos.`;
  return {
    kind: 'preview',
    summary,
    plan: { kind: 'stock', movement, reason, lines, undoes: null },
  };
}

export async function previewStock(
  staff: StaffContext,
  command: StockCommand,
  hints: Hints,
  directory: Directory,
): Promise<AssistantReply> {
  switch (command.kind) {
    case 'receive': {
      if (!can(staff, 'inventory.receive'))
        return error('No tienes permiso para registrar entradas.');
      const resolved = resolveLines(command.lines, directory, hints);
      if (resolved.kind === 'reply') return resolved.reply;
      const levels = await stockLevels(staff);
      if (!levels) return NO_LOCATION;
      return movementPlan(
        'PURCHASE_RECEIPT',
        RECEIVE_REASON,
        resolved.lines,
        levels,
      );
    }
    case 'remove': {
      // Las tres clases de retirada piden inventory.adjust.
      if (!can(staff, 'inventory.adjust'))
        return error('No tienes permiso para retirar unidades.');
      const reason = command.reason ?? hints.reason ?? null;
      if (!reason)
        return {
          kind: 'clarify',
          question: '¿Por qué se retiran?',
          options: REMOVAL_OPTIONS.map((o) => ({
            label: o.label,
            hints: { ...hints, reason: o.reason },
          })),
        };
      const resolved = resolveLines(command.lines, directory, hints);
      if (resolved.kind === 'reply') return resolved.reply;
      const levels = await stockLevels(staff);
      if (!levels) return NO_LOCATION;
      const note = command.note.trim();
      return movementPlan(
        REMOVAL_MOVEMENTS[reason],
        note ? note.slice(0, 300) : REMOVAL_REASONS[reason],
        resolved.lines,
        levels,
      );
    }
    case 'stocktake': {
      if (!can(staff, 'inventory.stocktake'))
        return error('No tienes permiso para registrar recuentos.');
      const resolved = resolveLines(command.lines, directory, hints);
      if (resolved.kind === 'reply') return resolved.reply;
      const seen = new Set<string>();
      for (const line of resolved.lines) {
        if (seen.has(line.variant.variantId))
          return error(
            `${variantLabel(line.product, line.variant)} aparece dos veces en el recuento.`,
          );
        seen.add(line.variant.variantId);
      }
      const levels = await stockLevels(staff);
      if (!levels) return NO_LOCATION;
      const lines: StockLine[] = [];
      for (const line of resolved.lines) {
        const label = variantLabel(line.product, line.variant);
        const level = levels.get(line.variant.variantId) ?? {
          onHand: 0,
          reserved: 0,
        };
        if (line.quantity < level.reserved)
          return error(
            `${label}: hay ${level.reserved} reservadas para pedidos; el recuento no puede ser menor.`,
          );
        lines.push({
          variantId: line.variant.variantId,
          label,
          quantity: line.quantity,
          onHandBefore: level.onHand,
          onHandAfter: line.quantity,
          requestId: crypto.randomUUID(),
        });
      }
      const changed = lines.filter(
        (l) => l.onHandAfter !== l.onHandBefore,
      ).length;
      return {
        kind: 'preview',
        summary:
          lines.length === 1
            ? `Recuento de ${lines[0]?.label}: ${lines[0]?.onHandBefore} → ${lines[0]?.quantity}.`
            : `Recuento de ${lines.length} formatos; ${changed} con diferencia.`,
        plan: { kind: 'stocktake', reason: STOCKTAKE_REASON, lines },
      };
    }
    case 'reorder_point': {
      if (!can(staff, 'inventory.adjust'))
        return error('No tienes permiso para cambiar el aviso de reposición.');
      const found = resolveRef(command.ref, directory, hints.pins);
      if (found.kind !== 'ok')
        return refClarification(command.ref, found, hints);
      const levels = await stockLevels(staff);
      if (!levels) return NO_LOCATION;
      const label = variantLabel(found.product, found.variant);
      const before = levels.get(found.variant.variantId)?.reorderPoint ?? null;
      return {
        kind: 'preview',
        summary:
          command.value === null
            ? `Quitar el aviso de reposición de ${label}.`
            : `Avisar cuando queden ${command.value} o menos de ${label}.`,
        plan: {
          kind: 'reorder_point',
          variantId: found.variant.variantId,
          label,
          before,
          after: command.value,
          undoes: null,
        },
      };
    }
  }
}

const movementResult = z.object({ on_hand_after: z.number() });
const stocktakeResult = z
  .object({ id: z.number().nullable(), on_hand_after: z.number().nullable() })
  .nullable();

function refresh() {
  revalidatePath('/admin', 'layout');
  revalidatePath('/', 'layout');
}

function failed(label: string, message: string): StockResult {
  return { label, ok: false, onHandAfter: null, error: message };
}

/** Cantidad que se envía a SQL: el ajuste manual lleva el signo del cambio. */
function signedQuantity(
  movement: MovementType,
  line: StockLine,
): number | null {
  if (movement !== 'MANUAL_ADJUSTMENT') return line.quantity;
  const delta = line.onHandAfter - line.onHandBefore;
  return Math.abs(delta) === line.quantity ? delta : null;
}

export async function executeStock(
  staff: StaffContext,
  plan: StockPlan,
): Promise<StockExecution> {
  const { supabase } = staff;
  const location = await getDefaultLocation(supabase);
  if (!location)
    return {
      ok: false,
      message: 'No hay ninguna ubicación activa.',
      results: [],
    };
  const results: StockResult[] = [];

  if (plan.kind === 'reorder_point') {
    if (!can(staff, 'inventory.adjust'))
      results.push(
        failed(plan.label, 'No tienes permiso para cambiar el aviso.'),
      );
    else {
      const { error: rpcError } = await supabase.rpc(
        'admin_set_reorder_point',
        {
          p_variant_id: plan.variantId,
          p_location_id: location.id,
          // La función acepta null (sin aviso); el tipo generado no lo refleja.
          p_reorder_point: plan.after as number,
        },
      );
      results.push(
        rpcError
          ? failed(plan.label, describeDbError(rpcError))
          : { label: plan.label, ok: true, onHandAfter: null, error: null },
      );
    }
  } else {
    const movement: MovementType =
      plan.kind === 'stock' ? plan.movement : 'STOCKTAKE_ADJUSTMENT';
    const permission = MOVEMENT_PERMISSIONS[movement];
    for (const line of plan.lines) {
      // El permiso se comprueba otra vez al confirmar, línea a línea.
      if (!permission || !can(staff, permission)) {
        results.push(
          failed(line.label, 'No tienes permiso para este movimiento.'),
        );
        continue;
      }
      if (plan.kind === 'stocktake') {
        const { data, error: rpcError } = await supabase.rpc(
          'admin_inventory_once',
          {
            p_request_id: line.requestId,
            p_input: {
              kind: 'stocktake',
              variantId: line.variantId,
              locationId: location.id,
              counted: line.quantity,
              reason: plan.reason,
            },
          },
        );
        if (rpcError) {
          results.push(failed(line.label, describeDbError(rpcError)));
          continue;
        }
        const parsed = stocktakeResult.safeParse(data);
        results.push({
          label: line.label,
          ok: true,
          // Sin diferencia la función no crea movimiento.
          onHandAfter: parsed.success
            ? (parsed.data?.on_hand_after ?? line.quantity)
            : line.quantity,
          error: null,
        });
        continue;
      }
      const quantity = signedQuantity(movement, line);
      if (quantity === null) {
        results.push(
          failed(line.label, 'La línea no cuadra; vuelve a pedirlo.'),
        );
        continue;
      }
      const { data, error: rpcError } = await supabase.rpc(
        'admin_inventory_once',
        {
          p_request_id: line.requestId,
          p_input: {
            kind: 'movement',
            variantId: line.variantId,
            locationId: location.id,
            type: movement,
            quantity,
            reason: plan.reason,
            reference: '',
          },
        },
      );
      if (rpcError) {
        results.push(failed(line.label, describeDbError(rpcError)));
        continue;
      }
      const parsed = movementResult.safeParse(data);
      results.push({
        label: line.label,
        ok: true,
        onHandAfter: parsed.success ? parsed.data.on_hand_after : null,
        error: null,
      });
    }
  }

  const done = results.filter((r) => r.ok).length;
  if (done > 0) refresh();
  const ok = done === results.length && results.length > 0;
  const message =
    plan.kind === 'reorder_point'
      ? ok
        ? 'Aviso de reposición guardado.'
        : (results[0]?.error ?? 'No se pudo guardar el aviso.')
      : ok
        ? results.length === 1
          ? `Hecho. Quedan ${results[0]?.onHandAfter ?? '—'} de ${results[0]?.label}.`
          : `Hecho: ${done} de ${results.length} formatos registrados.`
        : `${done} de ${results.length} formatos registrados; revisa los que fallaron.`;
  return { ok, message, results };
}

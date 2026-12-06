import 'server-only';
import { z } from 'zod';
import type { Json } from '@/lib/supabase/database.types';
import type { StaffContext } from '@/modules/auth/server';
import type { ActionPlan } from '../domain/commands';
import { actionPlanSchema } from '../domain/commands';

/*
 * Historial de órdenes al ayudante (public.assistant_commands, solo
 * inserción). Registrar nunca rompe una respuesta: si la tabla aún no existe
 * en esta base (migración pendiente) o falla, se sigue sin historial.
 */

export type CommandStatus =
  'answered' | 'previewed' | 'executed' | 'failed' | 'not_understood';

export type HistoryEntry = {
  id: number;
  text: string;
  intent: string;
  status: string;
  createdAt: string;
};

/** Ventana para deshacer la última acción propia. */
export const UNDO_WINDOW_MINUTES = 30;
const UNDO_CANDIDATES = 20;
const MISSING_TABLE = new Set(['42P01', 'PGRST205']);

type DbError = { code?: string; message?: string } | null;

function missingTable(error: DbError): boolean {
  return !!error?.code && MISSING_TABLE.has(error.code);
}

export async function logCommand(
  staff: StaffContext,
  entry: {
    text: string;
    intent: string;
    status: CommandStatus;
    payload: Json;
    undoesId?: number | null;
  },
): Promise<number | null> {
  try {
    const { data, error } = await staff.supabase
      .from('assistant_commands')
      .insert({
        text: entry.text.slice(0, 500),
        intent: entry.intent.slice(0, 40),
        status: entry.status,
        payload: entry.payload ?? {},
        undoes_id: entry.undoesId ?? null,
      })
      .select('id')
      .single();
    if (error || !data) {
      if (!missingTable(error))
        console.error('assistant_commands insert', error?.message);
      return null;
    }
    return data.id;
  } catch (cause) {
    console.error('assistant_commands insert', cause);
    return null;
  }
}

/**
 * Última acción propia ejecutada en los últimos 30 minutos que no se ha
 * deshecho y que no es a su vez un deshacer.
 */
type PriceTuple = [
  variantId: string,
  label: string,
  beforeCents: number,
  afterCents: number,
  compareAtBeforeCents: number | null,
  compareAtAfterCents: number | null,
];

/**
 * Plan para el historial (máximo 64 KB). Los precios se guardan en tuplas y
 * sin la lista de excluidos: 300 filas completas no caben. El id de revisión
 * no se guarda: ya está consumido y deshacer crea revisiones nuevas.
 */
export function encodePlan(plan: ActionPlan): Json {
  if (plan.kind !== 'prices') return { plan };
  const rows: PriceTuple[] = plan.rows.map((r) => [
    r.variantId,
    r.label,
    r.beforeCents,
    r.afterCents,
    r.compareAtBeforeCents,
    r.compareAtAfterCents,
  ]);
  return {
    prices: {
      title: plan.title,
      undoes: plan.undoes,
      rows,
    },
  };
}

const priceTuple = z.tuple([
  z.uuid(),
  z.string(),
  z.number().int(),
  z.number().int(),
  z.number().int().nullable(),
  z.number().int().nullable(),
]);
const pricesPayload = z.object({
  title: z.string(),
  undoes: z.number().int().nullable(),
  rows: z.array(priceTuple),
});

export function decodePlan(payload: Json): ActionPlan | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload))
    return null;
  if ('plan' in payload) {
    const parsed = actionPlanSchema.safeParse(payload.plan);
    return parsed.success ? parsed.data : null;
  }
  const prices = pricesPayload.safeParse(payload.prices);
  if (!prices.success) return null;
  const plan = actionPlanSchema.safeParse({
    kind: 'prices',
    title: prices.data.title,
    undoes: prices.data.undoes,
    excluded: [],
    confirm: [],
    rows: prices.data.rows.map(
      ([variantId, label, before, after, cab, caa]) => ({
        variantId,
        label,
        // Marcador: la revisión original ya se aplicó y no se reutiliza.
        reviewId: variantId,
        beforeCents: before,
        afterCents: after,
        compareAtBeforeCents: cab,
        compareAtAfterCents: caa,
      }),
    ),
  });
  return plan.success ? plan.data : null;
}

export async function lastUndoable(
  staff: StaffContext,
  now: Date,
): Promise<{ id: number; plan: ActionPlan; createdAt: string } | null> {
  const since = new Date(
    now.getTime() - UNDO_WINDOW_MINUTES * 60_000,
  ).toISOString();
  const recent = await staff.supabase
    .from('assistant_commands')
    .select('id, payload, undoes_id, created_at')
    .eq('user_id', staff.userId)
    .eq('status', 'executed')
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(UNDO_CANDIDATES);
  if (recent.error || !recent.data) return null;
  const rows = recent.data;
  const undone = new Set(
    rows.flatMap((r) => (r.undoes_id === null ? [] : [r.undoes_id])),
  );
  const ids = rows.filter((r) => r.undoes_id === null).map((r) => r.id);
  if (!ids.length) return null;
  // Deshechos más antiguos que la ventana de candidatos.
  const older = await staff.supabase
    .from('assistant_commands')
    .select('undoes_id')
    .eq('status', 'executed')
    .in('undoes_id', ids);
  if (older.error) return null;
  for (const r of older.data ?? [])
    if (r.undoes_id !== null) undone.add(r.undoes_id);

  for (const row of rows) {
    if (row.undoes_id !== null || undone.has(row.id)) continue;
    const plan = decodePlan(row.payload);
    if (plan) return { id: row.id, plan, createdAt: row.created_at };
  }
  return null;
}

export async function listHistory(
  staff: StaffContext,
  limit: number,
): Promise<HistoryEntry[]> {
  const { data, error } = await staff.supabase
    .from('assistant_commands')
    .select('id, text, intent, status, created_at')
    .eq('user_id', staff.userId)
    .order('created_at', { ascending: false })
    .limit(Math.min(Math.max(limit, 1), 100));
  if (error || !data) return [];
  return data.map((r) => ({
    id: r.id,
    text: r.text,
    intent: r.intent,
    status: r.status,
    createdAt: r.created_at,
  }));
}

export async function historyAvailable(staff: StaffContext): Promise<boolean> {
  const { error } = await staff.supabase
    .from('assistant_commands')
    .select('id')
    .limit(1);
  return !error;
}

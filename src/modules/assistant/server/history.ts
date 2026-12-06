import 'server-only';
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
    const payload = row.payload;
    const plan =
      payload && typeof payload === 'object' && !Array.isArray(payload)
        ? actionPlanSchema.safeParse(payload.plan)
        : null;
    if (plan?.success)
      return { id: row.id, plan: plan.data, createdAt: row.created_at };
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

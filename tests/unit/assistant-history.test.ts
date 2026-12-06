import { describe, expect, it, vi } from 'vitest';
import type { StaffContext } from '@/modules/auth/server';

vi.mock('server-only', () => ({}));

const { lastUndoable, logCommand, historyAvailable } =
  await import('@/modules/assistant/server/history');

const ME = '00000000-0000-4000-8000-000000000001';
const NOW = new Date('2026-12-05T12:00:00Z');
const minutesAgo = (n: number) =>
  new Date(NOW.getTime() - n * 60_000).toISOString();

type Row = {
  id: number;
  user_id: string;
  text: string;
  intent: string;
  status: string;
  payload: unknown;
  undoes_id: number | null;
  created_at: string;
};

/** Constructor de consultas mínimo sobre filas en memoria. */
function fakeSupabase(
  rows: Row[],
  failure: { code: string; message: string } | null = null,
) {
  function query() {
    let result = [...rows];
    let one = false;
    const builder = {
      select: () => builder,
      eq: (column: keyof Row, value: unknown) => {
        result = result.filter((r) => r[column] === value);
        return builder;
      },
      gte: (column: keyof Row, value: string) => {
        result = result.filter((r) => String(r[column]) >= value);
        return builder;
      },
      is: (column: keyof Row, value: null) => {
        result = result.filter((r) => r[column] === value);
        return builder;
      },
      in: (column: keyof Row, values: unknown[]) => {
        result = result.filter((r) => values.includes(r[column]));
        return builder;
      },
      order: (column: keyof Row, { ascending }: { ascending: boolean }) => {
        result.sort(
          (a, b) =>
            (String(a[column]) < String(b[column]) ? -1 : 1) *
            (ascending ? 1 : -1),
        );
        return builder;
      },
      limit: (n: number) => {
        result = result.slice(0, n);
        return builder;
      },
      insert: () => builder,
      single: () => {
        one = true;
        return builder;
      },
      then: (resolve: (value: unknown) => void) =>
        resolve(
          failure
            ? { data: null, error: failure }
            : { data: one ? (result[0] ?? null) : result, error: null },
        ),
    };
    return builder;
  }
  return { from: () => query() };
}

function staff(supabase: unknown): StaffContext {
  return {
    supabase,
    userId: ME,
    role: 'store_admin',
  } as unknown as StaffContext;
}

const plan = {
  kind: 'reorder_point',
  variantId: '11111111-1111-4111-8111-111111111111',
  label: 'Asad 100 ml (Lattafa)',
  before: 3,
  after: 6,
  undoes: null,
};

const row = (id: number, extra: Partial<Row> = {}): Row => ({
  id,
  user_id: ME,
  text: 'avisa cuando queden 6 de asad',
  intent: 'reorder_point',
  status: 'executed',
  payload: { plan },
  undoes_id: null,
  created_at: minutesAgo(5),
  ...extra,
});

describe('historial', () => {
  it('sin la tabla, registrar devuelve null sin lanzar', async () => {
    const supabase = fakeSupabase([], {
      code: 'PGRST205',
      message: 'Could not find the table',
    });
    await expect(
      logCommand(staff(supabase), {
        text: 'x',
        intent: 'help',
        status: 'answered',
        payload: {},
      }),
    ).resolves.toBeNull();
    await expect(historyAvailable(staff(supabase))).resolves.toBe(false);
  });

  it('deshacer ignora lo de hace más de 30 minutos', async () => {
    const supabase = fakeSupabase([row(1, { created_at: minutesAgo(31) })]);
    await expect(lastUndoable(staff(supabase), NOW)).resolves.toBeNull();
  });

  it('deshacer ignora lo ya deshecho y los propios deshacer', async () => {
    const supabase = fakeSupabase([
      row(1, { created_at: minutesAgo(20) }),
      row(2, { created_at: minutesAgo(10) }),
      row(3, { created_at: minutesAgo(5), intent: 'undo', undoes_id: 2 }),
    ]);
    const found = await lastUndoable(staff(supabase), NOW);
    expect(found?.id).toBe(1);
    expect(found?.plan).toEqual(plan);
  });

  it('deshacer ignora las órdenes de otra persona y las no ejecutadas', async () => {
    const supabase = fakeSupabase([
      row(1, { user_id: '00000000-0000-4000-8000-000000000002' }),
      row(2, { status: 'previewed' }),
    ]);
    await expect(lastUndoable(staff(supabase), NOW)).resolves.toBeNull();
  });
});

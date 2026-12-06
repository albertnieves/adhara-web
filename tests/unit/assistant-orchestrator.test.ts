import { describe, expect, it, vi } from 'vitest';
import type { ActionPlan } from '@/modules/assistant';
import { confirmInput } from '@/modules/assistant';
import type { StaffContext } from '@/modules/auth/server';

vi.mock('server-only', () => ({}));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

const { handleConfirm } = await import('@/modules/assistant/server/assistant');
const { decodePlan, encodePlan } =
  await import('@/modules/assistant/server/history');

const VARIANT = '11111111-1111-4111-8111-111111111111';
const REQUEST = '22222222-2222-4222-8222-222222222222';

const adjustment: ActionPlan = {
  kind: 'stock',
  movement: 'MANUAL_ADJUSTMENT',
  reason: 'Retirada (ayudante): otro',
  undoes: null,
  lines: [
    {
      variantId: VARIANT,
      label: 'Asad 100 ml (Lattafa)',
      quantity: 2,
      onHandBefore: 5,
      onHandAfter: 3,
      requestId: REQUEST,
    },
  ],
};

describe('orquestador', () => {
  it('el encargado no puede confirmar un ajuste y no se llama a SQL', async () => {
    const rpc = vi.fn();
    const from = vi.fn();
    const reply = await handleConfirm(
      {
        supabase: { rpc, from },
        role: 'viewer',
        userId: 'u',
      } as unknown as StaffContext,
      { plan: adjustment, confirmed: [] },
    );
    expect(reply.kind).toBe('error');
    expect(rpc).not.toHaveBeenCalled();
  });

  it('una rebaja sin confirmar sus avisos no se aplica', async () => {
    const rpc = vi.fn();
    const reply = await handleConfirm(
      {
        supabase: { rpc, from: vi.fn() },
        role: 'store_admin',
        userId: 'u',
      } as unknown as StaffContext,
      {
        plan: {
          kind: 'prices',
          title: 'Rebaja del 25 %',
          rows: [
            {
              variantId: VARIANT,
              label: 'Asad 100 ml (Lattafa)',
              reviewId: REQUEST,
              beforeCents: 4500,
              afterCents: 3375,
              compareAtBeforeCents: null,
              compareAtAfterCents: 4500,
            },
          ],
          excluded: [],
          confirm: [{ code: 'large_change', label: 'Cambio grande' }],
          undoes: null,
        },
        confirmed: [],
      },
    );
    expect(reply.kind).toBe('error');
    expect(rpc).not.toHaveBeenCalled();
  });

  it('la confirmación rechaza un plan con un formato que no es UUID', () => {
    const bad = {
      ...adjustment,
      lines: [{ ...adjustment.lines[0], variantId: 'asad' }],
    };
    expect(confirmInput.safeParse({ plan: bad, confirmed: [] }).success).toBe(
      false,
    );
  });

  it('el plan de 300 precios cabe en el historial y se recupera', () => {
    const plan: ActionPlan = {
      kind: 'prices',
      title: 'Rebaja del 15 % de todo el catálogo',
      rows: Array.from({ length: 300 }, (_, i) => ({
        variantId: `11111111-1111-4111-8111-${String(i).padStart(12, '0')}`,
        label: 'Club de Nuit Intense Man 105 ml (Armaf)',
        reviewId: REQUEST,
        beforeCents: 4500,
        afterCents: 3825,
        compareAtBeforeCents: null,
        compareAtAfterCents: 4500,
      })),
      excluded: Array.from({ length: 200 }, () => ({
        label: 'Khamrah 100 ml (Lattafa)',
        why: 'Ya está rebajado',
      })),
      confirm: [],
      undoes: null,
    };
    const payload = encodePlan(plan);
    expect(JSON.stringify(payload).length).toBeLessThan(50_000);
    const back = decodePlan(payload);
    expect(back?.kind).toBe('prices');
    if (back?.kind !== 'prices') return;
    expect(back.rows).toHaveLength(300);
    expect(back.rows[7]).toMatchObject({
      variantId: plan.rows[7]?.variantId,
      label: plan.rows[7]?.label,
      beforeCents: 4500,
      afterCents: 3825,
      compareAtBeforeCents: null,
      compareAtAfterCents: 4500,
    });
  });

  it('un plan de stock se guarda tal cual', () => {
    expect(decodePlan(encodePlan(adjustment))).toEqual(adjustment);
  });
});

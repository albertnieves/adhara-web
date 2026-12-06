import { describe, expect, it, vi } from 'vitest';
import type { DirectoryVariant } from '@/modules/assistant/domain/directory';
import {
  planEndSale,
  planRevert,
  planSale,
} from '@/modules/assistant/domain/sale-plan';
import type { PricePeriod } from '@/modules/pricing';
import { adjustRetailPrice } from '@/modules/pricing';
import type { StaffContext } from '@/modules/auth/server';

const AT = new Date('2026-12-05T10:00:00Z');
const DAY = 86_400_000;
const ID = '11111111-1111-4111-8111-111111111111';

function variant(extra: Partial<DirectoryVariant> = {}): DirectoryVariant {
  return {
    variantId: ID,
    label: '100 ml',
    sizeMl: 100,
    sku: null,
    active: true,
    retailCents: 4500,
    compareAtCents: null,
    updatedAt: '2026-12-01T10:00:00Z',
    ...extra,
  };
}

const items = (v: DirectoryVariant) => [
  { label: 'Khamrah 100 ml (Lattafa)', variant: v },
];

/** 45,00 € durante los últimos 60 días. */
const steady = new Map<string, PricePeriod[]>([
  [
    ID,
    [
      {
        retailGrossCents: 4500,
        from: new Date(AT.getTime() - 60 * DAY),
        to: null,
      },
    ],
  ],
]);

describe('rebaja', () => {
  it('45,00 € menos el 15 % es 38,25 € con 45,00 € tachado', () => {
    const plan = planSale(
      items(variant()),
      1500,
      'exact',
      steady,
      new Map(),
      AT,
    );
    expect(plan.excluded).toEqual([]);
    expect(plan.rows[0]).toMatchObject({
      variantId: ID,
      beforeCents: 4500,
      afterCents: 3825,
      compareAtAfterCents: 4500,
    });
  });

  it('el redondeo a ,95 usa adjustRetailPrice', () => {
    const plan = planSale(
      items(variant()),
      1500,
      'ends_95',
      steady,
      new Map(),
      AT,
    );
    expect(plan.rows[0]?.afterCents).toBe(
      adjustRetailPrice(4500, { kind: 'percent', bp: -1500 }, 'ends_95'),
    );
  });

  it('lo ya rebajado no entra', () => {
    const plan = planSale(
      items(variant({ retailCents: 3825, compareAtCents: 4500 })),
      1500,
      'exact',
      steady,
      new Map(),
      AT,
    );
    expect(plan.rows).toEqual([]);
    expect(plan.excluded).toEqual([
      { label: 'Khamrah 100 ml (Lattafa)', why: 'Ya está rebajado' },
    ]);
  });

  it('sin PVP o sin historial no entra', () => {
    expect(
      planSale(
        items(variant({ retailCents: null })),
        1500,
        'exact',
        steady,
        new Map(),
        AT,
      ).excluded[0]?.why,
    ).toBe('Sin PVP');
    expect(
      planSale(items(variant()), 1500, 'exact', new Map(), new Map(), AT)
        .excluded[0]?.why,
    ).toBe('Sin historial de precios (Ómnibus)');
  });

  it('Ómnibus: no se tacha un precio mayor que el más bajo de 30 días', () => {
    const history = new Map<string, PricePeriod[]>([
      [
        ID,
        [
          {
            retailGrossCents: 3900,
            from: new Date(AT.getTime() - 40 * DAY),
            to: new Date(AT.getTime() - 10 * DAY),
          },
          {
            retailGrossCents: 4500,
            from: new Date(AT.getTime() - 10 * DAY),
            to: null,
          },
        ],
      ],
    ]);
    const plan = planSale(
      items(variant()),
      1500,
      'exact',
      history,
      new Map(),
      AT,
    );
    expect(plan.rows).toEqual([]);
    expect(plan.excluded[0]?.why).toContain('39,00 €');
  });

  it('por debajo del coste pide confirmación', () => {
    // 38,25 € con IVA son 31,61 € netos: un coste de 35 € da margen negativo.
    const plan = planSale(
      items(variant()),
      1500,
      'exact',
      steady,
      new Map([[ID, 3500]]),
      AT,
    );
    expect(plan.rows[0]?.confirm).toContain('below_cost');
  });

  it('sin costes no hay aviso de coste', () => {
    const plan = planSale(
      items(variant()),
      1500,
      'exact',
      steady,
      new Map(),
      AT,
    );
    expect(plan.rows[0]?.confirm).not.toContain('below_cost');
    expect(JSON.stringify(plan)).not.toMatch(/cost|margin/i);
  });

  it('una rebaja del 25 % pide confirmar el cambio grande', () => {
    const plan = planSale(
      items(variant()),
      2500,
      'exact',
      steady,
      new Map(),
      AT,
    );
    expect(plan.rows[0]?.confirm).toContain('large_change');
  });
});

describe('quitar rebaja', () => {
  it('vuelve al precio tachado y quita el tachado', () => {
    const plan = planEndSale(
      items(variant({ retailCents: 3825, compareAtCents: 4500 })),
      new Map(),
      AT,
    );
    expect(plan.rows[0]).toMatchObject({
      beforeCents: 3825,
      afterCents: 4500,
      compareAtAfterCents: null,
    });
  });

  it('lo que no está rebajado no entra', () => {
    expect(planEndSale(items(variant()), new Map(), AT).excluded[0]?.why).toBe(
      'No está rebajado',
    );
  });
});

describe('aplicar precios', () => {
  it('un fallo en una fila no detiene las demás', async () => {
    vi.resetModules();
    vi.doMock('server-only', () => ({}));
    vi.doMock('next/cache', () => ({ revalidatePath: vi.fn() }));
    const { executePrices } =
      await import('@/modules/assistant/server/price-actions');
    let call = 0;
    const supabase = {
      rpc: vi.fn(async () => {
        call++;
        return call === 2
          ? { data: null, error: { message: 'review_expired' } }
          : { data: 'p', error: null };
      }),
    };
    const row = (n: number) => ({
      variantId: `11111111-1111-4111-8111-11111111111${n}`,
      label: `Perfume ${n}`,
      reviewId: `22222222-2222-4222-8222-22222222222${n}`,
      beforeCents: 4500,
      afterCents: 3825,
      compareAtBeforeCents: null,
      compareAtAfterCents: 4500,
    });
    const result = await executePrices(
      { supabase, role: 'store_admin' } as unknown as StaffContext,
      {
        kind: 'prices',
        title: 'Rebaja',
        rows: [row(1), row(2), row(3)],
        excluded: [],
        confirm: [],
        undoes: null,
      },
      [],
    );
    expect(result.ok).toBe(false);
    expect(result.failures).toHaveLength(1);
    expect(result.failures[0]).toMatch(/^Perfume 2: /);
    expect(result.message).toBe(
      '2 de 3 precios cambiados; 1 no se pudo aplicar.',
    );
  });
});

describe('deshacer precios', () => {
  const row = {
    variantId: ID,
    label: 'Khamrah 100 ml (Lattafa)',
    reviewId: '22222222-2222-4222-8222-222222222222',
    beforeCents: 4500,
    afterCents: 3825,
    compareAtBeforeCents: null,
    compareAtAfterCents: 4500,
  };

  it('vuelve al precio anterior sin tachado', () => {
    const plan = planRevert(
      [row],
      new Map([
        [
          ID,
          {
            label: row.label,
            variant: variant({ retailCents: 3825, compareAtCents: 4500 }),
          },
        ],
      ]),
      new Map(),
      new Map(),
      AT,
    );
    expect(plan.rows[0]).toMatchObject({
      beforeCents: 3825,
      afterCents: 4500,
      compareAtAfterCents: null,
    });
  });

  it('si el precio cambió después, no se deshace', () => {
    const plan = planRevert(
      [row],
      new Map([
        [
          ID,
          {
            label: row.label,
            variant: variant({ retailCents: 3900, compareAtCents: 4500 }),
          },
        ],
      ]),
      new Map(),
      new Map(),
      AT,
    );
    expect(plan.rows).toEqual([]);
    expect(plan.excluded[0]?.why).toBe('Cambió después; no se deshace');
  });
});

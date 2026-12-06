import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ActionPlan } from '@/modules/assistant';
import type { DirectoryProduct } from '@/modules/assistant/domain/directory';
import { invertStockPlan } from '@/modules/assistant/domain/undo';
import type { StaffContext } from '@/modules/auth/server';

vi.mock('server-only', () => ({}));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

const LOCATION = '99999999-9999-4999-8999-999999999999';
const ASAD = '11111111-1111-4111-8111-111111111111';
const KHAMRAH = '11111111-1111-4111-8111-111111111112';
const SKY = '11111111-1111-4111-8111-111111111113';
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const levels: Record<string, { onHand: number; reserved: number }> = {
  [ASAD]: { onHand: 5, reserved: 0 },
  [KHAMRAH]: { onHand: 12, reserved: 2 },
  [SKY]: { onHand: 8, reserved: 0 },
};

vi.mock('@/modules/inventory/server', () => ({
  getDefaultLocation: vi.fn(async () => ({
    id: LOCATION,
    code: 'TIENDA',
    name: 'Tienda',
  })),
  listStock: vi.fn(async () =>
    Object.entries(levels).map(([variantId, level]) => ({
      variantId,
      productId: `p-${variantId}`,
      productName: 'x',
      brandName: 'Lattafa',
      variantLabel: '100 ml',
      sku: null,
      active: true,
      onHand: level.onHand,
      reserved: level.reserved,
      reorderPoint: 3,
    })),
  ),
}));

const { previewStock, executeStock } =
  await import('@/modules/assistant/server/stock-actions');

function product(name: string, variantId: string): DirectoryProduct {
  return {
    productId: `p-${variantId}`,
    name,
    brandId: 'b',
    brandName: 'Lattafa',
    status: 'published',
    seasons: [],
    families: [],
    hasProfile: true,
    variants: [
      {
        variantId,
        label: '100 ml',
        sizeMl: 100,
        sku: null,
        active: true,
        retailCents: 4500,
        compareAtCents: null,
        updatedAt: '2026-12-01T10:00:00Z',
      },
    ],
  };
}

const directory = [
  product('Asad', ASAD),
  product('Khamrah', KHAMRAH),
  product('Mandarin Sky', SKY),
];

type RpcCall = { fn: string; args: Record<string, unknown> };

function staff(
  role: StaffContext['role'] = 'store_admin',
  fail: (call: RpcCall, index: number) => boolean = () => false,
) {
  const calls: RpcCall[] = [];
  const supabase = {
    rpc: vi.fn(async (fn: string, args: Record<string, unknown>) => {
      const call = { fn, args };
      calls.push(call);
      if (fail(call, calls.length))
        return { data: null, error: { message: 'negative_on_hand' } };
      return {
        data: { id: calls.length, quantity: 1, on_hand_after: 7 },
        error: null,
      };
    }),
  };
  return {
    calls,
    context: {
      supabase,
      userId: '00000000-0000-4000-8000-000000000001',
      email: null,
      displayName: null,
      role,
    } as unknown as StaffContext,
  };
}

const ref = (text: string) => ({ text, sizeMl: null });
const noHints = { pins: {} };

describe('stock', () => {
  beforeEach(() => vi.clearAllMocks());

  it('una retirada sin motivo pregunta por qué', async () => {
    const { context } = staff();
    const reply = await previewStock(
      context,
      {
        kind: 'remove',
        reason: null,
        note: '',
        lines: [{ quantity: 3, ref: ref('asad') }],
      },
      noHints,
      directory,
    );
    expect(reply.kind).toBe('clarify');
    if (reply.kind !== 'clarify') return;
    expect(reply.question).toBe('¿Por qué se retiran?');
    expect(reply.options.map((o) => o.hints.reason)).toEqual([
      'damage',
      'tester',
      'other',
    ]);
  });

  it('la entrada se previsualiza sin escribir', async () => {
    const { context, calls } = staff();
    const reply = await previewStock(
      context,
      { kind: 'receive', lines: [{ quantity: 50, ref: ref('khamrah') }] },
      noHints,
      directory,
    );
    expect(reply.kind).toBe('preview');
    if (reply.kind !== 'preview' || reply.plan.kind !== 'stock') return;
    expect(reply.plan.movement).toBe('PURCHASE_RECEIPT');
    expect(reply.plan.reason).toBe('Entrada (ayudante)');
    expect(reply.plan.lines[0]).toMatchObject({
      variantId: KHAMRAH,
      quantity: 50,
      onHandBefore: 12,
      onHandAfter: 62,
    });
    expect(reply.plan.lines[0]?.requestId).toMatch(UUID);
    expect(calls).toHaveLength(0);
  });

  it('sin inventory.adjust no se retira nada', async () => {
    const { context } = staff('viewer');
    const reply = await previewStock(
      context,
      {
        kind: 'remove',
        reason: 'damage',
        note: '',
        lines: [{ quantity: 1, ref: ref('asad') }],
      },
      noHints,
      directory,
    );
    expect(reply.kind).toBe('error');
    if (reply.kind === 'error')
      expect(reply.message).toMatch(/No tienes permiso/);
  });

  it('retirar más de lo que hay da error con las unidades actuales', async () => {
    const { context } = staff();
    const reply = await previewStock(
      context,
      {
        kind: 'remove',
        reason: 'damage',
        note: '',
        lines: [{ quantity: 9, ref: ref('asad') }],
      },
      noHints,
      directory,
    );
    expect(reply.kind).toBe('error');
    if (reply.kind === 'error') expect(reply.message).toContain('5');
  });

  it('el motivo «otro» es un ajuste negativo con motivo', async () => {
    const { context } = staff();
    const reply = await previewStock(
      context,
      {
        kind: 'remove',
        reason: null,
        note: '',
        lines: [{ quantity: 2, ref: ref('asad') }],
      },
      { pins: {}, reason: 'other' },
      directory,
    );
    if (reply.kind !== 'preview' || reply.plan.kind !== 'stock')
      throw new Error(reply.kind);
    expect(reply.plan.movement).toBe('MANUAL_ADJUSTMENT');
    expect(reply.plan.reason).toBe('Retirada (ayudante): otro');
    expect(reply.plan.lines[0]).toMatchObject({
      onHandBefore: 5,
      onHandAfter: 3,
    });
  });

  it('confirmar dos veces el mismo plan reenvía el mismo identificador', async () => {
    const { context, calls } = staff();
    const reply = await previewStock(
      context,
      { kind: 'receive', lines: [{ quantity: 50, ref: ref('khamrah') }] },
      noHints,
      directory,
    );
    if (reply.kind !== 'preview' || reply.plan.kind !== 'stock')
      throw new Error(reply.kind);
    await executeStock(context, reply.plan);
    await executeStock(context, reply.plan);
    expect(calls).toHaveLength(2);
    expect(calls[0]?.args.p_request_id).toBe(calls[1]?.args.p_request_id);
    expect(calls[0]?.args.p_input).toMatchObject({
      kind: 'movement',
      type: 'PURCHASE_RECEIPT',
      quantity: 50,
      locationId: LOCATION,
    });
  });

  it('un fallo en una línea no detiene las demás', async () => {
    const { context } = staff('store_admin', (_, index) => index === 2);
    const reply = await previewStock(
      context,
      {
        kind: 'receive',
        lines: [
          { quantity: 1, ref: ref('asad') },
          { quantity: 2, ref: ref('khamrah') },
          { quantity: 3, ref: ref('mandarin sky') },
        ],
      },
      noHints,
      directory,
    );
    if (reply.kind !== 'preview' || reply.plan.kind !== 'stock')
      throw new Error(reply.kind);
    const result = await executeStock(context, reply.plan);
    expect(result.results.map((r) => r.ok)).toEqual([true, false, true]);
    expect(result.results[1]?.error).toBe(
      'No hay unidades suficientes para este movimiento.',
    );
    expect(result.ok).toBe(false);
  });
});

describe('deshacer stock', () => {
  const receipt: Extract<ActionPlan, { kind: 'stock' }> = {
    kind: 'stock',
    movement: 'PURCHASE_RECEIPT',
    reason: 'Entrada (ayudante)',
    undoes: null,
    lines: [
      {
        variantId: KHAMRAH,
        label: 'Khamrah 100 ml (Lattafa)',
        quantity: 50,
        onHandBefore: 12,
        onHandAfter: 62,
        requestId: '22222222-2222-4222-8222-222222222222',
      },
    ],
  };

  it('una entrada se deshace con un ajuste negativo', () => {
    const plan = invertStockPlan(receipt, 41, new Map([[KHAMRAH, 60]]));
    if (plan.kind !== 'stock') throw new Error(plan.kind);
    expect(plan.movement).toBe('MANUAL_ADJUSTMENT');
    expect(plan.undoes).toBe(41);
    expect(plan.reason).toBe('Deshacer: Entrada (ayudante)');
    expect(plan.lines[0]).toMatchObject({
      quantity: 50,
      onHandBefore: 60,
      onHandAfter: 10,
    });
    expect(plan.lines[0]?.requestId).not.toBe(receipt.lines[0]?.requestId);
    expect(plan.lines[0]?.requestId).toMatch(UUID);
  });

  it('un recuento de 12 a 8 se deshace con +4', () => {
    const plan = invertStockPlan(
      {
        kind: 'stocktake',
        reason: 'Recuento (ayudante)',
        lines: [
          {
            ...receipt.lines[0]!,
            quantity: 8,
            onHandBefore: 12,
            onHandAfter: 8,
          },
        ],
      },
      7,
      new Map([[KHAMRAH, 8]]),
    );
    if (plan.kind !== 'stock') throw new Error(plan.kind);
    expect(plan.lines[0]).toMatchObject({
      quantity: 4,
      onHandBefore: 8,
      onHandAfter: 12,
    });
  });

  it('el aviso vuelve a su valor anterior', () => {
    const plan = invertStockPlan(
      {
        kind: 'reorder_point',
        variantId: ASAD,
        label: 'Asad 100 ml (Lattafa)',
        before: 3,
        after: 6,
        undoes: null,
      },
      9,
      new Map(),
    );
    expect(plan).toMatchObject({
      kind: 'reorder_point',
      before: 6,
      after: 3,
      undoes: 9,
    });
  });
});

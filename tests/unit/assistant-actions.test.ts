import { describe, expect, it } from 'vitest';
import {
  actionPlanSchema,
  confirmInput,
  messageInput,
} from '@/modules/assistant';

const VARIANT = '11111111-1111-4111-8111-111111111111';
const REQUEST = '22222222-2222-4222-8222-222222222222';

const stockPlan = (overrides: Record<string, unknown> = {}) => ({
  kind: 'stock',
  movement: 'PURCHASE_RECEIPT',
  reason: 'Entrada (ayudante)',
  undoes: null,
  lines: [
    {
      variantId: VARIANT,
      label: 'Khamrah 100 ml (Lattafa)',
      quantity: 50,
      onHandBefore: 12,
      onHandAfter: 62,
      requestId: REQUEST,
      ...overrides,
    },
  ],
});

describe('plan de acción', () => {
  it('acepta un plan de stock válido', () => {
    expect(actionPlanSchema.safeParse(stockPlan()).success).toBe(true);
  });

  it('rechaza cantidades fuera de 1–10.000', () => {
    expect(actionPlanSchema.safeParse(stockPlan({ quantity: 0 })).success).toBe(
      false,
    );
    expect(
      actionPlanSchema.safeParse(stockPlan({ quantity: 10_001 })).success,
    ).toBe(false);
  });

  it('rechaza identificadores que no son UUID', () => {
    expect(
      actionPlanSchema.safeParse(stockPlan({ variantId: 'x' })).success,
    ).toBe(false);
    expect(
      actionPlanSchema.safeParse(stockPlan({ requestId: 'x' })).success,
    ).toBe(false);
  });

  it('solo admite los movimientos que el ayudante registra', () => {
    expect(
      actionPlanSchema.safeParse({ ...stockPlan(), movement: 'SALE_ONLINE' })
        .success,
    ).toBe(false);
  });

  it('no admite más de 300 filas de precios', () => {
    const row = {
      variantId: VARIANT,
      label: 'Khamrah 100 ml (Lattafa)',
      reviewId: REQUEST,
      beforeCents: 4500,
      afterCents: 3825,
      compareAtBeforeCents: null,
      compareAtAfterCents: 4500,
    };
    const plan = (n: number) => ({
      kind: 'prices',
      title: 'Rebaja del 15 %',
      rows: Array.from({ length: n }, () => row),
      excluded: [],
      confirm: [],
      undoes: null,
    });
    expect(actionPlanSchema.safeParse(plan(300)).success).toBe(true);
    expect(actionPlanSchema.safeParse(plan(301)).success).toBe(false);
  });

  it('la confirmación solo acepta avisos de precio conocidos', () => {
    expect(
      confirmInput.safeParse({ plan: stockPlan(), confirmed: ['large_change'] })
        .success,
    ).toBe(true);
    expect(
      confirmInput.safeParse({ plan: stockPlan(), confirmed: ['inventado'] })
        .success,
    ).toBe(false);
  });
});

describe('mensaje', () => {
  it('exige texto de 1 a 500 caracteres', () => {
    expect(messageInput.safeParse({ text: '  ' }).success).toBe(false);
    expect(messageInput.safeParse({ text: 'a'.repeat(501) }).success).toBe(
      false,
    );
    expect(messageInput.safeParse({ text: 'qué está agotado' }).success).toBe(
      true,
    );
  });

  it('las pistas fijan formatos por UUID', () => {
    expect(
      messageInput.safeParse({
        text: 'han entrado 5 de asad',
        hints: { pins: { asad: VARIANT }, reason: 'damage' },
      }).success,
    ).toBe(true);
    expect(
      messageInput.safeParse({
        text: 'han entrado 5 de asad',
        hints: { pins: { asad: 'x' } },
      }).success,
    ).toBe(false);
  });
});

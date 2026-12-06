import { describe, expect, it } from 'vitest';
import {
  actionPlanSchema,
  confirmInput,
  messageInput,
} from '@/modules/assistant';
import {
  helpAnswer,
  orderAnswer,
  salesAnswer,
  stockAnswer,
} from '@/modules/assistant/domain/answers';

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

describe('respuestas', () => {
  const row = (product: string, onHand: number, reserved = 0) => ({
    product,
    brand: 'Lattafa',
    variant: '100 ml',
    onHand,
    reserved,
    reorderPoint: 3,
  });

  it('stock en tabla con enlace a Inventario', () => {
    const reply = stockAnswer([row('Khamrah', 12, 2), row('Asad', 0)], {
      title: 'Stock de Lattafa',
    });
    expect(reply.kind).toBe('answer');
    const table = reply.blocks.find((b) => b.kind === 'table');
    expect(table).toMatchObject({
      columns: ['Perfume', 'Formato', 'En tienda', 'Reservado', 'Disponible'],
      rows: [
        ['Khamrah (Lattafa)', '100 ml', '12', '2', '10'],
        ['Asad (Lattafa)', '100 ml', '0', '0', '0'],
      ],
    });
    expect(reply.blocks.at(-1)).toEqual({
      kind: 'link',
      label: 'Abrir Inventario',
      href: '/admin/inventario',
    });
  });

  it('sin filas responde con una frase, sin tabla vacía', () => {
    const reply = stockAnswer([], { title: 'Agotados' });
    expect(reply.blocks.some((b) => b.kind === 'table')).toBe(false);
    expect(JSON.stringify(reply.blocks)).toContain('No hay');
  });

  it('el pedido no lleva datos del cliente', () => {
    const reply = orderAnswer({
      id: '33333333-3333-4333-8333-333333333333',
      number: 1043,
      status: 'shipped',
      createdAt: '2026-12-01T10:00:00Z',
      units: 2,
    });
    const text = JSON.stringify(reply);
    expect(text).toContain('1043');
    expect(text).toContain('Enviado');
    expect(text).toContain(
      '/admin/pedidos/33333333-3333-4333-8333-333333333333',
    );
    expect(text).not.toMatch(/email|nombre|direcci/i);
  });

  it('la ayuda sin resultados lo dice', () => {
    expect(JSON.stringify(helpAnswer([]))).toContain(
      'No encuentro eso en la guía',
    );
  });

  it('la ayuda enseña el apartado y su pantalla', () => {
    const reply = helpAnswer([
      {
        id: 'pedidos-web',
        title: 'Pedidos web',
        excerpt: 'Devoluciones…',
        href: '/admin/pedidos',
      },
    ]);
    expect(reply).toMatchObject({ kind: 'answer', title: 'Pedidos web' });
    expect(reply.blocks).toContainEqual({
      kind: 'link',
      label: 'Abrir Pedidos web',
      href: '/admin/pedidos',
    });
  });

  it('ventas ordenadas por vendidas con el total', () => {
    const reply = salesAnswer(
      [
        {
          product: 'Asad',
          brand: 'Lattafa',
          variant: '100 ml',
          sold: 2,
          received: 0,
        },
        {
          product: 'Khamrah',
          brand: 'Lattafa',
          variant: '100 ml',
          sold: 5,
          received: 10,
        },
      ],
      { from: '2026-11-29', to: '2026-12-05' },
    );
    expect(JSON.stringify(reply)).toContain('7 unidades vendidas');
    const table = reply.blocks.find((b) => b.kind === 'table');
    expect(table && table.kind === 'table' ? table.rows[0]?.[0] : '').toBe(
      'Khamrah (Lattafa)',
    );
  });
});

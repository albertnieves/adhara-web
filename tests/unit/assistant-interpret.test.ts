import { describe, expect, it } from 'vitest';
import {
  normalize,
  parseDayRange,
  parsePercentBp,
  wordsToDigits,
} from '@/modules/assistant/domain/text';
import { interpret } from '@/modules/assistant/domain/interpret';
import { EXAMPLES, suggest } from '@/modules/assistant/domain/phrases';

describe('texto', () => {
  it('normaliza mayúsculas, tildes, signos y espacios', () => {
    expect(normalize('  Han ENTRADO 50 de Mandarín Sky!! ')).toBe(
      'han entrado 50 de mandarin sky',
    );
    expect(normalize('¿Cuánto queda de Añil?')).toBe('cuanto queda de añil');
  });

  it('pasa los números en palabra a cifras', () => {
    expect(wordsToDigits('han entrado cincuenta y dos de khamrah')).toBe(
      'han entrado 52 de khamrah',
    );
    expect(wordsToDigits('una docena de asad')).toBe('12 de asad');
    expect(wordsToDigits('media docena de asad')).toBe('6 de asad');
    expect(wordsToDigits('retira doscientos treinta de asad')).toBe(
      'retira 230 de asad',
    );
    expect(wordsToDigits('han entrado mil de asad')).toBe(
      'han entrado 1000 de asad',
    );
  });

  it('lee porcentajes de 1 a 90', () => {
    expect(parsePercentBp('rebaja un 15 por ciento')).toBe(1500);
    expect(parsePercentBp('pon al -15%')).toBe(1500);
    expect(parsePercentBp('rebaja un 12,5 %')).toBe(1250);
    expect(parsePercentBp('rebaja un 95 %')).toBeNull();
    expect(parsePercentBp('rebaja los de otoño')).toBeNull();
  });

  it('lee periodos en días de la tienda', () => {
    const today = '2026-12-05';
    expect(parseDayRange('que entro ayer', today)).toEqual({
      from: '2026-12-04',
      to: '2026-12-04',
    });
    expect(parseDayRange('hoy', today)).toEqual({ from: today, to: today });
    expect(parseDayRange('ultimos 7 dias', today)).toEqual({
      from: '2026-11-29',
      to: '2026-12-05',
    });
    expect(parseDayRange('esta semana', today)).toEqual({
      from: '2026-11-30',
      to: '2026-12-05',
    });
    expect(parseDayRange('la semana pasada', today)).toEqual({
      from: '2026-11-23',
      to: '2026-11-29',
    });
    expect(parseDayRange('este mes', today)).toEqual({
      from: '2026-12-01',
      to: '2026-12-05',
    });
    expect(parseDayRange('el mes pasado', today)).toEqual({
      from: '2026-11-01',
      to: '2026-11-30',
    });
    expect(parseDayRange('en noviembre', today)).toEqual({
      from: '2026-11-01',
      to: '2026-11-30',
    });
    expect(parseDayRange('en diciembre', '2026-03-02')).toEqual({
      from: '2025-12-01',
      to: '2025-12-31',
    });
    expect(parseDayRange('del 3/11 al 10/11', today)).toEqual({
      from: '2026-11-03',
      to: '2026-11-10',
    });
    expect(parseDayRange('el 3/11', today)).toEqual({
      from: '2026-11-03',
      to: '2026-11-03',
    });
    expect(parseDayRange('stock de asad', today)).toBeNull();
  });
});

describe('interpretar', () => {
  const t = '2026-12-05';

  it('entradas de stock, de una o varias líneas', () => {
    expect(interpret('han entrado 50 de mandarin sky', t)).toEqual({
      kind: 'receive',
      lines: [{ quantity: 50, ref: { text: 'mandarin sky', sizeMl: null } }],
    });
    expect(
      interpret(
        'Entran 50 de Mandarin Sky, 20 de Khamrah 100 ml y 12 de Asad',
        t,
      ),
    ).toEqual({
      kind: 'receive',
      lines: [
        { quantity: 50, ref: { text: 'mandarin sky', sizeMl: null } },
        { quantity: 20, ref: { text: 'khamrah', sizeMl: 100 } },
        { quantity: 12, ref: { text: 'asad', sizeMl: null } },
      ],
    });
    expect(interpret('llegan cincuenta unidades de khamrah', t)).toEqual({
      kind: 'receive',
      lines: [{ quantity: 50, ref: { text: 'khamrah', sizeMl: null } }],
    });
    expect(interpret('han llegado 6 de khamrah de 100', t)).toMatchObject({
      kind: 'receive',
      lines: [{ quantity: 6, ref: { text: 'khamrah', sizeMl: 100 } }],
    });
  });

  it('un nombre con «y» no se parte si solo hay una cantidad', () => {
    expect(interpret('han entrado 4 de oud y rosas', t)).toEqual({
      kind: 'receive',
      lines: [{ quantity: 4, ref: { text: 'oud y rosas', sizeMl: null } }],
    });
  });

  it.each([
    ['se me ha roto un frasco de 9AM', '9am'],
    ['se nos han roto 1 de asad', 'asad'],
    ['se ha caído un bote de khamrah', 'khamrah'],
    ['hemos roto una unidad de yara', 'yara'],
  ])('rotura contada con palabras: «%s»', (text, name) => {
    expect(interpret(text, t)).toMatchObject({
      kind: 'remove',
      reason: 'damage',
      lines: [{ quantity: 1, ref: { text: name } }],
    });
  });

  it('retiradas con y sin motivo', () => {
    expect(interpret('retira 2 de khamrah, rotos', t)).toMatchObject({
      kind: 'remove',
      reason: 'damage',
      lines: [{ quantity: 2, ref: { text: 'khamrah' } }],
    });
    expect(interpret('quita 1 de asad para tester', t)).toMatchObject({
      kind: 'remove',
      reason: 'tester',
      lines: [{ quantity: 1, ref: { text: 'asad' } }],
    });
    expect(interpret('retira 3 de asad', t)).toMatchObject({
      kind: 'remove',
      reason: null,
    });
    expect(interpret('retira -3 de asad', t)).toMatchObject({
      kind: 'remove',
      lines: [{ quantity: 3 }],
    });
  });

  it('recuentos', () => {
    expect(interpret('de khamrah hay 8', t)).toMatchObject({
      kind: 'stocktake',
      lines: [{ quantity: 8, ref: { text: 'khamrah' } }],
    });
    expect(interpret('recuento: 0 de asad', t)).toMatchObject({
      kind: 'stocktake',
      lines: [{ quantity: 0, ref: { text: 'asad' } }],
    });
  });

  it('rebajas y quitar rebajas', () => {
    expect(interpret('rebaja un 15% los perfumes de otoño', t)).toEqual({
      kind: 'sale',
      percentBp: 1500,
      group: { kind: 'season', season: 'autumn' },
      ending: 'exact',
      includeDrafts: false,
    });
    expect(
      interpret('descuento del 10 % a los amaderados acabado en ,95', t),
    ).toMatchObject({
      kind: 'sale',
      group: { kind: 'family', family: 'woody' },
      ending: 'ends_95',
    });
    expect(
      interpret('rebaja 20% a todo lattafa incluidos borradores', t),
    ).toMatchObject({
      kind: 'sale',
      group: { kind: 'brand', text: 'lattafa' },
      includeDrafts: true,
    });
    expect(
      interpret('rebaja un 10% a todo redondeando a euros', t),
    ).toMatchObject({
      kind: 'sale',
      group: { kind: 'all' },
      ending: 'ends_00',
    });
    expect(interpret('rebaja un 10% a khamrah y asad', t)).toMatchObject({
      kind: 'sale',
      group: {
        kind: 'products',
        refs: [
          { text: 'khamrah', sizeMl: null },
          { text: 'asad', sizeMl: null },
        ],
      },
    });
    expect(interpret('quita la rebaja de otoño', t)).toEqual({
      kind: 'end_sale',
      group: { kind: 'season', season: 'autumn' },
      includeDrafts: false,
    });
    expect(interpret('rebaja los de verano', t)).toMatchObject({
      kind: 'invalid',
    });
  });

  it('aviso de stock bajo', () => {
    expect(interpret('avisa cuando queden 3 de asad', t)).toMatchObject({
      kind: 'reorder_point',
      ref: { text: 'asad' },
      value: 3,
    });
    expect(
      interpret('avisame cuando queden 2 de club de nuit', t),
    ).toMatchObject({ ref: { text: 'club de nuit' }, value: 2 });
    expect(interpret('pon el aviso de asad en 3', t)).toMatchObject({
      ref: { text: 'asad' },
      value: 3,
    });
    expect(interpret('quita el aviso de asad', t)).toMatchObject({
      kind: 'reorder_point',
      value: null,
    });
  });

  it('consultas', () => {
    expect(interpret('cuanto queda de khamrah', t)).toMatchObject({
      kind: 'stock_query',
      ref: { text: 'khamrah' },
    });
    expect(interpret('dame el stock', t)).toMatchObject({
      kind: 'stock_query',
      ref: null,
    });
    expect(interpret('¿Qué está agotado?', t)).toMatchObject({
      kind: 'stock_query',
      ref: null,
      onlyLow: true,
    });
    expect(interpret('que entro ayer', t)).toMatchObject({
      kind: 'movements_query',
      range: { from: '2026-12-04', to: '2026-12-04' },
      movementType: 'PURCHASE_RECEIPT',
    });
    expect(interpret('movimientos de esta semana', t)).toMatchObject({
      kind: 'movements_query',
      movementType: null,
    });
    expect(interpret('que se vendio mas en noviembre', t)).toMatchObject({
      kind: 'sales_query',
      range: { from: '2026-11-01', to: '2026-11-30' },
    });
    expect(interpret('ventas', t)).toMatchObject({
      kind: 'sales_query',
      range: { from: '2026-11-29', to: '2026-12-05' },
    });
    expect(interpret('que deberia pedir', t)).toEqual({
      kind: 'reorder_query',
    });
    expect(interpret('informe de ayer', t)).toEqual({
      kind: 'daily_report',
      day: '2026-12-04',
    });
    expect(interpret('como va el pedido 1043', t)).toEqual({
      kind: 'order_query',
      number: '1043',
    });
    expect(interpret('pedidos pendientes de enviar', t)).toEqual({
      kind: 'orders_pending',
    });
    expect(interpret('que le falta al catalogo', t)).toEqual({
      kind: 'catalog_pending',
    });
    expect(interpret('como se hace una devolucion', t)).toMatchObject({
      kind: 'help',
    });
    expect(interpret('deshaz lo ultimo', t)).toEqual({ kind: 'undo' });
  });

  it('cantidades fuera de rango', () => {
    expect(interpret('han entrado 0 de asad', t)).toEqual({
      kind: 'invalid',
      message: 'Cantidad no válida: de 1 a 10.000 unidades.',
    });
    expect(interpret('han entrado 50000 de asad', t)).toMatchObject({
      kind: 'invalid',
    });
    expect(interpret('han entrado de asad', t)).toMatchObject({
      kind: 'invalid',
    });
  });

  it('lo que no entiende trae hasta tres sugerencias', () => {
    const result = interpret('ponme un cafe', t);
    expect(result.kind).toBe('unknown');
    expect(
      (result as { suggestions: string[] }).suggestions.length,
    ).toBeLessThanOrEqual(3);
  });

  it('la intención de una aclaración manda', () => {
    expect(
      interpret('khamrah', t, { pins: {}, intent: 'stock_query' }),
    ).toMatchObject({ kind: 'stock_query', ref: { text: 'khamrah' } });
  });

  it('cada intención tiene una orden de ejemplo que se entiende', () => {
    for (const example of EXAMPLES) {
      expect(interpret(example.text, t).kind, example.text).not.toBe('unknown');
    }
  });

  it('sugiere órdenes por lo que se va escribiendo', () => {
    const all = () => true;
    expect(suggest('han ent', all)[0]).toMatch(/^Han entrado/);
    expect(suggest('han ent', () => false)).toEqual([]);
  });
});

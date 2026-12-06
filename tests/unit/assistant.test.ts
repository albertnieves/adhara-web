import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  DAILY_TASK_KEYS,
  DAILY_TASK_PERMISSIONS,
  buildDailyReport,
  isReportDay,
  previousDay,
  summarizeDailyReport,
} from '@/modules/assistant';
import type { DailyReportInput } from '@/modules/assistant';
import { PERMISSIONS } from '@/modules/auth';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const read = (path: string) => readFileSync(`${ROOT}/${path}`, 'utf8');

const item = (product: string, variant = '100 ml') => ({
  product,
  brand: 'Lattafa',
  variant,
});

function input(overrides: Partial<DailyReportInput> = {}): DailyReportInput {
  return {
    day: '2026-10-01',
    generatedAt: new Date('2026-10-02T05:15:00Z'),
    locationName: 'Tienda de Castelldefels',
    movements: [
      {
        ...item('Asad'),
        variantId: 'a',
        type: 'SALE_STORE',
        deltaOnHand: -2,
        reference: 'T-1',
      },
      {
        ...item('Asad'),
        variantId: 'a',
        type: 'SALE_STORE',
        deltaOnHand: -1,
        reference: 'T-2',
      },
      {
        ...item('Yara'),
        variantId: 'y',
        type: 'SALE_STORE',
        deltaOnHand: -1,
        reference: 'T-2',
      },
      {
        ...item('Yara'),
        variantId: 'y',
        type: 'PURCHASE_RECEIPT',
        deltaOnHand: 20,
        reference: null,
      },
      {
        ...item('Yara'),
        variantId: 'y',
        type: 'STOCKTAKE_ADJUSTMENT',
        deltaOnHand: -1,
        reference: null,
      },
      {
        ...item('Yara'),
        variantId: 'y',
        type: 'RESERVATION',
        deltaOnHand: 0,
        reference: null,
      },
    ],
    stock: [
      {
        ...item('Asad'),
        variantId: 'a',
        active: true,
        onHand: 0,
        reserved: 0,
        reorderPoint: 2,
      },
      {
        ...item('Yara'),
        variantId: 'y',
        active: true,
        onHand: 3,
        reserved: 1,
        reorderPoint: 2,
      },
      {
        ...item('Khamrah'),
        variantId: 'k',
        active: true,
        onHand: 0,
        reserved: 0,
        reorderPoint: null,
      },
    ],
    // Khamrah está a 0 pero el vigilante no lo marca (nunca tuvo stock).
    findings: [
      {
        kind: 'below_min',
        severity: 'warning',
        variantId: 'y',
        proposedUnits: 6,
      },
      {
        kind: 'out_of_stock',
        severity: 'critical',
        variantId: 'a',
        proposedUnits: null,
      },
    ],
    openOrders: [
      {
        number: 'PC-2026-0001',
        status: 'ordered',
        expectedOn: '2026-09-28',
        unitsOrdered: 10,
        unitsReceived: 4,
      },
      {
        number: 'PC-2026-0002',
        status: 'ordered',
        expectedOn: '2026-10-05',
        unitsOrdered: 5,
        unitsReceived: 0,
      },
    ],
    catalog: [
      {
        status: 'published',
        hasImage: true,
        missingTranslations: 0,
        activeVariants: 1,
        activeWithoutPrice: 0,
      },
      {
        status: 'draft',
        hasImage: false,
        missingTranslations: 2,
        activeVariants: 0,
        activeWithoutPrice: 0,
      },
      {
        status: 'archived',
        hasImage: false,
        missingTranslations: 3,
        activeVariants: 0,
        activeWithoutPrice: 0,
      },
    ],
    ...overrides,
  };
}

describe('informe diario', () => {
  const report = buildDailyReport(input());

  it('suma la actividad por categoría, con los ajustes con signo', () => {
    expect(report.activity.movements).toBe(6);
    expect(report.activity.units).toEqual({
      received: 20,
      sold: 4,
      returned: 0,
      lost: 0,
      adjusted: -1,
      transferred: 0,
    });
    expect(report.activity.storeTickets).toBe(2);
    expect(report.activity.topSold).toEqual([
      { ...item('Asad'), units: 3 },
      { ...item('Yara'), units: 1 },
    ]);
  });

  it('toma agotados y stock bajo del vigilante, no del nivel a cero', () => {
    expect(report.stock.outOfStock).toEqual({
      count: 1,
      items: [item('Asad')],
    });
    expect(report.stock.low).toEqual({
      count: 1,
      items: [{ ...item('Yara'), available: 2, reorderPoint: 2 }],
    });
    expect(report.stock.unitsOnHand).toBe(3);
    expect(report.watch.items.map((f) => f.severity)).toEqual([
      'critical',
      'warning',
    ]);
    expect(report.watch.reorderProposals).toBe(1);
  });

  it('marca los pedidos vencidos y lo pendiente de recibir', () => {
    expect(report.purchasing).toEqual({
      open: 2,
      unitsPending: 11,
      overdue: [
        { number: 'PC-2026-0001', expectedOn: '2026-09-28', unitsPending: 6 },
      ],
    });
  });

  it('cuenta el catálogo sin los archivados', () => {
    expect(report.catalog).toEqual({
      published: 1,
      drafts: 1,
      missingPrice: 1,
      missingImage: 1,
      missingTranslations: 1,
    });
  });

  it('solo lista tareas con algo pendiente, cada una con su pantalla', () => {
    expect(report.tasks.map((t) => [t.key, t.count])).toEqual([
      ['reorder', 1],
      ['overdue', 1],
      ['out', 1],
      ['low', 1],
      ['price', 1],
      ['image', 1],
      ['translations', 1],
    ]);
    expect(report.tasks.every((t) => t.href.startsWith('/admin/'))).toBe(true);
  });

  it('un día sin datos da un informe vacío, sin inventar nada', () => {
    const empty = buildDailyReport(
      input({
        movements: [],
        stock: [],
        findings: [],
        openOrders: [],
        catalog: [],
      }),
    );
    expect(empty.tasks).toEqual([]);
    expect(empty.activity.topSold).toEqual([]);
    expect(empty.stock.unitsOnHand).toBe(0);
  });

  it('no guarda costes ni importes', () => {
    expect(JSON.stringify(report)).not.toMatch(/cost|cents|€|importe/i);
  });

  it('cada tarea tiene un permiso del panel', () => {
    for (const key of DAILY_TASK_KEYS)
      expect(PERMISSIONS).toContain(DAILY_TASK_PERMISSIONS[key]);
  });

  it('fechas de la tienda', () => {
    expect(previousDay('2026-10-01')).toBe('2026-09-30');
    expect(previousDay('2026-03-01')).toBe('2026-02-28');
    expect(isReportDay('2026-02-30')).toBe(false);
    expect(isReportDay('2026-10-01')).toBe(true);
    expect(isReportDay(null)).toBe(false);
  });
});

describe('resumen con plantilla', () => {
  const report = buildDailyReport(input());
  const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

  it('viñetas: tareas, agotados y la actividad al final', () => {
    const summary = summarizeDailyReport(report);
    const lines = summary.split('\n');
    expect(lines.every((line) => line.startsWith('- '))).toBe(true);
    expect(summary).toContain('Agotados: 1 (Asad 100 ml (Lattafa))');
    expect(lines.at(-1)).toMatch(/^- Actividad: 20 recibidas, 4 vendidas/);
  });

  it('se lee como texto: sin rutas del panel', () => {
    // Los enlaces ya están en «Qué hay que hacer», justo debajo.
    expect(summarizeDailyReport(report)).not.toContain('/admin');
  });

  it('un informe vacío lo dice en dos líneas', () => {
    const empty = buildDailyReport(
      input({
        movements: [],
        stock: [],
        findings: [],
        openOrders: [],
        catalog: [],
      }),
    );
    expect(summarizeDailyReport(empty)).toBe(
      '- Sin avisos hoy.\n- Sin movimientos de stock.',
    );
  });

  it('nunca pasa de 140 palabras y avisa de lo que no cabe', () => {
    const many = buildDailyReport(input());
    const tasks = Array.from({ length: 40 }, (_, i) => ({
      ...many.tasks[0]!,
      label: `Tarea de prueba número ${i} con un texto bastante largo`,
    }));
    const summary = summarizeDailyReport({ ...many, tasks });
    expect(words(summary)).toBeLessThanOrEqual(140);
    expect(summary.split('\n').at(-2)).toMatch(
      /^- Y \d+ avisos más en el informe\.$/,
    );
    expect(words(summarizeDailyReport(report))).toBeLessThanOrEqual(140);
  });

  it('sin importes', () => {
    expect(summarizeDailyReport(report)).not.toContain('€');
  });
});

describe('el ayudante escribe solo al confirmar', () => {
  const DIR = 'src/modules/assistant';
  const files = (dir: string): string[] =>
    readdirSync(`${ROOT}/${dir}`, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory()
        ? files(`${dir}/${entry.name}`)
        : /\.tsx?$/.test(entry.name)
          ? [`${dir}/${entry.name}`]
          : [],
    );
  const sources = files(DIR).map((path) => ({ path, text: read(path) }));
  const rpcs = (text: string) =>
    [...text.matchAll(/\.rpc\(\s*'([a-z_]+)'/g)].map((m) => m[1]);
  const where = (name: string) =>
    sources.filter((s) => rpcs(s.text).includes(name)).map((s) => s.path);

  it('las funciones que escriben stock y precios solo están en las acciones', () => {
    expect(where('admin_inventory_once')).toEqual([
      `${DIR}/server/stock-actions.ts`,
    ]);
    expect(where('admin_set_reorder_point')).toEqual([
      `${DIR}/server/stock-actions.ts`,
    ]);
    expect(where('admin_apply_price_review')).toEqual([
      `${DIR}/server/price-actions.ts`,
    ]);
    expect(where('admin_review_price')).toEqual([
      `${DIR}/server/price-actions.ts`,
    ]);
  });

  it('las escrituras solo ocurren dentro de executeStock y executePrices', () => {
    const body = (text: string, fn: string) => {
      const start = text.indexOf(`export async function ${fn}(`);
      const next = text.indexOf('\nexport ', start + 1);
      return text.slice(start, next === -1 ? undefined : next);
    };
    const stock = read(`${DIR}/server/stock-actions.ts`);
    const prices = read(`${DIR}/server/price-actions.ts`);
    expect(rpcs(body(stock, 'executeStock')).toSorted()).toEqual([
      'admin_inventory_once',
      'admin_inventory_once',
      'admin_set_reorder_point',
    ]);
    expect(rpcs(body(prices, 'executePrices'))).toEqual([
      'admin_apply_price_review',
    ]);
    expect(rpcs(stock.replace(body(stock, 'executeStock'), ''))).toEqual([]);
  });

  it('sin la clave privilegiada, salvo el informe de la tarea programada', () => {
    const privileged = sources
      .filter((s) => /createJobClient|createAuthAdminClient/.test(s.text))
      .map((s) => s.path);
    expect(privileged).toEqual([`${DIR}/server/store.ts`]);
  });

  it('su única tabla escrita directamente es su historial', () => {
    const writes = sources.flatMap(({ path, text }) =>
      [
        ...text.matchAll(
          /\.from\('([a-z_]+)'\)\s*\.(insert|update|upsert|delete)\(/g,
        ),
      ].map((m) => `${path.replace(`${DIR}/`, '')}:${m[1]}.${m[2]}`),
    );
    expect(writes.toSorted()).toEqual([
      'server/history.ts:assistant_commands.insert',
      'server/store.ts:daily_reports.upsert',
    ]);
  });

  it('sin el SDK de Anthropic', () => {
    expect(read('package.json')).not.toContain('@anthropic-ai/sdk');
    for (const path of files('src'))
      expect(read(path), path).not.toContain('@anthropic-ai/sdk');
  });
});

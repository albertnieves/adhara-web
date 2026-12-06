import type { Permission } from '@/modules/auth';
import type { OrderStatus } from '@/modules/orders';
import { ORDER_STATUS_LABELS } from '@/modules/orders';
import type { AssistantReply, DayRange, ReplyBlock } from './commands';
import type { DailyReport } from './daily-report';
import { DAILY_TASK_PERMISSIONS } from './daily-report';
import type { HelpHit } from './help';

/*
 * Plantillas de las respuestas a consultas. Reciben filas ya leídas con los
 * permisos de quien pregunta y devuelven texto, tablas y el enlace a la
 * pantalla donde se trabaja. Sin filas, una frase: nunca una tabla vacía.
 */

type Answer = Extract<AssistantReply, { kind: 'answer' }>;

const DATE = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'short',
  timeZone: 'Europe/Madrid',
});
const DATE_TIME = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Europe/Madrid',
});
const NUMBER = new Intl.NumberFormat('es-ES');

export function formatDay(day: string): string {
  return DATE.format(new Date(`${day}T12:00:00Z`));
}

export function formatRange(range: DayRange): string {
  return range.from === range.to
    ? `el ${formatDay(range.from)}`
    : `del ${formatDay(range.from)} al ${formatDay(range.to)}`;
}

function units(n: number): string {
  return `${NUMBER.format(n)} ${n === 1 ? 'unidad' : 'unidades'}`;
}

function name(product: string, brand: string): string {
  return `${product} (${brand})`;
}

function link(label: string, href: string): ReplyBlock {
  return { kind: 'link', label, href };
}

function answer(title: string, blocks: ReplyBlock[]): Answer {
  return { kind: 'answer', title, blocks };
}

export type StockAnswerRow = {
  product: string;
  brand: string;
  variant: string;
  onHand: number;
  reserved: number;
  reorderPoint: number | null;
};

export function stockAnswer(
  rows: readonly StockAnswerRow[],
  { title, limit = 25 }: { title: string; limit?: number },
): Answer {
  const back = link('Abrir Inventario', '/admin/inventario');
  if (!rows.length)
    return answer(title, [
      { kind: 'text', text: 'No hay formatos que cumplan eso.' },
      back,
    ]);
  const blocks: ReplyBlock[] = [
    {
      kind: 'table',
      columns: ['Perfume', 'Formato', 'En tienda', 'Reservado', 'Disponible'],
      rows: rows
        .slice(0, limit)
        .map((r) => [
          name(r.product, r.brand),
          r.variant,
          String(r.onHand),
          String(r.reserved),
          String(r.onHand - r.reserved),
        ]),
    },
  ];
  if (rows.length > limit)
    blocks.push({
      kind: 'text',
      text: `Y ${rows.length - limit} formatos más en Inventario.`,
    });
  return answer(title, [...blocks, back]);
}

export type MovementAnswerRow = {
  createdAt: string;
  type: string;
  product: string;
  brand: string;
  variant: string;
  delta: number;
  after: number;
  reason: string | null;
};

export function movementsAnswer(
  rows: readonly MovementAnswerRow[],
  { title, limit = 25 }: { title: string; limit?: number },
): Answer {
  const back = link('Abrir Movimientos', '/admin/movimientos');
  if (!rows.length)
    return answer(title, [
      { kind: 'text', text: 'No hay movimientos con esos filtros.' },
      back,
    ]);
  return answer(title, [
    {
      kind: 'table',
      columns: ['Fecha', 'Tipo', 'Perfume', 'Formato', 'Cambio', 'Quedan'],
      rows: rows
        .slice(0, limit)
        .map((m) => [
          DATE_TIME.format(new Date(m.createdAt)),
          m.type,
          name(m.product, m.brand),
          m.variant,
          m.delta > 0 ? `+${m.delta}` : String(m.delta),
          String(m.after),
        ]),
    },
    ...(rows.length > limit
      ? [
          {
            kind: 'text' as const,
            text: `Se muestran los ${limit} más recientes de ${rows.length}.`,
          },
        ]
      : []),
    back,
  ]);
}

export type SalesAnswerRow = {
  product: string;
  brand: string;
  variant: string;
  sold: number;
  received: number;
};

export function salesAnswer(
  rows: readonly SalesAnswerRow[],
  range: DayRange,
  limit = 15,
): Answer {
  const title = `Ventas ${formatRange(range)}`;
  const back = link('Abrir Informes', '/admin/informes');
  const sold = rows
    .filter((r) => r.sold > 0)
    .toSorted((a, b) => b.sold - a.sold);
  const total = sold.reduce((sum, r) => sum + r.sold, 0);
  if (!sold.length)
    return answer(title, [
      { kind: 'text', text: 'No hay ventas en ese periodo.' },
      back,
    ]);
  return answer(title, [
    {
      kind: 'text',
      text: `${units(total)} ${total === 1 ? 'vendida' : 'vendidas'} en ${sold.length} formatos (tienda y web; solo unidades).`,
    },
    {
      kind: 'table',
      columns: ['Perfume', 'Formato', 'Vendidas', 'Recibidas'],
      rows: sold
        .slice(0, limit)
        .map((r) => [
          name(r.product, r.brand),
          r.variant,
          String(r.sold),
          String(r.received),
        ]),
    },
    back,
  ]);
}

export type ReorderAnswerRow = {
  product: string;
  brand: string;
  variant: string;
  kind: string;
  severity: string;
  explanation: string;
  reorder: number | null;
};

export function reorderAnswer(
  rows: readonly ReorderAnswerRow[],
  limit = 20,
): Answer {
  const back = link('Abrir Reposición', '/admin/reposicion');
  if (!rows.length)
    return answer('Reposición', [
      { kind: 'text', text: 'No hay nada que reponer ahora mismo.' },
      back,
    ]);
  return answer('Reposición', [
    {
      kind: 'table',
      columns: ['Perfume', 'Formato', 'Aviso', 'Reponer'],
      rows: rows
        .slice(0, limit)
        .map((r) => [
          name(r.product, r.brand),
          r.variant,
          `${r.severity}: ${r.explanation}`,
          r.reorder === null ? '—' : String(r.reorder),
        ]),
    },
    {
      kind: 'text',
      text: 'Las cantidades son las que calcula el vigilante; los borradores de pedido se crean en Reposición.',
    },
    back,
  ]);
}

export function dailyReportAnswer(
  report: DailyReport,
  can: (permission: Permission) => boolean,
): Answer {
  const tasks = report.tasks.filter((t) => can(DAILY_TASK_PERMISSIONS[t.key]));
  const blocks: ReplyBlock[] = [];
  if (tasks.length)
    blocks.push({
      kind: 'table',
      columns: ['Pendiente', 'Cuántos'],
      rows: tasks.map((t) => [t.label, String(t.count)]),
    });
  else blocks.push({ kind: 'text', text: 'Nada pendiente.' });
  const u = report.activity.units;
  blocks.push({
    kind: 'text',
    text: report.activity.movements
      ? `Actividad: ${u.received} recibidas, ${u.sold} vendidas, ${u.returned} devueltas y ${u.lost} perdidas.`
      : 'Sin movimientos de stock ese día.',
  });
  blocks.push(link('Abrir el informe', `/admin/asistente?dia=${report.day}`));
  return answer(`Informe del ${formatDay(report.day)}`, blocks);
}

export type OrderAnswerInput = {
  id: string;
  number: number;
  status: OrderStatus;
  createdAt: string;
  units: number;
};

export function orderAnswer(order: OrderAnswerInput): Answer {
  return answer(`Pedido ${order.number}`, [
    {
      kind: 'text',
      text: `${ORDER_STATUS_LABELS[order.status]} · ${units(order.units)} · hecho el ${DATE_TIME.format(new Date(order.createdAt))}.`,
    },
    link('Abrir el pedido', `/admin/pedidos/${order.id}`),
  ]);
}

export function pendingOrdersAnswer(
  orders: readonly OrderAnswerInput[],
  limit = 20,
): Answer {
  const back = link('Abrir Pedidos web', '/admin/pedidos');
  if (!orders.length)
    return answer('Pedidos pendientes', [
      { kind: 'text', text: 'No hay pedidos pendientes de preparar o enviar.' },
      back,
    ]);
  return answer('Pedidos pendientes', [
    {
      kind: 'table',
      columns: ['Pedido', 'Estado', 'Fecha', 'Unidades'],
      rows: orders
        .slice(0, limit)
        .map((o) => [
          String(o.number),
          ORDER_STATUS_LABELS[o.status],
          DATE_TIME.format(new Date(o.createdAt)),
          String(o.units),
        ]),
    },
    back,
  ]);
}

export type CatalogPendingCounts = {
  drafts: number;
  missingPrice: number;
  missingImage: number;
  missingTranslations: number;
};

export function catalogPendingAnswer(counts: CatalogPendingCounts): Answer {
  const rows: string[][] = [];
  if (counts.missingPrice)
    rows.push(['Sin PVP completo', String(counts.missingPrice)]);
  if (counts.missingImage) rows.push(['Sin foto', String(counts.missingImage)]);
  if (counts.missingTranslations)
    rows.push(['Con textos pendientes', String(counts.missingTranslations)]);
  if (counts.drafts) rows.push(['Borradores', String(counts.drafts)]);
  const back = link('Abrir Catálogo', '/admin/catalogo');
  return answer(
    'Pendientes del catálogo',
    rows.length
      ? [{ kind: 'table', columns: ['Pendiente', 'Perfumes'], rows }, back]
      : [{ kind: 'text', text: 'No hay nada pendiente en el catálogo.' }, back],
  );
}

export function helpAnswer(hits: readonly HelpHit[]): Answer {
  const [first, ...rest] = hits;
  if (!first)
    return answer('Ayuda del panel', [
      {
        kind: 'text',
        text: 'No encuentro eso en la guía del panel. Prueba con otras palabras, por ejemplo «cómo se hace una devolución».',
      },
    ]);
  const blocks: ReplyBlock[] = [{ kind: 'text', text: first.excerpt }];
  if (first.href) blocks.push(link(`Abrir ${first.title}`, first.href));
  for (const hit of rest)
    blocks.push({ kind: 'text', text: `Relacionado: ${hit.title}.` });
  return answer(first.title, blocks);
}

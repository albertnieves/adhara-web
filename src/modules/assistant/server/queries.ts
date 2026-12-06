import 'server-only';
import type { Permission } from '@/modules/auth';
import { isAllowed } from '@/modules/auth';
import type { StaffContext } from '@/modules/auth/server';
import { listAdminProducts } from '@/modules/catalog/server/admin';
import type { MovementType } from '@/modules/inventory';
import {
  MOVEMENT_LABELS,
  SEVERITY_LABELS,
  describeFinding,
} from '@/modules/inventory';
import type { StockRow } from '@/modules/inventory/server';
import {
  getDefaultLocation,
  getStockWatch,
  listMovements,
  listStock,
} from '@/modules/inventory/server';
import type { OrderStatus } from '@/modules/orders';
import { dayRangePeriod, madridDay } from '@/modules/reports';
import { getInventoryPeriod } from '@/modules/reports/server';
import type {
  AssistantReply,
  Hints,
  ParsedCommand,
  ProductRef,
} from '../domain/commands';
import {
  catalogPendingAnswer,
  dailyReportAnswer,
  helpAnswer,
  movementsAnswer,
  orderAnswer,
  pendingOrdersAnswer,
  reorderAnswer,
  salesAnswer,
  stockAnswer,
} from '../domain/answers';
import type { OrderAnswerInput } from '../domain/answers';
import { refClarification } from '../domain/clarify';
import { resolveRef } from '../domain/directory';
import { searchHelp } from '../domain/help';
import { normalize } from '../domain/text';
import { collectDailyReport } from './daily-report';
import { loadDirectory } from './directory';

/*
 * Consultas del ayudante: leen con la sesión de quien pregunta (RLS y
 * permisos de su rol) y responden con plantillas. Nunca escriben. Sin
 * costes, márgenes ni datos de clientes.
 */

export type QueryCommand = Extract<
  ParsedCommand,
  {
    kind:
      | 'stock_query'
      | 'movements_query'
      | 'sales_query'
      | 'reorder_query'
      | 'daily_report'
      | 'order_query'
      | 'orders_pending'
      | 'catalog_pending'
      | 'help';
  }
>;

type Supabase = StaffContext['supabase'];

const QUERY_PERMISSIONS: Record<
  QueryCommand['kind'],
  { permission: Permission; what: string } | null
> = {
  stock_query: { permission: 'inventory.view', what: 'el stock' },
  movements_query: { permission: 'inventory.view', what: 'los movimientos' },
  reorder_query: { permission: 'inventory.view', what: 'la reposición' },
  daily_report: { permission: 'inventory.view', what: 'el informe del día' },
  sales_query: { permission: 'reports.view', what: 'las ventas' },
  order_query: { permission: 'orders.view', what: 'los pedidos' },
  orders_pending: { permission: 'orders.view', what: 'los pedidos' },
  catalog_pending: {
    permission: 'catalog.edit',
    what: 'los pendientes del catálogo',
  },
  help: null,
};

/** Pedidos que piden trabajo: cobrados, en preparación, a recoger o con aviso. */
const PENDING_ORDER_STATUSES: OrderStatus[] = [
  'paid',
  'processing',
  'needs_attention',
  'ready_for_pickup',
];
const ORDER_COLUMNS = 'id, number, status, created_at, order_lines(quantity)';
const MOVEMENTS_READ = 200;

function plain(title: string, text: string): AssistantReply {
  return { kind: 'answer', title, blocks: [{ kind: 'text', text }] };
}

async function locationId(supabase: Supabase): Promise<string | null> {
  return (await getDefaultLocation(supabase))?.id ?? null;
}

const NO_LOCATION = plain(
  'Sin tienda',
  'No hay ninguna ubicación activa: actívala en Inventario.',
);

type Scope =
  | { kind: 'variant'; id: string; label: string }
  | { kind: 'product'; id: string; label: string };

/**
 * Un nombre de perfume en una consulta: sin formato indicado vale el
 * perfume entero (todos sus formatos); con formato, ese formato.
 */
async function scopeOf(
  supabase: Supabase,
  ref: ProductRef,
  hints: Hints,
): Promise<Scope | { kind: 'reply'; reply: AssistantReply }> {
  const resolution = resolveRef(ref, await loadDirectory(supabase), hints.pins);
  if (resolution.kind === 'ok')
    return ref.sizeMl === null
      ? {
          kind: 'product',
          id: resolution.product.productId,
          label: resolution.product.name,
        }
      : {
          kind: 'variant',
          id: resolution.variant.variantId,
          label: resolution.variant.label,
        };
  if (resolution.kind === 'choose_variant' && ref.sizeMl === null)
    return {
      kind: 'product',
      id: resolution.product.productId,
      label: resolution.product.name,
    };
  return { kind: 'reply', reply: refClarification(ref, resolution, hints) };
}

function inScope(scope: Scope, row: { variantId: string; productId: string }) {
  return scope.kind === 'variant'
    ? row.variantId === scope.id
    : row.productId === scope.id;
}

function isLow(row: StockRow): boolean {
  const available = row.onHand - row.reserved;
  return (
    available <= 0 ||
    (row.reorderPoint !== null && available <= row.reorderPoint)
  );
}

async function stockQuery(
  supabase: Supabase,
  command: Extract<QueryCommand, { kind: 'stock_query' }>,
  hints: Hints,
): Promise<AssistantReply> {
  const location = await locationId(supabase);
  if (!location) return NO_LOCATION;
  let rows = (await listStock(supabase, location)).filter((r) => r.active);
  let title = command.onlyLow ? 'Agotados o en el aviso' : 'Stock';

  if (command.ref) {
    const scope = await scopeOf(supabase, command.ref, hints);
    if (scope.kind === 'reply') {
      // «stock de lattafa»: si no es un perfume, quizá es una casa.
      const brand = normalize(command.ref.text);
      const byBrand = rows.filter((r) => normalize(r.brandName) === brand);
      if (scope.reply.kind !== 'not_understood' || !byBrand.length)
        return scope.reply;
      rows = byBrand;
      title = `Stock de ${byBrand[0]?.brandName ?? command.ref.text}`;
    } else {
      rows = rows.filter((r) => inScope(scope, r));
      title = `Stock de ${scope.label}`;
    }
  }
  if (command.brand) {
    const brand = normalize(command.brand);
    rows = rows.filter((r) => normalize(r.brandName).includes(brand));
    title = `${title} · ${command.brand}`;
  }
  if (command.onlyLow) rows = rows.filter(isLow);

  return stockAnswer(
    rows.map((r) => ({
      product: r.productName,
      brand: r.brandName,
      variant: r.variantLabel,
      onHand: r.onHand,
      reserved: r.reserved,
      reorderPoint: r.reorderPoint,
    })),
    { title },
  );
}

async function movementsQuery(
  supabase: Supabase,
  command: Extract<QueryCommand, { kind: 'movements_query' }>,
  hints: Hints,
): Promise<AssistantReply> {
  const period = command.range
    ? dayRangePeriod(command.range.from, command.range.to)
    : null;
  if (command.range && !period)
    return plain('Movimientos', 'Ese periodo no es válido.');
  let scope: Scope | null = null;
  if (command.ref) {
    const found = await scopeOf(supabase, command.ref, hints);
    if (found.kind === 'reply') return found.reply;
    scope = found;
  }
  const rows = await listMovements(supabase, {
    limit: MOVEMENTS_READ,
    type: command.movementType ?? undefined,
    from: period?.from,
    to: period?.to,
    variantId: scope?.kind === 'variant' ? scope.id : undefined,
    productId: scope?.kind === 'product' ? scope.id : undefined,
  });
  return movementsAnswer(
    rows.map((m) => ({
      createdAt: m.createdAt,
      type: MOVEMENT_LABELS[m.type as MovementType] ?? m.type,
      product: m.productName,
      brand: m.brandName,
      variant: m.variantLabel,
      delta: m.deltaOnHand,
      after: m.onHandAfter,
      reason: m.reason,
    })),
    { title: scope ? `Movimientos de ${scope.label}` : 'Movimientos' },
  );
}

async function salesQuery(
  supabase: Supabase,
  command: Extract<QueryCommand, { kind: 'sales_query' }>,
): Promise<AssistantReply> {
  const period = dayRangePeriod(command.range.from, command.range.to);
  if (!period) return plain('Ventas', 'Ese periodo no es válido.');
  const location = await locationId(supabase);
  if (!location) return NO_LOCATION;
  const rows = await getInventoryPeriod(supabase, location, period);
  return salesAnswer(
    rows.map((r) => ({
      product: r.productName,
      brand: r.brandName,
      variant: r.variantLabel,
      sold: r.soldUnits,
      received: r.receivedUnits,
    })),
    command.range,
  );
}

async function reorderQuery(
  supabase: Supabase,
  now: Date,
): Promise<AssistantReply> {
  const location = await locationId(supabase);
  if (!location) return NO_LOCATION;
  const watch = await getStockWatch(supabase, location, now);
  return reorderAnswer(
    watch.findings.map((f) => {
      const v = watch.directory.get(f.variantId);
      return {
        product: v?.productName ?? '—',
        brand: v?.brandName ?? '—',
        variant: v?.variantLabel ?? '—',
        kind: f.kind,
        severity: SEVERITY_LABELS[f.severity],
        explanation: describeFinding(f),
        reorder: f.proposal?.kind === 'reorder' ? f.proposal.quantity : null,
      };
    }),
  );
}

type OrderRead = {
  id: string;
  number: number;
  status: string;
  created_at: string;
  order_lines: { quantity: number }[];
};

function orderInput(row: OrderRead): OrderAnswerInput {
  return {
    id: row.id,
    number: row.number,
    status: row.status as OrderStatus,
    createdAt: row.created_at,
    units: row.order_lines.reduce((sum, line) => sum + line.quantity, 0),
  };
}

async function orderQuery(
  supabase: Supabase,
  number: string,
): Promise<AssistantReply> {
  const value = Number(number);
  if (!Number.isSafeInteger(value) || value < 1)
    return plain('Pedido', `«${number}» no es un número de pedido.`);
  // Solo lo que enseña la respuesta: nada del contacto ni de los pagos.
  const { data, error } = await supabase
    .from('orders')
    .select(ORDER_COLUMNS)
    .eq('number', value)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return plain('Pedido', `No encuentro el pedido ${value}.`);
  return orderAnswer(orderInput(data));
}

async function pendingOrders(supabase: Supabase): Promise<AssistantReply> {
  const { data, error } = await supabase
    .from('orders')
    .select(ORDER_COLUMNS)
    .in('status', PENDING_ORDER_STATUSES)
    .order('created_at', { ascending: true })
    .limit(100);
  if (error) throw new Error(error.message);
  return pendingOrdersAnswer((data ?? []).map(orderInput));
}

async function catalogPending(supabase: Supabase): Promise<AssistantReply> {
  const products = (await listAdminProducts(supabase, false)).filter(
    (p) => p.status !== 'archived',
  );
  const count = (test: (p: (typeof products)[number]) => boolean) =>
    products.filter(test).length;
  return catalogPendingAnswer({
    drafts: count((p) => p.status === 'draft'),
    missingPrice: count(
      (p) =>
        p.variants.filter((v) => v.active).length === 0 ||
        p.variants.some((v) => v.active && v.priceCents === null),
    ),
    missingImage: count((p) => !p.heroUrl),
    missingTranslations: count((p) => p.missingTranslations.length > 0),
  });
}

export async function runQuery(
  staff: StaffContext,
  command: QueryCommand,
  hints: Hints,
  now: Date,
): Promise<AssistantReply> {
  const can = (permission: Permission) =>
    isAllowed({ role: staff.role, aal: 'aal2' }, permission);
  const needed = QUERY_PERMISSIONS[command.kind];
  if (needed && !can(needed.permission))
    return plain('Sin permiso', `No tienes permiso para ver ${needed.what}.`);

  const { supabase } = staff;
  switch (command.kind) {
    case 'stock_query':
      return stockQuery(supabase, command, hints);
    case 'movements_query':
      return movementsQuery(supabase, command, hints);
    case 'sales_query':
      return salesQuery(supabase, command);
    case 'reorder_query':
      return reorderQuery(supabase, now);
    case 'daily_report': {
      const today = madridDay(now);
      const day = command.day ?? today;
      if (day > today)
        return plain('Informe del día', 'Ese día todavía no ha llegado.');
      const collected = await collectDailyReport(supabase, day, now);
      if (!collected) return NO_LOCATION;
      return dailyReportAnswer(collected.report, can);
    }
    case 'order_query':
      return orderQuery(supabase, command.number);
    case 'orders_pending':
      return pendingOrders(supabase);
    case 'catalog_pending':
      return catalogPending(supabase);
    case 'help':
      return helpAnswer(searchHelp(command.question));
  }
}

import 'server-only';
import { revalidatePath } from 'next/cache';
import { describeDbError } from '@/modules/admin';
import { isAllowed } from '@/modules/auth';
import type { StaffContext } from '@/modules/auth/server';
import { SCENT_FAMILY_NAMES, SEASON_NAMES } from '@/modules/catalog';
import { getVariantCosts } from '@/modules/catalog/server/admin';
import type { PriceIssueCode, PricePeriod } from '@/modules/pricing';
import { MAX_BULK_ROWS, PRICE_ISSUE_LABELS } from '@/modules/pricing';
import type {
  ActionPlan,
  AssistantReply,
  GroupSelector,
  Hints,
  ParsedCommand,
  PriceRow,
} from '../domain/commands';
import { refClarification } from '../domain/clarify';
import type { Directory, GroupItem } from '../domain/directory';
import { resolveGroup, variantLabel } from '../domain/directory';
import type { SaleItem, SalePlan } from '../domain/sale-plan';
import { planEndSale, planSale } from '../domain/sale-plan';

/*
 * Rebajas y fin de rebaja desde el ayudante. previewSale calcula el plan y
 * deja cada cambio revisado en SQL (admin_review_price, con caducidad y
 * versión esperada); executePrices aplica esas revisiones exactas. Los
 * costes solo se leen con pricing.view_cost y nunca salen en la respuesta.
 */

export type SaleCommand = Extract<ParsedCommand, { kind: 'sale' | 'end_sale' }>;
type PricesPlan = Extract<ActionPlan, { kind: 'prices' }>;
type Supabase = StaffContext['supabase'];

const HISTORY_BATCH = 10;

function error(message: string): AssistantReply {
  return { kind: 'error', message };
}

function percent(bp: number): string {
  return `${(bp / 100).toLocaleString('es-ES')} %`;
}

function groupText(group: GroupSelector, items: readonly GroupItem[]): string {
  switch (group.kind) {
    case 'all':
      return 'de todo el catálogo';
    case 'season':
      return `de ${SEASON_NAMES[group.season].toLowerCase()}`;
    case 'family':
      return `de la familia ${SCENT_FAMILY_NAMES[group.family].toLowerCase()}`;
    case 'brand':
      return `de ${items[0]?.product.brandName ?? group.text}`;
    case 'products': {
      const names = [...new Set(items.map((i) => i.product.name))];
      return names.length <= 3
        ? `de ${names.join(', ')}`
        : `de ${names.length} perfumes`;
    }
  }
}

function formats(n: number): string {
  return `${n} ${n === 1 ? 'formato' : 'formatos'}`;
}

async function priceHistory(
  supabase: Supabase,
  variantIds: readonly string[],
): Promise<Map<string, PricePeriod[]>> {
  const history = new Map<string, PricePeriod[]>();
  for (let i = 0; i < variantIds.length; i += HISTORY_BATCH) {
    await Promise.all(
      variantIds.slice(i, i + HISTORY_BATCH).map(async (id) => {
        const { data, error: rpcError } = await supabase.rpc(
          'admin_variant_price_history',
          { p_variant_id: id },
        );
        if (rpcError) throw new Error(rpcError.message);
        history.set(
          id,
          data
            .filter((row) => row.price_cents !== null)
            .map((row) => ({
              retailGrossCents: row.price_cents,
              from: new Date(row.valid_from),
              to: row.valid_to ? new Date(row.valid_to) : null,
            })),
        );
      }),
    );
  }
  return history;
}

export async function previewSale(
  staff: StaffContext,
  command: SaleCommand,
  hints: Hints,
  directory: Directory,
  now = new Date(),
): Promise<AssistantReply> {
  const can = (p: Parameters<typeof isAllowed>[1]) =>
    isAllowed({ role: staff.role, aal: 'aal2' }, p);
  if (!can('pricing.edit_retail'))
    return error('No tienes permiso para cambiar precios.');

  const group = resolveGroup(
    command.group,
    directory,
    command.includeDrafts,
    hints.pins,
  );
  if (group.kind === 'unresolved')
    return refClarification(group.ref, group.resolution, hints);
  if (group.kind === 'unknown_brand')
    return {
      kind: 'not_understood',
      message: group.closest.length
        ? `No encuentro esa casa. ¿Querías decir ${group.closest.join(', ')}?`
        : 'No encuentro esa casa en el catálogo.',
      suggestions: [],
    };
  const items = group.variants;
  if (!items.length)
    return error(
      command.includeDrafts
        ? 'No hay formatos activos que cumplan eso.'
        : 'No hay formatos publicados que cumplan eso. Si son borradores, añade «incluidos borradores».',
    );
  if (items.length > MAX_BULK_ROWS)
    return error(
      `Son ${items.length} formatos; el máximo por cambio es ${MAX_BULK_ROWS}. Acota por casa o temporada.`,
    );

  const { supabase } = staff;
  const saleItems: SaleItem[] = items.map((i) => ({
    label: variantLabel(i.product, i.variant),
    variant: i.variant,
  }));
  const byId = new Map(items.map((i) => [i.variant.variantId, i]));
  // «Por debajo del coste» ya revela el coste: solo con pricing.view_cost.
  const costs = new Map<string, number | null>();
  if (can('pricing.view_cost'))
    for (const [id, cost] of await getVariantCosts(supabase, [...byId.keys()]))
      costs.set(id, cost.costNetCents);

  let plan: SalePlan;
  if (command.kind === 'sale') {
    const candidates = items
      .filter(
        (i) =>
          i.variant.compareAtCents === null && i.variant.retailCents !== null,
      )
      .map((i) => i.variant.variantId);
    plan = planSale(
      saleItems,
      command.percentBp,
      command.ending,
      await priceHistory(supabase, candidates),
      costs,
      now,
    );
  } else plan = planEndSale(saleItems, costs, now);

  // Cada fila queda revisada en SQL con la versión que se ha leído.
  const rows: PriceRow[] = [];
  const excluded = [...plan.excluded];
  const confirm = new Set<PriceIssueCode>();
  for (const row of plan.rows) {
    const item = byId.get(row.variantId);
    if (!item) continue;
    const { data, error: rpcError } = await supabase.rpc('admin_review_price', {
      p_variant_id: row.variantId,
      p_expected: item.variant.updatedAt,
      p_price: row.afterCents,
      // La función acepta null (sin tachado); el tipo generado no lo refleja.
      p_compare_at: row.compareAtAfterCents as number,
      p_cost: (costs.get(row.variantId) ?? null) as number,
      p_required: row.confirm,
    });
    if (rpcError) {
      excluded.push({ label: row.label, why: describeDbError(rpcError) });
      continue;
    }
    for (const code of row.confirm) confirm.add(code);
    rows.push({
      variantId: row.variantId,
      label: row.label,
      reviewId: data,
      beforeCents: row.beforeCents,
      afterCents: row.afterCents,
      compareAtBeforeCents: item.variant.compareAtCents,
      compareAtAfterCents: row.compareAtAfterCents,
    });
  }

  const scope = groupText(command.group, items);
  const title =
    command.kind === 'sale'
      ? `Rebaja del ${percent(command.percentBp)} ${scope}`
      : `Quitar la rebaja ${scope}`;
  const notes: string[] = [];
  if (group.missingProfile)
    notes.push(
      `${group.missingProfile} ${group.missingProfile === 1 ? 'perfume sin' : 'perfumes sin'} perfil olfativo no ${group.missingProfile === 1 ? 'entra' : 'entran'}.`,
    );
  if (excluded.length)
    notes.push(
      `${formats(excluded.length)} se ${excluded.length === 1 ? 'queda' : 'quedan'} fuera (ver la lista).`,
    );

  if (!rows.length)
    return {
      kind: 'answer',
      title,
      blocks: [
        {
          kind: 'text',
          text: ['No hay ningún precio que cambiar.', ...notes].join(' '),
        },
        {
          kind: 'table',
          columns: ['Formato', 'Por qué no entra'],
          rows: excluded.slice(0, 30).map((e) => [e.label, e.why]),
        },
      ],
    };

  return {
    kind: 'preview',
    summary: [
      command.kind === 'sale'
        ? `Rebaja del ${percent(command.percentBp)} en ${formats(rows.length)} ${scope}.`
        : `Quitar la rebaja en ${formats(rows.length)} ${scope}.`,
      ...notes,
    ].join(' '),
    plan: {
      kind: 'prices',
      title,
      rows,
      excluded,
      confirm: [...confirm].map((code) => ({
        code,
        label: PRICE_ISSUE_LABELS[code],
      })),
      undoes: null,
    },
  };
}

export async function executePrices(
  staff: StaffContext,
  plan: PricesPlan,
  confirmed: PriceIssueCode[],
): Promise<{ ok: boolean; message: string; failures: string[] }> {
  const failures: string[] = [];
  let applied = 0;
  for (const row of plan.rows) {
    const { error: rpcError } = await staff.supabase.rpc(
      'admin_apply_price_review',
      { p_review_id: row.reviewId, p_confirmed: confirmed },
    );
    if (rpcError) failures.push(`${row.label}: ${describeDbError(rpcError)}`);
    else applied++;
  }
  if (applied) {
    revalidatePath('/', 'layout');
    revalidatePath('/admin', 'layout');
  }
  const total = plan.rows.length;
  return {
    ok: failures.length === 0,
    message:
      failures.length === 0
        ? `Hecho: ${applied} ${applied === 1 ? 'precio cambiado' : 'precios cambiados'}.`
        : `${applied} de ${total} precios cambiados; ${failures.length} no se ${failures.length === 1 ? 'pudo' : 'pudieron'} aplicar.`,
    failures,
  };
}

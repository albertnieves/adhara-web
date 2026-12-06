import type { BasisPoints, Cents } from '@/lib/money';
import type {
  PriceEnding,
  PriceIssue,
  PriceIssueCode,
  PricePeriod,
} from '@/modules/pricing';
import {
  PROVISIONAL_PRICING_POLICY,
  VAT_GENERAL_BP,
  adjustRetailPrice,
  reviewPriceChange,
} from '@/modules/pricing';
import type { DirectoryVariant } from './directory';

/*
 * Rebajas del ayudante con precio tachado: el PVP actual pasa a precio
 * anterior y el nuevo PVP baja el porcentaje pedido. Las mismas reglas que
 * el panel (reviewPriceChange): Ómnibus, coste y cambios grandes. Puro: los
 * costes llegan solo si quien pregunta puede verlos.
 */

export type SaleItem = { label: string; variant: DirectoryVariant };

export type SaleRow = {
  variantId: string;
  label: string;
  beforeCents: Cents;
  afterCents: Cents;
  compareAtAfterCents: Cents | null;
  confirm: PriceIssueCode[];
};

export type SalePlan = {
  rows: SaleRow[];
  excluded: { label: string; why: string }[];
};

/** 3900 → «39,00 €»: siempre con céntimos, como en las etiquetas. */
export function euros(cents: Cents): string {
  return `${(cents / 100).toFixed(2).replace('.', ',')} €`;
}

function blockingReason(issue: PriceIssue): string | null {
  switch (issue.code) {
    case 'omnibus_no_history':
      return 'Sin historial de precios (Ómnibus)';
    case 'omnibus_reference_exceeded':
      return `Su precio más bajo de los últimos 30 días es ${euros(issue.referenceCents)}; no se puede tachar un precio mayor`;
    case 'compare_at_not_higher':
      return 'Con el redondeo, el precio no baja';
    case 'invalid_amount':
      return 'El precio resultante no es válido';
    default:
      return null;
  }
}

function review(
  item: SaleItem,
  proposed: Cents,
  compareAt: Cents | null,
  history: readonly PricePeriod[],
  costs: Map<string, number | null>,
  at: Date,
): { kind: 'ok'; row: SaleRow } | { kind: 'excluded'; why: string } {
  const result = reviewPriceChange({
    currentRetailGrossCents: item.variant.retailCents,
    proposedRetailGrossCents: proposed,
    proposedCompareAtGrossCents: compareAt,
    vatBp: VAT_GENERAL_BP,
    costNetCents: costs.get(item.variant.variantId) ?? null,
    history,
    at,
    policy: PROVISIONAL_PRICING_POLICY,
  });
  for (const issue of result.issues) {
    if (issue.severity !== 'error') continue;
    return {
      kind: 'excluded',
      why: blockingReason(issue) ?? 'No se puede cambiar',
    };
  }
  return {
    kind: 'ok',
    row: {
      variantId: item.variant.variantId,
      label: item.label,
      beforeCents: item.variant.retailCents ?? 0,
      afterCents: proposed,
      compareAtAfterCents: compareAt,
      confirm: result.issues
        .filter((issue) => issue.severity === 'confirm')
        .map((issue) => issue.code),
    },
  };
}

export function planSale(
  items: readonly SaleItem[],
  percentBp: BasisPoints,
  ending: PriceEnding,
  history: Map<string, PricePeriod[]>,
  costs: Map<string, number | null>,
  at: Date,
): SalePlan {
  const plan: SalePlan = { rows: [], excluded: [] };
  for (const item of items) {
    const retail = item.variant.retailCents;
    if (item.variant.compareAtCents !== null) {
      plan.excluded.push({ label: item.label, why: 'Ya está rebajado' });
      continue;
    }
    if (retail === null) {
      plan.excluded.push({ label: item.label, why: 'Sin PVP' });
      continue;
    }
    const proposed = adjustRetailPrice(
      retail,
      { kind: 'percent', bp: -percentBp },
      ending,
    );
    if (proposed === null) {
      plan.excluded.push({
        label: item.label,
        why: 'El precio resultante no es válido',
      });
      continue;
    }
    const result = review(
      item,
      proposed,
      retail,
      history.get(item.variant.variantId) ?? [],
      costs,
      at,
    );
    if (result.kind === 'ok') plan.rows.push(result.row);
    else plan.excluded.push({ label: item.label, why: result.why });
  }
  return plan;
}

export function planEndSale(
  items: readonly SaleItem[],
  costs: Map<string, number | null>,
  at: Date,
): SalePlan {
  const plan: SalePlan = { rows: [], excluded: [] };
  for (const item of items) {
    const compareAt = item.variant.compareAtCents;
    if (compareAt === null || item.variant.retailCents === null) {
      plan.excluded.push({ label: item.label, why: 'No está rebajado' });
      continue;
    }
    // Sin precio tachado no aplica Ómnibus: el historial no hace falta.
    const result = review(item, compareAt, null, [], costs, at);
    if (result.kind === 'ok') plan.rows.push(result.row);
    else plan.excluded.push({ label: item.label, why: result.why });
  }
  return plan;
}

/**
 * Deshacer un cambio de precios: cada formato vuelve a su PVP y tachado
 * anteriores, con las mismas reglas. Si alguien lo cambió después, no se toca.
 */
export function planRevert(
  rows: readonly {
    variantId: string;
    label: string;
    afterCents: number;
    beforeCents: number;
    compareAtBeforeCents: number | null;
    compareAtAfterCents: number | null;
  }[],
  current: Map<string, SaleItem>,
  history: Map<string, PricePeriod[]>,
  costs: Map<string, number | null>,
  at: Date,
): SalePlan {
  const plan: SalePlan = { rows: [], excluded: [] };
  for (const row of rows) {
    const item = current.get(row.variantId);
    if (
      !item ||
      item.variant.retailCents !== row.afterCents ||
      item.variant.compareAtCents !== row.compareAtAfterCents
    ) {
      plan.excluded.push({
        label: item?.label ?? row.label,
        why: 'Cambió después; no se deshace',
      });
      continue;
    }
    const result = review(
      item,
      row.beforeCents,
      row.compareAtBeforeCents,
      history.get(row.variantId) ?? [],
      costs,
      at,
    );
    if (result.kind === 'ok') plan.rows.push(result.row);
    else plan.excluded.push({ label: item.label, why: result.why });
  }
  return plan;
}

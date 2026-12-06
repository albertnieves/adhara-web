import type { ActionPlan, StockLine } from './commands';

/*
 * Deshacer una acción de stock del ayudante: un ajuste manual con la
 * cantidad contraria (nunca se borra un movimiento) y un identificador de
 * petición nuevo. El aviso de reposición vuelve a su valor anterior.
 */

type StockPlan = Extract<
  ActionPlan,
  { kind: 'stock' | 'stocktake' | 'reorder_point' }
>;

const REASON_MAX = 300;

function undoReason(reason: string): string {
  return `Deshacer: ${reason}`.slice(0, REASON_MAX);
}

export function invertStockPlan(
  plan: StockPlan,
  commandId: number,
  onHandNow: Map<string, number>,
): ActionPlan {
  if (plan.kind === 'reorder_point')
    return {
      ...plan,
      before: plan.after,
      after: plan.before,
      undoes: commandId,
    };

  const lines: StockLine[] = [];
  for (const line of plan.lines) {
    // El cambio que hizo la línea; un recuento sin diferencia no se deshace.
    const delta = line.onHandAfter - line.onHandBefore;
    if (delta === 0) continue;
    const before = onHandNow.get(line.variantId) ?? line.onHandAfter;
    lines.push({
      variantId: line.variantId,
      label: line.label,
      quantity: Math.abs(delta),
      onHandBefore: before,
      onHandAfter: before - delta,
      requestId: crypto.randomUUID(),
    });
  }
  return {
    kind: 'stock',
    movement: 'MANUAL_ADJUSTMENT',
    reason: undoReason(plan.reason),
    lines,
    undoes: commandId,
  };
}

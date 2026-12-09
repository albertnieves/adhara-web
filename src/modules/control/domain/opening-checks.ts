import type { CheckKey } from './labels';

/**
 * Comprobaciones de la apertura con datos reales (DECISIONS §203): acompañan
 * a las tareas criterio para que el semáforo no se ponga en verde si los
 * datos dicen otra cosa. `unknown` cuando no se pudo leer: nunca cuenta como
 * hecho.
 */

export type CheckState = 'ok' | 'pending' | 'unknown';

export type CheckResult = {
  key: CheckKey;
  state: CheckState;
  /** Frase con el dato, para enseñar junto a la tarea. */
  detail: string;
};

/** Lo que devuelve admin_control_opening_facts(). */
export type OpeningFacts = {
  publishedVariants: number;
  weightedVariants: number;
  maxWeightG: number | null;
  peninsulaActive: boolean;
  peninsulaServices: number;
  staleUnpaidOrders: number;
};

/** Peso máximo con envío que pide el plan de apertura (S2): 5 kg. */
export const MIN_MAX_WEIGHT_G = 5000;

const UNREAD = 'No se pudo leer';

function kilos(grams: number): string {
  const value = grams / 1000;
  return `${Number.isInteger(value) ? value : value.toFixed(1).replace('.', ',')} kg`;
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** Formatos con peso, peso máximo, envío y pedidos sin pagar. */
export function factChecks(facts: OpeningFacts | null): CheckResult[] {
  if (!facts) {
    return (
      ['weights', 'max_weight', 'shipping_on', 'test_orders'] as const
    ).map((key) => ({ key, state: 'unknown', detail: UNREAD }));
  }
  const shippingOn = facts.peninsulaActive && facts.peninsulaServices > 0;
  return [
    {
      key: 'weights',
      state:
        facts.publishedVariants > 0 &&
        facts.weightedVariants >= facts.publishedVariants
          ? 'ok'
          : 'pending',
      detail: `${facts.weightedVariants} de ${facts.publishedVariants} formatos con peso`,
    },
    {
      key: 'max_weight',
      state:
        facts.maxWeightG !== null && facts.maxWeightG >= MIN_MAX_WEIGHT_G
          ? 'ok'
          : 'pending',
      detail:
        facts.maxWeightG === null
          ? 'Sin peso máximo con envío'
          : facts.maxWeightG >= MIN_MAX_WEIGHT_G
            ? `Peso máximo con envío: ${kilos(facts.maxWeightG)}`
            : `Peso máximo con envío: ${kilos(facts.maxWeightG)} (hacen falta ${kilos(MIN_MAX_WEIGHT_G)})`,
    },
    {
      key: 'shipping_on',
      state: shippingOn ? 'ok' : 'pending',
      detail: shippingOn
        ? `Envío a la península activo (${plural(facts.peninsulaServices, 'servicio', 'servicios')})`
        : 'Envío a la península apagado',
    },
    {
      key: 'test_orders',
      state: facts.staleUnpaidOrders === 0 ? 'ok' : 'pending',
      detail:
        facts.staleUnpaidOrders === 0
          ? 'Ningún pedido sin pagar de más de 24 h'
          : `${plural(facts.staleUnpaidOrders, 'pedido', 'pedidos')} sin pagar de más de 24 h`,
    },
  ];
}

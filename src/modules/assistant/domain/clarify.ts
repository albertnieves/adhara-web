import type { AssistantReply, Hints, ProductRef } from './commands';
import type { RefResolution } from './directory';
import { productLabel } from './directory';
import { normalize } from './text';

/*
 * Preguntas del ayudante cuando un nombre no lleva a un único formato: cada
 * opción reenvía el mismo texto con una pista que fija el perfume o el
 * formato elegido.
 */

function withPin(hints: Hints, ref: ProductRef, id: string): Hints {
  return { ...hints, pins: { ...hints.pins, [normalize(ref.text)]: id } };
}

export function refClarification(
  ref: ProductRef,
  resolution: Exclude<RefResolution, { kind: 'ok' }>,
  hints: Hints,
): AssistantReply {
  switch (resolution.kind) {
    case 'choose_product':
      return {
        kind: 'clarify',
        question: `¿Qué perfume es «${ref.text}»?`,
        options: resolution.options.map((product) => ({
          label: productLabel(product),
          hints: withPin(hints, ref, product.productId),
        })),
      };
    case 'choose_variant':
      return {
        kind: 'clarify',
        question: `¿Qué formato de ${resolution.product.name}?`,
        options: resolution.options.map((variant) => ({
          label: variant.label,
          hints: withPin(hints, ref, variant.variantId),
        })),
      };
    case 'not_found':
      return {
        kind: 'not_understood',
        message: resolution.closest.length
          ? `No encuentro «${ref.text}». ¿Querías decir ${resolution.closest.join(', ')}?`
          : `No encuentro «${ref.text}» en el catálogo.`,
        suggestions: [],
      };
  }
}

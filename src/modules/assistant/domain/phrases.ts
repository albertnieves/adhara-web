import type { Permission } from '@/modules/auth';
import { normalize } from './text';

/*
 * Órdenes de ejemplo: se enseñan en el panel según los permisos de cada
 * persona y sirven de sugerencia cuando el ayudante no entiende una frase.
 * La prueba unitaria comprueba que todas se entienden.
 */

export const EXAMPLES: readonly { text: string; permission: Permission }[] = [
  {
    text: 'Quiero cambiar la foto de un perfume',
    permission: 'media.edit',
  },
  { text: '¿Cómo publico un perfume nuevo?', permission: 'catalog.publish' },
  {
    text: 'Quiero cambiar el precio de un perfume',
    permission: 'pricing.edit_retail',
  },
  { text: '¿Cuánto cuesta Khamrah?', permission: 'catalog.edit' },
  { text: 'Han entrado 50 de Mandarin Sky', permission: 'inventory.receive' },
  { text: 'Retira 2 de Khamrah, rotos', permission: 'inventory.adjust' },
  { text: 'Quita 1 de Asad para tester', permission: 'inventory.adjust' },
  { text: 'De Khamrah hay 8', permission: 'inventory.stocktake' },
  { text: 'Avisa cuando queden 3 de Asad', permission: 'inventory.adjust' },
  {
    text: 'Rebaja un 15 % los perfumes de otoño',
    permission: 'pricing.edit_retail',
  },
  { text: 'Quita la rebaja de otoño', permission: 'pricing.edit_retail' },
  { text: '¿Cuánto queda de Khamrah?', permission: 'inventory.view' },
  { text: '¿Qué está agotado?', permission: 'inventory.view' },
  { text: '¿Qué entró ayer?', permission: 'inventory.view' },
  { text: '¿Qué se vendió más esta semana?', permission: 'reports.view' },
  { text: '¿Qué debería pedir?', permission: 'inventory.view' },
  { text: 'Informe de hoy', permission: 'inventory.view' },
  { text: '¿Cómo va el pedido 1043?', permission: 'orders.view' },
  { text: 'Pedidos pendientes de enviar', permission: 'orders.view' },
  { text: '¿Qué le falta al catálogo?', permission: 'catalog.edit' },
  { text: '¿Cómo se hace una devolución?', permission: 'agent.use' },
  { text: 'Deshaz lo último', permission: 'agent.use' },
];

const STOPWORDS = new Set([
  'a',
  'al',
  'de',
  'del',
  'el',
  'la',
  'las',
  'los',
  'lo',
  'un',
  'una',
  'que',
  'y',
  'en',
  'se',
  'me',
  'mas',
  'para',
  'por',
  'con',
]);

function words(text: string): Set<string> {
  return new Set(
    normalize(text)
      .split(' ')
      .filter((w) => w.length > 1 && !STOPWORDS.has(w) && !/^\d+$/.test(w)),
  );
}

/**
 * Ejemplos que empiezan por lo escrito y, después, los que comparten más
 * palabras con ello. Solo los que la persona puede usar.
 */
export function suggest(
  text: string,
  can: (permission: Permission) => boolean,
  limit = 3,
): string[] {
  const typed = normalize(text);
  const typedWords = words(text);
  const allowed = EXAMPLES.filter((example) => can(example.permission));
  const prefix = typed
    ? allowed.filter((example) =>
        normalize(example.text).replace(/^\W+/, '').startsWith(typed),
      )
    : [];
  const scored = allowed
    .filter((example) => !prefix.includes(example))
    .map((example) => {
      const exampleWords = words(example.text);
      let shared = 0;
      for (const word of typedWords)
        if (
          [...exampleWords].some(
            (w) => w.startsWith(word) || word.startsWith(w),
          )
        )
          shared++;
      return { text: example.text, shared };
    })
    .filter((entry) => entry.shared > 0)
    .sort((a, b) => b.shared - a.shared);
  return [
    ...prefix.map((example) => example.text),
    ...scored.map((s) => s.text),
  ].slice(0, limit);
}

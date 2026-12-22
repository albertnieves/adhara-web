import type { ScentFamily, Season } from '@/modules/catalog';
import { SCENT_FAMILIES, SCENT_FAMILY_NAMES } from '@/modules/catalog';
import type { MovementType } from '@/modules/inventory';
import type { PriceEnding } from '@/modules/pricing';
import type {
  CommandKind,
  GroupSelector,
  Hints,
  ParsedCommand,
  ProductRef,
  RemovalReason,
  StockLineRef,
} from './commands';
import { suggest } from './phrases';
import {
  QUANTITY_MAX,
  normalize,
  parseDayRange,
  parsePercentBp,
  wordsToDigits,
} from './text';

/*
 * Intérprete de órdenes: reglas en orden de prioridad sobre el texto
 * normalizado. La primera intención que encaja gana; dentro de cada una se
 * extraen cantidades, perfumes, grupos y fechas. No consulta datos: los
 * nombres de perfume se resuelven después contra el catálogo real.
 */

const QUANTITY_MESSAGE = 'Cantidad no válida: de 1 a 10.000 unidades.';
const COUNT_MESSAGE = 'Cantidad no válida: de 0 a 10.000 unidades.';

/** Palabras de relleno que nunca forman parte del nombre de un perfume. */
const FILLER = new Set([
  'de',
  'del',
  'el',
  'la',
  'los',
  'las',
  'a',
  'al',
  'en',
  'un',
  'una',
  'que',
  'unidades',
  'unidad',
  'uds',
  'ud',
  'u',
  'botes',
  'bote',
  'frascos',
  'frasco',
  'perfumes',
  'perfume',
  'x',
  'por',
  'favor',
  'porfa',
  'ya',
  'hoy',
  'nos',
  'me',
  'le',
  'les',
  'tambien',
  'formato',
  'formatos',
  'son',
  'es',
  'para',
]);

function tidy(text: string): string {
  const words = text
    .replace(/[,.;:]+/g, ' ')
    .split(' ')
    .filter(Boolean);
  while (words.length && FILLER.has(words[0]!)) words.shift();
  while (words.length && FILLER.has(words.at(-1)!)) words.pop();
  return words.join(' ');
}

function strip(text: string, patterns: readonly RegExp[]): string {
  let out = ` ${text} `;
  // Repetir: dos palabras seguidas comparten el espacio que las separa.
  for (let previous = ''; previous !== out;) {
    previous = out;
    for (const pattern of patterns) out = out.replace(pattern, '  ');
  }
  return out.replace(/\s+/g, ' ').trim();
}

/* Formato y cantidad dentro de un trozo de orden. */

type LineParse =
  | { kind: 'ok'; quantity: number; ref: ProductRef }
  | { kind: 'no_quantity'; ref: ProductRef }
  | { kind: 'no_product' };

function extractSize(text: string): { text: string; sizeMl: number | null } {
  const ml = text.match(/(?:^|\s)(\d{1,4})\s*ml\b/);
  if (ml)
    return {
      text: text.replace(ml[0], ' ').trim(),
      sizeMl: Number(ml[1]),
    };
  // «… de 100» o «el de 100» al final, cuando hay otra cifra antes.
  const tail = text.match(/\s(?:el |la )?de (\d{2,4})$/);
  if (tail && /\d/.test(text.slice(0, tail.index)))
    return {
      text: text.slice(0, tail.index).trim(),
      sizeMl: Number(tail[1]),
    };
  return { text, sizeMl: null };
}

function parseLine(segment: string): LineParse {
  const sized = extractSize(segment);
  const number = sized.text.match(/(?:^|\s)-?(\d+)(?=\s|$)/);
  const rest = number ? sized.text.replace(number[0], ' ') : sized.text;
  const name = tidy(rest.replace(/\s+/g, ' ').trim());
  const ref = { text: name, sizeMl: sized.sizeMl };
  if (!name) return { kind: 'no_product' };
  if (!number) return { kind: 'no_quantity', ref };
  return { kind: 'ok', quantity: Number(number[1]), ref };
}

/** Trozos de una orden con varias líneas; solo si cada trozo trae cantidad. */
function splitLines(text: string): string[] {
  const parts = text
    .split(/,|\sy\s|\n/)
    .map((part) => part.trim())
    .filter((part) => tidy(part));
  const withNumber = parts.filter((part) =>
    /(?:^|\s)-?\d+(?=\s|$)/.test(extractSize(part).text),
  );
  return parts.length > 1 && withNumber.length === parts.length
    ? parts
    : [text];
}

function stockLines(
  text: string,
  min: number,
): { lines: StockLineRef[] } | { invalid: string } {
  const lines: StockLineRef[] = [];
  for (const segment of splitLines(text)) {
    const line = parseLine(segment);
    if (line.kind === 'no_product')
      return { invalid: 'Falta el perfume: por ejemplo «50 de Khamrah».' };
    if (line.kind === 'no_quantity')
      return { invalid: min === 0 ? COUNT_MESSAGE : QUANTITY_MESSAGE };
    if (line.quantity < min || line.quantity > QUANTITY_MAX)
      return { invalid: min === 0 ? COUNT_MESSAGE : QUANTITY_MESSAGE };
    lines.push({ quantity: line.quantity, ref: line.ref });
  }
  return lines.length
    ? { lines }
    : { invalid: 'Falta el perfume: por ejemplo «50 de Khamrah».' };
}

/* Grupos de perfumes para rebajas. */

const SEASON_WORDS: Record<string, Season> = {
  primavera: 'spring',
  verano: 'summer',
  otoño: 'autumn',
  otono: 'autumn',
  invierno: 'winter',
};

const FAMILY_PATTERNS: readonly { family: ScentFamily; pattern: RegExp }[] =
  SCENT_FAMILIES.map((family) => {
    const name = normalize(SCENT_FAMILY_NAMES[family]);
    const pattern = name.endsWith('a')
      ? `${name.slice(0, -1)}[oa]s?`
      : `${name}(?:es|s)?`;
    return { family, pattern: new RegExp(`(?:^|\\s)${pattern}(?=\\s|$)`) };
  });

function groupFrom(text: string): GroupSelector | null {
  const clean = tidy(
    strip(text, [
      /\s(?:los|las) (?:perfumes )?(?:de )?(?=\S)/g,
      /\sfamilia\s/g,
    ]),
  );
  if (!clean) return null;
  const words = clean.split(' ');
  for (const word of words) {
    const season = SEASON_WORDS[word];
    if (season && words.length <= 2) return { kind: 'season', season };
  }
  for (const { family, pattern } of FAMILY_PATTERNS)
    if (pattern.test(` ${clean} `) && words.length <= 2)
      return { kind: 'family', family };
  const all = clean.match(
    /^(?:tod[oa]s?|tod[oa] la tienda|todo el catalogo|todos los perfumes)(?: (.+))?$/,
  );
  if (all) {
    const brand = all[1] ? tidy(all[1]) : '';
    if (!brand || /^(?:la tienda|el catalogo|perfumes?)$/.test(brand))
      return { kind: 'all' };
    return {
      kind: 'brand',
      text: brand.replace(/^(?:la )?(?:casa|marca) /, ''),
    };
  }
  const brand = clean.match(/^(?:la )?(?:casa|marca) (.+)$/);
  if (brand) return { kind: 'brand', text: tidy(brand[1]!) };
  const refs = clean
    .split(/,|\sy\s/)
    .map((part) => extractSize(tidy(part)))
    .filter((part) => part.text)
    .map((part) => ({ text: tidy(part.text), sizeMl: part.sizeMl }));
  return refs.length ? { kind: 'products', refs } : null;
}

const SALE_TRIGGERS = [
  /\s(?:rebaja|rebajame|rebajar|rebajas|rebajad[oa]s?)\s/g,
  /\s(?:descuento|descuenta|descontar|oferta)\s/g,
  /\s(?:baja|bajar) (?:el|los) precios?\s/g,
  /\s(?:pon|ponme|poner|aplica|aplicar|haz|hacer)\s/g,
];
const PERCENT_TEXT = [
  /\s(?:un |el |del |al )?-?\d+(?:[.,]\d{1,2})?\s*(?:%|por cien(?:to)?)\s/g,
  /\sal -?\d+(?:[.,]\d{1,2})?\s/g,
];
const ENDING_95 = /\s(?:(?:acabad|terminad)[oa]s? en|redonde\w* a) ,?95\s/;
const ENDING_00 =
  /\s(?:redonde\w* a euros?|redonde\w* al euro|(?:acabad|terminad)[oa]s? en ,?00|sin centimos)\s/;
const DRAFTS =
  /\s(?:incluid[oa]s? (?:los )?borradores|con (?:los )?borradores|tambien (?:los )?borradores)\s/;

function saleOptions(text: string): {
  rest: string;
  ending: PriceEnding;
  includeDrafts: boolean;
} {
  const padded = ` ${text} `;
  const ending: PriceEnding = ENDING_95.test(padded)
    ? 'ends_95'
    : ENDING_00.test(padded)
      ? 'ends_00'
      : 'exact';
  return {
    rest: strip(text, [ENDING_95, ENDING_00, DRAFTS]),
    ending,
    includeDrafts: DRAFTS.test(padded),
  };
}

const NO_GROUP =
  '¿A qué perfumes? Por ejemplo, «a los de otoño», «a los amaderados» o «a todo Lattafa».';

function parseSale(text: string): ParsedCommand {
  const percentBp = parsePercentBp(text);
  if (percentBp === null)
    return {
      kind: 'invalid',
      message:
        'Falta el porcentaje (del 1 al 90 %): por ejemplo «rebaja un 15 % los de otoño».',
    };
  const { rest, ending, includeDrafts } = saleOptions(text);
  const group = groupFrom(strip(rest, [...PERCENT_TEXT, ...SALE_TRIGGERS]));
  if (!group) return { kind: 'invalid', message: NO_GROUP };
  return { kind: 'sale', percentBp, group, ending, includeDrafts };
}

function parseEndSale(text: string): ParsedCommand {
  const { rest, includeDrafts } = saleOptions(text);
  const cleaned = strip(rest, [
    /\s(?:quita|quitame|quitar|elimina|eliminar|retira|retirar|termina|terminar|acaba|acabar|fin|finaliza|anula|anular)\s/g,
    /\s(?:la|las|el|los) (?:rebajas?|descuentos?|ofertas?)\s/g,
    /\s(?:rebajas?|descuentos?|ofertas?)\s/g,
  ]);
  if (/^(?:tod[oa]s?|tod[oa]s? (?:las|los))$/.test(tidy(cleaned)))
    return { kind: 'end_sale', group: { kind: 'all' }, includeDrafts };
  const group = groupFrom(cleaned);
  if (!group) return { kind: 'invalid', message: NO_GROUP };
  return { kind: 'end_sale', group, includeDrafts };
}

/* Stock. */

const RECEIVE =
  /\s(?:han entrado|ha entrado|entran|entra|han llegado|ha llegado|llegan|llega|hemos recibido|he recibido|recibido|recibidos|recibimos|recibe|recepcion(?: de)?|entrada(?: de)?|anade|añade|añadir|suma|sumar|mete|meter)\s/;
const REMOVE =
  /\s(?:retira|retirar|retirame|quita|quitar|quitame|saca|sacar|resta|restar|da de baja|dar de baja)\s/;
const DAMAGE =
  /\s(?:(?:se )?(?:me |nos )?(?:he|ha|han|hemos) (?:roto|caido|perdido|estropeado|dañado)|(?:he|hemos) tirado|rot[oa]s?|rotura|mermas?|dañad[oa]s?|danad[oa]s?|estropead[oa]s?|caducad[oa]s?|perdid[oa]s?|por rotura|por merma)\s/g;
const TESTER = /\s(?:para |como |de )?testers?\s/g;
const OTHER = /\s(?:por )?(?:otro motivo|regalo|muestras?|ajuste)\s/g;
const NOTE = /\s(?:motivo|porque)\s(.+)$/;

function parseRemove(text: string, hints?: Hints): ParsedCommand {
  const padded = ` ${text} `;
  const note = padded.match(NOTE)?.[1]?.trim() ?? '';
  let reason: RemovalReason | null = null;
  if (new RegExp(DAMAGE.source).test(padded)) reason = 'damage';
  else if (new RegExp(TESTER.source).test(padded)) reason = 'tester';
  else if (new RegExp(OTHER.source).test(padded)) reason = 'other';
  reason = hints?.reason ?? reason;
  const rest = strip(padded.replace(NOTE, ' '), [
    REMOVE,
    DAMAGE,
    TESTER,
    OTHER,
  ]);
  const parsed = stockLines(rest, 1);
  if ('invalid' in parsed) return { kind: 'invalid', message: parsed.invalid };
  return { kind: 'remove', reason, note, lines: parsed.lines };
}

const STOCKTAKE_WORDS = [
  /\s(?:hay|tenemos|cuento|he contado|contad[oa]s?|recuento(?: de)?|quedan realmente|en realidad hay)\s/g,
];

/* Consultas. */

const DATE_WORDS = [
  /\s(?:del?|desde el) \d{1,2}\/\d{1,2}(?:\/\d{2,4})? (?:al|hasta el) \d{1,2}\/\d{1,2}(?:\/\d{2,4})?\s/g,
  /\s(?:el )?\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\s/g,
  /\s(?:anteayer|ayer|hoy)\s/g,
  /\s(?:esta|en la|la) semana(?: pasada)?\s/g,
  /\s(?:los )?ultimos \d+ dias\s/g,
  /\slos \d+ ultimos dias\s/g,
  /\sultim[oa] (?:semana|mes)\s/g,
  /\s(?:el )?mes pasado\s/g,
  /\seste mes\s/g,
  /\s(?:en|de|durante) (?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\s/g,
];

const LOW_STOCK =
  /\s(?:agotad[oa]s?|agotandose|por agotar|a punto de agotarse|bajo minimo|stock bajo|poco stock|quedan pocos|se acaba|se acaban|sin stock)\s/;

function refOrNull(text: string): ProductRef | null {
  const sized = extractSize(tidy(text));
  const name = tidy(sized.text);
  return name ? { text: name, sizeMl: sized.sizeMl } : null;
}

function parseStockQuery(text: string): ParsedCommand {
  const padded = ` ${text} `;
  const onlyLow = LOW_STOCK.test(padded);
  const brand = padded.match(/\s(?:la )?(?:casa|marca) (.+?)\s*$/)?.[1];
  const rest = strip(padded, [
    LOW_STOCK,
    /\s(?:la )?(?:casa|marca) .+$/,
    /\s(?:cuanto|cuantos|cuantas|cuanta|queda|quedan|hay|tenemos|tengo|stock|existencias|inventario|que|esta|estan|algo|hay algo|dime|dame|muestra|muestrame|ensename|ver|mira|consulta|lo|todo)\s/g,
  ]);
  return {
    kind: 'stock_query',
    ref: onlyLow ? null : refOrNull(rest),
    brand: brand ? tidy(brand) : null,
    onlyLow,
  };
}

function movementTypeOf(text: string): MovementType | null {
  if (
    /\s(?:entro|entraron|entradas?|recibid[oa]s?|recepciones|llego|llegaron)\s/.test(
      text,
    )
  )
    return 'PURCHASE_RECEIPT';
  if (/\s(?:mermas?|rot[oa]s?|roturas?)\s/.test(text)) return 'DAMAGE_LOSS';
  if (/\stesters?\s/.test(text)) return 'TESTER_ALLOCATION';
  if (/\sajustes?\s/.test(text)) return 'MANUAL_ADJUSTMENT';
  if (/\sdevoluci(?:on|ones)\s/.test(text)) return 'RETURN';
  return null;
}

function parseMovements(text: string, today: string): ParsedCommand {
  const padded = ` ${text} `;
  const rest = strip(padded, [
    ...DATE_WORDS,
    /\s(?:movimientos?|que|se|entro|entraron|entradas?|recibid[oa]s?|recepciones|llego|llegaron|mermas?|rot[oa]s?|roturas?|testers?|ajustes?|devoluci(?:on|ones)|hubo|hay|ha habido|ultimos|dime|ver)\s/g,
  ]);
  return {
    kind: 'movements_query',
    range: parseDayRange(text, today),
    movementType: movementTypeOf(padded),
    ref: refOrNull(rest),
  };
}

function lastWeek(today: string) {
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 6);
  return { from: date.toISOString().slice(0, 10), to: today };
}

/* Reglas. */

type Rule = {
  kind: CommandKind;
  test: (padded: string) => boolean;
  build: (text: string, today: string, hints?: Hints) => ParsedCommand;
};

const HAS_NUMBER = /\s-?\d+\s/;

/*
 * Preguntas de «cómo se hace»: las responde el manual del panel. Van antes
 * que las órdenes para que «quiero cambiar la foto» o «añade un perfume
 * nuevo» no se lean como movimientos de stock.
 */
const QUESTION_START =
  /^ (?:como (?!(?:va|van|vamos|esta|estan)\s)|donde\s|para que\s|que es\s|que significa\s|que hago\s|que pasa si\s|se puede\s|puedo\s|puedes\s|ayuda\s|explica\s|explicame\s|por que\s|quien\s)/;
const TROUBLE =
  /\s(?:no (?:me deja|puedo|se puede|funciona|aparece|sale|se ve|encuentro|coincide|cuadra|ha llegado|llega|se como|tiene)|he olvidado|me he equivocado|he perdido|error)\s/;
/** Cosas del panel que no son un perfume ni unidades. */
const PANEL_OBJECT =
  /\s(?:fotos?|imagen(?:es)?|textos?|descripcion(?:es)?|traduccion(?:es)?|etiquetas?|codigos?|cupon(?:es)?|promocion(?:es)?|plantillas?|suscriptor(?:es)?|proveedor(?:es)?|transportistas?|emplead[oa]s?|usuarios?|contraseña|horarios?|telefono|direccion|portada|mercancia|manual|costes?|cuentas?|mensajes?|correos?|emails?|sku|ean|clientes?|notas|formato nuevo|nuevo formato|(?:un|otro) (?:formato|tamaño|perfume|producto)|perfumes? nuevos?|nuevos? perfumes?|(?:nueva|otra|una) marca|marca nueva)\s/;
const WITHOUT =
  /\ssin (?:fotos?|imagen(?:es)?|descripcion|textos?|precio|perfil)\s/;
const CHANGE =
  /\s(?:cambi\w*|modific\w*|edit\w*|corrig\w*|correg\w*|actualiz\w*|sub(?:e|ir|o)|pon|poner|ponle)\s/;
const CHANGEABLE =
  /\s(?:precios?|pvp|nombre|marca|datos?|stock|existencias|unidades|orden|alerta|peso)\s/;
const NOT_STOCK =
  /\scuant[oa]s? (?:gano|ganamos|me cuesta|pesa|dinero|tarda)\s/;

function isHowTo(p: string): boolean {
  return (
    QUESTION_START.test(p) ||
    TROUBLE.test(p) ||
    NOT_STOCK.test(p) ||
    (PANEL_OBJECT.test(p) && !WITHOUT.test(p) && !HAS_UNITS.test(p)) ||
    (CHANGE.test(p) && CHANGEABLE.test(p) && !parsePercentBp(p)) ||
    // «Añade stock a 9AM», sin decir cuánto.
    (/\s(?:stock|unidades|existencias)\s/.test(p) &&
      RECEIVE.test(p) &&
      !HAS_NUMBER.test(p)) ||
    // «Baja el precio de 9AM a 30 euros»: es un cambio de precio, no una rebaja.
    (/\s(?:baja|bajar) (?:el|los) precios?\s/.test(p) && !parsePercentBp(p))
  );
}
/** «Han entrado 6 de…» es una orden aunque nombre al proveedor. */
const HAS_UNITS =
  /\s(?:han|ha|hemos|he) (?:entrado|llegado|recibido) (?:\S+ )?\d+\s/;

/** Cómo empieza quien pide algo; se quita y se lee lo que sigue. */
const WANT =
  /^ (?:hola |buenas |oye |por favor )?(?:(?:yo )?(?:quiero|queria|quisiera|necesito|querria)|me gustaria|ayudame a|tengo que (?!pedir|comprar|reponer)|tenemos que (?!pedir|comprar|reponer)|voy a|vamos a|hay que (?!pedir|comprar|reponer)|puedes) /;
const LOOK =
  /^ (?:que me digas|saber|ver|consultar|conocer|mirar|decirme|dime|enseñarme|cuant[oa]s?|que) /;
/** Órdenes que se entienden también detrás de «quiero». */
const ORDERS = new Set<CommandKind>([
  'receive',
  'remove',
  'stocktake',
  'reorder_point',
  'sale',
  'end_sale',
]);

const PRODUCT_QUERY =
  /^ (?:(?:que|cual es el) (?:precio|pvp)|precio|pvp|cuanto (?:cuesta|cuestan|vale|valen)|a cuanto (?:esta|estan|vendemos)|abre|abrir|abreme|busca|buscar|buscame|edita|editar|ficha|la ficha|ver la ficha) /;
const ORDER_NUMBER = /\spedido\s(?:n(?:umero|o|º)?\.?\s)?#?\s?(\d{3,})\s/;

/** «Abrir el manual», «editar la foto de…»: eso no es abrir una ficha. */
const PANEL_OBJECT_NAMED =
  /\s(?:fotos?|imagen(?:es)?|textos?|descripcion|etiquetas?|manual|portada|clientes?|pedidos?|informes?|envios?)\s/;

const RULES: readonly Rule[] = [
  {
    kind: 'undo',
    test: (p) =>
      /\s(?:deshaz|deshacer|deshace|deshazlo|revierte|revertir|anula lo ultimo|anular lo ultimo)\s/.test(
        p,
      ),
    build: () => ({ kind: 'undo' }),
  },
  {
    kind: 'order_query',
    test: (p) => ORDER_NUMBER.test(p),
    build: (text) => ({
      kind: 'order_query',
      number: ` ${text} `.match(ORDER_NUMBER)?.[1] ?? '',
    }),
  },
  {
    kind: 'product_query',
    test: (p) => PRODUCT_QUERY.test(p) && !PANEL_OBJECT_NAMED.test(p),
    build: (text) => ({ kind: 'product_query', question: text }),
  },
  {
    kind: 'orders_pending',
    test: (p) =>
      /\spedidos\s/.test(p) &&
      /\s(?:pendientes?|sin enviar|por enviar|preparar|por preparar|abiertos)\s/.test(
        p,
      ),
    build: () => ({ kind: 'orders_pending' }),
  },
  {
    kind: 'help',
    test: (p) => isHowTo(p),
    build: (text) => ({ kind: 'help', question: text }),
  },
  {
    kind: 'end_sale',
    test: (p) =>
      /\s(?:quita|quitame|quitar|elimina|eliminar|retira|retirar|termina|terminar|acaba|acabar|fin|finaliza|anula|anular)\s/.test(
        p,
      ) && /\s(?:rebajas?|descuentos?|ofertas?)\s/.test(p),
    build: (text) => parseEndSale(text),
  },
  {
    kind: 'sale',
    test: (p) =>
      /\s(?:rebaja|rebajame|rebajar|rebajas|descuento|descuenta|descontar|oferta)\s/.test(
        p,
      ) ||
      /\s(?:baja|bajar) (?:el|los) precios?\s/.test(p) ||
      (/\s(?:pon|ponme|aplica)\s/.test(p) && /%|por cien/.test(p)),
    build: (text) => parseSale(text),
  },
  {
    kind: 'reorder_point',
    test: (p) =>
      /\s(?:aviso|avisa|avisame|avisar|alerta|punto de pedido|minimo de stock|stock minimo)\s/.test(
        p,
      ),
    build: (text) => {
      const padded = ` ${text} `;
      const clear =
        /\s(?:quita|quitar|elimina|eliminar|sin|borra|borrar)\s/.test(padded);
      const rest = strip(padded, [
        /\s(?:avisa|avisame|avisar|aviso|alerta|punto de pedido|minimo de stock|stock minimo|minimo|cuando|queden|quedan|quede|pon|ponme|poner|cambia|cambiar|quita|quitar|elimina|eliminar|sin|borra|borrar|stock|bajo)\s/g,
      ]);
      const line = parseLine(rest);
      if (line.kind === 'no_product')
        return {
          kind: 'invalid',
          message:
            'Falta el perfume: por ejemplo «avisa cuando queden 3 de Asad».',
        };
      if (clear) return { kind: 'reorder_point', ref: line.ref, value: null };
      if (line.kind === 'no_quantity' || line.quantity > 100_000)
        return {
          kind: 'invalid',
          message: 'Falta el número de unidades del aviso (de 0 a 100.000).',
        };
      return { kind: 'reorder_point', ref: line.ref, value: line.quantity };
    },
  },
  {
    kind: 'receive',
    test: (p) => RECEIVE.test(p),
    build: (text) => {
      const parsed = stockLines(strip(text, [RECEIVE]), 1);
      return 'invalid' in parsed
        ? { kind: 'invalid', message: parsed.invalid }
        : { kind: 'receive', lines: parsed.lines };
    },
  },
  {
    kind: 'remove',
    test: (p) =>
      (REMOVE.test(p) && HAS_NUMBER.test(p)) ||
      (HAS_NUMBER.test(p) && new RegExp(DAMAGE.source).test(p)),
    build: (text, _today, hints) => parseRemove(text, hints),
  },
  {
    kind: 'stocktake',
    test: (p) =>
      HAS_NUMBER.test(p) &&
      /\s(?:hay|tenemos|cuento|he contado|contad[oa]s?|recuento|quedan realmente|en realidad hay)\s/.test(
        p,
      ),
    build: (text) => {
      const parsed = stockLines(strip(text, STOCKTAKE_WORDS), 0);
      return 'invalid' in parsed
        ? { kind: 'invalid', message: parsed.invalid }
        : { kind: 'stocktake', lines: parsed.lines };
    },
  },
  {
    kind: 'sales_query',
    test: (p) => /\s(?:vend\w*|ventas?|mas vendid[oa]s?)\s/.test(p),
    build: (text, today) => ({
      kind: 'sales_query',
      range: parseDayRange(text, today) ?? lastWeek(today),
    }),
  },
  {
    kind: 'reorder_query',
    test: (p) =>
      /\s(?:reposicion|reponer|repongo)\s/.test(p) ||
      /\s(?:deberia|debo|tengo que|hay que|toca|que) (?:pedir|comprar)\s/.test(
        p,
      ) ||
      /\sque pido\s/.test(p),
    build: () => ({ kind: 'reorder_query' }),
  },
  {
    kind: 'movements_query',
    test: (p) =>
      /\s(?:movimientos?|entro|entraron|llego|llegaron|recepciones|mermas|roturas|ajustes)\s/.test(
        p,
      ) || /\s(?:que|cuantas?) entradas\s/.test(p),
    build: (text, today) => parseMovements(text, today),
  },
  {
    kind: 'daily_report',
    test: (p) =>
      /\s(?:informe|resumen del dia|resumen de hoy|parte del dia)\s/.test(p),
    build: (text, today) => {
      const range = parseDayRange(text, today);
      return {
        kind: 'daily_report',
        day: range && range.from === range.to ? range.from : null,
      };
    },
  },
  {
    kind: 'catalog_pending',
    test: (p) =>
      /\scatalogo\s/.test(p) ||
      /\ssin (?:fotos?|descripcion|precio|perfil)\s/.test(p),
    build: () => ({ kind: 'catalog_pending' }),
  },
  {
    kind: 'stock_query',
    test: (p) =>
      /\s(?:cuanto|cuantos|cuantas|queda|quedan|stock|existencias|inventario)\s/.test(
        p,
      ) || LOW_STOCK.test(p),
    build: (text) => parseStockQuery(text),
  },
];

/** Lo que pide una frase. `hints.intent` fuerza la intención de una aclaración. */
export function interpret(
  text: string,
  today: string,
  hints?: Hints,
): ParsedCommand {
  const clean = wordsToDigits(normalize(text));
  const padded = ` ${clean} `;
  if (hints?.intent) {
    if (hints.intent === 'stock_query')
      return {
        kind: 'stock_query',
        ref: refOrNull(clean),
        brand: null,
        onlyLow: false,
      };
    const forced = RULES.find((rule) => rule.kind === hints.intent);
    if (forced) return forced.build(clean, today, hints);
  }
  const want = padded.match(WANT)?.[0];
  if (want) {
    const rest = padded.slice(want.length - 1);
    const look = rest.match(LOOK)?.[0];
    const plain = rest.trim();
    const command = plain ? interpret(plain, today, hints) : null;
    if (command && (look || ORDERS.has(command.kind))) return command;
    if (command?.kind === 'product_query') return command;
    // «Quiero deshacer lo último» y «quiero el pedido 1043» siguen valiendo.
    if (command?.kind === 'undo' || command?.kind === 'order_query')
      return command;
    return { kind: 'help', question: plain || clean };
  }
  const rule = RULES.find((candidate) => candidate.test(padded));
  if (rule) return rule.build(clean, today, hints);
  return { kind: 'unknown', suggestions: suggest(text, () => true, 3) };
}

import type { Guide } from '@/modules/manual';
import { GUIDES } from '@/modules/manual';
import { normalize } from './text';

/*
 * Busca en el manual del panel la guía que responde a una pregunta. Sin IA:
 * cada palabra se reduce a su raíz o a un concepto («foto» = «imagen»), las
 * raras pesan más que las corrientes y gana la guía cuyo título o pregunta
 * de ejemplo más se parece.
 */

const STOPWORDS = new Set(
  (
    'a al ante ahi aqui algo alguien ayuda ayudame como con cual cuando da de del desde donde ' +
    'e el ella en entonces era es esa ese eso esta estan estas este esto estos favor gracias ha hace hacen ' +
    'hacer hago han has hasta hay haz he hemos hola la las le les lo los me mi mis mucho muy nada necesito ni no nos o ' +
    'para pero pon poner pongo ponle por porfa porque puede pueden puedes puedo que querria quiero quiere quieres ' +
    'quisiera realiza se sea ser si sin sobre son soy su sus tal tambien te tengo tiene tienes ' +
    'toca tu tus u un una unas uno unos va vale vamos van vez y ya yo explica explicame dime ensename ' +
    'ir saber sabes debo deberia tendria podria gustaria intento intentando quede'
  ).split(' '),
);

/** Palabras que en el panel quieren decir lo mismo. */
const CONCEPTS: Record<string, string> = Object.fromEntries(
  Object.entries({
    foto: 'foto fotos fotografia fotografias imagen imagenes',
    precio: 'precio precios pvp tarifa cuesta cuestan',
    cambiar:
      'cambiar cambia cambio cambie cambiarle cambiarlo cambiarla modificar modifica editar edita edito corregir corrige sustituir sustituye actualizar actualiza reemplazar reemplaza arreglar arreglo rectificar',
    quitar:
      'quitar quita quito quitarle borrar borra borro borrarlo borrarla eliminar elimina elimino suprimir quitarla quitarlo',
    anadir:
      'añadir añade añado agregar agrega crear crea creo alta meter mete meto introducir incorporar',
    nuevo: 'nuevo nueva nuevos nuevas',
    perfume:
      'perfume perfumes producto productos colonia colonias fragancia fragancias articulo articulos',
    texto: 'texto textos descripcion descripciones',
    stock: 'stock existencias inventario unidades unidad',
    formato: 'formato formatos tamaño tamaños mililitros ml',
    web: 'web online internet pagina',
    pedido: 'pedido pedidos encargo encargos',
    devolver:
      'devolver devuelve devuelvo devolucion devoluciones reembolsar reembolso reembolsos retornar',
    enviar:
      'enviar envio envios envia mandar mando manda domicilio envian enviarlo',
    etiqueta: 'etiqueta etiquetas pegatina pegatinas etiquetar',
    imprimir: 'imprimir imprimo imprime sacar saco',
    descuento:
      'descuento descuentos cupon cupones codigo codigos promocional vale',
    rebaja: 'rebaja rebajas rebajar rebajo rebajado oferta ofertas tachado',
    promocion: 'promocion promociones campaña campañas',
    romper: 'roto rota rotos rotas rotura romper rompio caido',
    tester: 'tester testers probador probadores muestra muestras',
    mensaje:
      'mensaje mensajes correo correos email emails mail mails consulta consultas',
    responder: 'responder responde respondo contestar contesto contesta',
    cliente: 'cliente clientes clienta clientas comprador',
    contraseña: 'contraseña contraseñas clave password',
    entrar: 'entrar entro acceder accedo acceso sesion login loguearme',
    movil: 'movil telefono celular smartphone',
    vender: 'vender vendo vende vendido venta ventas vendemos vendidos',
    publicar: 'publicar publico publicado publica publicarlo publicarla',
    llegar: 'llegado llega llego llegar llegan entrado entrada recibido',
    recibir: 'recibir recibo recepcion',
    mercancia: 'mercancia genero caja cajas',
    equipo:
      'empleado empleada empleados trabajador trabajadora usuario usuarios dependienta dependiente persona compañera compañero',
    ganar: 'gano ganar ganancia ganancias margen margenes beneficio beneficios',
    coste: 'coste costes costo costos',
    peso: 'peso pesos pesa pesar gramos',
    nota: 'olfativo olfativa olfativas olfativos salida corazon fondo',
    mal: 'mal mala incorrecta incorrecto equivocada equivocado buena bueno correcta correcto error',
    portada: 'portada inicio home',
    horario: 'horario horarios vacaciones festivo festivos abrimos cerramos',
    traducir: 'traducir traduccion traducciones catalan ingles idioma idiomas',
    transportista:
      'transportista transportistas mensajeria mensajero correos seur mrw gls',
    seguimiento: 'seguimiento tracking localizador',
    paquete: 'paquete paquetes bulto',
    recuento:
      'recuento contar conte contado recontar cuadra coincide descuadre',
    aviso: 'aviso avisar avise alerta alertas minimo',
    masivo: 'todos todas varios varias muchos muchas masivo',
    suscriptor: 'suscriptor suscriptores newsletter boletin club',
    guia: 'manual guia pdf instrucciones',
    ocultar: 'ocultar esconder retirar retiro retira',
    destacar: 'destacar destacado destacados',
  }).flatMap(([concept, words]) => words.split(' ').map((w) => [w, concept])),
);

const SUFFIXES =
  /(?:aciones|acion|amiento|amientos|iendo|ando|aron|ieron|aban|adas|ados|idas|idos|ada|ado|ida|ido|amos|emos|imos|ar|er|ir|an|en|as|es|os|a|e|o|s)$/;

/** Raíz o concepto de una palabra ya normalizada. */
export function stem(word: string): string {
  const known = CONCEPTS[word];
  if (known) return known;
  const bare = word.replace(
    /(ar|er|ir)(?:selo|sela|me|te|se|lo|la|le|los|las|les)$/,
    '$1',
  );
  if (CONCEPTS[bare]) return CONCEPTS[bare];
  if (bare.length <= 4) return bare;
  const root = bare.replace(SUFFIXES, '');
  return root.length >= 3 ? root : bare;
}

/** Giros de varias palabras que cambian de sentido al partirlos. */
const PHRASES: readonly [RegExp, string][] = [
  [/\b(?:lo que|cuanto) (?:me|nos) cuestan?\b/g, ' coste '],
  [/%|\bpor cien(?:to)?\b/g, ' porcentaje '],
  [/\bque (?:sabes|puedes) hacer\b/g, ' ayudante '],
];

/** Palabras con significado de un texto, reducidas a su raíz o concepto. */
export function terms(text: string): string[] {
  return PHRASES.reduce(
    (clean, [pattern, word]) => clean.replace(pattern, word),
    normalize(text),
  )
    .replace(/[-.,/%]/g, ' ')
    .split(' ')
    .filter((w) => w.length > 1 && !STOPWORDS.has(w) && !/^\d+$/.test(w))
    .map(stem);
}

type Indexed = {
  guide: Guide;
  phrases: ReadonlySet<string>[];
  body: ReadonlySet<string>;
};

const INDEX: readonly Indexed[] = GUIDES.map((guide) => ({
  guide,
  phrases: [guide.title, ...guide.asks].map((t) => new Set(terms(t))),
  body: new Set(
    [
      guide.title,
      guide.summary,
      ...guide.asks,
      ...guide.steps,
      ...(guide.problems ?? []).map((p) => p.message),
    ].flatMap(terms),
  ),
}));

const FREQUENCY = new Map<string, number>();
for (const { phrases } of INDEX)
  for (const term of new Set(phrases.flatMap((p) => [...p])))
    FREQUENCY.set(term, (FREQUENCY.get(term) ?? 0) + 1);

/**
 * Palabras corrientes del manual. Las que solo salen con mayúscula son
 * nombres propios (perfumes de los ejemplos) y no cuentan.
 */
const VOCABULARY = new Set(
  GUIDES.flatMap((g) => [g.summary, ...g.asks, ...g.steps])
    .flatMap((text) => text.split(/[\s«».,:;()¿?¡!]+/))
    .filter((word) => /^\p{Ll}/u.test(word))
    .flatMap(terms),
);

/** Palabras del panel: no pueden ser, ellas solas, un nombre de perfume. */
export function isPanelWord(word: string): boolean {
  return STOPWORDS.has(word) || word in CONCEPTS || VOCABULARY.has(stem(word));
}

function weight(term: string): number {
  return Math.log(1 + INDEX.length / (FREQUENCY.get(term) ?? 1));
}

function total(words: Iterable<string>): number {
  let sum = 0;
  for (const term of words) sum += weight(term);
  return sum;
}

/** Parecido entre pregunta y frase: lo común frente a lo que sobra. */
function similarity(
  query: ReadonlySet<string>,
  phrase: ReadonlySet<string>,
): number {
  const shared = total([...query].filter((t) => phrase.has(t)));
  if (!shared) return 0;
  // Lo que falta de la frase de ejemplo pesa menos que lo que sobra de la
  // pregunta: la gente escribe corto.
  const extra = total([...query].filter((t) => !phrase.has(t)));
  const absent = total([...phrase].filter((t) => !query.has(t)));
  return shared / (shared + 0.8 * extra + 0.5 * absent);
}

export type GuideHit = { guide: Guide; score: number };

const ACCEPT = 0.42;
const RELATED = 0.6;

/** Las guías que responden, de más a menos parecida; [] si ninguna. */
export function searchGuides(question: string, limit = 3): GuideHit[] {
  const query = new Set(
    terms(question).filter(
      (t) => FREQUENCY.has(t) || INDEX.some(({ body }) => body.has(t)),
    ),
  );
  if (!query.size) return [];
  const size = total(query);
  const hits = INDEX.map(({ guide, phrases, body }) => ({
    guide,
    score:
      Math.max(...phrases.map((p) => similarity(query, p))) +
      (0.25 * total([...query].filter((t) => body.has(t)))) / size,
  })).sort((a, b) => b.score - a.score);
  const best = hits[0]!.score;
  if (best < ACCEPT) return [];
  return hits.filter((h) => h.score >= best * RELATED).slice(0, limit);
}

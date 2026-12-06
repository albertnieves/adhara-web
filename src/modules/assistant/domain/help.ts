import { HELP_SECTIONS } from './help-index.generated';
import { normalize } from './text';

/*
 * Buscador de la guía del panel (docs/ADMIN_OPERATIONS.md) por términos,
 * con sinónimos y el título valiendo el triple. Devuelve el apartado, un
 * extracto corto y la pantalla donde se hace.
 */

export type HelpHit = {
  id: string;
  title: string;
  excerpt: string;
  href: string | null;
};

/** Apartado de la guía → pantalla del panel. */
export const HELP_ROUTES: Record<string, string> = {
  'entrar-y-recuperar-acceso': '/admin/acceso',
  'editar-la-tienda': '/admin/contenido',
  'catalogo-y-operaciones': '/admin/catalogo',
  'perfil-olfativo-y-catalogo-olfativo': '/admin/catalogo',
  'pedidos-web': '/admin/pedidos',
  'envios-y-transportistas': '/admin/envios',
  mensajes: '/admin/mensajes',
  clientes: '/admin/clientes',
  'suscriptores-a-promociones': '/admin/suscriptores',
  'promociones-automaticas': '/admin/descuentos',
  'codigos-de-descuento': '/admin/descuentos',
  'consola-del-titular-control-del-negocio-y-del-proyecto': '/admin/control',
  'moverse-por-el-panel': '/admin',
  'asistente-e-informe-diario': '/admin/asistente',
  equipo: '/admin/equipo',
};

const SYNONYMS: readonly string[][] = [
  ['devolver', 'devolucion', 'devoluciones', 'reembolso', 'devuelto'],
  ['descuento', 'rebaja', 'promocion', 'codigo', 'cupon'],
  ['envio', 'transportista', 'etiqueta', 'enviar', 'paquete'],
  ['stock', 'inventario', 'existencias', 'unidades'],
  ['entrada', 'recepcion', 'recibir', 'recibido'],
  ['contraseña', 'acceso', 'entrar', 'login'],
  ['cliente', 'clientes', 'comprador'],
  ['mensaje', 'correo', 'email', 'bandeja'],
];

const STOPWORDS = new Set([
  'como',
  'donde',
  'que',
  'para',
  'por',
  'una',
  'uno',
  'unos',
  'unas',
  'los',
  'las',
  'del',
  'con',
  'hace',
  'hago',
  'hacer',
  'puedo',
  'se',
  'el',
  'la',
  'de',
  'en',
  'un',
  'es',
  'y',
  'o',
  'a',
  'al',
  'lo',
  'me',
  'mi',
  'su',
  'ayuda',
  'explica',
  'explicame',
  'significa',
  'quiero',
  'cual',
  'cuando',
]);

/** Raíz corta para comparar plurales y formas verbales parecidas. */
function stem(word: string): string {
  return word.length > 5 ? word.slice(0, 5) : word;
}

function terms(question: string): string[][] {
  const words = normalize(question)
    .split(' ')
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
  return [...new Set(words)].map((word) => {
    const group = SYNONYMS.find((g) => g.some((s) => stem(s) === stem(word)));
    return [...new Set((group ?? [word]).map(stem))];
  });
}

function countIn(text: string, stems: readonly string[]): number {
  let count = 0;
  for (const word of text.split(' '))
    if (stems.some((s) => word.startsWith(s))) count++;
  return count;
}

const INDEX = HELP_SECTIONS.map((section) => ({
  ...section,
  normalizedTitle: normalize(section.title),
  paragraphs: section.text.split('\n').filter((p) => p.trim()),
}));

const EXCERPT_MAX = 600;

function excerpt(paragraphs: readonly string[], groups: string[][]): string {
  const scored = paragraphs.map((text, index) => ({
    text,
    index,
    score: groups.filter((g) => countIn(normalize(text), g) > 0).length,
  }));
  const best = scored
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, 2)
    .sort((a, b) => a.index - b.index)
    .map((p) => p.text);
  const text = (best.length ? best : paragraphs.slice(0, 1)).join('\n');
  if (text.length <= EXCERPT_MAX) return text;
  const cut = text.slice(0, EXCERPT_MAX);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

/** Apartados de la guía que mejor responden a la pregunta. */
export function searchHelp(question: string, limit = 2): HelpHit[] {
  const groups = terms(question);
  if (!groups.length) return [];
  return INDEX.map((section) => {
    const body = normalize(section.text);
    let score = 0;
    for (const group of groups) {
      score += countIn(section.normalizedTitle, group) * 3;
      score += Math.min(countIn(body, group), 5);
    }
    return { section, score };
  })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ section }) => ({
      id: section.id,
      title: section.title,
      excerpt: excerpt(section.paragraphs, groups),
      href: HELP_ROUTES[section.id] ?? null,
    }));
}

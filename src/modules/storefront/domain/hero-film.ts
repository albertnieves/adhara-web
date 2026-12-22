/*
 * Secuencia de la portada (DECISIONS §204): una gota cae del alambique y llena
 * el frasco del perfume protagonista mientras se baja la página. Son
 * fotogramas ya calculados (scripts/film/), uno por posición del scroll; aquí
 * van solo las cuentas, sin navegador.
 */

export type FilmShot = 'landscape' | 'portrait';

/**
 * El perfume protagonista. Para cambiarlo hay que generar otra secuencia con
 * su frasco (scripts/film/README.md) y apuntar aquí a su carpeta. Si el
 * perfume deja de estar publicado, la portada vuelve a la fija (`Hero`).
 */
export const HERO_FILM = {
  slug: 'khamrah',
  /** Carpeta con versión: los fotogramas se guardan un año en el navegador. */
  base: '/media/film/khamrah-v1',
  frames: 112,
  shots: {
    landscape: { width: 1440, height: 810 },
    portrait: { width: 640, height: 1240 },
  },
} as const;

/** Pantallas más altas que anchas: la versión vertical. */
export const PORTRAIT_QUERY = '(max-aspect-ratio: 1/1)';

const LAST = HERO_FILM.frames - 1;
/** Parte final del recorrido en la que el frasco ya está quieto. */
const HOLD = 0.08;

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export function framePath(shot: FilmShot, index: number): string {
  return `${HERO_FILM.base}/${shot}/${String(index).padStart(3, '0')}.webp`;
}

/** Fotograma (con decimales) para un avance de 0 a 1 por la sección. */
export function frameAt(progress: number): number {
  return clamp01(progress / (1 - HOLD)) * LAST;
}

/** Avance en el que se ve un fotograma: lo contrario de `frameAt`. */
export function progressOf(frame: number): number {
  return clamp01(frame / LAST) * (1 - HOLD);
}

/**
 * Orden de descarga: primero uno de cada ocho, luego los de en medio. Con los
 * primeros la secuencia ya se entiende y el resto la va afinando. `step` deja
 * la secuencia en uno de cada `step` (ahorro de datos).
 */
export function loadOrder(count: number = HERO_FILM.frames, step = 1) {
  const order: number[] = [];
  const seen = new Set<number>();
  const add = (index: number) => {
    if (seen.has(index)) return;
    seen.add(index);
    order.push(index);
  };
  for (let gap = 8; gap >= step; gap /= 2) {
    for (let index = 0; index < count; index += gap) add(index);
    // El último es el del frasco terminado: entra en la primera vuelta.
    add(count - 1);
  }
  return order;
}

/** El fotograma disponible más cercano al pedido, o null si no hay ninguno. */
export function nearestFrame(
  target: number,
  available: Iterable<number>,
): number | null {
  let best: number | null = null;
  for (const index of available) {
    if (best === null || Math.abs(index - target) < Math.abs(best - target))
      best = index;
  }
  return best;
}

/** Fotogramas que tarda un texto en aparecer o irse. */
const FADE = 6;

/** Opacidad de un texto que se ve entre dos fotogramas. */
export function cueOpacity(frame: number, from: number, to: number): number {
  const enter = from <= 0 ? 1 : clamp01((frame - from) / FADE);
  const leave = to >= LAST ? 1 : clamp01((to - frame) / FADE);
  return Math.min(enter, leave);
}

/** Entre qué fotogramas se ve cada texto de la portada. */
export const FILM_CUES = {
  title: [0, 24],
  drop: [27, 45],
  // Se va antes de que la arena se aclare: el texto es claro sobre noche.
  notes: [46, 76],
  top: [46, 76],
  heart: [53, 76],
  base: [60, 76],
  product: [86, LAST],
} as const satisfies Record<string, readonly [number, number]>;

export type FilmTone = 'night' | 'dawn';

/** Desde aquí el cielo es claro y la cabecera pasa a tinta. */
export const DAWN_FRAME = 65;

export function filmTone(frame: number): FilmTone {
  return frame >= DAWN_FRAME ? 'dawn' : 'night';
}

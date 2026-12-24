/*
 * Secuencia de la portada (DECISIONS §206 a §208): una gota cae del alambique
 * y llena el frasco del perfume protagonista. Es un vídeo corto y mudo: se
 * reproduce solo y, en ordenador, sigue al scroll (§208). Aquí van los tiempos de lo que se escribe encima, en
 * segundos y sin navegador.
 */

export type FilmShot = 'landscape' | 'portrait';

/**
 * El perfume protagonista. Para cambiarlo hay que generar otro vídeo con su
 * frasco (scripts/film/README.md) y apuntar aquí a su carpeta. Si el perfume
 * deja de estar publicado, la portada vuelve a la fija (`Hero`).
 */
export const HERO_FILM = {
  slug: 'khamrah',
  /** Carpeta con versión: los archivos se guardan un año en el navegador. */
  base: '/media/film/khamrah-v2',
  /** Segundos que dura. */
  duration: 14.5,
  shots: {
    landscape: { width: 1440, height: 810 },
    portrait: { width: 640, height: 1240 },
  },
} as const;

/** Pantallas más altas que anchas: la versión vertical. */
export const PORTRAIT_QUERY = '(max-aspect-ratio: 1/1)';

/**
 * Con ratón y pantalla apaisada, la secuencia avanza con el scroll. La misma
 * consulta alarga la sección en globals.css.
 */
export const SCROLL_QUERY =
  '(min-aspect-ratio: 1001/1000) and (hover: hover) and (pointer: fine)';

/** MP4, que casi todos leen con ayuda del equipo; WebM para los que no pueden. */
export const videoPath = (shot: FilmShot, type: 'mp4' | 'webm') =>
  `${HERO_FILM.base}/${shot}.${type}`;

/** Primera y última imagen, para lo que se ve sin el vídeo. */
export const stillPath = (shot: FilmShot, still: 'start' | 'end') =>
  `${HERO_FILM.base}/${shot}-${still}.webp`;

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Segundos que tarda un texto en aparecer o irse. */
const FADE = 0.6;

/** Opacidad de un texto que se ve entre dos momentos. */
export function cueOpacity(time: number, from: number, to: number): number {
  const enter = from <= 0 ? 1 : clamp01((time - from) / FADE);
  const leave = to >= HERO_FILM.duration ? 1 : clamp01((to - time) / FADE);
  return Math.min(enter, leave);
}

/** Cuándo se ve cada texto de la portada. */
export const FILM_CUES = {
  title: [0, 3.2],
  drop: [3.3, 6],
  // Se va antes de que la arena se aclare: el texto es claro sobre noche.
  notes: [6.1, 10.9],
  top: [6.1, 10.9],
  heart: [6.6, 10.9],
  base: [7.1, 10.9],
  product: [12, HERO_FILM.duration],
} as const satisfies Record<string, readonly [number, number]>;

export type FilmTone = 'night' | 'dawn';

/** Desde aquí el cielo es claro y la cabecera pasa a tinta. */
export const DAWN = 9.1;

export function filmTone(time: number): FilmTone {
  return time >= DAWN ? 'dawn' : 'night';
}

/**
 * Momento en el que se lee entero un texto, para llevar allí la secuencia
 * cuando el teclado entra en él: el primero y el último, en su extremo.
 */
export function cueMoment(from: number, to: number): number {
  if (from <= 0) return 0;
  return to >= HERO_FILM.duration ? to : (from + to) / 2;
}

/** Hasta aquí va sola: la gota ya está formada y espera al scroll. */
export const HANG = 2.4;

/** Parte del recorrido en la que ya está todo; el resto deja verlo quieto. */
const SETTLED = 0.88;

/** Momento de la secuencia que toca en un punto del recorrido (0 a 1). */
export function scrollMoment(progress: number): number {
  const done = clamp01(progress / SETTLED);
  return HANG + (HERO_FILM.duration - HANG) * done;
}

/** Punto del recorrido en el que se ve un momento. */
export function momentScroll(time: number): number {
  return SETTLED * clamp01((time - HANG) / (HERO_FILM.duration - HANG));
}

/** Velocidades del vídeo: pocas, porque cambiarla a cada paso da tirones. */
const RATES = [0.5, 1, 1.5, 2, 3, 4, 6] as const;

/** Velocidad para alcanzar al scroll: más cuanto más lejos, y llega frenando. */
export function chaseRate(gap: number): number {
  return RATES.findLast((rate) => gap / 0.4 >= rate) ?? RATES[0];
}

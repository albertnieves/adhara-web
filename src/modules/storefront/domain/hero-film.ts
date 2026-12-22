/*
 * Secuencia de la portada (DECISIONS §204 y §205): una gota cae del alambique
 * y llena el frasco del perfume protagonista. Es un vídeo corto y mudo que se
 * reproduce solo; aquí van los tiempos de lo que se escribe encima, en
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

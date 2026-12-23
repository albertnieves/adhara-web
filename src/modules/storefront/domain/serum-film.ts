/*
 * Vídeo de entrada de la cosmética (DECISIONS §210): una gota de sérum cuelga
 * del cuentagotas, se suelta y cae sobre la piel. Se calcula con los guiones de
 * scripts/serum-film; el cuentagotas es genérico, sin marca.
 */

/** Carpeta con versión: los archivos se guardan un año en el navegador. */
const BASE = '/media/film/serum-v1';

/** `wide` para pantallas anchas; `tall`, el mismo vídeo recortado a la gota. */
export type SerumShot = 'wide' | 'tall';

export const SERUM_SHOTS = {
  wide: { width: 1440, height: 810 },
  tall: { width: 648, height: 810 },
} as const satisfies Record<SerumShot, { width: number; height: number }>;

/** Desde aquí la entrada es ancha: el mismo corte `lg` de Tailwind. */
export const WIDE_QUERY = '(min-width: 64rem)';

export const serumVideo = (shot: SerumShot, type: 'mp4' | 'webm') =>
  `${BASE}/${shot}.${type}`;

/** Imágenes quietas: el cuentagotas (`start`) y la gota sobre la piel (`end`). */
export const serumStill = (shot: SerumShot, still: 'start' | 'end') =>
  `${BASE}/${shot}-${still}.webp`;

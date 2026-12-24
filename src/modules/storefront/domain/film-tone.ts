import type { FilmTone } from './hero-film';

/*
 * Lo que la secuencia de la portada le dice a la cabecera: si pasa por delante
 * del cielo de noche o del amanecer, o si ya se ha dejado atrás (null).
 */
let current: FilmTone | null = null;
const listeners = new Set<() => void>();

export function setFilmTone(tone: FilmTone | null) {
  if (tone === current) return;
  current = tone;
  for (const listener of listeners) listener();
}

export const getFilmTone = () => current;

export function subscribeFilmTone(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

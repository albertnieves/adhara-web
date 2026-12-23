import {
  cueOpacity,
  filmTone,
  videoPath,
  type FilmShot,
  type FilmTone,
} from '../domain/hero-film';
import { setFilmTone } from '../domain/film-tone';

/** Alto de la cabecera (h-18). */
const HEADER = 72;

/** La portada ya ha quedado por encima de lo que se ve. */
export const isPast = (section: HTMLElement) =>
  section.getBoundingClientRect().bottom <= HEADER;

/** Pide el vídeo, si no se ha pedido ya, en el formato que lee el navegador. */
export function loadFilm(video: HTMLVideoElement, shot: FilmShot): void {
  if (video.src) return;
  const mp4 = video.canPlayType('video/mp4; codecs="avc1.640028"') !== '';
  video.src = videoPath(shot, mp4 ? 'mp4' : 'webm');
}

/** Coloca los textos, el botón y la cabecera en un momento de la secuencia. */
export function filmStage(section: HTMLElement) {
  const control = section.querySelector<HTMLElement>('.film-control');
  const stage = section.querySelector<HTMLElement>('.film-stage');
  const cues = [...section.querySelectorAll<HTMLElement>('[data-cue-in]')].map(
    (el) => ({
      el,
      from: Number(el.dataset.cueIn),
      to: Number(el.dataset.cueOut),
    }),
  );
  return (time: number, tone: FilmTone = filmTone(time)): void => {
    for (const { el, from, to } of cues) {
      const opacity = cueOpacity(time, from, to);
      el.style.setProperty('--cue', opacity.toFixed(3));
      el.dataset.shown = opacity > 0.5 ? 'yes' : 'no';
    }
    // El botón, en claro sobre la noche y en tinta sobre el amanecer.
    if (tone === 'dawn') control?.setAttribute('data-tone', 'light');
    else control?.removeAttribute('data-tone');
    // Al irse la portada, la cabecera recupera su fondo antes de que los textos
    // le pasen por debajo.
    const top = stage?.getBoundingClientRect().top ?? 0;
    setFilmTone(top < -HEADER ? null : tone);
  };
}

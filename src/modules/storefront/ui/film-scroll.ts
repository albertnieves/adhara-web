import {
  FILM_CUES,
  HERO_FILM,
  chaseRate,
  clamp01,
  cueMoment,
  momentScroll,
  scrollMoment,
  type FilmShot,
} from '../domain/hero-film';
import { setFilmTone } from '../domain/film-tone';
import { filmStage, isPast, loadFilm } from './film-stage';
import type { FilmPlayer } from './film-player';

/** A menos de esto (segundos) ya está en su sitio: dos imágenes. */
const CLOSE = 0.07;
/** Más lejos no se corre detrás: se salta. */
const JUMP = 6;
/** El vídeo no llega nunca a su final exacto: ahí el navegador lo da por acabado. */
const LAST = HERO_FILM.duration - 0.02;

/**
 * La secuencia sigue al scroll. Al entrar, la gota se forma sola y espera; al
 * bajar, el vídeo corre detrás hasta el momento que toca y llega frenando, así
 * que entre un golpe de rueda y el siguiente se mueve de verdad en vez de
 * saltar. Hacia atrás un vídeo no se reproduce: se va buscando, y por eso el
 * apaisado lleva los refrescos muy seguidos (scripts/film).
 */
export function startFilmScroll({
  section,
  video,
  shot,
  autoplay,
}: {
  section: HTMLElement;
  video: HTMLVideoElement;
  shot: FilmShot;
  /** Sin esto (ahorro de datos) el vídeo se pide al empezar a bajar. */
  autoplay: boolean;
}): FilmPlayer {
  const abort = new AbortController();
  const { signal } = abort;
  const paint = filmStage(section);
  let time = 0;
  let raf = 0;
  let last = 0;
  let moved = false;
  let loaded = false;
  /** El navegador no deja reproducir (ahorro de batería): solo se busca. */
  let blocked = false;
  let failed = false;

  const travel = () => section.offsetHeight - window.innerHeight;
  const target = () =>
    Math.min(
      LAST,
      scrollMoment(
        clamp01(-section.getBoundingClientRect().top / Math.max(1, travel())),
      ),
    );

  const wake = () => {
    if (raf || signal.aborted) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };

  /** Mientras no hay vídeo, los textos avanzan igual; al final, su imagen. */
  const withoutVideo = (goal: number, ease: number) => {
    const gap = goal - time;
    time = Math.abs(gap) < CLOSE ? goal : time + gap * ease;
    const end = time >= FILM_CUES.product[0];
    if (end) section.dataset.film = 'end';
    else delete section.dataset.film;
    paint(time, end ? 'dawn' : 'night');
    return time !== goal;
  };

  const chase = (goal: number, ease: number) => {
    delete section.dataset.film;
    time = video.currentTime;
    const gap = goal - time;
    const running = !video.paused;
    let busy = true;
    if (Math.abs(gap) < CLOSE || (running && gap < 0 && gap > -0.3)) {
      if (running) video.pause();
      busy = video.seeking;
    } else if (gap > 0 && gap < JUMP && !blocked) {
      // La primera gota, a su ritmo; después, detrás del scroll.
      const rate = moved ? chaseRate(gap) : 1;
      if (video.playbackRate !== rate) video.playbackRate = rate;
      if (!running)
        video.play().catch((error: unknown) => {
          // Pausada antes de empezar: no es que no la dejen.
          if (error instanceof DOMException && error.name === 'AbortError')
            return;
          blocked = true;
          wake();
        });
    } else {
      if (running) video.pause();
      if (!video.seeking)
        video.currentTime =
          Math.abs(gap) >= JUMP
            ? goal
            : time + Math.sign(gap) * Math.max(CLOSE, Math.abs(gap) * ease);
    }
    paint(time);
    return busy;
  };

  function tick(now: number) {
    raf = 0;
    // La misma inercia a 60 que a 120 Hz.
    const ease = 1 - Math.exp(-(now - last) / 110);
    last = now;
    const ready = !failed && video.dataset.ready !== undefined;
    const goal = moved || ready ? target() : 0;
    const busy = ready ? chase(goal, ease) : withoutVideo(goal, ease);
    if (busy) raf = requestAnimationFrame(tick);
  }

  const load = () => {
    // Quien llega por debajo de la portada (al volver atrás) no la descarga.
    if (loaded || isPast(section)) return;
    loaded = true;
    loadFilm(video, shot);
    video.preload = 'auto';
    video.load();
  };

  video.addEventListener(
    'loadeddata',
    () => {
      const show = () => {
        video.dataset.ready = '';
        wake();
      };
      // Quien ya ha bajado la encuentra en su punto, sin verla correr.
      if (time <= CLOSE) return show();
      video.addEventListener('seeked', show, { once: true, signal });
      video.currentTime = time;
    },
    { signal },
  );
  // Sin vídeo se lee todo y al final se ve el perfume.
  video.addEventListener(
    'error',
    () => {
      failed = true;
      delete video.dataset.ready;
      wake();
    },
    { signal },
  );

  const follow = () => {
    if (section.getBoundingClientRect().top < 0) moved = true;
    if (moved) load();
    wake();
  };
  window.addEventListener('scroll', follow, { passive: true, signal });
  window.addEventListener('resize', follow, { passive: true, signal });

  const begin = () => {
    if (autoplay) load();
    follow();
  };
  paint(0);
  if (document.readyState === 'complete') begin();
  else window.addEventListener('load', begin, { once: true, signal });

  return {
    toggle: () => undefined,
    show: (cue) => {
      const moment = cueMoment(
        Number(cue.dataset.cueIn),
        Number(cue.dataset.cueOut),
      );
      const top = section.getBoundingClientRect().top + window.scrollY;
      // Un poco más allá del final, para que el redondeo no lo deje corto.
      const point = moment >= HERO_FILM.duration ? 0.95 : momentScroll(moment);
      window.scrollTo({ top: top + point * travel(), behavior: 'instant' });
    },
    stop: () => {
      abort.abort();
      cancelAnimationFrame(raf);
      video.pause();
      video.playbackRate = 1;
      video.preload = 'none';
      video.removeAttribute('src');
      video.load();
      delete video.dataset.ready;
      delete section.dataset.film;
      setFilmTone(null);
    },
  };
}

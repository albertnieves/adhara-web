import {
  HERO_FILM,
  cueMoment,
  cueOpacity,
  filmTone,
  videoPath,
  type FilmShot,
} from '../domain/hero-film';
import { setFilmTone } from '../domain/film-tone';

/** Alto de la cabecera (h-18): hasta que la sección no la pasa, manda la secuencia. */
const HEADER = 72;

export type FilmState = 'idle' | 'playing' | 'paused' | 'ended';

export type FilmPlayer = {
  /** Pausa, sigue o vuelve a empezar, según cómo esté. */
  toggle: () => void;
  /** Se para en el momento en el que se lee ese texto. */
  show: (cue: HTMLElement) => void;
  stop: () => void;
};

/**
 * Ya se ha visto en esta visita: al volver a la portada se enseña el final, sin
 * repetir la secuencia. Vive en memoria; no se guarda nada en el navegador.
 */
let seen = false;

/**
 * Reproduce la secuencia sola, con la página ya cargada, y mueve con ella los
 * textos y el tono de la cabecera. Se para al salir de la pantalla y sigue al
 * volver. Si el navegador no la deja empezar sola (ahorro de batería) o se
 * piden pocos datos, espera al botón.
 */
export function startFilm({
  section,
  video,
  shot,
  autoplay,
  onState,
}: {
  section: HTMLElement;
  video: HTMLVideoElement;
  shot: FilmShot;
  autoplay: boolean;
  onState: (state: FilmState) => void;
}): FilmPlayer {
  const abort = new AbortController();
  const { signal } = abort;
  const cues = [...section.querySelectorAll<HTMLElement>('[data-cue-in]')].map(
    (el) => ({
      el,
      from: Number(el.dataset.cueIn),
      to: Number(el.dataset.cueOut),
    }),
  );
  let time = 0;
  let raf = 0;
  let state: FilmState = 'idle';
  /** Parada por salir de la pantalla: sigue sola al volver. */
  let away = false;

  const setState = (next: FilmState) => {
    state = next;
    onState(next);
  };

  const control = section.querySelector<HTMLElement>('.film-control');

  const tone = () => {
    const end = section.getBoundingClientRect().bottom;
    // El botón, en claro sobre la noche y en tinta sobre el amanecer.
    if (filmTone(time) === 'dawn') control?.setAttribute('data-tone', 'light');
    else control?.removeAttribute('data-tone');
    setFilmTone(end > HEADER ? filmTone(time) : null);
  };

  const stage = () => {
    for (const { el, from, to } of cues) {
      const opacity = cueOpacity(time, from, to);
      el.style.setProperty('--cue', opacity.toFixed(3));
      el.dataset.shown = opacity > 0.5 ? 'yes' : 'no';
    }
    tone();
  };

  const tick = () => {
    time = video.currentTime;
    stage();
    raf = requestAnimationFrame(tick);
  };

  /** El final sin vídeo: la última imagen y los textos del perfume. */
  const finish = () => {
    cancelAnimationFrame(raf);
    seen = true;
    time = HERO_FILM.duration;
    section.dataset.film = 'end';
    setState('ended');
    stage();
  };

  const load = () => {
    if (video.src) return;
    const mp4 = video.canPlayType('video/mp4; codecs="avc1.640028"') !== '';
    video.src = videoPath(shot, mp4 ? 'mp4' : 'webm');
  };

  const play = () => {
    load();
    if (state === 'ended') {
      video.currentTime = 0;
      delete section.dataset.film;
    }
    video.play().catch((error: unknown) => {
      if (signal.aborted) return;
      // Pausada mientras cargaba: no es un fallo.
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setState('paused');
    });
  };

  video.addEventListener(
    'playing',
    () => {
      video.dataset.ready = '';
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
      setState('playing');
    },
    { signal },
  );
  video.addEventListener(
    'pause',
    () => {
      cancelAnimationFrame(raf);
      if (state !== 'ended' && !video.ended) setState('paused');
    },
    { signal },
  );
  video.addEventListener('ended', finish, { signal });
  // Sin vídeo, el perfume se ve igual.
  video.addEventListener('error', finish, { signal });
  window.addEventListener('scroll', tone, { passive: true, signal });

  const watcher = new IntersectionObserver(([entry]) => {
    if (!entry!.isIntersecting && state === 'playing') {
      away = true;
      video.pause();
    } else if (entry!.isIntersecting && away) {
      away = false;
      play();
    }
  });
  watcher.observe(section);

  const begin = () => {
    // Quien llega por debajo de la portada (al volver atrás) no la espera.
    if (section.getBoundingClientRect().bottom <= HEADER) finish();
    else if (autoplay) play();
    else setState('paused');
  };
  stage();
  if (seen) finish();
  else if (document.readyState === 'complete') begin();
  else window.addEventListener('load', begin, { once: true, signal });

  return {
    toggle: () => {
      away = false;
      if (state === 'playing') video.pause();
      else play();
    },
    show: (cue) => {
      const moment = cueMoment(
        Number(cue.dataset.cueIn),
        Number(cue.dataset.cueOut),
      );
      if (moment >= HERO_FILM.duration) {
        video.pause();
        return finish();
      }
      load();
      delete section.dataset.film;
      video.pause();
      setState('paused');
      video.currentTime = moment;
      time = moment;
      stage();
    },
    stop: () => {
      abort.abort();
      watcher.disconnect();
      cancelAnimationFrame(raf);
      video.pause();
      video.removeAttribute('src');
      video.load();
      delete video.dataset.ready;
      delete section.dataset.film;
      setFilmTone(null);
    },
  };
}

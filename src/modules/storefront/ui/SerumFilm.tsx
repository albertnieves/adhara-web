'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/ui';
import {
  SERUM_SHOTS,
  WIDE_QUERY,
  serumStill,
  serumVideo,
} from '../domain/serum-film';

type FilmState = 'idle' | 'playing' | 'paused' | 'ended';

const REDUCED = '(prefers-reduced-motion: reduce)';

/** Ya se ha visto en esta visita: al volver se enseña el final. Solo en memoria. */
let seen = false;

/** Conexión con ahorro de datos o lenta (no todos los navegadores lo dicen). */
function savesData(): boolean {
  const { connection } = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  return (
    connection?.saveData === true ||
    /(^|-)2g|3g/.test(connection?.effectiveType ?? '')
  );
}

function Still({ still }: { still: 'start' | 'end' }) {
  const { width, height } = SERUM_SHOTS.tall;
  return (
    <picture>
      {/* Con «reducir movimiento» no hay vídeo: la gota ya está sobre la piel. */}
      <source
        media={`${REDUCED} and ${WIDE_QUERY}`}
        srcSet={serumStill('wide', 'end')}
      />
      <source media={REDUCED} srcSet={serumStill('tall', 'end')} />
      <source media={WIDE_QUERY} srcSet={serumStill('wide', still)} />
      {/* Sin next/image: ya está a su tamaño y debe coincidir con el vídeo. */}
      <img
        src={serumStill('tall', still)}
        alt=""
        width={width}
        height={height}
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 size-full object-cover object-[50%_65%] lg:object-[72%_50%]"
      />
    </picture>
  );
}

/**
 * Entrada de la cosmética (DECISIONS §207): el vídeo de la gota. Se pide con la
 * página ya cargada y el aviso de cookies contestado, se reproduce una vez y se queda en la gota sobre la piel.
 * Se para al salir de la pantalla. Es adorno: lo que cuenta está escrito al
 * lado; el botón de pausa sí es para todos.
 */
export function SerumFilm({ className = '' }: { className?: string }) {
  const t = useTranslations('cosmetics');
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<FilmState>('idle');
  const [still, setStill] = useState<'start' | 'end'>('start');

  useEffect(() => {
    const film = video.current;
    if (!film || window.matchMedia(REDUCED).matches) return;
    const abort = new AbortController();
    const { signal } = abort;
    /** Parada por salir de la pantalla: sigue sola al volver. */
    let away = false;
    /** Todavía no ha empezado sola: puede hacerlo al entrar en pantalla. */
    let waiting = !seen && !savesData();
    let visible = false;

    const play = () => {
      loadSerum(film);
      film.play().catch(() => {
        // El navegador no la deja empezar sola (ahorro de batería): al botón.
        if (!signal.aborted && film.paused && !film.error) setState('paused');
      });
    };
    /** Empieza sola una vez: con la página cargada, a la vista y sin avisos. */
    const begin = () => {
      if (!waiting || !visible || document.readyState !== 'complete') return;
      const notice = document.querySelector('dialog[open]');
      if (notice) {
        // El aviso de cookies tapa la página: la gota espera a la respuesta.
        notice.addEventListener('close', begin, { once: true, signal });
        return;
      }
      waiting = false;
      play();
    };
    /** Un respiro tras la carga: el aviso de cookies se abre al hidratar. */
    let settle = 0;
    const soon = () => {
      clearTimeout(settle);
      settle = window.setTimeout(begin, 400);
    };

    film.addEventListener(
      'playing',
      () => {
        film.dataset.ready = '';
        setState('playing');
      },
      { signal },
    );
    film.addEventListener(
      'pause',
      () => {
        if (!film.ended) setState('paused');
      },
      { signal },
    );
    film.addEventListener(
      'ended',
      () => {
        seen = true;
        setState('ended');
      },
      { signal },
    );
    // Sin vídeo queda la imagen de la gota sobre la piel.
    film.addEventListener(
      'error',
      () => {
        delete film.dataset.ready;
        setStill('end');
        setState('idle');
      },
      { signal },
    );
    window.addEventListener('load', soon, { once: true, signal });

    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry!.isIntersecting;
      if (!visible && !film.paused) {
        away = true;
        film.pause();
      } else if (visible && away) {
        away = false;
        play();
      } else soon();
    });
    watcher.observe(film);

    if (!waiting) {
      setStill('end');
      setState(seen ? 'ended' : 'paused');
    }
    return () => {
      abort.abort();
      clearTimeout(settle);
      watcher.disconnect();
      film.pause();
    };
  }, []);

  const toggle = () => {
    const film = video.current;
    if (!film) return;
    if (state === 'playing') return film.pause();
    loadSerum(film);
    film.play().catch(() => {
      if (!film.error) setState('paused');
    });
  };

  return (
    // Las imágenes van detrás del texto; el botón, delante de todo.
    <div className={`pointer-events-none ${className}`}>
      <div className="absolute inset-0 -z-10 max-lg:mask-b-from-85%">
        <Still still={still} />
        <video
          ref={video}
          muted
          playsInline
          disablePictureInPicture
          preload="none"
          tabIndex={-1}
          aria-hidden
          className="serum-video absolute inset-0 size-full object-cover object-[50%_65%] motion-reduce:hidden lg:object-[72%_50%]"
        />
      </div>
      <button
        type="button"
        hidden={state === 'idle'}
        onClick={toggle}
        className="bg-surface/80 text-fg pointer-events-auto absolute right-4 bottom-4 flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-xs motion-reduce:hidden sm:right-10 lg:bottom-40 [&[hidden]]:hidden"
      >
        <Icon
          name={state === 'playing' ? 'pause' : 'play'}
          className="size-4"
        />
        {t(
          state === 'playing'
            ? 'filmPause'
            : state === 'ended'
              ? 'filmReplay'
              : 'filmPlay',
        )}
      </button>
    </div>
  );
}

/** Pide el vídeo del encuadre que toca: MP4 o, si no puede con él, WebM. */
function loadSerum(film: HTMLVideoElement) {
  if (film.src) return;
  const shot = window.matchMedia(WIDE_QUERY).matches ? 'wide' : 'tall';
  const type = film.canPlayType('video/mp4; codecs="avc1.640028"')
    ? 'mp4'
    : 'webm';
  film.src = serumVideo(shot, type);
}

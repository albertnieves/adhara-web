import {
  HERO_FILM,
  clamp01,
  cueOpacity,
  filmTone,
  frameAt,
  framePath,
  loadOrder,
  nearestFrame,
  type FilmShot,
} from '../domain/hero-film';
import { setFilmTone } from '../domain/film-tone';

/** Fotogramas ya abiertos a cada lado del actual (cada uno ocupa 3–5 MB). */
const WINDOW = 10;
const CONCURRENCY = 6;
/** Los que se piden con la página ya cargada, antes de que nadie se mueva. */
const EAGER = 3;
/** Alto de la cabecera (h-18): hasta que la sección no la pasa, manda la secuencia. */
const HEADER = 72;

type Cue = { el: HTMLElement; from: number; to: number };

/**
 * Pinta en un lienzo el fotograma que toca según el scroll y mueve los textos
 * que van con él. Los fotogramas se piden de menos a más detalle cuando la
 * persona da señales de moverse; solo están abiertos en memoria los cercanos.
 * Devuelve la función que lo detiene.
 */
export function startFilm({
  section,
  canvas,
  shot,
  lite,
}: {
  section: HTMLElement;
  canvas: HTMLCanvasElement;
  shot: FilmShot;
  /** Ahorro de datos: uno de cada cuatro fotogramas. */
  lite: boolean;
}): () => void {
  // Sin el recorrido (navegadores que no conocen la consulta `scripting` de
  // globals.css) se ve la versión quieta: nada que descargar.
  if (getComputedStyle(canvas).display === 'none') return () => undefined;
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) return () => undefined;
  const { width, height } = HERO_FILM.shots[shot];
  canvas.width = width;
  canvas.height = height;

  const abort = new AbortController();
  const blobs = new Map<number, Blob>();
  const bitmaps = new Map<number, ImageBitmap>();
  const opening = new Set<number>();
  const queue = loadOrder(HERO_FILM.frames, lite ? 4 : 1);
  const cues: Cue[] = [
    ...section.querySelectorAll<HTMLElement>('[data-cue-in]'),
  ].map((el) => ({
    el,
    from: Number(el.dataset.cueIn),
    to: Number(el.dataset.cueOut),
  }));

  let top = 0;
  let travel = 1;
  let end = 0;
  let target = 0;
  let frame = 0;
  let drawn = -1;
  let raf = 0;
  let last = 0;
  let active = 0;
  let budget = 0;

  const wake = () => {
    if (!raf && !abort.signal.aborted) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };

  const paint = () => {
    const index = nearestFrame(frame, bitmaps.keys());
    if (index === null || index === drawn) return;
    context.drawImage(bitmaps.get(index)!, 0, 0, width, height);
    drawn = index;
    canvas.dataset.ready = '';
  };

  /** Abre los cercanos y suelta los que quedan lejos. */
  const openNearby = () => {
    const centre = Math.round(frame);
    const wanted = new Set<number>();
    for (const index of blobs.keys())
      if (Math.abs(index - centre) <= WINDOW) wanted.add(index);
    const nearest = nearestFrame(centre, blobs.keys());
    if (nearest !== null) wanted.add(nearest);
    for (const index of wanted) {
      if (bitmaps.has(index) || opening.has(index)) continue;
      opening.add(index);
      createImageBitmap(blobs.get(index)!)
        .then((bitmap) => {
          if (abort.signal.aborted) return bitmap.close();
          bitmaps.set(index, bitmap);
          wake();
        })
        .catch(() => blobs.delete(index))
        .finally(() => opening.delete(index));
    }
    for (const [index, bitmap] of bitmaps) {
      if (wanted.has(index) || Math.abs(index - centre) <= WINDOW + 4) continue;
      if (index === drawn && bitmaps.size === 1) continue;
      bitmap.close();
      bitmaps.delete(index);
    }
  };

  const stage = () => {
    for (const { el, from, to } of cues) {
      const opacity = cueOpacity(frame, from, to);
      el.style.setProperty('--cue', opacity.toFixed(3));
      el.dataset.shown = opacity > 0.5 ? 'yes' : 'no';
    }
  };

  function tick(now: number) {
    raf = 0;
    // Sigue al scroll con un poco de inercia, igual a 60 que a 120 Hz.
    const gap = target - frame;
    frame =
      Math.abs(gap) < 0.05
        ? target
        : frame + gap * (1 - Math.exp(-(now - last) / 90));
    last = now;
    openNearby();
    paint();
    stage();
    setFilmTone(window.scrollY < end - HEADER ? filmTone(frame) : null);
    if (frame !== target) raf = requestAnimationFrame(tick);
  }

  const pump = () => {
    // Quien llega por debajo de la portada no se la descarga.
    if (window.scrollY >= end) return;
    while (active < CONCURRENCY && budget > 0 && queue.length > 0) {
      const index = queue.shift()!;
      budget--;
      active++;
      fetch(framePath(shot, index), {
        signal: abort.signal,
        priority: 'low',
      })
        .then((response) => (response.ok ? response.blob() : null))
        .then((blob) => {
          if (!blob || abort.signal.aborted) return;
          blobs.set(index, blob);
          wake();
        })
        // Un fotograma perdido no para la secuencia: se ve el más cercano.
        .catch(() => undefined)
        .finally(() => {
          active--;
          if (!abort.signal.aborted) pump();
        });
    }
  };

  const onScroll = () => {
    target = frameAt(clamp01((window.scrollY - top) / travel));
    if (budget > 0) pump();
    wake();
  };

  const measure = () => {
    const box = section.getBoundingClientRect();
    top = box.top + window.scrollY;
    end = top + box.height;
    // El lienzo y no la ventana: en el móvil, la ventana cambia de alto al
    // esconderse la barra del navegador y la secuencia daría un salto.
    travel = Math.max(1, box.height - canvas.offsetHeight);
    onScroll();
  };

  const loadAll = () => {
    budget = Infinity;
    for (const type of INTENT) window.removeEventListener(type, loadAll);
    pump();
  };
  const INTENT = ['scroll', 'wheel', 'touchstart', 'pointermove', 'keydown'];

  const { signal } = abort;
  window.addEventListener('scroll', onScroll, { passive: true, signal });
  window.addEventListener('resize', measure, { signal });
  for (const type of INTENT)
    window.addEventListener(type, loadAll, { passive: true, signal });
  const eager = () => {
    budget = Math.max(budget, EAGER);
    pump();
  };
  if (document.readyState === 'complete') eager();
  else window.addEventListener('load', eager, { once: true, signal });

  measure();
  // Al volver atrás la página ya está a media secuencia: sin recorrerla entera.
  frame = target;
  if (window.scrollY > 0) loadAll();

  return () => {
    abort.abort();
    cancelAnimationFrame(raf);
    for (const bitmap of bitmaps.values()) bitmap.close();
    delete canvas.dataset.ready;
    setFilmTone(null);
  };
}

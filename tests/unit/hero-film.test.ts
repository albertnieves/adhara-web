import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  FILM_CUES,
  HERO_FILM,
  cueOpacity,
  filmTone,
  frameAt,
  framePath,
  loadOrder,
  nearestFrame,
  progressOf,
} from '@/modules/storefront/domain/hero-film';

/*
 * Secuencia de la portada (DECISIONS §204): qué fotograma toca en cada punto
 * del scroll, en qué orden se piden y que los archivos existen, pesan lo
 * previsto y tienen el tamaño que se dibuja.
 */

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));
const LAST = HERO_FILM.frames - 1;

/** Ancho y alto de un WebP con pérdida (cabecera VP8). */
function webpSize(file: string) {
  const data = readFileSync(file);
  expect(data.toString('ascii', 0, 4)).toBe('RIFF');
  expect(data.toString('ascii', 12, 16)).toBe('VP8 ');
  return {
    width: data.readUInt16LE(26) & 0x3fff,
    height: data.readUInt16LE(28) & 0x3fff,
  };
}

describe('fotograma según el scroll', () => {
  it('va del primero al último y el frasco se queda quieto al final', () => {
    expect(frameAt(-1)).toBe(0);
    expect(frameAt(0)).toBe(0);
    expect(frameAt(0.95)).toBe(LAST);
    expect(frameAt(1)).toBe(LAST);
    expect(frameAt(0.2)).toBeLessThan(frameAt(0.21));
  });

  it('progressOf lleva de vuelta al mismo fotograma', () => {
    for (const frame of [0, 24, 60, LAST])
      expect(frameAt(progressOf(frame))).toBeCloseTo(frame);
  });
});

describe('descarga', () => {
  it('pide todos una sola vez, primero uno de cada ocho y el final', () => {
    const order = loadOrder();
    expect(order).toHaveLength(HERO_FILM.frames);
    expect(new Set(order).size).toBe(HERO_FILM.frames);
    expect(order.slice(0, 4)).toEqual([0, 8, 16, 24]);
    expect(order.indexOf(LAST)).toBeLessThan(16);
  });

  it('con ahorro de datos, uno de cada cuatro', () => {
    const order = loadOrder(HERO_FILM.frames, 4);
    expect(order.length).toBeLessThan(HERO_FILM.frames / 3);
    expect(order).toContain(LAST);
  });

  it('enseña el más cercano de los que han llegado', () => {
    expect(nearestFrame(10, [])).toBeNull();
    expect(nearestFrame(10, [0, 8, 16])).toBe(8);
    expect(nearestFrame(13, [0, 8, 16])).toBe(16);
  });
});

describe('textos', () => {
  it('el titular está desde el principio y el producto se queda al final', () => {
    expect(cueOpacity(0, ...FILM_CUES.title)).toBe(1);
    expect(cueOpacity(LAST, ...FILM_CUES.title)).toBe(0);
    expect(cueOpacity(0, ...FILM_CUES.product)).toBe(0);
    expect(cueOpacity(LAST, ...FILM_CUES.product)).toBe(1);
  });

  it('nunca hay dos bloques a la vez', () => {
    const { title, drop, notes, product } = FILM_CUES;
    const blocks = [title, drop, notes, product];
    for (let frame = 0; frame <= LAST; frame++) {
      const shown = blocks.filter(
        ([from, to]) => cueOpacity(frame, from, to) > 0,
      );
      expect(shown.length, `fotograma ${frame}`).toBeLessThanOrEqual(1);
    }
  });

  it('la cabecera pasa a tinta al amanecer', () => {
    expect(filmTone(0)).toBe('night');
    expect(filmTone(LAST)).toBe('dawn');
  });
});

describe('archivos', () => {
  for (const shot of ['landscape', 'portrait'] as const) {
    it(`${shot}: están todos, a su tamaño y dentro del peso`, () => {
      let total = 0;
      for (let i = 0; i < HERO_FILM.frames; i++) {
        const file = join(PUBLIC, framePath(shot, i));
        expect(existsSync(file), framePath(shot, i)).toBe(true);
        expect(webpSize(file)).toEqual(HERO_FILM.shots[shot]);
        total += statSync(file).size;
      }
      // Los 112: unos 3 MB en apaisado y la mitad en vertical.
      expect(total / 1024).toBeLessThan(shot === 'landscape' ? 4500 : 3000);
      // El primero es la imagen principal de la página (LCP).
      const first = statSync(join(PUBLIC, framePath(shot, 0))).size;
      expect(first / 1024).toBeLessThan(40);
    });
  }
});

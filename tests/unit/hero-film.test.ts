import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  FILM_CUES,
  HANG,
  HERO_FILM,
  chaseRate,
  cueMoment,
  cueOpacity,
  filmTone,
  momentScroll,
  scrollMoment,
  stillPath,
  videoPath,
} from '@/modules/storefront/domain/hero-film';

/*
 * Secuencia de la portada (DECISIONS §206 a §208): qué se lee en cada momento
 * del vídeo y que los archivos existen, pesan lo previsto y tienen el tamaño y
 * la duración que se esperan.
 */

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));
const END = HERO_FILM.duration;
const KB = 1024;
/** Los de `mediaKB` en scripts/lighthouse.ts. */
const LIMIT = { landscape: 4500, portrait: 2000 };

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

/** Duración de un MP4 (mvhd) y si el índice va antes que las imágenes. */
function mp4Info(file: string) {
  const data = readFileSync(file);
  const mvhd = data.indexOf('mvhd') + 4;
  return {
    seconds: data.readUInt32BE(mvhd + 16) / data.readUInt32BE(mvhd + 12),
    streams: data.indexOf('moov') < data.indexOf('mdat'),
    audio: data.includes('soun'),
  };
}

describe('textos', () => {
  it('el titular está desde el principio y el producto se queda al final', () => {
    expect(cueOpacity(0, ...FILM_CUES.title)).toBe(1);
    expect(cueOpacity(END, ...FILM_CUES.title)).toBe(0);
    expect(cueOpacity(0, ...FILM_CUES.product)).toBe(0);
    expect(cueOpacity(END, ...FILM_CUES.product)).toBe(1);
  });

  it('nunca hay dos bloques a la vez', () => {
    const { title, drop, notes, product } = FILM_CUES;
    for (let time = 0; time <= END; time += 0.05) {
      const shown = [title, drop, notes, product].filter(
        ([from, to]) => cueOpacity(time, from, to) > 0,
      );
      expect(shown.length, `segundo ${time}`).toBeLessThanOrEqual(1);
    }
  });

  it('cada bloque da tiempo a leerlo y el teclado lo encuentra entero', () => {
    for (const [from, to] of Object.values(FILM_CUES)) {
      expect(to - from).toBeGreaterThanOrEqual(2.5);
      expect(cueOpacity(cueMoment(from, to), from, to)).toBe(1);
    }
  });

  it('la cabecera pasa a tinta al amanecer', () => {
    expect(filmTone(0)).toBe('night');
    expect(filmTone(END)).toBe('dawn');
  });
});

describe('con el scroll', () => {
  it('empieza con la gota formada y acaba antes de que la portada se vaya', () => {
    expect(scrollMoment(0)).toBe(HANG);
    expect(cueOpacity(HANG, ...FILM_CUES.title)).toBe(1);
    expect(scrollMoment(0.9)).toBe(END);
    expect(scrollMoment(1)).toBe(END);
  });

  it('va y vuelve entre el recorrido y el momento', () => {
    for (const time of [HANG, 4, 8, 12, END])
      expect(scrollMoment(momentScroll(time))).toBeCloseTo(time, 5);
    // Lo que va antes de la gota formada se ve arriba del todo.
    expect(momentScroll(0)).toBe(0);
  });

  it('corre más cuanto más lejos está y llega frenando', () => {
    expect(chaseRate(0.1)).toBe(0.5);
    expect(chaseRate(0.4)).toBe(1);
    expect(chaseRate(1)).toBe(2);
    expect(chaseRate(5)).toBe(6);
  });
});

describe('archivos', () => {
  for (const shot of ['landscape', 'portrait'] as const) {
    it(`${shot}: el vídeo dura lo previsto, va mudo y cabe en su peso`, () => {
      const file = join(PUBLIC, videoPath(shot, 'mp4'));
      const { seconds, streams, audio } = mp4Info(file);
      expect(Math.abs(seconds - END)).toBeLessThan(0.1);
      expect(streams).toBe(true);
      expect(audio).toBe(false);
      expect(statSync(file).size / KB).toBeLessThan(LIMIT[shot]);
      const webm = join(PUBLIC, videoPath(shot, 'webm'));
      expect(statSync(webm).size / KB).toBeLessThan(LIMIT[shot]);
    });

    it(`${shot}: primera y última imagen a su tamaño`, () => {
      for (const still of ['start', 'end'] as const) {
        const file = join(PUBLIC, stillPath(shot, still));
        expect(webpSize(file)).toEqual(HERO_FILM.shots[shot]);
        // La primera es la imagen principal de la página (LCP).
        expect(statSync(file).size / KB).toBeLessThan(60);
      }
    });
  }
});

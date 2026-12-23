import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SERUM_SHOTS,
  serumStill,
  serumVideo,
} from '@/modules/storefront/domain/serum-film';
import type { SerumShot } from '@/modules/storefront/domain/serum-film';

const sizeKB = (url: string) =>
  statSync(join(process.cwd(), 'public', url)).size / 1024;

/** Vídeo de la entrada de la cosmética (DECISIONS §210). */
describe('vídeo de la gota de sérum', () => {
  const shots = Object.keys(SERUM_SHOTS) as SerumShot[];

  it.each(shots)('%s: están los dos formatos y no pesan de más', (shot) => {
    const limit = shot === 'wide' ? 3000 : 1500;
    for (const type of ['mp4', 'webm'] as const) {
      const url = serumVideo(shot, type);
      expect(existsSync(join(process.cwd(), 'public', url)), url).toBe(true);
      expect(sizeKB(url), url).toBeLessThan(limit);
    }
  });

  it.each(shots)('%s: las imágenes quietas son ligeras', (shot) => {
    // La primera se ve con el primer pintado: es candidata a LCP.
    for (const still of ['start', 'end'] as const)
      expect(sizeKB(serumStill(shot, still)), still).toBeLessThan(80);
  });
});

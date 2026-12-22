import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CHAPTERS, GUIDES, MANUAL_HASH, MANUAL_PAGES } from '@/modules/manual';
import { manualHash } from '../../scripts/manual/hash';

const SRC = fileURLToPath(new URL('../../src', import.meta.url));

/** Código del panel en una línea por archivo, sin el propio manual. */
const code = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
  .filter((f) => /\.tsx?$/.test(f) && !/modules[\\/]manual/.test(f))
  .map((f) =>
    readFileSync(`${SRC}/${f}`, 'utf8')
      .replace(/\{' '\}/g, ' ')
      .replace(/\s+/g, ' '),
  )
  .join('\n');

/** Frases para el ayudante, títulos de otras guías y botones con número. */
const NOT_LABELS = new Set([
  'este perfume',
  'Descuentos',
  'Devolver … al stock',
  ...GUIDES.map((g) => g.title),
  ...GUIDES.flatMap((g) => [...(g.tips ?? []), ...g.steps])
    .filter((t) =>
      /ayudante|acabarla|error|orden|Stock:|Rebajas:|Preguntas:/.test(t),
    )
    .flatMap((t) => [...t.matchAll(/«([^»]+)»/g)].map((m) => m[1]!))
    .filter((t) => /\s/.test(t) && /\d|lo último|la rebaja|\?/.test(t)),
]);

describe('manual del panel', () => {
  it('los identificadores no se repiten', () => {
    expect(new Set(GUIDES.map((g) => g.id)).size).toBe(GUIDES.length);
    expect(new Set(CHAPTERS.map((c) => c.id)).size).toBe(CHAPTERS.length);
  });

  it.each(GUIDES.map((g) => [g.id, g] as const))(
    '%s: los botones y campos que cita existen en el panel',
    (_id, guide) => {
      const texts = [
        guide.summary,
        ...guide.steps,
        ...(guide.tips ?? []),
        ...(guide.problems ?? []).flatMap((p) => [p.message, p.solution]),
        ...(guide.figures ?? []).map((f) => f.caption),
      ];
      const missing = texts
        .flatMap((t) => [...t.matchAll(/«([^»]+)»/g)].map((m) => m[1]!))
        .concat((guide.problems ?? []).map((p) => p.message))
        .filter((label) => !NOT_LABELS.has(label) && !code.includes(label));
      expect(missing).toEqual([]);
    },
  );

  it('las capturas van detrás de un paso que existe', () => {
    for (const guide of GUIDES)
      for (const figure of guide.figures ?? [])
        expect(figure.after, guide.id).toBeLessThanOrEqual(guide.steps.length);
  });

  it('las guías que siguen a otra existen', () => {
    const ids = new Set(GUIDES.map((g) => g.id));
    for (const guide of GUIDES)
      for (const next of guide.next ?? []) expect(ids).toContain(next);
  });

  it('el PDF está al día: si falla, ejecuta «pnpm manual»', () => {
    expect(MANUAL_HASH).toBe(manualHash());
    for (const guide of GUIDES)
      expect(MANUAL_PAGES[guide.id], guide.id).toBeGreaterThan(1);
  });

  it('las direcciones son del panel', () => {
    for (const guide of GUIDES)
      if (guide.href) expect(guide.href, guide.id).toMatch(/^\/admin(\/|$)/);
  });
});

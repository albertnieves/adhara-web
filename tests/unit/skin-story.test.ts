import { describe, expect, it } from 'vitest';
import type { ScentProfile, StorefrontProduct } from '@/modules/catalog';
import {
  PHASE_CENTRE,
  SKIN_PHASES,
  dunePath,
  elapsedAt,
  familyCounts,
  phaseAt,
  presence,
  ridge,
  sentenceCase,
  skinPicks,
} from '@/modules/storefront/domain/skin-story';

/*
 * «La experiencia» de la portada (DECISIONS §204): tiempo, fases y qué
 * perfumes entran. Las notas salen siempre de la ficha.
 */

function product(slug: string, house: string, image = true) {
  return {
    id: `id-${slug}`,
    slug,
    name: slug,
    brand: { slug: house, name: house },
    media: image
      ? [{ url: `/${slug}.webp`, alt: null, role: 'hero', origin: 'own' }]
      : [],
    variants: [],
  } as unknown as StorefrontProduct;
}

function profile(over: Partial<ScentProfile> = {}): ScentProfile {
  return {
    top: ['bergamot'],
    heart: ['rose'],
    base: ['vanilla'],
    key: [],
    families: ['floral'],
    seasons: [],
    times: [],
    sourceUrl: 'https://example.com',
    ...over,
  } as ScentProfile;
}

describe('tiempo', () => {
  it('va de recién puesto a doce horas y nunca hacia atrás', () => {
    expect(elapsedAt(0)).toEqual({ unit: 'min', count: 0 });
    expect(elapsedAt(100)).toEqual({ unit: 'h', count: 12 });
    let last = -1;
    for (let value = 0; value <= 100; value++) {
      const { unit, count } = elapsedAt(value);
      const minutes = unit === 'h' ? count * 60 : count;
      expect(minutes).toBeGreaterThanOrEqual(last);
      last = minutes;
    }
  });

  it('cada fase contiene su centro y domina en él', () => {
    for (const phase of SKIN_PHASES) {
      const value = PHASE_CENTRE[phase];
      expect(phaseAt(value)).toBe(phase);
      expect(presence(phase, value)).toBe(ridge(value));
    }
  });

  it('la silueta de la duna se cierra por abajo', () => {
    expect(dunePath('heart', 200)).toMatch(/^M-600 200L.*L1600 200Z$/);
  });
});

describe('perfumes', () => {
  const products = [
    product('uno', 'a'),
    product('dos', 'a'),
    product('sin-foto', 'b', false),
    product('sin-corazon', 'c'),
    product('tres', 'd'),
    product('estrella', 'e'),
  ];
  const profiles = {
    'id-uno': profile(),
    'id-dos': profile(),
    'id-sin-foto': profile(),
    'id-sin-corazon': profile({ heart: [] }),
    'id-tres': profile({ families: ['woody', 'floral'] }),
    'id-estrella': profile(),
  };

  it('abre el protagonista y siguen casas distintas, con ficha completa', () => {
    const picks = skinPicks(products, profiles, 'es', { first: 'estrella' });
    expect(picks.map((pick) => pick.slug)).toEqual([
      'estrella',
      'uno',
      'tres',
      'dos',
    ]);
    expect(picks[0]!.notes).toEqual({
      top: ['Bergamota'],
      heart: ['Rosa'],
      base: ['Vainilla'],
    });
  });

  it('lo agotado va detrás', () => {
    const picks = skinPicks(products, profiles, 'es', {
      soldOut: new Set(['id-uno']),
      max: 2,
    });
    expect(picks.map((pick) => pick.slug)).toEqual(['dos', 'tres']);
  });

  it('sin fichas no hay sección', () => {
    expect(skinPicks(products, {}, 'es')).toEqual([]);
  });

  it('cuenta las familias de la más a la menos presente', () => {
    expect(familyCounts(products, profiles)[0]).toEqual({
      family: 'floral',
      count: 6,
    });
  });

  it('escribe las notas como una frase', () => {
    expect(sentenceCase(['Canela', 'Nuez moscada'], 'es')).toBe(
      'Canela, nuez moscada',
    );
  });
});

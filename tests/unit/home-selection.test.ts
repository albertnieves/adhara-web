import { describe, expect, it } from 'vitest';
import type { StorefrontProduct } from '@/modules/catalog';
import { HERO_FILM } from '@/modules/storefront/domain/hero-film';
import { homeSelection } from '@/modules/storefront/domain/home-selection';

/* La portada y Contenido enseñan los mismos perfumes (DECISIONS §211). */

const product = (id: string, featured = false, slug = id) =>
  ({ id, slug, featured }) as StorefrontProduct;
const star = product('estrella', false, HERO_FILM.slug);
const ids = (list: StorefrontProduct[]) => list.map((p) => p.id);

describe('homeSelection', () => {
  it('con destacados, solo ellos', () => {
    const result = homeSelection(
      [star, product('a', true), product('b'), product('c', true)],
      new Set(),
    );
    expect(result.star).toBe(star);
    expect(ids(result.featured)).toEqual(['a', 'c']);
  });

  it('sin destacados, los primeros sin repetir al protagonista', () => {
    const many = Array.from({ length: 9 }, (_, i) => product(`p${i}`));
    const { featured } = homeSelection([star, ...many], new Set());
    expect(ids(featured)).toEqual(['p0', 'p1', 'p2', 'p3', 'p4', 'p5']);
  });

  it('lo agotado, detrás', () => {
    const { featured, star: none } = homeSelection(
      [product('a', true), product('b', true)],
      new Set(['a']),
    );
    expect(ids(featured)).toEqual(['b', 'a']);
    expect(none).toBeUndefined();
  });
});

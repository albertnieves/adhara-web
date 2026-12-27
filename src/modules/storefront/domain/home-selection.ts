import { availableFirst } from '@/modules/catalog';
import type { StorefrontProduct } from '@/modules/catalog';
import { HERO_FILM } from './hero-film';

/** Perfumes de la selección de la portada. */
export const HOME_SELECTION = 6;

/**
 * Los perfumes que abren la portada: el protagonista de la secuencia y la
 * selección (los destacados o, si no hay ninguno, los primeros). La usan la
 * portada y el panel (Contenido), que enseña los mismos con su foto.
 */
export function homeSelection(
  products: StorefrontProduct[],
  soldOut: ReadonlySet<string>,
): { star: StorefrontProduct | undefined; featured: StorefrontProduct[] } {
  const star = products.find((product) => product.slug === HERO_FILM.slug);
  const featured = availableFirst(
    products.some((p) => p.featured)
      ? products.filter((p) => p.featured)
      : products.filter((p) => p !== star),
    soldOut,
  ).slice(0, HOME_SELECTION);
  return { star, featured };
}

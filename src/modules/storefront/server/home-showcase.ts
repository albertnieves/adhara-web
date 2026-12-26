import 'server-only';
import { heroMedia, isCosmetic, soldOutProductIds } from '@/modules/catalog';
import type { StorefrontProduct } from '@/modules/catalog';
import {
  getAvailability,
  listPublishedProducts,
} from '@/modules/catalog/server';
import { checkoutEnabled } from '@/modules/checkout/server';
import { homeSelection } from '../domain/home-selection';

export type ShowcaseItem = {
  id: string;
  name: string;
  brandName: string;
  imageUrl: string | null;
  featured: boolean;
  soldOut: boolean;
};

/**
 * Los perfumes que la portada enseña ahora mismo a cualquiera, para verlos en
 * el panel. Solo lo publicado, aunque quien mira tenga la vista previa puesta.
 */
export async function getHomeShowcase(): Promise<{
  star: ShowcaseItem | null;
  featured: ShowcaseItem[];
}> {
  const products = (await listPublishedProducts('es')).filter(
    (product) => !isCosmetic(product),
  );
  const soldOut = checkoutEnabled()
    ? soldOutProductIds(
        products,
        await getAvailability(products.map((p) => p.id)),
      )
    : new Set<string>();
  const item = (product: StorefrontProduct): ShowcaseItem => ({
    id: product.id,
    name: product.name,
    brandName: product.brand.name,
    imageUrl: heroMedia(product)?.url ?? null,
    featured: product.featured,
    soldOut: soldOut.has(product.id),
  });
  const { star, featured } = homeSelection(products, soldOut);
  return { star: star ? item(star) : null, featured: featured.map(item) };
}

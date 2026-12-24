import type { StorefrontProduct } from '@/modules/catalog';
import { lowestPrice } from '@/modules/catalog';

/** Orden de las rejillas de la colección y de la cosmética. */
export type Sort = 'featured' | 'priceAsc' | 'priceDesc' | 'name';

/** `label`: clave de `catalog` en messages/. */
export const SORTS: { value: Sort; label: string }[] = [
  { value: 'featured', label: 'sortFeatured' },
  { value: 'priceAsc', label: 'sortPriceAsc' },
  { value: 'priceDesc', label: 'sortPriceDesc' },
  { value: 'name', label: 'sortName' },
];

export function compareProducts(sort: Sort) {
  return (a: StorefrontProduct, b: StorefrontProduct) => {
    if (sort === 'name') return a.name.localeCompare(b.name, 'es');
    if (sort === 'featured') return 0;
    // Sin precio, al final en ambos sentidos.
    const pa = lowestPrice(a);
    const pb = lowestPrice(b);
    if (pa === null) return pb === null ? 0 : 1;
    if (pb === null) return -1;
    return sort === 'priceAsc' ? pa - pb : pb - pa;
  };
}

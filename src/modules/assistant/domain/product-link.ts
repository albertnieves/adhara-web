import type { ProductTarget } from '@/modules/manual';

/** Dirección donde se hace algo con un perfume concreto. */
export function productHref(
  target: ProductTarget,
  product: { id: string; name: string },
): string {
  if (target.page === 'inventario')
    return `/admin/inventario?q=${encodeURIComponent(product.name)}`;
  return `/admin/catalogo/${product.id}${target.section ? `#${target.section}` : ''}`;
}

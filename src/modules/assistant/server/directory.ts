import 'server-only';
import { fetchAll } from '@/lib/supabase/paginate';
import type { StaffContext } from '@/modules/auth/server';
import { PRODUCT_STATUSES, SCENT_FAMILIES, SEASONS } from '@/modules/catalog';
import type { ProductStatus, ScentFamily, Season } from '@/modules/catalog';
import type { Directory, DirectoryProduct } from '../domain/directory';

type Supabase = StaffContext['supabase'];

const isSeason = (value: string): value is Season =>
  (SEASONS as readonly string[]).includes(value);
const isStatus = (value: string): value is ProductStatus =>
  (PRODUCT_STATUSES as readonly string[]).includes(value);
const isFamily = (value: string): value is ScentFamily =>
  (SCENT_FAMILIES as readonly string[]).includes(value);

/**
 * Catálogo sin archivados para resolver nombres: perfumes, casa, formatos
 * con PVP y precio tachado, temporadas y familias. Sin costes. Se lee con
 * la sesión de quien escribe (RLS).
 */
export async function loadDirectory(supabase: Supabase): Promise<Directory> {
  const [products, variants, profiles] = await Promise.all([
    fetchAll((from, to) =>
      supabase
        .from('products')
        .select(
          'id, name, status, position, brand_id, brand:brands!inner(name)',
        )
        .neq('status', 'archived')
        .order('id')
        .range(from, to),
    ),
    fetchAll((from, to) =>
      supabase
        .from('product_variants')
        .select(
          'id, product_id, label, size_ml, sku, active, position, retail_price_cents, compare_at_price_cents, updated_at',
        )
        .order('id')
        .range(from, to),
    ),
    fetchAll((from, to) =>
      supabase
        .from('product_scent_profiles')
        .select('product_id, seasons, families')
        .order('product_id')
        .range(from, to),
    ),
  ]);
  const profileOf = new Map(profiles.map((p) => [p.product_id, p]));
  const variantsOf = new Map<string, typeof variants>();
  for (const v of variants) {
    const list = variantsOf.get(v.product_id) ?? [];
    list.push(v);
    variantsOf.set(v.product_id, list);
  }
  return products
    .toSorted(
      (a, b) =>
        a.brand.name.localeCompare(b.brand.name, 'es') ||
        a.position - b.position ||
        a.name.localeCompare(b.name, 'es'),
    )
    .map((p): DirectoryProduct => {
      const profile = profileOf.get(p.id);
      return {
        productId: p.id,
        name: p.name,
        brandId: p.brand_id,
        brandName: p.brand.name,
        status: isStatus(p.status) ? p.status : 'draft',
        seasons: (profile?.seasons ?? []).filter(isSeason),
        families: (profile?.families ?? []).filter(isFamily),
        hasProfile: Boolean(profile),
        variants: (variantsOf.get(p.id) ?? [])
          .toSorted((a, b) => a.position - b.position)
          .map((v) => ({
            variantId: v.id,
            label: v.label?.trim() || (v.size_ml ? `${v.size_ml} ml` : '—'),
            sizeMl: v.size_ml,
            sku: v.sku,
            active: v.active,
            retailCents: v.retail_price_cents,
            compareAtCents: v.compare_at_price_cents,
            updatedAt: v.updated_at,
          })),
      };
    });
}

/** Foto principal de cada perfume; sin foto, no aparece. */
export async function heroImages(
  supabase: Supabase,
  productIds?: readonly string[],
): Promise<Map<string, string>> {
  const rows = await fetchAll((from, to) => {
    const query = supabase
      .from('product_media')
      .select('product_id, url')
      .eq('role', 'hero')
      .order('product_id')
      .range(from, to);
    return productIds ? query.in('product_id', [...productIds]) : query;
  });
  return new Map(rows.map((row) => [row.product_id, row.url]));
}

/** Un perfume en el buscador del ayudante. */
export type DirectoryEntry = {
  id: string;
  name: string;
  label: string;
  draft: boolean;
  thumb: string | null;
};

/**
 * Para la caja del ayudante: nombres que se sugieren al escribir y los
 * perfumes que se pueden elegir. Sin precios ni costes.
 */
export async function assistantCatalog(
  staff: StaffContext,
): Promise<{ names: string[]; products: DirectoryEntry[] }> {
  const [directory, images] = await Promise.all([
    loadDirectory(staff.supabase),
    heroImages(staff.supabase),
  ]);
  const names = new Set<string>();
  for (const product of directory) {
    names.add(product.name);
    names.add(`${product.brandName} ${product.name}`);
  }
  return {
    names: [...names].sort((a, b) => a.localeCompare(b, 'es')),
    products: directory.map((product) => ({
      id: product.productId,
      name: product.name,
      label: `${product.brandName} ${product.name}`,
      draft: product.status === 'draft',
      thumb: images.get(product.productId) ?? null,
    })),
  };
}

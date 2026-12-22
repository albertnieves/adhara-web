import type { ProductStatus, ScentFamily, Season } from '@/modules/catalog';
import type { GroupSelector, ProductRef } from './commands';
import { normalize } from './text';

/*
 * Directorio del catálogo para el ayudante y búsqueda aproximada de
 * perfumes. Ante la duda no elige: devuelve opciones para preguntar.
 */

export type DirectoryVariant = {
  variantId: string;
  label: string;
  sizeMl: number | null;
  sku: string | null;
  active: boolean;
  retailCents: number | null;
  compareAtCents: number | null;
  updatedAt: string;
};

export type DirectoryProduct = {
  productId: string;
  name: string;
  brandId: string;
  brandName: string;
  status: ProductStatus;
  seasons: Season[];
  families: ScentFamily[];
  hasProfile: boolean;
  variants: DirectoryVariant[];
};

export type Directory = readonly DirectoryProduct[];

export type RefResolution =
  | { kind: 'ok'; product: DirectoryProduct; variant: DirectoryVariant }
  | { kind: 'choose_product'; options: DirectoryProduct[] }
  | {
      kind: 'choose_variant';
      product: DirectoryProduct;
      options: DirectoryVariant[];
    }
  | { kind: 'not_found'; closest: string[] };

export type GroupItem = {
  product: DirectoryProduct;
  variant: DirectoryVariant;
};

export type GroupResolution =
  | { kind: 'ok'; variants: GroupItem[]; missingProfile: number }
  | {
      kind: 'unresolved';
      ref: ProductRef;
      resolution: Exclude<RefResolution, { kind: 'ok' }>;
    }
  | { kind: 'unknown_brand'; closest: string[] };

const ACCEPT = 0.8;
const MARGIN = 0.15;
const CANDIDATE = 0.6;
const BRAND_ACCEPT = 0.75;

export function variantLabel(
  product: DirectoryProduct,
  variant: DirectoryVariant,
): string {
  return `${product.name} ${variant.label} (${product.brandName})`;
}

export function productLabel(product: DirectoryProduct): string {
  return `${product.brandName} ${product.name}`;
}

/** Distancia de Damerau-Levenshtein (transposiciones adyacentes). */
function distance(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const d: number[][] = Array.from({ length: rows }, (_, i) =>
    Array.from({ length: cols }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i < rows; i++)
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(
        d[i - 1]![j]! + 1,
        d[i]![j - 1]! + 1,
        d[i - 1]![j - 1]! + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        best = Math.min(best, d[i - 2]![j - 2]! + 1);
      d[i]![j] = best;
    }
  return d[a.length]![b.length]!;
}

function similarity(a: string, b: string): number {
  if (a === b) return 1;
  const longest = Math.max(a.length, b.length);
  return longest === 0 ? 0 : 1 - distance(a, b) / longest;
}

/** Media de la mejor coincidencia de cada palabra buscada. */
function tokenScore(query: string, target: string): number {
  const queryTokens = query.split(' ').filter(Boolean);
  const targetTokens = target.split(' ').filter(Boolean);
  if (!queryTokens.length || !targetTokens.length) return 0;
  let total = 0;
  for (const token of queryTokens)
    total += Math.max(...targetTokens.map((t) => similarity(token, t)));
  return total / queryTokens.length;
}

function isExact(query: string, product: DirectoryProduct): boolean {
  const name = normalize(product.name);
  const brand = normalize(product.brandName);
  return (
    query === name ||
    query === `${brand} ${name}` ||
    query === `${name} ${brand}` ||
    product.variants.some(
      (v) => v.active && v.sku !== null && normalize(v.sku) === query,
    )
  );
}

/** `withoutFormats`: también los borradores que aún no tienen formatos. */
export function searchable(
  directory: Directory,
  withoutFormats = false,
): DirectoryProduct[] {
  return directory.filter(
    (p) =>
      p.status !== 'archived' &&
      (withoutFormats || p.variants.some((v) => v.active)),
  );
}

type ProductResolution =
  | { kind: 'ok'; product: DirectoryProduct }
  | { kind: 'choose_product'; options: DirectoryProduct[] }
  | { kind: 'not_found'; closest: string[] };

export function resolveProduct(
  text: string,
  directory: Directory,
  { candidate = CANDIDATE, withoutFormats = false } = {},
): ProductResolution {
  const query = normalize(text);
  const products = searchable(directory, withoutFormats);
  const exact = products.filter((p) => isExact(query, p));
  if (exact.length === 1) return { kind: 'ok', product: exact[0]! };
  if (exact.length > 1)
    return { kind: 'choose_product', options: exact.slice(0, 5) };
  const scored = products
    .map((product) => ({
      product,
      score: tokenScore(
        query,
        normalize(`${product.brandName} ${product.name}`),
      ),
    }))
    .sort((a, b) => b.score - a.score);
  const [first, second] = scored;
  if (
    first &&
    first.score >= ACCEPT &&
    first.score - (second?.score ?? 0) >= MARGIN
  )
    return { kind: 'ok', product: first.product };
  const candidates = scored.filter((s) => s.score >= candidate);
  if (candidates.length)
    return {
      kind: 'choose_product',
      options: candidates.slice(0, 5).map((s) => s.product),
    };
  return {
    kind: 'not_found',
    closest: scored
      .filter((s) => s.score > 0.3)
      .slice(0, 3)
      .map((s) => productLabel(s.product)),
  };
}

function findPinned(
  directory: Directory,
  variantId: string | undefined,
): { product: DirectoryProduct; variant: DirectoryVariant } | null {
  if (!variantId) return null;
  for (const product of searchable(directory)) {
    const variant = product.variants.find(
      (v) => v.variantId === variantId && v.active,
    );
    if (variant) return { product, variant };
  }
  return null;
}

function chooseVariant(
  product: DirectoryProduct,
  sizeMl: number | null,
): RefResolution {
  const active = product.variants.filter((v) => v.active);
  if (sizeMl !== null) {
    const sized = active.find((v) => v.sizeMl === sizeMl);
    if (sized) return { kind: 'ok', product, variant: sized };
  }
  if (active.length === 1) return { kind: 'ok', product, variant: active[0]! };
  return { kind: 'choose_variant', product, options: active };
}

/** Una pista puede fijar un formato o, si el usuario eligió perfume, el perfume. */
function pinnedProduct(
  directory: Directory,
  id: string | undefined,
): DirectoryProduct | null {
  if (!id) return null;
  return searchable(directory).find((p) => p.productId === id) ?? null;
}

/** Un formato concreto a partir de lo que se escribió. */
export function resolveRef(
  ref: ProductRef,
  directory: Directory,
  pins: Record<string, string>,
): RefResolution {
  const pin = pins[normalize(ref.text)];
  const pinned = findPinned(directory, pin);
  if (pinned) return { kind: 'ok', ...pinned };
  const product = pinnedProduct(directory, pin);
  if (product) return chooseVariant(product, ref.sizeMl);
  const found = resolveProduct(ref.text, directory);
  if (found.kind !== 'ok') return found;
  return chooseVariant(found.product, ref.sizeMl);
}

function matchBrand(
  text: string,
  directory: Directory,
): { kind: 'ok'; brandId: string } | { kind: 'none'; closest: string[] } {
  const query = normalize(text);
  const brands = new Map<string, string>();
  for (const p of searchable(directory)) brands.set(p.brandId, p.brandName);
  const scored = [...brands]
    .map(([brandId, name]) => ({
      brandId,
      name,
      score: Math.max(
        similarity(query, normalize(name)),
        tokenScore(query, normalize(name)),
      ),
    }))
    .sort((a, b) => b.score - a.score);
  const [first, second] = scored;
  if (
    first &&
    first.score >= BRAND_ACCEPT &&
    (first.score === 1 || first.score - (second?.score ?? 0) >= MARGIN)
  )
    return { kind: 'ok', brandId: first.brandId };
  return {
    kind: 'none',
    closest: scored
      .filter((s) => s.score > 0.3)
      .slice(0, 3)
      .map((s) => s.name),
  };
}

function activeItems(products: readonly DirectoryProduct[]): GroupItem[] {
  return products.flatMap((product) =>
    product.variants
      .filter((variant) => variant.active)
      .map((variant) => ({ product, variant })),
  );
}

/** Formatos de un grupo (temporada, familia, casa, lista o todos). */
export function resolveGroup(
  group: GroupSelector,
  directory: Directory,
  includeDrafts: boolean,
  pins: Record<string, string>,
): GroupResolution {
  const eligible = searchable(directory).filter(
    (p) => p.status === 'published' || (includeDrafts && p.status === 'draft'),
  );
  const missingProfile = eligible.filter((p) => !p.hasProfile).length;
  switch (group.kind) {
    case 'all':
      return { kind: 'ok', variants: activeItems(eligible), missingProfile: 0 };
    case 'season':
      return {
        kind: 'ok',
        variants: activeItems(
          eligible.filter((p) => p.seasons.includes(group.season)),
        ),
        missingProfile,
      };
    case 'family':
      return {
        kind: 'ok',
        variants: activeItems(
          eligible.filter((p) => p.families.includes(group.family)),
        ),
        missingProfile,
      };
    case 'brand': {
      const brand = matchBrand(group.text, directory);
      if (brand.kind === 'none')
        return { kind: 'unknown_brand', closest: brand.closest };
      return {
        kind: 'ok',
        variants: activeItems(
          eligible.filter((p) => p.brandId === brand.brandId),
        ),
        missingProfile: 0,
      };
    }
    case 'products': {
      // Un solo nombre que es exactamente una casa (y no un perfume) es la casa.
      const only = group.refs.length === 1 ? group.refs[0]! : null;
      if (only && only.sizeMl === null) {
        const query = normalize(only.text);
        const isBrand = searchable(directory).some(
          (p) => normalize(p.brandName) === query,
        );
        const isProduct = searchable(directory).some((p) => isExact(query, p));
        if (isBrand && !isProduct)
          return resolveGroup(
            { kind: 'brand', text: only.text },
            directory,
            includeDrafts,
            pins,
          );
      }
      const items: GroupItem[] = [];
      for (const ref of group.refs) {
        const pin = pins[normalize(ref.text)];
        const pinned = findPinned(directory, pin);
        if (pinned) {
          items.push(pinned);
          continue;
        }
        const product = pinnedProduct(directory, pin);
        const found: ProductResolution = product
          ? { kind: 'ok', product }
          : resolveProduct(ref.text, directory);
        if (found.kind !== 'ok')
          return { kind: 'unresolved', ref, resolution: found };
        if (ref.sizeMl === null) {
          items.push(...activeItems([found.product]));
          continue;
        }
        const variant = chooseVariant(found.product, ref.sizeMl);
        if (variant.kind !== 'ok')
          return { kind: 'unresolved', ref, resolution: variant };
        items.push({ product: variant.product, variant: variant.variant });
      }
      const unique = new Map(items.map((i) => [i.variant.variantId, i]));
      return { kind: 'ok', variants: [...unique.values()], missingProfile: 0 };
    }
  }
}

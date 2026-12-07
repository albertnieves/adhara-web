import type { Cents } from '@/lib/money';

export const CONCENTRATIONS = [
  'EDC',
  'EDT',
  'EDP',
  'PARFUM',
  'EXTRAIT',
  'OIL',
  'OTHER',
] as const;
export type Concentration = (typeof CONCENTRATIONS)[number];

/** Nombres en el panel (en la tienda vienen de messages/). */
export const CONCENTRATION_NAMES: Record<Concentration, string> = {
  EDC: 'Eau de Cologne',
  EDT: 'Eau de Toilette',
  EDP: 'Eau de Parfum',
  PARFUM: 'Parfum',
  EXTRAIT: 'Extrait de Parfum',
  OIL: 'Aceite perfumado',
  OTHER: 'Otra',
};

export const AUDIENCES = ['women', 'men', 'unisex'] as const;
export type Audience = (typeof AUDIENCES)[number];

/** Perfumería árabe o cosmética coreana y japonesa (DECISIONS §202). */
export const PRODUCT_KINDS = ['perfume', 'cosmetic'] as const;
export type ProductKind = (typeof PRODUCT_KINDS)[number];

export function isProductKind(value: unknown): value is ProductKind {
  return PRODUCT_KINDS.includes(value as ProductKind);
}

/** Ficha de un producto en la tienda: perfume o cosmético. */
export function productHref(product: {
  kind: ProductKind;
  slug: string;
}):
  | { pathname: '/perfume/[slug]'; params: { slug: string } }
  | { pathname: '/cosmetica/[slug]'; params: { slug: string } } {
  const params = { slug: product.slug };
  return product.kind === 'cosmetic'
    ? { pathname: '/cosmetica/[slug]', params }
    : { pathname: '/perfume/[slug]', params };
}

export const PRODUCT_STATUSES = ['draft', 'published', 'archived'] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const AVAILABILITY = ['in_stock', 'low_stock', 'out_of_stock'] as const;
export type Availability = (typeof AVAILABILITY)[number];

/** Procedencia de una imagen (AGENTS.md: preservar procedencia y fuentes). */
export const MEDIA_ORIGINS = [
  'own_photo',
  'catalog_pdf',
  'brand_official',
  'generated_draft',
] as const;
export type MediaOrigin = (typeof MEDIA_ORIGINS)[number];

export type ProductVariant = {
  id: string;
  label: string | null;
  sizeMl: number | null;
  priceCents: Cents | null;
  compareAtCents: Cents | null;
  position: number;
};

export type ProductMedia = {
  url: string;
  alt: string | null;
  role: 'hero' | 'gallery' | 'box';
  origin: MediaOrigin;
  provisional: boolean;
  position: number;
};

export type StorefrontProduct = {
  id: string;
  kind: ProductKind;
  slug: string;
  name: string;
  brand: { slug: string; name: string };
  concentration: Concentration | null;
  audience: Audience | null;
  featured: boolean;
  position: number;
  unboxingScene: string | null;
  tagline: string | null;
  description: string | null;
  /** Idiomas con texto propio (frase o descripción). */
  translatedLocales: string[];
  variants: ProductVariant[];
  media: ProductMedia[];
};

/** PVP más bajo entre los formatos con precio; null si ninguno lo tiene aún. */
export function lowestPrice(product: StorefrontProduct): Cents | null {
  const prices = product.variants
    .map((variant) => variant.priceCents)
    .filter((price): price is Cents => price !== null);
  return prices.length ? Math.min(...prices) : null;
}

/** Una casa (marca) de la tienda con los perfumes que se ven de ella. */
export type StorefrontBrand = {
  slug: string;
  name: string;
  products: StorefrontProduct[];
};

/**
 * Casas con algún perfume en la lista, ordenadas por nombre. Cada una conserva
 * el orden en que llegan sus perfumes (el de la colección). Solo salen de los
 * perfumes que se ven: una casa sin publicados no tiene página.
 */
export function groupByBrand(products: StorefrontProduct[]): StorefrontBrand[] {
  const brands = new Map<string, StorefrontBrand>();
  for (const product of products) {
    const { slug, name } = product.brand;
    if (!slug) continue;
    const brand = brands.get(slug) ?? { slug, name, products: [] };
    brand.products.push(product);
    brands.set(slug, brand);
  }
  return [...brands.values()].sort((a, b) =>
    a.name.localeCompare(b.name, 'es'),
  );
}

/**
 * Perfumes agotados: todos sus formatos dicen `out_of_stock`. Si falta el
 * estado de alguno (la lectura falló o aún no hay niveles), no se da por
 * agotado: la tienda no esconde un perfume por un fallo puntual.
 */
export function soldOutProductIds(
  products: StorefrontProduct[],
  availability: Record<string, Availability>,
): Set<string> {
  return new Set(
    products
      .filter(
        (product) =>
          product.variants.length > 0 &&
          product.variants.every(
            (variant) => availability[variant.id] === 'out_of_stock',
          ),
      )
      .map((product) => product.id),
  );
}

/** Los que tienen existencias, delante; dentro de cada grupo, el mismo orden. */
export function availableFirst<T extends { id: string }>(
  products: T[],
  soldOut: ReadonlySet<string>,
): T[] {
  return [
    ...products.filter((product) => !soldOut.has(product.id)),
    ...products.filter((product) => soldOut.has(product.id)),
  ];
}

/** Imagen principal: la marcada como «hero»; si no, la primera por posición. */
export function heroMedia(product: StorefrontProduct): ProductMedia | null {
  const sorted = [...product.media].sort((a, b) => a.position - b.position);
  return sorted.find((media) => media.role === 'hero') ?? sorted[0] ?? null;
}

/** Etiqueta del formato: la escrita a mano o «100 ml». */
export function variantLabel(variant: ProductVariant): string {
  if (variant.label?.trim()) return variant.label.trim();
  return variant.sizeMl ? `${variant.sizeMl} ml` : '—';
}

/**
 * «Eau de Parfum · 100 ml»: concentración y formatos de la ficha, para la
 * descripción de buscadores. Solo datos del perfume; vacío si no hay ninguno.
 */
export function productDetails(
  product: Pick<StorefrontProduct, 'variants'>,
  concentrationLabel: string | null,
): string {
  const sizes = product.variants.map(variantLabel).filter((s) => s !== '—');
  return [concentrationLabel?.trim() || null, ...new Set(sizes)]
    .filter((part): part is string => Boolean(part))
    .join(' · ');
}

export function isConcentration(value: unknown): value is Concentration {
  return CONCENTRATIONS.includes(value as Concentration);
}

export function isAudience(value: unknown): value is Audience {
  return AUDIENCES.includes(value as Audience);
}

/** «Khamrah Qahwa» → «khamrah-qahwa» (sin acentos ni símbolos). */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

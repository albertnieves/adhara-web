import 'server-only';
import { draftMode } from 'next/headers';
import { cache } from 'react';
import { createSupabasePublicClient } from '@/lib/supabase/public';
import { fetchAll } from '@/lib/supabase/paginate';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { Availability, StorefrontProduct } from '../domain/product';
import type { Cosmetic, CosmeticLabel } from '../domain/cosmetics';
import {
  isCosmetic,
  toCosmeticLabel,
  toCosmeticProfile,
} from '../domain/cosmetics';
import { AVAILABILITY, isAudience, isConcentration } from '../domain/product';
import { withGeneratedProductImage } from '../domain/generated-product-images';
import type { ScentProfile } from '../domain/scent';
import { toScentProfile } from '../domain/scent';

/*
 * Lecturas de la tienda con el cliente anónimo: RLS solo devuelve productos
 * publicados, sus formatos activos, textos e imágenes. Sin Supabase configurado
 * (CI, local sin .env) la tienda muestra la colección vacía.
 *
 * Vista previa del personal (Draft Mode, activada desde el panel): se lee con
 * la sesión del usuario y se piden también los borradores; RLS decide qué
 * devuelve, así que sin sesión de personal solo llega lo publicado. Next no
 * guarda estas páginas en la caché ISR.
 */

const PRODUCT_SELECT =
  'id, slug, name, concentration, audience, featured, position, unboxing_scene, category, origin, cosmetic_type, skin_types, ingredients, pao_months, brand:brands!inner(slug, name), variants:product_variants(id, label, size_ml, retail_price_cents, compare_at_price_cents, position), media:product_media(url, alt, role, origin, provisional, position), translations:product_translations(locale, tagline, description)';

type Row = {
  id: string;
  slug: string;
  name: string;
  concentration: string | null;
  audience: string | null;
  featured: boolean;
  position: number;
  unboxing_scene: string | null;
  category: string;
  origin: string | null;
  cosmetic_type: string | null;
  skin_types: string[];
  ingredients: string | null;
  pao_months: number | null;
  brand: { slug: string; name: string } | null;
  variants: {
    id: string;
    label: string | null;
    size_ml: number | null;
    retail_price_cents: number | null;
    compare_at_price_cents: number | null;
    position: number;
  }[];
  media: {
    url: string;
    alt: string | null;
    role: string;
    origin: string;
    provisional: boolean;
    position: number;
  }[];
  translations: {
    locale: string;
    tagline: string | null;
    description: string | null;
  }[];
};

function toProduct(row: Row, locale: string): StorefrontProduct {
  const text = row.translations.find((t) => t.locale === locale);
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    brand: row.brand ?? { slug: '', name: '' },
    concentration: isConcentration(row.concentration)
      ? row.concentration
      : null,
    audience: isAudience(row.audience) ? row.audience : null,
    featured: row.featured,
    position: row.position,
    unboxingScene: row.unboxing_scene,
    cosmetic: toCosmeticProfile(row),
    tagline: text?.tagline ?? null,
    description: text?.description ?? null,
    translatedLocales: row.translations
      .filter((t) => t.tagline || t.description)
      .map((t) => t.locale),
    variants: row.variants
      .map((v) => ({
        id: v.id,
        label: v.label,
        sizeMl: v.size_ml,
        priceCents: v.retail_price_cents,
        compareAtCents: v.compare_at_price_cents,
        position: v.position,
      }))
      .sort((a, b) => a.position - b.position),
    media: row.media
      .map((m) => ({
        url: m.url,
        alt: m.alt,
        role: m.role as StorefrontProduct['media'][number]['role'],
        origin: m.origin as StorefrontProduct['media'][number]['origin'],
        provisional: m.provisional,
        position: m.position,
      }))
      .sort((a, b) => a.position - b.position),
  };
}

function byCollectionOrder(a: StorefrontProduct, b: StorefrontProduct) {
  if (a.featured !== b.featured) return a.featured ? -1 : 1;
  if (a.position !== b.position) return a.position - b.position;
  return a.name.localeCompare(b.name, 'es');
}

const PUBLIC_STATUSES = ['published'];
const PREVIEW_STATUSES = ['draft', 'published'];

async function storefrontSource() {
  if ((await draftMode()).isEnabled) {
    const supabase = await createSupabaseServerClient();
    if (supabase) return { supabase, statuses: PREVIEW_STATUSES };
  }
  const supabase = createSupabasePublicClient();
  return supabase ? { supabase, statuses: PUBLIC_STATUSES } : null;
}

/** Todo lo que la tienda enseña: perfumes y cosmética (la búsqueda). */
export const listAllProducts = cache(
  async (locale: string): Promise<StorefrontProduct[]> => {
    const source = await storefrontSource();
    if (!source) return [];
    try {
      const data = await fetchAll((from, to) =>
        source.supabase
          .from('products')
          .select(PRODUCT_SELECT)
          .in('status', source.statuses)
          // RLS ya lo limita para el público; en vista previa el personal ve todo.
          .eq('variants.active', true)
          .order('id')
          .range(from, to),
      );
      return data
        .map((row) => withGeneratedProductImage(toProduct(row, locale)))
        .sort(byCollectionOrder);
    } catch (error) {
      console.error('[catalog] no se pudo leer la colección', error);
      return [];
    }
  },
);

/**
 * La colección: solo perfumes. La cosmética tiene su sección (§209) y no sale
 * en la portada, las casas, el catálogo olfativo ni el recorrido.
 */
export async function listStorefrontProducts(
  locale: string,
): Promise<StorefrontProduct[]> {
  return (await listAllProducts(locale)).filter(
    (product) => !isCosmetic(product),
  );
}

/** Cosmética coreana y japonesa (§209). */
export async function listCosmetics(
  locale: string,
): Promise<Cosmetic<StorefrontProduct>[]> {
  return (await listAllProducts(locale)).filter(isCosmetic);
}

/**
 * Lo publicado con el cliente anónimo, sin mirar Draft Mode: para lo que sale
 * de la tienda (el feed de productos, §180), nunca con borradores.
 */
export async function listPublishedProducts(
  locale: string,
): Promise<StorefrontProduct[]> {
  const supabase = createSupabasePublicClient();
  if (!supabase) return [];
  const data = await fetchAll((from, to) =>
    supabase
      .from('products')
      .select(PRODUCT_SELECT)
      .eq('status', 'published')
      .eq('variants.active', true)
      .order('id')
      .range(from, to),
  );
  return data.map((row) => toProduct(row, locale)).sort(byCollectionOrder);
}

export const getStorefrontProduct = cache(
  async (slug: string, locale: string): Promise<StorefrontProduct | null> => {
    const source = await storefrontSource();
    if (!source) return null;
    const { data, error } = await source.supabase
      .from('products')
      .select(PRODUCT_SELECT)
      .in('status', source.statuses)
      // RLS ya lo limita para el público; en vista previa el personal ve todo.
      .eq('variants.active', true)
      .eq('slug', slug)
      .maybeSingle();
    if (error) {
      console.error('[catalog] no se pudo leer el producto', error.message);
      return null;
    }
    return data ? withGeneratedProductImage(toProduct(data, locale)) : null;
  },
);

/**
 * Modo de empleo, advertencias y persona responsable de una cosmética. Aparte
 * de `PRODUCT_SELECT`: son textos largos y las rejillas no los usan.
 */
export async function getCosmeticLabel(
  productId: string,
  locale: string,
): Promise<CosmeticLabel | null> {
  const source = await storefrontSource();
  if (!source) return null;
  const { data, error } = await source.supabase
    .from('products')
    .select(
      'responsible_person, translations:product_translations(locale, usage, warnings)',
    )
    .in('status', source.statuses)
    .eq('id', productId)
    .maybeSingle();
  // Sin las advertencias no se enseña la ficha a medias: que falle y reintente.
  if (error) throw new Error(`No se pudo leer la etiqueta: ${error.message}`);
  return data ? toCosmeticLabel(data, locale) : null;
}

/** Estado de disponibilidad por formato (nunca unidades exactas). */
export async function getAvailability(
  productIds: string[],
  {
    strict = false,
  }: {
    /**
     * Lanza si la lectura falla en vez de devolver vacío (todo agotado). Para
     * el feed de productos, que no debe publicar un catálogo agotado por un
     * fallo puntual (§183).
     */
    strict?: boolean;
  } = {},
): Promise<Record<string, Availability>> {
  const supabase = createSupabasePublicClient();
  if (!supabase || productIds.length === 0) return {};
  const { data, error } = await supabase.rpc('storefront_availability', {
    p_product_ids: productIds,
  });
  if (error) {
    if (strict)
      throw new Error(`No se pudo leer la disponibilidad: ${error.message}`);
    console.error('[catalog] no se pudo leer la disponibilidad', error.message);
    return {};
  }
  return Object.fromEntries(
    data
      .filter((row) => AVAILABILITY.includes(row.status as Availability))
      .map((row) => [row.variant_id, row.status as Availability]),
  );
}

const SCENT_SELECT =
  'product_id, top_notes, heart_notes, base_notes, key_notes, families, seasons, times_of_day, source_url';

/**
 * Perfiles olfativos por perfume (catálogo olfativo). RLS solo devuelve los de
 * perfumes publicados, o también borradores en la vista previa del personal.
 * Si la lectura falla, el catálogo se muestra sin perfiles.
 */
export const listScentProfiles = cache(
  async (): Promise<Record<string, ScentProfile>> => {
    const source = await storefrontSource();
    if (!source) return {};
    try {
      const data = await fetchAll((from, to) =>
        source.supabase
          .from('product_scent_profiles')
          .select(SCENT_SELECT)
          .order('product_id')
          .range(from, to),
      );
      return Object.fromEntries(
        data.map((row) => [row.product_id, toScentProfile(row)]),
      );
    } catch (error) {
      console.error('[catalog] no se pudieron leer los perfiles', error);
      return {};
    }
  },
);

export const getScentProfile = cache(
  async (productId: string): Promise<ScentProfile | null> => {
    const source = await storefrontSource();
    if (!source) return null;
    const { data, error } = await source.supabase
      .from('product_scent_profiles')
      .select(SCENT_SELECT)
      .eq('product_id', productId)
      .maybeSingle();
    if (error) {
      console.error('[catalog] no se pudo leer el perfil', error.message);
      return null;
    }
    return data ? toScentProfile(data) : null;
  },
);

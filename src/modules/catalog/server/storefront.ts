import 'server-only';
import { draftMode } from 'next/headers';
import { cache } from 'react';
import { createSupabasePublicClient } from '@/lib/supabase/public';
import { fetchAll } from '@/lib/supabase/paginate';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type {
  Availability,
  ProductKind,
  StorefrontProduct,
} from '../domain/product';
import {
  AVAILABILITY,
  isAudience,
  isConcentration,
  isProductKind,
} from '../domain/product';
import type { CosmeticTexts, StorefrontCosmetic } from '../domain/cosmetic';
import {
  isCosmeticCategory,
  isOriginCountry,
  isRoutineStep,
  isSkinType,
} from '../domain/cosmetic';
import { withGeneratedProductImage } from '../domain/generated-product-images';
import type { ScentProfile } from '../domain/scent';
import { toScentProfile } from '../domain/scent';

/*
 * Lecturas de la tienda con el cliente anónimo: RLS solo devuelve perfumes
 * publicados, sus formatos activos, textos e imágenes. Sin Supabase configurado
 * (CI, local sin .env) la tienda muestra la colección vacía.
 *
 * Vista previa del personal (Draft Mode, activada desde el panel): se lee con
 * la sesión del usuario y se piden también los borradores; RLS decide qué
 * devuelve, así que sin sesión de personal solo llega lo publicado. Next no
 * guarda estas páginas en la caché ISR.
 */

const PRODUCT_SELECT =
  'id, kind, slug, name, concentration, audience, featured, position, unboxing_scene, brand:brands!inner(slug, name), variants:product_variants(id, label, size_ml, retail_price_cents, compare_at_price_cents, position), media:product_media(url, alt, role, origin, provisional, position), translations:product_translations(locale, tagline, description)';

type Row = {
  id: string;
  kind: string;
  slug: string;
  name: string;
  concentration: string | null;
  audience: string | null;
  featured: boolean;
  position: number;
  unboxing_scene: string | null;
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
    kind: isProductKind(row.kind) ? row.kind : 'perfume',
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

/**
 * Perfumes de la tienda (colección, casas, catálogo y recorrido olfativos,
 * portada y búsqueda). La cosmética se lee con listStorefrontCosmetics.
 */
export const listStorefrontProducts = cache(
  async (locale: string): Promise<StorefrontProduct[]> => {
    const source = await storefrontSource();
    if (!source) return [];
    try {
      const data = await fetchAll((from, to) =>
        source.supabase
          .from('products')
          .select(PRODUCT_SELECT)
          .eq('kind', 'perfume' satisfies ProductKind)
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
 * Lo publicado con el cliente anónimo, sin mirar Draft Mode: para lo que sale
 * de la tienda (el feed de productos, §180), nunca con borradores. Perfumes y
 * cosméticos; cada uno lleva su tipo para enlazar su ficha.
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
      .eq('kind', 'perfume' satisfies ProductKind)
      .in('status', source.statuses)
      // RLS ya lo limita para el público; en vista previa el personal ve todo.
      .eq('variants.active', true)
      .eq('slug', slug)
      .maybeSingle();
    if (error) {
      console.error('[catalog] no se pudo leer el perfume', error.message);
      return null;
    }
    return data ? withGeneratedProductImage(toProduct(data, locale)) : null;
  },
);

/*
 * Cosmética (DECISIONS §202): los mismos datos que un perfume más sus datos de
 * cosmética (sin ellos no sale: la publicación los exige) y sus textos.
 */
const COSMETIC_SELECT = `${PRODUCT_SELECT}, cosmetic:product_cosmetic_details!inner(category, routine_step, origin_country, skin_types, pao_months, inci, responsible_person), cosmetic_texts:product_cosmetic_translations(locale, texture, purpose, usage, warnings)`;

type CosmeticRow = Row & {
  cosmetic: {
    category: string;
    routine_step: number | null;
    origin_country: string;
    skin_types: string[];
    pao_months: number | null;
    inci: string | null;
    responsible_person: string | null;
  } | null;
  cosmetic_texts: {
    locale: string;
    texture: string | null;
    purpose: string | null;
    usage: string | null;
    warnings: string | null;
  }[];
};

const clean = (text: string | null | undefined) => text?.trim() || null;

/** Cada texto en el idioma pedido o, si falta, en español (el obligatorio). */
function cosmeticTexts(
  rows: CosmeticRow['cosmetic_texts'],
  locale: string,
): CosmeticTexts | null {
  const own = rows.find((row) => row.locale === locale);
  const es = rows.find((row) => row.locale === 'es');
  if (!own && !es) return null;
  const pick = (key: keyof CosmeticTexts) =>
    clean(own?.[key]) ?? clean(es?.[key]);
  return {
    texture: pick('texture'),
    purpose: pick('purpose'),
    usage: pick('usage'),
    warnings: pick('warnings'),
  };
}

function toCosmetic(
  row: CosmeticRow,
  locale: string,
): StorefrontCosmetic | null {
  const details = row.cosmetic;
  if (
    !details ||
    !isCosmeticCategory(details.category) ||
    !isOriginCountry(details.origin_country)
  )
    return null;
  return {
    ...withGeneratedProductImage(toProduct(row, locale)),
    kind: 'cosmetic',
    cosmetic: {
      category: details.category,
      routineStep: isRoutineStep(details.routine_step)
        ? details.routine_step
        : null,
      originCountry: details.origin_country,
      skinTypes: details.skin_types.filter(isSkinType),
      paoMonths: details.pao_months,
      inci: clean(details.inci),
      responsiblePerson: clean(details.responsible_person),
    },
    texts: cosmeticTexts(row.cosmetic_texts, locale),
  };
}

export const listStorefrontCosmetics = cache(
  async (locale: string): Promise<StorefrontCosmetic[]> => {
    const source = await storefrontSource();
    if (!source) return [];
    try {
      const data = await fetchAll((from, to) =>
        source.supabase
          .from('products')
          .select(COSMETIC_SELECT)
          .eq('kind', 'cosmetic' satisfies ProductKind)
          .in('status', source.statuses)
          .eq('variants.active', true)
          .order('id')
          .range(from, to),
      );
      return data
        .map((row) => toCosmetic(row, locale))
        .filter((item): item is StorefrontCosmetic => item !== null)
        .sort(byCollectionOrder);
    } catch (error) {
      console.error('[catalog] no se pudo leer la cosmética', error);
      return [];
    }
  },
);

export const getStorefrontCosmetic = cache(
  async (slug: string, locale: string): Promise<StorefrontCosmetic | null> => {
    const source = await storefrontSource();
    if (!source) return null;
    const { data, error } = await source.supabase
      .from('products')
      .select(COSMETIC_SELECT)
      .eq('kind', 'cosmetic' satisfies ProductKind)
      .in('status', source.statuses)
      .eq('variants.active', true)
      .eq('slug', slug)
      .maybeSingle();
    if (error) {
      console.error('[catalog] no se pudo leer el cosmético', error.message);
      return null;
    }
    return data ? toCosmetic(data, locale) : null;
  },
);

/**
 * Si hay cosmética publicada: el menú, el pie, la portada y el mapa del sitio
 * solo enlazan la sección entonces. Siempre con el cliente anónimo (la vista
 * previa del personal no enseña la sección al público).
 */
export const hasPublishedCosmetics = cache(async (): Promise<boolean> => {
  const supabase = createSupabasePublicClient();
  if (!supabase) return false;
  const { count, error } = await supabase
    .from('products')
    .select('id, cosmetic:product_cosmetic_details!inner(product_id)', {
      count: 'exact',
      head: true,
    })
    .eq('kind', 'cosmetic' satisfies ProductKind)
    .eq('status', 'published');
  if (error) {
    console.error('[catalog] no se pudo saber si hay cosmética', error.message);
    return false;
  }
  return (count ?? 0) > 0;
});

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

import { z } from 'zod';
import type { StorefrontProduct } from './product';
import { normalizeSearch } from './scent';

/** Vocabulario de product_cosmetic_details (mismos valores que sus check). */
export const COSMETIC_CATEGORIES = [
  'cleanser',
  'toner',
  'essence_serum',
  'cream',
  'sunscreen',
  'mask',
  'lip',
  'eye',
  'other',
] as const;
export type CosmeticCategory = (typeof COSMETIC_CATEGORIES)[number];

/** 1 limpiar, 2 tonificar, 3 tratar, 4 hidratar, 5 proteger. */
export const ROUTINE_STEPS = [1, 2, 3, 4, 5] as const;
export type RoutineStep = (typeof ROUTINE_STEPS)[number];

export const ORIGIN_COUNTRIES = ['KR', 'JP'] as const;
export type OriginCountry = (typeof ORIGIN_COUNTRIES)[number];

export const SKIN_TYPES = [
  'normal',
  'dry',
  'oily',
  'combination',
  'sensitive',
  'dull',
] as const;
export type SkinType = (typeof SKIN_TYPES)[number];

/** Nombres en el panel (en la tienda vienen de messages/). */
export const COSMETIC_CATEGORY_NAMES: Record<CosmeticCategory, string> = {
  cleanser: 'Limpiador',
  toner: 'Tónico',
  essence_serum: 'Esencia o sérum',
  cream: 'Crema',
  sunscreen: 'Protector solar',
  mask: 'Mascarilla',
  lip: 'Labios',
  eye: 'Contorno de ojos',
  other: 'Otro',
};
export const ROUTINE_STEP_NAMES: Record<RoutineStep, string> = {
  1: '1 · Limpiar',
  2: '2 · Tonificar',
  3: '3 · Tratar',
  4: '4 · Hidratar',
  5: '5 · Proteger',
};
export const ORIGIN_COUNTRY_NAMES: Record<OriginCountry, string> = {
  KR: 'Corea',
  JP: 'Japón',
};
export const SKIN_TYPE_NAMES: Record<SkinType, string> = {
  normal: 'Normal',
  dry: 'Seca',
  oily: 'Grasa',
  combination: 'Mixta',
  sensitive: 'Sensible',
  dull: 'Apagada',
};

export function isCosmeticCategory(value: unknown): value is CosmeticCategory {
  return COSMETIC_CATEGORIES.includes(value as CosmeticCategory);
}
export function isRoutineStep(value: unknown): value is RoutineStep {
  return ROUTINE_STEPS.includes(value as RoutineStep);
}
export function isOriginCountry(value: unknown): value is OriginCountry {
  return ORIGIN_COUNTRIES.includes(value as OriginCountry);
}
export function isSkinType(value: unknown): value is SkinType {
  return SKIN_TYPES.includes(value as SkinType);
}

export type CosmeticDetails = {
  category: CosmeticCategory;
  routineStep: RoutineStep | null;
  originCountry: OriginCountry;
  /** Vacío: la fuente no lo concreta (vale para todo tipo de piel). */
  skinTypes: SkinType[];
  paoMonths: number | null;
  inci: string | null;
  responsiblePerson: string | null;
};

/** Textos de la ficha en un idioma (con el español de respaldo, como los del perfume). */
export type CosmeticTexts = {
  texture: string | null;
  purpose: string | null;
  usage: string | null;
  warnings: string | null;
};

export type StorefrontCosmetic = StorefrontProduct & {
  cosmetic: CosmeticDetails;
  texts: CosmeticTexts | null;
};

export type CosmeticFilters = {
  origin?: OriginCountry | null;
  category?: CosmeticCategory | null;
  step?: RoutineStep | null;
  skinType?: SkinType | null;
  query?: string;
};

/** Filtros de la sección; conserva el orden de llegada. */
export function filterCosmetics<T extends StorefrontCosmetic>(
  list: T[],
  filters: CosmeticFilters,
): T[] {
  const q = normalizeSearch(filters.query ?? '');
  return list.filter(({ cosmetic, name, brand }) => {
    if (filters.origin && cosmetic.originCountry !== filters.origin)
      return false;
    if (filters.category && cosmetic.category !== filters.category)
      return false;
    if (filters.step && cosmetic.routineStep !== filters.step) return false;
    if (
      filters.skinType &&
      cosmetic.skinTypes.length > 0 &&
      !cosmetic.skinTypes.includes(filters.skinType)
    ) {
      return false;
    }
    if (q && !normalizeSearch(`${name} ${brand.name}`).includes(q))
      return false;
    return true;
  });
}

/**
 * «Completa la rutina»: uno por cada otro paso de la rutina (con existencias
 * antes que agotados), ordenados por paso y con los agotados al final.
 */
export function routineCompanions<T extends StorefrontCosmetic>(
  product: StorefrontCosmetic,
  all: T[],
  soldOut: ReadonlySet<string>,
  limit = 4,
): T[] {
  const candidates = all
    .map((item, index) => ({ item, index }))
    .filter(
      ({ item }) =>
        item.id !== product.id &&
        item.cosmetic.routineStep !== null &&
        item.cosmetic.routineStep !== product.cosmetic.routineStep,
    )
    .sort(
      (a, b) =>
        Number(soldOut.has(a.item.id)) - Number(soldOut.has(b.item.id)) ||
        (a.item.cosmetic.routineStep ?? 0) -
          (b.item.cosmetic.routineStep ?? 0) ||
        a.index - b.index,
    );
  const byStep = new Map<number, T>();
  for (const { item } of candidates) {
    const step = item.cosmetic.routineStep ?? 0;
    if (!byStep.has(step)) byStep.set(step, item);
  }
  return [...byStep.values()]
    .sort(
      (a, b) =>
        Number(soldOut.has(a.id)) - Number(soldOut.has(b.id)) ||
        (a.cosmetic.routineStep ?? 0) - (b.cosmetic.routineStep ?? 0),
    )
    .slice(0, limit);
}

const emptyToNull = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? null : value;

const cosmeticDetailsInput = z.object({
  category: z.enum(COSMETIC_CATEGORIES, { error: 'Elige la categoría.' }),
  routine_step: z.preprocess(
    emptyToNull,
    z.coerce
      .number()
      .int()
      .min(1)
      .max(5, { error: 'El paso de la rutina va de 1 a 5.' })
      .nullable(),
  ),
  origin_country: z.enum(ORIGIN_COUNTRIES, {
    error: 'Elige el origen: Corea o Japón.',
  }),
  skin_types: z.array(z.enum(SKIN_TYPES, { error: 'Tipo de piel no válido.' })),
  pao_months: z.preprocess(
    emptyToNull,
    z.coerce
      .number({ error: 'Los meses tras abrir van de 1 a 60.' })
      .int({ error: 'Los meses tras abrir van de 1 a 60.' })
      .min(1, { error: 'Los meses tras abrir van de 1 a 60.' })
      .max(60, { error: 'Los meses tras abrir van de 1 a 60.' })
      .nullable(),
  ),
  inci: z
    .string()
    .trim()
    .max(8000, { error: 'El INCI admite hasta 8000 caracteres.' })
    .transform((value) => value || null),
  responsible_person: z
    .string()
    .trim()
    .max(500, { error: 'La persona responsable admite hasta 500 caracteres.' })
    .transform((value) => value || null),
});

export type CosmeticDetailsRow = z.infer<typeof cosmeticDetailsInput>;

/**
 * Datos de cosmética del panel, con los nombres de las columnas. Un borrador
 * puede guardarse sin INCI ni responsable; la base los exige al publicar.
 */
export function parseCosmeticDetails(raw: {
  category: unknown;
  routineStep: unknown;
  originCountry: unknown;
  skinTypes: unknown[];
  paoMonths: unknown;
  inci: unknown;
  responsiblePerson: unknown;
}): { ok: true; data: CosmeticDetailsRow } | { ok: false; error: string } {
  const parsed = cosmeticDetailsInput.safeParse({
    category: raw.category,
    routine_step: raw.routineStep,
    origin_country: raw.originCountry,
    skin_types: raw.skinTypes,
    pao_months: raw.paoMonths,
    inci: raw.inci ?? '',
    responsible_person: raw.responsiblePerson ?? '',
  });
  if (parsed.success) return { ok: true, data: parsed.data };
  return {
    ok: false,
    error: parsed.error.issues[0]?.message ?? 'Revisa los datos de cosmética.',
  };
}

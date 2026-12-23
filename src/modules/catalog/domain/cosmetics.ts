/**
 * Cosmética coreana y japonesa (DECISIONS §206). Los valores son los de los
 * CHECK de `products` (migración 20261223120000).
 */
export const PRODUCT_CATEGORIES = ['perfume', 'cosmetic'] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const COSMETIC_ORIGINS = ['korea', 'japan'] as const;
export type CosmeticOrigin = (typeof COSMETIC_ORIGINS)[number];

/** En el orden en que se usan; los que no son de la rutina facial, al final. */
export const COSMETIC_TYPES = [
  'cleanser',
  'exfoliant',
  'toner',
  'essence',
  'serum',
  'mask',
  'eye_care',
  'moisturizer',
  'sunscreen',
  'lip_care',
  'makeup',
  'body',
  'hair',
  'set',
] as const;
export type CosmeticType = (typeof COSMETIC_TYPES)[number];

export const SKIN_TYPES = [
  'all',
  'dry',
  'oily',
  'combination',
  'sensitive',
  'mature',
] as const;
export type SkinType = (typeof SKIN_TYPES)[number];

/** Los cinco pasos de la rutina, en orden: las cinco ondas de la gota. */
export const ROUTINE_STEPS = [
  'cleanse',
  'prepare',
  'treat',
  'moisturize',
  'protect',
] as const;
export type RoutineStep = (typeof ROUTINE_STEPS)[number];

/** `null`: cuidados fuera de la rutina facial (labios, cuerpo, cabello…). */
const STEP_OF: Record<CosmeticType, RoutineStep | null> = {
  cleanser: 'cleanse',
  exfoliant: 'cleanse',
  toner: 'prepare',
  essence: 'prepare',
  serum: 'treat',
  mask: 'treat',
  eye_care: 'treat',
  moisturizer: 'moisturize',
  sunscreen: 'protect',
  lip_care: null,
  makeup: null,
  body: null,
  hair: null,
  set: null,
};

export function routineStep(type: CosmeticType): RoutineStep | null {
  return STEP_OF[type];
}

/** Nombres en el panel (en la tienda vienen de messages/). */
export const CATEGORY_NAMES: Record<ProductCategory, string> = {
  perfume: 'Perfume',
  cosmetic: 'Cosmética',
};
export const ORIGIN_NAMES: Record<CosmeticOrigin, string> = {
  korea: 'Corea',
  japan: 'Japón',
};
export const COSMETIC_TYPE_NAMES: Record<CosmeticType, string> = {
  cleanser: 'Limpiador',
  exfoliant: 'Exfoliante',
  toner: 'Tónico',
  essence: 'Esencia',
  serum: 'Sérum',
  mask: 'Mascarilla',
  eye_care: 'Contorno de ojos',
  moisturizer: 'Crema hidratante',
  sunscreen: 'Protector solar',
  lip_care: 'Cuidado de labios',
  makeup: 'Maquillaje',
  body: 'Cuidado corporal',
  hair: 'Cuidado del cabello',
  set: 'Kit',
};
export const SKIN_TYPE_NAMES: Record<SkinType, string> = {
  all: 'Todo tipo de piel',
  dry: 'Seca',
  oily: 'Grasa',
  combination: 'Mixta',
  sensitive: 'Sensible',
  mature: 'Madura',
};
export const ROUTINE_STEP_NAMES: Record<RoutineStep, string> = {
  cleanse: 'Limpiar',
  prepare: 'Preparar',
  treat: 'Tratar',
  moisturize: 'Hidratar',
  protect: 'Proteger',
};

export type CosmeticProfile = {
  /** Obligatorios al publicar; null solo en un borrador (vista previa). */
  origin: CosmeticOrigin | null;
  type: CosmeticType | null;
  skinTypes: SkinType[];
  /** Lista INCI, tal como viene en el envase. */
  ingredients: string | null;
  /** Meses de uso una vez abierto. */
  paoMonths: number | null;
};

export function isCosmeticOrigin(value: unknown): value is CosmeticOrigin {
  return COSMETIC_ORIGINS.includes(value as CosmeticOrigin);
}
export function isCosmeticType(value: unknown): value is CosmeticType {
  return COSMETIC_TYPES.includes(value as CosmeticType);
}
export function isSkinType(value: unknown): value is SkinType {
  return SKIN_TYPES.includes(value as SkinType);
}

/** Datos de cosmética de una fila de `products`; null si es un perfume. */
export function toCosmeticProfile(row: {
  category: string;
  origin: string | null;
  cosmetic_type: string | null;
  skin_types: string[];
  ingredients: string | null;
  pao_months: number | null;
}): CosmeticProfile | null {
  if (row.category !== 'cosmetic') return null;
  return {
    origin: isCosmeticOrigin(row.origin) ? row.origin : null,
    type: isCosmeticType(row.cosmetic_type) ? row.cosmetic_type : null,
    // En el orden de la lista, no en el que se marcaron.
    skinTypes: SKIN_TYPES.filter((type) => row.skin_types.includes(type)),
    ingredients: row.ingredients?.trim() || null,
    paoMonths: row.pao_months,
  };
}

/** Un producto de cosmética: `StorefrontProduct` con su perfil. */
export type Cosmetic<T> = T & { cosmetic: CosmeticProfile };

export function isCosmetic<T extends { cosmetic: CosmeticProfile | null }>(
  product: T,
): product is Cosmetic<T> {
  return product.cosmetic !== null;
}

/**
 * «Completa la rutina»: un producto por cada paso que falta, en su orden y de
 * la misma marca si puede ser.
 */
export function routineCompanions<
  T extends {
    id: string;
    brand: { slug: string };
    cosmetic: CosmeticProfile;
  },
>(product: T, all: readonly T[]): T[] {
  const stepOf = (item: T) =>
    item.cosmetic.type ? routineStep(item.cosmetic.type) : null;
  const own = stepOf(product);
  return ROUTINE_STEPS.filter((step) => step !== own).flatMap((step) => {
    const options = all.filter(
      (item) => item.id !== product.id && stepOf(item) === step,
    );
    const pick =
      options.find((item) => item.brand.slug === product.brand.slug) ??
      options[0];
    return pick ? [pick] : [];
  });
}

/** Filtro por paso; `extra` reúne lo que queda fuera de la rutina facial. */
export type RoutineFilter = RoutineStep | 'extra';

export function matchesRoutine(
  profile: CosmeticProfile,
  filter: RoutineFilter,
): boolean {
  const step = profile.type ? routineStep(profile.type) : null;
  return filter === 'extra' ? step === null : step === filter;
}

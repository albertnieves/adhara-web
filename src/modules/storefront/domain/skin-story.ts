import type { ProductMedia, StorefrontProduct } from '@/modules/catalog';
import {
  availableFirst,
  heroMedia,
  noteName,
  type ScentProfile,
} from '@/modules/catalog';

/*
 * «La experiencia» de la portada (DECISIONS §204): qué queda de un perfume
 * según pasa el tiempo. Los tiempos son los generales de la pirámide olfativa
 * (minutos, horas, resto del día) y se presentan como orientativos; las notas
 * son las de la ficha de cada perfume.
 */

export const SKIN_PHASES = ['top', 'heart', 'base'] as const;
export type SkinPhase = (typeof SKIN_PHASES)[number];

export type SkinPick = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  media: ProductMedia | null;
  notes: Record<SkinPhase, string[]>;
};

/** Posición del control (0 a 100) en la que empieza cada fase. */
export const PHASE_START: Record<SkinPhase, number> = {
  top: 0,
  heart: 30,
  base: 65,
};

/** Dónde se coloca el control al pulsar el nombre de una fase. */
export const PHASE_CENTRE: Record<SkinPhase, number> = {
  top: 12,
  heart: 47,
  base: 84,
};

/** Posición → minutos: la primera media hora ocupa casi un tercio del recorrido. */
const SCALE = [
  [0, 0],
  [30, 30],
  [65, 240],
  [100, 720],
] as const;

export function phaseAt(value: number): SkinPhase {
  if (value >= PHASE_START.base) return 'base';
  return value >= PHASE_START.heart ? 'heart' : 'top';
}

/** Tiempo redondeado como se dice: de cinco en cinco minutos y por horas. */
export function elapsedAt(value: number): { unit: 'min' | 'h'; count: number } {
  const x = Math.min(100, Math.max(0, value));
  let minutes = 0;
  for (let i = 1; i < SCALE.length; i++) {
    const [x0, m0] = SCALE[i - 1]!;
    const [x1, m1] = SCALE[i]!;
    if (x <= x1) {
      minutes = m0 + ((x - x0) / (x1 - x0)) * (m1 - m0);
      break;
    }
  }
  const rounded = Math.round(minutes / 5) * 5;
  return rounded < 60
    ? { unit: 'min', count: rounded }
    : { unit: 'h', count: Math.round(minutes / 60) };
}

/** Cresta, ladera de subida y de bajada de cada duna, en la misma escala 0–100. */
const DUNES: Record<SkinPhase, [peak: number, rise: number, fall: number]> = {
  top: [9, 11, 14],
  heart: [45, 24, 17],
  base: [82, 34, 26],
};
const HEIGHT: Record<SkinPhase, number> = { top: 0.94, heart: 0.8, base: 0.66 };

/** Presencia orientativa de una fase en una posición (0 a 1): una duna. */
export function presence(phase: SkinPhase, value: number): number {
  const [peak, rise, fall] = DUNES[phase];
  const width = value < peak ? rise : fall;
  return HEIGHT[phase] * Math.exp(-(((value - peak) / width) ** 2));
}

/** Las dunas siguen más allá del control, hasta los bordes de la pantalla. */
export const DUNE_SPAN = { from: -60, to: 160 } as const;

/**
 * Silueta de la duna, cerrada por abajo. Un punto del control son diez
 * unidades de ancho: el lienzo va de −600 a 1600.
 */
export function dunePath(phase: SkinPhase, height: number): string {
  const points: string[] = [];
  for (let x = DUNE_SPAN.from; x <= DUNE_SPAN.to; x += 2)
    points.push(`${x * 10} ${(height * (1 - presence(phase, x))).toFixed(1)}`);
  const { from, to } = DUNE_SPAN;
  return `M${from * 10} ${height}L${points.join('L')}L${to * 10} ${height}Z`;
}

/** Altura de la arena en una posición: la duna más alta de las tres. */
export function ridge(value: number): number {
  return Math.max(...SKIN_PHASES.map((phase) => presence(phase, value)));
}

/**
 * Perfumes de la sección: los que tienen las tres fases en su ficha y foto.
 * Abre el protagonista de la portada y siguen otros de casas distintas, con lo
 * que se puede comprar por delante.
 */
export function skinPicks(
  products: StorefrontProduct[],
  profiles: Record<string, ScentProfile>,
  locale: 'es' | 'ca' | 'en',
  {
    first,
    soldOut,
    max = 4,
  }: {
    first?: string;
    soldOut?: ReadonlySet<string>;
    max?: number;
  } = {},
): SkinPick[] {
  const complete = availableFirst(products, soldOut ?? new Set()).filter(
    (product) => {
      const profile = profiles[product.id];
      return (
        profile &&
        SKIN_PHASES.every((phase) => profile[phase].length > 0) &&
        heroMedia(product) !== null
      );
    },
  );
  const lead = complete.filter((product) => product.slug === first);
  const rest = complete.filter((product) => product.slug !== first);
  const picked = [...lead];
  const houses = new Set(lead.map((product) => product.brand.slug));
  for (const product of rest) {
    if (picked.length >= max) break;
    if (houses.has(product.brand.slug)) continue;
    houses.add(product.brand.slug);
    picked.push(product);
  }
  // Con pocas casas, se completa aunque se repitan.
  for (const product of rest) {
    if (picked.length >= max) break;
    if (!picked.includes(product)) picked.push(product);
  }
  return picked.map((product) => {
    const profile = profiles[product.id]!;
    const names = (phase: SkinPhase) =>
      profile[phase].map((key) => noteName(key, locale));
    return {
      id: product.id,
      slug: product.slug,
      name: product.name,
      brand: product.brand.name,
      media: heroMedia(product),
      notes: { top: names('top'), heart: names('heart'), base: names('base') },
    };
  });
}

/** Familias con perfumes en la colección, de la más a la menos presente. */
export function familyCounts(
  products: StorefrontProduct[],
  profiles: Record<string, ScentProfile>,
) {
  const counts = new Map<ScentProfile['families'][number], number>();
  for (const product of products)
    for (const family of profiles[product.id]?.families ?? [])
      counts.set(family, (counts.get(family) ?? 0) + 1);
  return [...counts]
    .map(([family, count]) => ({ family, count }))
    .sort((a, b) => b.count - a.count);
}

/** «Canela, nuez moscada, bergamota». */
export function sentenceCase(names: string[], locale: string): string {
  const text = names.join(', ').toLocaleLowerCase(locale);
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
}

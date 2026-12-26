import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  COSMETIC_ORIGINS,
  COSMETIC_TYPES,
  COSMETIC_TYPE_NAMES,
  ORIGIN_NAMES,
  PRODUCT_CATEGORIES,
  ROUTINE_STEPS,
  SKIN_TYPES,
  SKIN_TYPE_NAMES,
  isCosmetic,
  matchesRoutine,
  missingCosmeticData,
  routineCompanions,
  routineStep,
  toCosmeticLabel,
  toCosmeticProfile,
} from '@/modules/catalog/domain/cosmetics';
import type {
  CosmeticProfile,
  CosmeticType,
} from '@/modules/catalog/domain/cosmetics';
import { productHref } from '@/modules/catalog/domain/product';
import es from '../../messages/es.json';

/* Cosmética coreana y japonesa (DECISIONS §209). */

const MIGRATION = readFileSync(
  new URL(
    '../../supabase/migrations/20261223192300_cosmetics.sql',
    import.meta.url,
  ),
  'utf8',
);

const row = {
  category: 'cosmetic',
  origin: 'korea',
  cosmetic_type: 'serum',
  skin_types: ['dry', 'sensitive'],
  ingredients: 'Aqua, Glycerin',
  pao_months: 12,
};

function profile(type: CosmeticType | null): CosmeticProfile {
  return {
    origin: 'korea',
    type,
    skinTypes: [],
    ingredients: null,
    paoMonths: null,
  };
}

const item = (id: string, type: CosmeticType | null, brand = 'a') => ({
  id,
  brand: { slug: brand },
  cosmetic: profile(type),
});

describe('listas cerradas', () => {
  it('coinciden con las de la base', () => {
    const lists = [
      ...MIGRATION.matchAll(/(?:in|array)\s*[([]([^)\]]*)[)\]]/gi),
    ].map((m) => [...m[1]!.matchAll(/'([a-z_]+)'/g)].map((v) => v[1]!).sort());
    for (const values of [
      PRODUCT_CATEGORIES,
      COSMETIC_ORIGINS,
      COSMETIC_TYPES,
      SKIN_TYPES,
    ])
      expect(lists).toContainEqual([...values].sort());
  });

  it('cada valor tiene nombre en el panel y en la tienda', () => {
    expect(Object.keys(es.cosmetics.type).sort()).toEqual(
      [...COSMETIC_TYPES].sort(),
    );
    expect(Object.keys(es.cosmetics.step).sort()).toEqual(
      [...ROUTINE_STEPS, 'extra'].sort(),
    );
    for (const type of COSMETIC_TYPES)
      expect(COSMETIC_TYPE_NAMES[type]).toBe(es.cosmetics.type[type]);
    for (const origin of COSMETIC_ORIGINS)
      expect(ORIGIN_NAMES[origin]).toBe(es.cosmetics.origin[origin]);
    for (const skin of SKIN_TYPES) expect(SKIN_TYPE_NAMES[skin]).toBeTruthy();
  });
});

describe('rutina', () => {
  it('cada paso tiene algún tipo y el resto queda fuera de la rutina', () => {
    const steps = COSMETIC_TYPES.map(routineStep);
    for (const step of ROUTINE_STEPS) expect(steps).toContain(step);
    expect(routineStep('serum')).toBe('treat');
    expect(routineStep('sunscreen')).toBe('protect');
    expect(routineStep('hair')).toBeNull();
  });

  it('el filtro «otros» reúne lo que no tiene paso', () => {
    expect(matchesRoutine(profile('toner'), 'prepare')).toBe(true);
    expect(matchesRoutine(profile('toner'), 'treat')).toBe(false);
    expect(matchesRoutine(profile('body'), 'extra')).toBe(true);
    expect(matchesRoutine(profile(null), 'extra')).toBe(true);
  });

  it('propone uno por cada otro paso, en orden y antes de la misma marca', () => {
    const own = item('serum', 'serum');
    const all = [
      item('solar', 'sunscreen'),
      own,
      item('otro-serum', 'essence', 'b'),
      item('tonico', 'toner'),
      item('mascarilla', 'mask'),
      item('limpiador', 'cleanser', 'b'),
      item('pelo', 'hair'),
    ];
    expect(routineCompanions(own, all).map((p) => p.id)).toEqual([
      'limpiador',
      'tonico',
      'solar',
    ]);
    expect(routineCompanions(own, [own])).toEqual([]);
  });
});

describe('toCosmeticProfile', () => {
  it('un perfume no tiene ficha de cosmética', () => {
    expect(toCosmeticProfile({ ...row, category: 'perfume' })).toBeNull();
    expect(isCosmetic({ cosmetic: null })).toBe(false);
  });

  it('lee la fila y descarta lo que no conoce', () => {
    expect(toCosmeticProfile(row)).toEqual({
      origin: 'korea',
      type: 'serum',
      skinTypes: ['dry', 'sensitive'],
      ingredients: 'Aqua, Glycerin',
      paoMonths: 12,
    });
    expect(
      toCosmeticProfile({
        ...row,
        origin: 'mars',
        cosmetic_type: 'potion',
        skin_types: ['dry', 'scaly'],
      }),
    ).toMatchObject({ origin: null, type: null, skinTypes: ['dry'] });
  });
});

it('cada producto enlaza a su sección', () => {
  expect(productHref({ slug: 'x', cosmetic: null })).toEqual({
    pathname: '/perfume/[slug]',
    params: { slug: 'x' },
  });
  expect(productHref({ slug: 'x', cosmetic: profile('serum') })).toEqual({
    pathname: '/cosmetica/[slug]',
    params: { slug: 'x' },
  });
});

describe('datos del envase', () => {
  const complete = {
    origin: 'korea',
    cosmetic_type: 'serum',
    ingredients: 'Aqua',
    responsible_person: ' Responsable, Madrid ',
    sourceRef: 'Envase',
    variants: [
      { active: false, retail_price_cents: null },
      { active: true, retail_price_cents: 1990 },
    ],
    translations: [
      { locale: 'en', description: 'D', usage: 'Use', warnings: null },
      { locale: 'es', description: 'D', usage: 'Uso', warnings: 'Aviso' },
    ],
  };

  it('dice lo que falta para publicar, con los nombres del panel', () => {
    expect(missingCosmeticData(complete)).toEqual([]);
    expect(
      missingCosmeticData({
        ...complete,
        responsible_person: ' ',
        translations: complete.translations.slice(0, 1),
      }),
    ).toEqual([
      'Persona responsable en la UE',
      'Descripción en español',
      'Modo de empleo en español',
      'Advertencias en español',
    ]);
  });

  it('cuenta también el formato con precio', () => {
    expect(
      missingCosmeticData({
        ...complete,
        variants: [{ active: false, retail_price_cents: 1990 }],
      }),
    ).toEqual(['Formato activo con PVP']);
  });

  it('enseña cada texto en su idioma y, si falta, en español', () => {
    expect(toCosmeticLabel(complete, 'en')).toEqual({
      usage: { text: 'Use', locale: 'en' },
      warnings: { text: 'Aviso', locale: 'es' },
      responsiblePerson: 'Responsable, Madrid',
    });
    expect(
      toCosmeticLabel({ responsible_person: null, translations: [] }, 'es'),
    ).toEqual({ usage: null, warnings: null, responsiblePerson: null });
  });
});

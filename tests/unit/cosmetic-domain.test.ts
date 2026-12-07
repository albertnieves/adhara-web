import { describe, expect, it } from 'vitest';
import {
  COSMETIC_CATEGORIES,
  ORIGIN_COUNTRIES,
  ROUTINE_STEPS,
  SKIN_TYPES,
  filterCosmetics,
  isProductKind,
  parseCosmeticDetails,
  productHref,
  routineCompanions,
} from '@/modules/catalog';
import type { StorefrontCosmetic } from '@/modules/catalog';

function cosmetic(
  id: string,
  over: Partial<StorefrontCosmetic['cosmetic']> = {},
  name = id,
): StorefrontCosmetic {
  return {
    id,
    kind: 'cosmetic',
    slug: id,
    name,
    brand: { slug: 'marca', name: 'Marca' },
    concentration: null,
    audience: null,
    featured: false,
    position: 0,
    unboxingScene: null,
    tagline: null,
    description: null,
    translatedLocales: [],
    variants: [
      {
        id: `${id}-v`,
        label: '30 ml',
        sizeMl: null,
        priceCents: 1990,
        compareAtCents: null,
        position: 0,
      },
    ],
    media: [],
    cosmetic: {
      category: 'cream',
      routineStep: 4,
      originCountry: 'KR',
      skinTypes: [],
      paoMonths: 12,
      inci: 'Aqua',
      responsiblePerson: 'Responsable',
      ...over,
    },
    texts: null,
  };
}

describe('tipo de producto', () => {
  it('reconoce solo perfume y cosmetic', () => {
    expect(isProductKind('perfume')).toBe(true);
    expect(isProductKind('cosmetic')).toBe(true);
    expect(isProductKind('candle')).toBe(false);
  });

  it('enlaza cada tipo a su ficha', () => {
    expect(productHref({ kind: 'perfume', slug: 'asad' })).toEqual({
      pathname: '/perfume/[slug]',
      params: { slug: 'asad' },
    });
    expect(productHref({ kind: 'cosmetic', slug: 'serum' })).toEqual({
      pathname: '/cosmetica/[slug]',
      params: { slug: 'serum' },
    });
  });
});

describe('vocabulario de cosmética', () => {
  it('coincide con los check de la migración', () => {
    expect(COSMETIC_CATEGORIES).toEqual([
      'cleanser',
      'toner',
      'essence_serum',
      'cream',
      'sunscreen',
      'mask',
      'lip',
      'eye',
      'other',
    ]);
    expect(ROUTINE_STEPS).toEqual([1, 2, 3, 4, 5]);
    expect(ORIGIN_COUNTRIES).toEqual(['KR', 'JP']);
    expect(SKIN_TYPES).toEqual([
      'normal',
      'dry',
      'oily',
      'combination',
      'sensitive',
      'dull',
    ]);
  });
});

describe('filterCosmetics', () => {
  const list = [
    cosmetic('a', { originCountry: 'KR', category: 'toner', routineStep: 2 }),
    cosmetic('b', {
      originCountry: 'JP',
      category: 'sunscreen',
      routineStep: 5,
      skinTypes: ['oily'],
    }),
    cosmetic(
      'c',
      { originCountry: 'JP', category: 'cream', routineStep: 4 },
      'Crème Soyeuse',
    ),
  ];
  const ids = (items: StorefrontCosmetic[]) => items.map((item) => item.id);

  it('sin filtros devuelve todo en el mismo orden', () => {
    expect(ids(filterCosmetics(list, {}))).toEqual(['a', 'b', 'c']);
  });

  it('filtra por origen, categoría y paso', () => {
    expect(ids(filterCosmetics(list, { origin: 'JP' }))).toEqual(['b', 'c']);
    expect(ids(filterCosmetics(list, { category: 'toner' }))).toEqual(['a']);
    expect(ids(filterCosmetics(list, { step: 5 }))).toEqual(['b']);
  });

  it('sin tipos de piel declarados vale para todas', () => {
    expect(ids(filterCosmetics(list, { skinType: 'dry' }))).toEqual(['a', 'c']);
    expect(ids(filterCosmetics(list, { skinType: 'oily' }))).toEqual([
      'a',
      'b',
      'c',
    ]);
  });

  it('busca sin tildes en nombre y marca', () => {
    expect(ids(filterCosmetics(list, { query: 'creme' }))).toEqual(['c']);
    expect(ids(filterCosmetics(list, { query: 'MARCA' }))).toEqual([
      'a',
      'b',
      'c',
    ]);
  });

  it('combina filtros', () => {
    expect(
      ids(filterCosmetics(list, { origin: 'JP', category: 'cream' })),
    ).toEqual(['c']);
  });
});

describe('routineCompanions', () => {
  const current = cosmetic('yo', { routineStep: 3 });
  const all = [
    current,
    cosmetic('mismo-paso', { routineStep: 3 }),
    cosmetic('proteger', { routineStep: 5 }),
    cosmetic('limpiar', { routineStep: 1 }),
    cosmetic('agotado', { routineStep: 2 }),
    cosmetic('hidratar', { routineStep: 4 }),
    cosmetic('labios', { routineStep: null }),
  ];

  it('uno por paso, otros pasos, disponibles antes y como mucho cuatro', () => {
    expect(
      routineCompanions(current, all, new Set(['agotado'])).map((c) => c.id),
    ).toEqual(['limpiar', 'hidratar', 'proteger', 'agotado']);
  });

  it('un producto fuera de la rutina propone los pasos de la rutina', () => {
    const lip = all.find((c) => c.id === 'labios')!;
    expect(routineCompanions(lip, all, new Set(), 2).map((c) => c.id)).toEqual([
      'limpiar',
      'agotado',
    ]);
  });
});

describe('parseCosmeticDetails (panel)', () => {
  const base = {
    category: 'cream',
    routineStep: '4',
    originCountry: 'JP',
    skinTypes: ['dry', 'sensitive'],
    paoMonths: '12',
    inci: '  Aqua, Glycerin  ',
    responsiblePerson: 'Distribuidora, S. L.',
  };

  it('normaliza un formulario completo', () => {
    expect(parseCosmeticDetails(base)).toEqual({
      ok: true,
      data: {
        category: 'cream',
        routine_step: 4,
        origin_country: 'JP',
        skin_types: ['dry', 'sensitive'],
        pao_months: 12,
        inci: 'Aqua, Glycerin',
        responsible_person: 'Distribuidora, S. L.',
      },
    });
  });

  it('en un borrador, paso, meses, INCI y responsable pueden quedar vacíos', () => {
    const result = parseCosmeticDetails({
      ...base,
      routineStep: '',
      paoMonths: '',
      inci: ' ',
      responsiblePerson: '',
      skinTypes: [],
    });
    expect(result).toMatchObject({
      ok: true,
      data: {
        routine_step: null,
        pao_months: null,
        inci: null,
        responsible_person: null,
        skin_types: [],
      },
    });
  });

  it('categoría y origen son obligatorios y del vocabulario', () => {
    expect(parseCosmeticDetails({ ...base, category: '' })).toEqual({
      ok: false,
      error: 'Elige la categoría.',
    });
    expect(parseCosmeticDetails({ ...base, originCountry: 'CN' })).toEqual({
      ok: false,
      error: 'Elige el origen: Corea o Japón.',
    });
  });

  it('rechaza paso, meses y tipos de piel fuera de rango', () => {
    expect(parseCosmeticDetails({ ...base, routineStep: '6' }).ok).toBe(false);
    expect(parseCosmeticDetails({ ...base, paoMonths: '0' }).ok).toBe(false);
    expect(parseCosmeticDetails({ ...base, paoMonths: '61' }).ok).toBe(false);
    expect(parseCosmeticDetails({ ...base, skinTypes: ['grasa'] }).ok).toBe(
      false,
    );
  });
});

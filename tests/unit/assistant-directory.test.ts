import { describe, expect, it } from 'vitest';
import type {
  DirectoryProduct,
  DirectoryVariant,
} from '@/modules/assistant/domain/directory';
import {
  resolveGroup,
  resolveRef,
  variantLabel,
} from '@/modules/assistant/domain/directory';

let seq = 0;
const uuid = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`;

function variant(sizeMl: number, extra: Partial<DirectoryVariant> = {}) {
  return {
    variantId: uuid(),
    label: `${sizeMl} ml`,
    sizeMl,
    sku: null,
    active: true,
    retailCents: 4500,
    compareAtCents: null,
    updatedAt: '2026-12-01T10:00:00Z',
    ...extra,
  } satisfies DirectoryVariant;
}

function product(
  name: string,
  brandName: string,
  variants: DirectoryVariant[],
  extra: Partial<DirectoryProduct> = {},
): DirectoryProduct {
  return {
    productId: uuid(),
    name,
    brandId: `brand-${brandName}`,
    brandName,
    status: 'published',
    seasons: [],
    families: [],
    hasProfile: true,
    variants,
    ...extra,
  };
}

const khamrah = product('Khamrah', 'Lattafa', [
  variant(100, { sku: 'LAT-KHA-100' }),
]);
const asad = product('Asad', 'Lattafa', [variant(100)]);
const asadBourbon = product('Asad Bourbon', 'Lattafa', [variant(100)]);
const clubDeNuit = product('Club de Nuit Intense Man', 'Armaf', [variant(105)]);
const ms50 = variant(50);
const mandarinSky = product('Mandarin Sky', 'Lattafa', [ms50, variant(100)], {
  seasons: ['autumn', 'winter'],
  families: ['citrus'],
});
const erbaPura = product('Erba Pura', 'Xerjoff', [variant(100)], {
  status: 'draft',
  seasons: ['autumn'],
});
const noProfile = product('Sin Perfil', 'Armaf', [variant(100)], {
  hasProfile: false,
});
const archived = product('Antiguo', 'Lattafa', [variant(100)], {
  status: 'archived',
  seasons: ['autumn'],
});
const dir = [
  khamrah,
  asad,
  asadBourbon,
  clubDeNuit,
  mandarinSky,
  erbaPura,
  noProfile,
  archived,
];

describe('buscar un perfume', () => {
  it('tolera erratas', () => {
    expect(resolveRef({ text: 'khamra', sizeMl: null }, dir, {})).toMatchObject(
      { kind: 'ok', product: { name: 'Khamrah' } },
    );
    expect(
      resolveRef({ text: 'club de nuit', sizeMl: null }, dir, {}),
    ).toMatchObject({
      kind: 'ok',
      product: { name: 'Club de Nuit Intense Man' },
    });
  });

  it('el nombre exacto gana a uno que lo contiene', () => {
    expect(resolveRef({ text: 'asad', sizeMl: null }, dir, {})).toMatchObject({
      kind: 'ok',
      product: { name: 'Asad' },
    });
    expect(
      resolveRef({ text: 'asad bourbon', sizeMl: null }, dir, {}),
    ).toMatchObject({ kind: 'ok', product: { name: 'Asad Bourbon' } });
  });

  it('acepta casa y nombre, y el SKU', () => {
    expect(
      resolveRef({ text: 'lattafa khamrah', sizeMl: null }, dir, {}),
    ).toMatchObject({ kind: 'ok', product: { name: 'Khamrah' } });
    expect(
      resolveRef({ text: 'lat-kha-100', sizeMl: null }, dir, {}),
    ).toMatchObject({ kind: 'ok', product: { name: 'Khamrah' } });
  });

  it('pregunta el formato si hay varios', () => {
    const result = resolveRef({ text: 'mandarin sky', sizeMl: null }, dir, {});
    expect(result).toMatchObject({ kind: 'choose_variant' });
    expect(result.kind === 'choose_variant' ? result.options.length : 0).toBe(
      2,
    );
    expect(
      resolveRef({ text: 'mandarin sky', sizeMl: 50 }, dir, {}),
    ).toMatchObject({ kind: 'ok', variant: { sizeMl: 50 } });
  });

  it('pregunta el perfume si duda', () => {
    expect(
      resolveRef({ text: 'lattafa', sizeMl: null }, dir, {}),
    ).toMatchObject({ kind: 'choose_product' });
  });

  it('dice que no lo encuentra', () => {
    expect(resolveRef({ text: 'xyz', sizeMl: null }, dir, {})).toMatchObject({
      kind: 'not_found',
    });
  });

  it('no busca en archivados', () => {
    expect(
      resolveRef({ text: 'antiguo', sizeMl: null }, dir, {}),
    ).toMatchObject({ kind: 'not_found' });
  });

  it('las pistas fijan el formato', () => {
    expect(
      resolveRef({ text: 'mandarin sky', sizeMl: null }, dir, {
        'mandarin sky': ms50.variantId,
      }),
    ).toMatchObject({ kind: 'ok', variant: { variantId: ms50.variantId } });
  });

  it('una pista de perfume fija el perfume y aún pregunta el formato', () => {
    expect(
      resolveRef({ text: 'lattafa', sizeMl: null }, dir, {
        lattafa: mandarinSky.productId,
      }),
    ).toMatchObject({
      kind: 'choose_variant',
      product: { name: 'Mandarin Sky' },
    });
    expect(
      resolveRef({ text: 'lattafa', sizeMl: null }, dir, {
        lattafa: khamrah.productId,
      }),
    ).toMatchObject({ kind: 'ok', product: { name: 'Khamrah' } });
  });

  it('etiqueta legible', () => {
    expect(variantLabel(khamrah, khamrah.variants[0]!)).toBe(
      'Khamrah 100 ml (Lattafa)',
    );
  });
});

describe('grupos para rebajas', () => {
  it('por temporada: solo publicados, salvo con borradores', () => {
    const autumn = resolveGroup(
      { kind: 'season', season: 'autumn' },
      dir,
      false,
      {},
    );
    expect(autumn.kind).toBe('ok');
    if (autumn.kind !== 'ok') return;
    expect(autumn.variants.map((v) => v.product.name)).toEqual([
      'Mandarin Sky',
      'Mandarin Sky',
    ]);
    expect(autumn.missingProfile).toBe(1);
    const withDrafts = resolveGroup(
      { kind: 'season', season: 'autumn' },
      dir,
      true,
      {},
    );
    expect(withDrafts.kind === 'ok' ? withDrafts.variants.length : 0).toBe(3);
  });

  it('por casa, con erratas', () => {
    const result = resolveGroup(
      { kind: 'brand', text: 'latafa' },
      dir,
      false,
      {},
    );
    expect(result.kind === 'ok' ? result.variants.length : 0).toBe(5);
    expect(
      resolveGroup({ kind: 'brand', text: 'zzz' }, dir, false, {}),
    ).toMatchObject({ kind: 'unknown_brand' });
  });

  it('un único nombre que es una casa cuenta como la casa', () => {
    const result = resolveGroup(
      { kind: 'products', refs: [{ text: 'armaf', sizeMl: null }] },
      dir,
      false,
      {},
    );
    expect(result.kind === 'ok' ? result.variants.length : 0).toBe(2);
  });

  it('una lista de perfumes incluye todos sus formatos', () => {
    const result = resolveGroup(
      {
        kind: 'products',
        refs: [
          { text: 'khamrah', sizeMl: null },
          { text: 'mandarin sky', sizeMl: null },
        ],
      },
      dir,
      false,
      {},
    );
    expect(result.kind === 'ok' ? result.variants.length : 0).toBe(3);
  });

  it('un perfume de la lista que no se encuentra se devuelve sin resolver', () => {
    expect(
      resolveGroup(
        { kind: 'products', refs: [{ text: 'xyz', sizeMl: null }] },
        dir,
        false,
        {},
      ),
    ).toMatchObject({ kind: 'unresolved', ref: { text: 'xyz' } });
  });

  it('por familia y todos', () => {
    const citrus = resolveGroup(
      { kind: 'family', family: 'citrus' },
      dir,
      false,
      {},
    );
    expect(citrus.kind === 'ok' ? citrus.variants.length : 0).toBe(2);
    const all = resolveGroup({ kind: 'all' }, dir, false, {});
    expect(all.kind === 'ok' ? all.variants.length : 0).toBe(7);
  });
});

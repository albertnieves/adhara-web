import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  Pagination,
  ProductThumb,
  matchesSearch,
  pageHref,
  paginate,
} from '@/modules/admin';
import { mainMedia } from '@/modules/catalog';

/*
 * Listas del panel (DECISIONS §211 y §212): foto junto al nombre, páginas y
 * búsqueda por palabras.
 */

const items = Array.from({ length: 120 }, (_, i) => i + 1);

describe('paginate', () => {
  it('da el trozo pedido y dice qué filas son', () => {
    expect(paginate(items, '3')).toMatchObject({
      page: 3,
      pages: 3,
      total: 120,
      first: 101,
      last: 120,
    });
    expect(paginate(items, '2').rows).toEqual(items.slice(50, 100));
  });

  it.each([undefined, '', '0', '-1', 'x', '1.5', '1e3'])(
    'un valor raro (%s) abre la primera',
    (value) => expect(paginate(items, value).page).toBe(1),
  );

  it('una página que ya no existe lleva a la última', () => {
    const page = paginate(items, '99');
    expect(page.page).toBe(3);
    expect(page.rows).toHaveLength(20);
  });

  it('sin resultados, una sola página vacía', () => {
    expect(paginate([], '4')).toEqual({
      rows: [],
      page: 1,
      pages: 1,
      total: 0,
      first: 0,
      last: 0,
    });
  });
});

describe('pageHref', () => {
  it('conserva los filtros con valor y omite la página 1', () => {
    const filters = { estado: 'draft', q: 'oud & rose', tipo: '' };
    expect(pageHref('/admin/catalogo', filters)).toBe(
      '/admin/catalogo?estado=draft&q=oud+%26+rose',
    );
    expect(pageHref('/admin/catalogo', {}, 1)).toBe('/admin/catalogo');
    expect(pageHref('/admin/catalogo', {}, 2)).toBe('/admin/catalogo?pagina=2');
  });
});

describe('Pagination', () => {
  const render = (requested: string, list = items) =>
    renderToStaticMarkup(
      <Pagination
        page={paginate(list, requested)}
        path="/admin/inventario"
        filters={{ q: 'oud' }}
        noun="formatos"
      />,
    );

  it('no sale si todo cabe en una página', () => {
    expect(render('1', items.slice(0, 50))).toBe('');
  });

  it('en la primera solo se puede avanzar', () => {
    const markup = render('1');
    expect(markup).toContain('1–50 de 120 formatos');
    expect(markup).toContain('href="/admin/inventario?q=oud&amp;pagina=2"');
    expect(markup).not.toContain('rel="prev"');
  });

  it('en la última solo se puede volver', () => {
    const markup = render('3');
    expect(markup).toContain('rel="prev"');
    expect(markup).not.toContain('rel="next"');
  });
});

describe('matchesSearch', () => {
  it('cada palabra, en cualquier orden y sin tildes', () => {
    expect(matchesSearch('Lattafa Khamrah', 'khamrah LATTAFA')).toBe(true);
    expect(matchesSearch('Maison Élysée', ' elysee ')).toBe(true);
    expect(matchesSearch('Lattafa Khamrah', 'lattafa asad')).toBe(false);
    expect(matchesSearch('Lattafa Khamrah', '')).toBe(true);
  });
});

describe('ProductThumb', () => {
  it('pinta la foto, sin anunciarla', () => {
    const markup = renderToStaticMarkup(<ProductThumb src="/media/x.webp" />);
    expect(markup).toContain('<img');
    expect(markup).toContain('aria-hidden="true"');
  });

  it('sin foto, la estrella y ningún hueco roto', () => {
    const markup = renderToStaticMarkup(<ProductThumb src={null} />);
    expect(markup).not.toContain('<img');
    expect(markup).toContain('<svg');
  });
});

describe('mainMedia', () => {
  it('la principal; si no hay, la primera por posición', () => {
    const a = { role: 'gallery', position: 0 };
    const b = { role: 'gallery', position: 1 };
    const hero = { role: 'hero', position: 2 };
    expect(mainMedia([b, hero, a])).toBe(hero);
    expect(mainMedia([b, a])).toBe(a);
    expect(mainMedia([])).toBeNull();
  });
});

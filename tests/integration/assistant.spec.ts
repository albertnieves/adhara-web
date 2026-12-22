import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { randomInt } from 'node:crypto';
import { MANUAL_PAGES } from '@/modules/manual';
import { admin, login, psql, user } from './support';

/*
 * Ayudante del panel (DECISIONS §201) contra Supabase local: las órdenes
 * enseñan una vista previa y solo cambian algo al confirmar; deshacer lo
 * revierte; un doble clic no registra dos veces; sin permiso no hay rebaja;
 * Ctrl+K lo abre desde cualquier pantalla. Cada prueba crea su casa y su
 * perfume con nombres solo de letras (los números se leerían como cantidades).
 */

type Seeded = { brand: string; name: string; slug: string };
const created: Seeded[] = [];

test.afterEach(() => {
  for (const p of created.splice(0))
    psql(
      `update public.products set status = 'archived' where slug = :'slug';`,
      {
        slug: p.slug,
      },
    );
});

function letters(n = 8) {
  return Array.from({ length: n }, () =>
    String.fromCharCode(97 + randomInt(26)),
  ).join('');
}

/** Perfume publicado de 49,90 € por formato, con stock en la tienda. */
async function seed(sizes: number[], units: number): Promise<Seeded> {
  const id = letters();
  const brand = `Casa ${id}`;
  const name = `Ayudante ${id}`;
  const slug = `ayudante-${id}`;
  const email = await user('store_admin');
  psql(
    `begin;
     with b as (
       insert into public.brands (slug, name)
       values ('casa-' || :'id', :'brand') returning id
     ), p as (
       insert into public.products (brand_id, slug, name)
       select b.id, :'slug', :'name' from b returning id
     ), s as (
       insert into public.product_sources (product_id, source_ref)
       select p.id, 'tests/integration/assistant.spec.ts' from p
     )
     insert into public.product_variants (product_id, sku, size_ml, retail_price_cents)
     select p.id, 'AYU-' || :'id' || '-' || size, size, 4990
     from p, unnest(string_to_array(:'sizes', ',')::integer[]) as size;
     update public.products set status = 'published' where slug = :'slug';
     select set_config('request.jwt.claims', json_build_object(
       'sub', (select id from auth.users where email = :'email'),
       'aal', 'aal2', 'role', 'authenticated')::text, true);
     select public.admin_record_inventory_movement(v.id,
       (select id from public.stock_locations where code = 'castelldefels'),
       'PURCHASE_RECEIPT', ${units})
     from public.product_variants v
     join public.products p on p.id = v.product_id where p.slug = :'slug';
     commit;`,
    { id, brand, name, slug, email, sizes: sizes.join(',') },
  );
  const seeded = { brand, name, slug };
  created.push(seeded);
  return seeded;
}

async function onHand(slug: string): Promise<number> {
  const { data, error } = await admin
    .from('inventory_levels')
    .select(
      'on_hand, variant:product_variants!inner(product:products!inner(slug))',
    )
    .eq('variant.product.slug', slug);
  if (error) throw error;
  return data.reduce((sum, row) => sum + row.on_hand, 0);
}

async function prices(slug: string) {
  const { data, error } = await admin
    .from('product_variants')
    .select(
      'retail_price_cents, compare_at_price_cents, product:products!inner(slug)',
    )
    .eq('product.slug', slug)
    .single();
  if (error) throw error;
  return [data.retail_price_cents, data.compare_at_price_cents];
}

function chat(page: Page) {
  return page.getByRole('region', { name: 'Conversación con el ayudante' });
}

async function say(page: Page, text: string) {
  const box = page.getByLabel('Orden para el ayudante', { exact: true });
  await box.fill(text);
  await box.press('Enter');
}

async function openAssistant(page: Page, role = 'store_admin') {
  await login(page, await user(role));
  await page.goto('/admin/asistente');
}

test('entrada con vista previa, confirmar y deshacer', async ({ page }) => {
  const product = await seed([100], 7);
  await openAssistant(page);
  await say(page, `han entrado 5 de ${product.name}`);
  await expect(page.getByText('7 → quedarán 12')).toBeVisible();
  expect(await onHand(product.slug)).toBe(7);

  await page.getByRole('button', { name: 'Confirmar' }).click();
  await expect(chat(page).getByRole('status')).toContainText('Quedan 12');
  expect(await onHand(product.slug)).toBe(12);

  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(page.getByText('12 → quedarán 7')).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar' }).last().click();
  await expect(chat(page).getByRole('status').last()).toContainText('Quedan 7');
  expect(await onHand(product.slug)).toBe(7);
});

test('dos formatos sin decir cuál: pregunta con un botón por formato', async ({
  page,
}) => {
  const product = await seed([50, 100], 3);
  await openAssistant(page);
  await say(page, `han entrado 2 de ${product.name}`);
  await expect(
    page.getByText(`¿Qué formato de ${product.name}?`),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: '50 ml' })).toBeVisible();
  await page.getByRole('button', { name: '100 ml' }).click();
  await expect(page.getByText('3 → quedarán 5')).toBeVisible();
});

test('rebaja con precio tachado y quitar la rebaja', async ({ page }) => {
  const product = await seed([100], 2);
  await openAssistant(page);
  await say(page, `rebaja un 10 % a todo ${product.brand}`);
  await expect(page.getByText('Rebaja del 10 % en 1 formato')).toBeVisible();
  await expect(page.locator('s', { hasText: '49,90 €' })).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar' }).click();
  await expect(chat(page).getByRole('status')).toContainText(
    '1 precio cambiado',
  );
  expect(await prices(product.slug)).toEqual([4491, 4990]);

  await page.goto(`/es/perfume/${product.slug}`);
  await expect(page.getByText(/44,91/).first()).toBeVisible();
  await expect(page.getByText(/49,90/).first()).toBeVisible();

  await page.goto('/admin/asistente');
  await say(page, `quita la rebaja de ${product.brand}`);
  await expect(page.getByText('Quitar la rebaja en 1 formato')).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar' }).click();
  await expect(chat(page).getByRole('status')).toContainText(
    '1 precio cambiado',
  );
  expect(await prices(product.slug)).toEqual([4990, null]);
});

test('Ctrl+K abre el ayudante desde Inventario', async ({ page }) => {
  await login(page, await user('store_admin'));
  await page.goto('/admin/inventario');
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog', { name: 'Ayudante' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Ayudante' })).toBeHidden();
});

test('sin permiso de precios no hay rebaja', async ({ page }) => {
  const product = await seed([100], 1);
  await openAssistant(page, 'viewer');
  await say(page, `rebaja un 10 % a todo ${product.brand}`);
  await expect(chat(page).getByRole('alert')).toContainText(
    'No tienes permiso',
  );
  expect(await prices(product.slug)).toEqual([4990, null]);
});

test('doble clic en Confirmar suma una sola vez', async ({ page }) => {
  const product = await seed([100], 4);
  await openAssistant(page);
  await say(page, `han entrado 5 de ${product.name}`);
  await expect(page.getByText('4 → quedarán 9')).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar' }).dblclick();
  await expect(chat(page).getByRole('status')).toContainText('Quedan 9');
  expect(await onHand(product.slug)).toBe(9);
});

async function photos(slug: string) {
  const { data, error } = await admin
    .from('product_media')
    .select('role, alt, product:products!inner(slug)')
    .eq('product.slug', slug)
    .order('position');
  if (error) throw error;
  return data.map((m) => `${m.role}: ${m.alt}`);
}

test('«quiero cambiar la imagen de…»: abre sus fotos y se elige otra principal', async ({
  page,
}) => {
  const product = await seed([100], 1);
  psql(
    `insert into public.product_media (product_id, url, alt, role, origin, position)
     select p.id, '/images/' || m.role || '.webp', m.alt, m.role, 'own_photo', m.position
     from public.products p,
       (values ('hero', 'Foto antigua', 0), ('gallery', 'Foto nueva', 1))
         as m(role, alt, position)
     where p.slug = :'slug';`,
    { slug: product.slug },
  );
  await login(page, await user('store_admin'));
  await page.goto('/admin/inventario');
  await page.getByRole('button', { name: 'Pedir ayuda' }).click();
  const sheet = page.getByRole('dialog', { name: 'Ayudante' });
  await say(page, `quiero cambiar la imagen de ${product.name}`);
  await expect(
    sheet.getByRole('list', { name: 'Cambiar la foto de un perfume' }),
  ).toContainText('Imágenes');
  await sheet.getByRole('link', { name: 'Abrir sus fotos' }).click();

  await expect(sheet).toBeHidden();
  await expect(
    page.getByRole('heading', { name: product.name, level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Imágenes', exact: true }),
  ).toBeInViewport();

  await page
    .getByRole('listitem')
    .filter({ has: page.getByRole('img', { name: 'Foto nueva' }) })
    .getByRole('button', { name: 'Principal', exact: true })
    .click();
  await expect.poll(() => photos(product.slug)).toContain('hero: Foto nueva');
  expect((await photos(product.slug)).sort()).toEqual([
    'gallery: Foto antigua',
    'hero: Foto nueva',
  ]);

  // Los pasos siguen ahí al volver a abrir la ayuda, y «este perfume» es el
  // de la ficha.
  await page.getByRole('button', { name: 'Pedir ayuda' }).click();
  await expect(
    sheet.getByText(`quiero cambiar la imagen de ${product.name}`),
  ).toBeVisible();
  await say(page, 'quiero cambiar el precio de este perfume');
  await expect(
    sheet.getByRole('list', { name: 'Perfumes' }).last(),
  ).toContainText(product.name);
});

test('sin decir qué perfume, se elige en una lista con foto', async ({
  page,
}) => {
  const product = await seed([100], 1);
  await openAssistant(page);
  await say(page, 'quiero cambiar el precio de un perfume');
  await page
    .getByLabel('¿Qué perfume es?', { exact: false })
    .fill(product.name);
  await page
    .getByRole('list', { name: 'Perfumes' })
    .getByRole('link', { name: product.name })
    .click();
  await expect(
    page.getByRole('heading', { name: product.name, level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Formatos y PVP', exact: true }),
  ).toBeInViewport();
});

test('el ayudante enlaza la página del manual y el PDF es solo para el equipo', async ({
  page,
  playwright,
}) => {
  await openAssistant(page);
  await say(page, '¿cómo hago un recuento?');
  const link = chat(page).getByRole('link', { name: /manual/i });
  await expect(link).toHaveAttribute(
    'href',
    `/admin/manual#page=${MANUAL_PAGES.recuento}`,
  );
  const pdf = await page.request.get('/admin/manual');
  expect(pdf.headers()['content-type']).toBe('application/pdf');
  expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-');

  const anonymous = await playwright.request.newContext();
  const refused = await anonymous.get('http://localhost:3000/admin/manual');
  expect(refused.headers()['content-type']).not.toBe('application/pdf');
  await anonymous.dispose();
});

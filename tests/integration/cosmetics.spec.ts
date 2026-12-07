import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { fakeBank, nextVisit } from './bank';
import {
  admin,
  archiveProduct,
  login,
  psql,
  sellableProduct,
  user,
} from './support';

/*
 * Cosmética (DECISIONS §202) contra Supabase local: el alta en el panel con su
 * tipo, la lista de lo que falta para publicar y la publicación; y la misma
 * cesta de la tienda, que enlaza la ficha por su ruta de cosmética.
 */

test.use({ viewport: { width: 1280, height: 900 } });

const slugs: string[] = [];
test.afterEach(() => {
  for (const slug of slugs.splice(0))
    psql(
      `update public.products set status = 'archived' where slug = :'slug';`,
      {
        slug,
      },
    );
});

/** Marca ficticia para elegirla en el formulario. */
function brand() {
  const id = randomUUID().slice(0, 8);
  const name = `Marca cosmética ${id}`;
  psql(`insert into public.brands (slug, name) values (:'slug', :'name');`, {
    slug: `marca-cosmetica-${id}`,
    name,
  });
  return name;
}

test('panel: alta de un cosmético, lo que falta para publicar y su ficha', async ({
  page,
}) => {
  const brandName = brand();
  const name = `Sérum panel ${randomUUID().slice(0, 8)}`;
  await login(page, await user('store_admin'));

  await page.goto('/admin/catalogo/nuevo');
  await page
    .getByRole('navigation', { name: 'Tipo de producto' })
    .getByRole('link', { name: 'Cosmético' })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Nuevo cosmético' }),
  ).toBeVisible();
  // Los campos de perfume no aplican a un cosmético.
  await expect(page.getByLabel('Concentración')).toHaveCount(0);
  await page.getByLabel('Nombre').fill(name);
  await page.getByLabel('Marca').selectOption({ label: brandName });
  await page
    .getByLabel('Procedencia de los datos')
    .fill('Ficha ficticia del distribuidor (tests/integration)');
  await page.getByRole('button', { name: 'Crear borrador' }).click();
  await expect(page).toHaveURL(/\/admin\/catalogo\/[0-9a-f-]{36}$/);
  const id = page.url().split('/').pop()!;
  const { data: product } = await admin
    .from('products')
    .select('slug, kind, status')
    .eq('id', id)
    .single();
  expect(product).toMatchObject({ kind: 'cosmetic', status: 'draft' });
  slugs.push(product!.slug);

  const missing = page.getByRole('region', { name: 'Para publicar falta' });
  await expect(missing.getByText('✗ Ingredientes (INCI)')).toBeVisible();
  await expect(missing.getByText('✓ Procedencia de los datos')).toBeVisible();
  await expect(page.locator('#perfil-olfativo')).toHaveCount(0);

  // Publicar sin los datos lo impide la base, no solo la lista.
  await page.getByRole('button', { name: 'Publicar en la tienda' }).click();
  await expect(page.getByRole('alert').first()).toContainText('Para publicar');

  const details = page.locator('#cosmetica');
  await details
    .getByLabel('Categoría')
    .selectOption({ label: 'Esencia o sérum' });
  await details.getByLabel('Origen').selectOption({ label: 'Corea' });
  await details.getByLabel('Ingredientes (INCI)').fill('Aqua, Glycerin');
  await details
    .getByLabel('Persona responsable en la UE')
    .fill('Responsable ficticio, Calle Inventada 1, Barcelona');
  await details
    .getByRole('button', { name: 'Guardar datos de cosmética' })
    .click();
  await expect(
    details.getByText('Datos de cosmética guardados.'),
  ).toBeVisible();

  const spanish = page.locator('#textos-cosmetica form').first();
  await spanish.getByLabel('Para qué sirve').fill('Finalidad ficticia.');
  await spanish.getByLabel('Cómo se usa').fill('Modo de uso ficticio.');
  await spanish.getByLabel('Advertencias').fill('Advertencias ficticias.');
  await spanish.getByRole('button', { name: 'Guardar texto' }).click();
  await expect(spanish.getByText('Texto guardado.')).toBeVisible();

  // El formato con PVP (su editor ya lo prueban otras pruebas del panel).
  psql(
    `insert into public.product_variants (product_id, label, retail_price_cents)
     values (:'id', '30 ml', 2490);`,
    { id },
  );
  await page.reload();
  await expect(
    page.getByRole('region', { name: 'Para publicar falta' }),
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'Publicar en la tienda' }).click();
  await expect(
    page.getByRole('button', { name: 'Retirar de la tienda' }),
  ).toBeVisible();

  await page.goto(`/es/cosmetica/${product!.slug}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
  await expect(page.getByText('Finalidad ficticia.')).toBeVisible();
  // Publicar revalida la tienda: la sección ya la lista.
  await page.goto('/es/cosmetica');
  await expect(
    page
      .getByRole('main')
      .locator(`a[href="/es/cosmetica/${product!.slug}"]`)
      .first(),
  ).toBeVisible();
});

test('tienda: perfume y cosmético en la misma cesta y el mismo pedido', async ({
  page,
}) => {
  const visits = await fakeBank(page);
  const perfume = await sellableProduct(3);
  const id = randomUUID().slice(0, 8);
  const slug = `serum-cesta-${id}`;
  const name = `Sérum cesta ${id}`;
  const email = await user('store_admin');
  psql(
    `begin;
     with b as (
       insert into public.brands (slug, name)
       values ('marca-cesta-' || :'id', 'Marca cesta ' || :'id') returning id
     ), p as (
       insert into public.products (brand_id, slug, name, kind)
       select b.id, :'slug', :'name', 'cosmetic' from b
       returning id
     ), s as (
       insert into public.product_sources (product_id, source_ref)
       select p.id, 'tests/integration/cosmetics.spec.ts' from p
     ), d as (
       insert into public.product_cosmetic_details
         (product_id, category, origin_country, inci, responsible_person)
       select p.id, 'cream', 'JP', 'Aqua', 'Responsable ficticio' from p
     ), t as (
       insert into public.product_cosmetic_translations
         (product_id, locale, purpose, usage, warnings)
       select p.id, 'es', 'Finalidad.', 'Uso.', 'Advertencias.' from p
     )
     insert into public.product_variants (product_id, sku, label, retail_price_cents)
     select p.id, 'COS-' || :'id', '50 ml', 1990 from p;
     update public.products set status = 'published' where slug = :'slug';
     select set_config('request.jwt.claims', json_build_object(
       'sub', (select id from auth.users where email = :'email'),
       'aal', 'aal2', 'role', 'authenticated')::text, true);
     select public.admin_record_inventory_movement(v.id,
       (select id from public.stock_locations where code = 'castelldefels'),
       'PURCHASE_RECEIPT', 3)
     from public.product_variants v
     join public.products p on p.id = v.product_id where p.slug = :'slug';
     commit;`,
    { id, slug, name, email },
  );
  slugs.push(slug);

  try {
    for (const path of [
      `/es/perfume/${perfume.slug}`,
      `/es/cosmetica/${slug}`,
    ]) {
      await page.goto(path);
      await page.getByRole('button', { name: 'Añadir a la cesta' }).click();
      await expect(page.getByText('Añadido a tu cesta.')).toBeVisible();
    }
    await page.goto('/es/cesta');
    const main = page.getByRole('main');
    // Cada línea enlaza su ficha por su ruta.
    await expect(
      main.locator(`a[href="/es/perfume/${perfume.slug}"]`).first(),
    ).toBeVisible();
    await expect(
      main.locator(`a[href="/es/cosmetica/${slug}"]`).first(),
    ).toBeVisible();
    await expect(main).toContainText('69,80 €');

    await page.getByRole('link', { name: 'Finalizar compra' }).click();
    const buyer = `mixto-${id}@test.invalid`;
    await page.getByLabel('Nombre y apellidos').fill('Cliente mixto');
    await page.getByLabel('Email', { exact: true }).fill(buyer);
    await page.getByRole('checkbox', { name: /He leído y acepto las/ }).check();
    await page
      .getByRole('button', { name: 'Confirmar pedido y pagar' })
      .click();
    const bank = await nextVisit(page, visits, 1);
    expect(bank.DS_MERCHANT_AMOUNT).toBe('6980');

    const { data, error } = await admin
      .from('order_contacts')
      .select('orders!inner(status, items_cents, order_lines(product_name))')
      .eq('email', buyer)
      .single();
    if (error) throw error;
    const order = data.orders as unknown as {
      status: string;
      items_cents: number;
      order_lines: { product_name: string }[];
    };
    expect(order.status).toBe('pending_payment');
    expect(order.items_cents).toBe(6980);
    expect(order.order_lines.map((item) => item.product_name).sort()).toEqual(
      [perfume.name, name].sort(),
    );
  } finally {
    archiveProduct(perfume);
  }
});

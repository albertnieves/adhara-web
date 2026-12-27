import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { login, psql, user } from './support';

/* Listas y superposiciones del panel (DECISIONS §212 y §213). */

const PHOTO_FILE = '/media/generated-products/2026-11-03/al-qasr-rouge.webp';
const id = randomUUID().slice(0, 8);
const name = `Lista ${id}`;
/**
 * Una página entera y tres más. El cuarto lleva una palabra muy larga: ensanchaba
 * la tabla de Inventario a 768 px y cortaba sus botones.
 */
const COUNT = 53;

test.beforeAll(() => {
  psql(
    `with b as (
       insert into public.brands (slug, name)
       values ('lista-' || :'id', 'Casa ' || :'id') returning id
     ), p as (
       insert into public.products (brand_id, slug, name)
       select b.id, 'lista-' || :'id' || '-' || n,
              :'name' || ' ' || lpad(n::text, 2, '0') ||
                case when n = 4 then ' Interdimensional' else '' end
       from b, generate_series(1, :'count'::int) n
       returning id, name
     ), v as (
       insert into public.product_variants (product_id, size_ml)
       select id, 100 from p
     )
     insert into public.product_media (product_id, url, role, origin)
     select id, (
       case when name like '% 02' then '/media/no-existe.webp' else :'photo' end
     ), 'hero', 'generated_draft'
     from p where name not like '% 03';`,
    { id, name, count: String(COUNT), photo: PHOTO_FILE },
  );
});

test.afterAll(() => {
  psql(
    `delete from public.products where slug like 'lista-' || :'id' || '-%'
       and id not in (
         select v.product_id from public.inventory_movements m
         join public.product_variants v on v.id = m.variant_id
       );`,
    { id },
  );
});

for (const path of ['/admin/inventario', '/admin/catalogo'])
  test(`${path}: foto junto al nombre y páginas`, async ({ page }) => {
    await login(page, await user('store_admin'));
    await page.goto(`${path}?q=${encodeURIComponent(name)}`);
    const rows = page.getByRole('main').locator('tbody tr');
    await expect(rows).toHaveCount(50);
    for (const width of [390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const photo = rows.nth(0).locator('[data-primary] img');
      await expect(photo).toBeVisible();
      await expect
        .poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0);
      // Las acciones de la fila caben: nada se desplaza en horizontal.
      expect(
        await page
          .getByRole('main')
          .locator('table')
          .evaluate(
            (table) => table.scrollWidth - table.parentElement!.clientWidth,
          ),
      ).toBeLessThanOrEqual(0);
    }
    // Una foto que no carga y un producto sin foto: la estrella.
    for (const index of [1, 2]) {
      await rows.nth(index).scrollIntoViewIfNeeded();
      await expect(rows.nth(index).locator('[data-primary] img')).toHaveCount(
        0,
      );
      await expect(rows.nth(index).locator('[data-primary] svg')).toBeVisible();
    }
    const pages = page.getByRole('navigation', { name: 'Páginas' });
    await expect(pages).toContainText(`1–50 de ${COUNT}`);
    await pages.getByRole('link', { name: 'Siguiente' }).click();
    await expect(page).toHaveURL(/pagina=2/);
    await expect(rows).toHaveCount(COUNT - 50);
    // Buscar otra cosa vuelve a la primera página.
    await page.getByRole('searchbox').fill(`${name} 07`);
    await expect(rows).toHaveCount(1);
    await expect(page).not.toHaveURL(/pagina/);
  });

test('panel lateral: no se vacía al cerrar, frena el fondo y el aviso queda delante', async ({
  page,
}) => {
  await login(page, await user('store_admin'));
  await page.goto(`/admin/inventario?q=${encodeURIComponent(name)}`);
  const rows = page.getByRole('main').locator('tbody tr');
  await rows.nth(0).getByRole('button', { name: 'Alerta' }).click();
  const sheet = page.getByRole('dialog', { name: 'Aviso de stock bajo' });
  await expect(sheet).toBeVisible();

  await page.mouse.move(20, 500);
  await page.mouse.wheel(0, 800);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  // Dos fotogramas después de cerrar aún se está deslizando, con su contenido.
  const closing = await sheet.evaluate(async (dialog) => {
    dialog.querySelector<HTMLButtonElement>('button[aria-label]')!.click();
    await new Promise((done) =>
      requestAnimationFrame(() => requestAnimationFrame(done)),
    );
    return {
      open: (dialog as HTMLDialogElement).open,
      text: dialog.textContent,
    };
  });
  expect(closing.open).toBe(false);
  expect(closing.text).toContain('Avisar cuando queden');
  await expect(sheet).toBeHidden();
  await expect(page.getByText('Avisar cuando queden')).toHaveCount(0);

  await rows.nth(0).getByRole('button', { name: 'Alerta' }).click();
  await sheet.getByLabel('Avisar cuando queden').fill('2');
  await sheet.getByRole('button', { name: 'Guardar', exact: true }).click();
  const notice = page.getByRole('status').filter({ hasText: name });
  await expect(notice).toBeVisible();
  // El centro del aviso es el aviso, no el panel que se está yendo.
  expect(
    await notice.locator('.toast').evaluate((toast) => {
      const box = toast.getBoundingClientRect();
      const top = document.elementFromPoint(
        box.x + box.width / 2,
        box.y + box.height / 2,
      );
      return toast.contains(top);
    }),
  ).toBe(true);
});

test('móvil: el menú sigue a mano al bajar por la lista', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, await user('store_admin'));
  await page.goto('/admin/inventario');
  await page.evaluate(() => window.scrollTo(0, 1500));
  await expect(page.getByRole('button', { name: 'Menú' })).toBeInViewport();
});

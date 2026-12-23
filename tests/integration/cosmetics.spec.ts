import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { admin, login, user } from './support';

/* Alta de una cosmética en el panel (DECISIONS §209). */

test('se crea en borrador y no se publica sin país y tipo', async ({
  page,
}) => {
  const name = `Crema panel ${randomUUID().slice(0, 8)}`;
  await login(page, await user('store_admin'));
  await page.goto('/admin/catalogo');
  await page.getByRole('link', { name: 'Nueva cosmética' }).click();
  await expect(
    page.getByRole('heading', { name: 'Nueva cosmética' }),
  ).toBeVisible();
  const main = page.getByRole('main');
  // Los campos de perfume no salen; vuelven al cambiar el tipo.
  await expect(main.getByLabel('Concentración')).toHaveCount(0);
  await main.getByLabel('Tipo de producto').selectOption('perfume');
  await expect(main.getByLabel('Concentración')).toBeVisible();
  await main.getByLabel('Tipo de producto').selectOption('cosmetic');

  await main.getByLabel('Nombre', { exact: true }).fill(name);
  await main.getByLabel('Marca', { exact: true }).selectOption({ index: 1 });
  await main.getByLabel('Meses una vez abierto').fill('12');
  await main.getByLabel('Ingredientes (INCI)').fill('Aqua, Glycerin');
  await main.getByRole('checkbox', { name: 'Seca' }).check();
  await main.getByRole('button', { name: 'Crear borrador' }).click();
  await expect(page).toHaveURL(/\/admin\/catalogo\/[0-9a-f-]{36}/);
  await expect(
    main.getByRole('heading', { name: 'Perfil olfativo' }),
  ).toHaveCount(0);

  const id = page.url().match(/[0-9a-f-]{36}/)![0];
  const read = async () =>
    (
      await admin
        .from('products')
        .select(
          'status, category, origin, cosmetic_type, skin_types, ingredients, pao_months, concentration',
        )
        .eq('id', id)
        .single()
    ).data;
  expect(await read()).toEqual({
    status: 'draft',
    category: 'cosmetic',
    origin: null,
    cosmetic_type: null,
    skin_types: ['dry'],
    ingredients: 'Aqua, Glycerin',
    pao_months: 12,
    concentration: null,
  });

  await page.getByRole('button', { name: 'Publicar en la tienda' }).click();
  await expect(
    page.getByText(
      'Para publicar una cosmética hacen falta el país de origen y el tipo.',
    ),
  ).toBeVisible();
  expect((await read())?.status).toBe('draft');

  await main.getByLabel('País de origen').selectOption('japan');
  await main.getByLabel('Tipo de cosmética').selectOption('moisturizer');
  await expect(main.getByText('Paso 4 de la rutina: hidratar.')).toBeVisible();
  await main
    .getByRole('button', { name: 'Guardar cambios', exact: true })
    .first()
    .click();
  await expect
    .poll(async () => (await read())?.cosmetic_type)
    .toBe('moisturizer');

  // Al pasarla a perfume se vacían los datos de cosmética, y al revés.
  await main.getByLabel('Tipo de producto').selectOption('perfume');
  await main
    .getByRole('button', { name: 'Guardar cambios', exact: true })
    .first()
    .click();
  await expect.poll(async () => (await read())?.category).toBe('perfume');
  expect(await read()).toMatchObject({
    origin: null,
    cosmetic_type: null,
    skin_types: [],
    ingredients: null,
    pao_months: null,
  });
  await page.goto(`/admin/catalogo?q=${encodeURIComponent(name)}`);
  await expect(page.getByRole('link', { name }).first()).toBeVisible();
});

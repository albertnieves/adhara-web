import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { admin, login, psql, user } from './support';

/* Alta de una cosmética en el panel (DECISIONS §209). */

test('se crea en borrador y se publica con los datos del envase', async ({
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
  await main.getByLabel('Procedencia de los datos').fill('Envase de prueba');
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
          'status, category, origin, cosmetic_type, skin_types, ingredients, pao_months, responsible_person, concentration',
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
    responsible_person: null,
    concentration: null,
  });

  await expect(
    main.getByText(
      'Formato activo con PVP · País de origen · Tipo de cosmética · Persona responsable en la UE · Descripción en español · Modo de empleo en español · Advertencias en español.',
    ),
  ).toBeVisible();
  // Con precio, lo que la para es lo que falta de la cosmética.
  psql(
    `insert into public.product_variants (product_id, size_ml, retail_price_cents)
     values (:'id', 50, 1990);`,
    { id },
  );
  await page.getByRole('button', { name: 'Publicar en la tienda' }).click();
  await expect(
    page.getByText('A la cosmética le faltan datos obligatorios.'),
  ).toBeVisible();
  expect((await read())?.status).toBe('draft');

  await main.getByLabel('País de origen').selectOption('japan');
  await main.getByLabel('Tipo de cosmética').selectOption('moisturizer');
  await main
    .getByLabel('Persona responsable en la UE')
    .fill('Responsable de prueba, Madrid');
  await expect(main.getByText('Paso 4 de la rutina: hidratar.')).toBeVisible();
  await main
    .getByRole('button', { name: 'Guardar cambios', exact: true })
    .first()
    .click();
  await expect
    .poll(async () => (await read())?.cosmetic_type)
    .toBe('moisturizer');

  // Los textos del envase, en español.
  await main
    .getByLabel('Descripción', { exact: true })
    .first()
    .fill('Crema de prueba.');
  await main.getByLabel('Modo de empleo').first().fill('Extender de prueba.');
  await main.getByLabel('Advertencias').first().fill('Uso externo.');
  await main.getByRole('button', { name: 'Guardar texto' }).first().click();
  await expect(main.getByText('Texto guardado.')).toBeVisible();
  await expect(main.getByText('Falta para publicar:')).toHaveCount(0);
  await page.getByRole('button', { name: 'Publicar en la tienda' }).click();
  await expect.poll(async () => (await read())?.status).toBe('published');
  const slug = (
    await admin.from('products').select('slug').eq('id', id).single()
  ).data!.slug;
  await page.goto(`/es/cosmetica/${slug}`);
  await expect(page.getByText('Uso externo.')).toBeVisible();
  // Una publicada no se queda sin advertencias.
  const { error } = await admin
    .from('product_translations')
    .update({ warnings: null })
    .eq('product_id', id)
    .eq('locale', 'es');
  expect(error?.message).toBe('publish_requires_cosmetic_data');
  await page.goto(`/admin/catalogo/${id}`);
  await page.getByRole('button', { name: 'Retirar de la tienda' }).click();
  await expect.poll(async () => (await read())?.status).toBe('draft');
  // Hasta que la ficha se refresca, guardar da conflicto de edición.
  await expect(
    page.getByRole('button', { name: 'Publicar en la tienda' }),
  ).toBeVisible();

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
    responsible_person: null,
  });
  await page.goto(`/admin/catalogo?q=${encodeURIComponent(name)}`);
  await expect(page.getByRole('link', { name }).first()).toBeVisible();
});

import { expect, test } from '@playwright/test';

/*
 * Cosmética coreana y japonesa (DECISIONS §202): una sección de la misma
 * tienda, con su ruta traducida, su tono claro y las mismas tarjetas y cesta.
 * Sin cosméticos publicados no existe (404) ni sale en el menú. Los datos
 * usan el sérum ficticio de tests/fixtures/test-db.sql.
 */

const SENTINEL = process.env.ADHARA_COST_SENTINEL;
const SLUG = 'serum-de-prueba';
const NAME = 'Sérum de prueba (ficticio)';

test('una ficha de cosmética que no existe es 404 en los tres idiomas', async ({
  request,
}) => {
  for (const path of [
    '/es/cosmetica/no-existe',
    '/ca/cosmetica/no-existe',
    '/en/cosmetics/no-existe',
  ]) {
    expect((await request.get(path)).status()).toBe(404);
  }
});

test('sin base de datos, la sección no existe ni sale en el menú', async ({
  page,
  request,
}) => {
  test.skip(
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
    'Con base puede haber cosmética publicada',
  );
  expect((await request.get('/es/cosmetica')).status()).toBe(404);
  await page.goto('/es');
  await expect(page.getByRole('link', { name: /^Cosmética/ })).toHaveCount(0);
});

test('la sección responde en los tres idiomas, con su tono y su enlace en el menú', async ({
  page,
}, testInfo) => {
  test.skip(!SENTINEL, 'Solo con tests/fixtures/test-db.sql (e2e.yml)');
  for (const [path, title] of [
    ['/es/cosmetica', /La piel,\s*en calma/],
    ['/ca/cosmetica', /La pell,\s*en calma/],
    ['/en/cosmetics', /Skin,\s*at ease/],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.locator('main')).toHaveAttribute(
      'data-tone',
      'porcelain',
    );
    await expect(
      page
        .getByRole('main')
        .getByRole('link', { name: new RegExp(NAME.replace(/[()]/g, '\\$&')) })
        .first(),
    ).toBeVisible();
  }

  // Desde la portada, por el menú (en el móvil, dentro de «Menú»).
  await page.goto('/es');
  if (testInfo.project.name === 'mobile') {
    await page.getByRole('button', { name: 'Menú' }).click();
    await page
      .locator('#mobile-menu')
      .getByRole('link', { name: /^Cosmética/ })
      .click();
  } else {
    await page
      .getByRole('banner')
      .getByRole('link', { name: /^Cosmética/ })
      .click();
  }
  await expect(page).toHaveURL(/\/es\/cosmetica$/);
});

test('filtra por paso de la rutina, por tipo de piel y por nombre', async ({
  page,
}) => {
  test.skip(!SENTINEL, 'Solo con tests/fixtures/test-db.sql (e2e.yml)');
  await page.goto('/es/cosmetica');
  const card = page
    .getByRole('main')
    .getByRole('listitem')
    .filter({ hasText: NAME });
  await expect(card).toBeVisible();

  // El sérum es del paso 3; los pasos sin productos no se pueden pulsar.
  const steps = page.getByRole('list', {
    name: 'Filtrar por paso de la rutina',
  });
  await expect(steps.getByRole('button', { name: /Limpiar/ })).toBeDisabled();
  const treat = steps.getByRole('button', { name: /Tratar/ });
  await treat.click();
  await expect(treat).toHaveAttribute('aria-pressed', 'true');
  await expect(card).toBeVisible();
  await treat.click();

  // Declara piel seca y sensible: con «grasa» no sale.
  await page.getByLabel('Tipo de piel').selectOption('oily');
  await expect(card).toHaveCount(0);
  await expect(
    page.getByText('Ningún producto coincide con tu búsqueda.'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Limpiar filtros' }).click();
  await expect(card).toBeVisible();

  await page
    .getByRole('searchbox', { name: 'Buscar por producto o marca' })
    .fill('serum');
  await expect(card).toBeVisible();
});

test('la ficha da INCI, persona responsable, precio y textos por idioma', async ({
  page,
}) => {
  test.skip(!SENTINEL, 'Solo con tests/fixtures/test-db.sql (e2e.yml)');
  await page.goto('/es/cosmetica');
  await page
    .getByRole('main')
    .getByRole('link', { name: new RegExp(NAME.replace(/[()]/g, '\\$&')) })
    .first()
    .click();
  await expect(page).toHaveURL(new RegExp(`/es/cosmetica/${SLUG}$`));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(NAME);
  await expect(page.locator('main')).toHaveAttribute('data-tone', 'porcelain');
  await expect(
    page.getByText('Esencia y sérum · paso 3 de la rutina'),
  ).toBeVisible();
  await expect(page.getByText('24,90 €').first()).toBeVisible();

  await page.getByText('Ingredientes (INCI)').click();
  await expect(
    page.getByText('Aqua, Glycerin, Niacinamide (ficticio)'),
  ).toBeVisible();
  await page.getByText('Información legal').click();
  await expect(page.getByText(/Responsable ficticio de pruebas/)).toBeVisible();
  await expect(page.getByText('Advertencias ficticias.')).toBeVisible();

  // En catalán e inglés, con los textos de su idioma.
  await page.goto(`/ca/cosmetica/${SLUG}`);
  await expect(page.getByText('Finalitat fictícia de proves.')).toBeVisible();
  await page.goto(`/en/cosmetics/${SLUG}`);
  await expect(page.getByText('Fictitious test purpose.')).toBeVisible();
});

test('la cosmética no entra en la colección de perfumes ni por su ruta', async ({
  page,
  request,
}) => {
  test.skip(!SENTINEL, 'Solo con tests/fixtures/test-db.sql (e2e.yml)');
  for (const path of [
    `/es/perfume/${SLUG}`,
    `/ca/perfum/${SLUG}`,
    `/en/fragrance/${SLUG}`,
    // Y al revés: un perfume no tiene ficha de cosmética.
    '/es/cosmetica/perfume-centinela',
  ]) {
    expect((await request.get(path)).status()).toBe(404);
  }
  await page.goto('/es/catalogo');
  await expect(page.getByRole('main')).not.toContainText(NAME);
  expect((await request.get('/es/casas/casa-cosmetica-prueba')).status()).toBe(
    404,
  );

  // La búsqueda la encuentra y la cuenta como producto, no como perfume.
  await page.goto('/es/buscar?q=serum');
  await expect(page.getByRole('main').getByRole('status')).toHaveText(
    /1 producto para «serum»/i,
  );
  await expect(
    page.getByRole('main').locator(`a[href="/es/cosmetica/${SLUG}"]`).first(),
  ).toBeVisible();
});

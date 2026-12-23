import { expect, test } from '@playwright/test';

/*
 * Cosmética coreana y japonesa (DECISIONS §206). La sección existe siempre;
 * lo que necesita productos usa la cosmética ficticia de
 * tests/fixtures/test-db.sql (e2e.yml) y se salta sin ella.
 */

test('la sección se abre con su jardín y los cinco pasos en orden', async ({
  page,
}) => {
  await page.goto('/es');
  await page.getByRole('link', { name: 'Entrar en la cosmética' }).click();
  await expect(page).toHaveURL(/\/es\/cosmetica$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Cosmética coreana y japonesa',
  );
  const steps = page
    .getByRole('list', { name: 'La rutina, paso a paso' })
    .getByRole('listitem');
  await expect(steps).toHaveCount(5);
  for (const [index, name] of [
    'Limpiar',
    'Preparar',
    'Tratar',
    'Hidratar',
    'Proteger',
  ].entries())
    await expect(steps.nth(index)).toContainText(name);
});

test('con «reducir movimiento» todo está a la vista desde el principio', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/es/cosmetica');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const running = await page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => a.playState === 'running')
      .map((a) => (a as CSSAnimation).animationName ?? 'transition')
      .filter((name) => /garden|sand/.test(name)),
  );
  expect(running).toEqual([]);
  const opacity = await page
    .getByRole('list', { name: 'La rutina, paso a paso' })
    .getByRole('listitem')
    .last()
    .evaluate((el) => getComputedStyle(el).opacity);
  expect(opacity).toBe('1');
  expect(errors).toEqual([]);
});

test('las rutas están traducidas y se cambian con el idioma', async ({
  page,
}) => {
  for (const [path, title] of [
    ['/ca/cosmetica', 'Cosmètica coreana i japonesa'],
    ['/en/cosmetics', 'Korean and Japanese cosmetics'],
  ] as const) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  }
});

test.describe('con la cosmética de prueba', () => {
  test.skip(
    !process.env.ADHARA_COST_SENTINEL,
    'Solo con tests/fixtures/test-db.sql cargado (e2e.yml)',
  );

  test('un paso filtra la lista; los pasos sin productos no son botones', async ({
    page,
  }) => {
    await page.goto('/es/cosmetica');
    const routine = page.getByRole('list', { name: 'La rutina, paso a paso' });
    await expect(routine.getByRole('button')).toHaveCount(1);
    const treat = routine.getByRole('button', { name: /Tratar/ });
    await treat.click();
    await expect(treat).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('region', { name: 'Productos' })).toBeFocused();
    const card = page.getByRole('link', { name: /Sérum de prueba/ }).first();
    await expect(card).toBeVisible();
    await card.click();
    await expect(page).toHaveURL(/\/es\/cosmetica\/serum-de-prueba$/);
  });

  test('la ficha enseña el paso, el país y los ingredientes', async ({
    page,
  }) => {
    await page.goto('/es/cosmetica/serum-de-prueba');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Sérum de prueba',
    );
    const main = page.getByRole('main');
    await expect(main).toContainText('Paso 3 de 5');
    await expect(main).toContainText('Corea');
    await expect(main).toContainText('Ingrediente ficticio uno');
  });

  test('perfumes y cosmética no se mezclan', async ({ page, request }) => {
    const html = async (path: string) => (await request.get(path)).text();
    expect(await html('/es/catalogo')).not.toContain('serum-de-prueba');
    expect(await html('/es/casas')).not.toContain('marca-cosmetica-prueba');
    expect(await html('/es/cosmetica')).not.toContain('perfume-centinela');
    // La dirección de la otra sección lleva a la buena.
    await page.goto('/es/perfume/serum-de-prueba');
    await expect(page).toHaveURL(/\/es\/cosmetica\/serum-de-prueba$/);
    await page.goto('/es/cosmetica/perfume-centinela');
    await expect(page).toHaveURL(/\/es\/perfume\/perfume-centinela$/);
  });

  test('el buscador la encuentra por tipo, aparte de los perfumes', async ({
    page,
  }) => {
    await page.goto('/es/buscar?q=serum');
    await expect(
      page.getByRole('link', { name: /Sérum de prueba/ }).first(),
    ).toHaveAttribute('href', '/es/cosmetica/serum-de-prueba');
  });
});

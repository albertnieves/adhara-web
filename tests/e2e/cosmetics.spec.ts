import { expect, test } from '@playwright/test';

/*
 * Cosmética coreana y japonesa (DECISIONS §209 y §210). La sección existe siempre;
 * lo que necesita productos usa la cosmética ficticia de
 * tests/fixtures/test-db.sql (e2e.yml) y se salta sin ella.
 */

test('la sección se abre con los cinco pasos en orden', async ({ page }) => {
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

test('la gota cae una vez, se puede parar y volver a ver', async ({ page }) => {
  await page.goto('/es/cosmetica');
  const video = page.locator('.serum-video');
  const pause = page.getByRole('button', { name: 'Pausar' });
  await expect(pause).toBeVisible({ timeout: 15_000 });
  await pause.click();
  const play = page.getByRole('button', { name: 'Reproducir' });
  await expect(play).toBeVisible();
  expect(await video.evaluate((el: HTMLVideoElement) => el.paused)).toBe(true);
  // Casi al final, para no esperar el vídeo entero.
  await video.evaluate((el: HTMLVideoElement) => {
    el.currentTime = el.duration - 0.3;
  });
  await play.click();
  await expect(page.getByRole('button', { name: 'Ver otra vez' })).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('en un móvil con las barras del navegador, la gota y el título caben sin deslizar', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/es/cosmetica');
  const film = (await page.locator('.serum-video').boundingBox())!;
  const title = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
  expect(film.y + film.height).toBeLessThanOrEqual(title.y);
  expect(title.y + title.height).toBeLessThanOrEqual(664);
});

test('la gota espera a que se conteste el aviso de cookies', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    storageState: { cookies: [], origins: [] },
  });
  const page = await context.newPage();
  await page.goto('/es/cosmetica');
  const notice = page.getByRole('dialog', { name: 'Antes de empezar' });
  await expect(notice).toBeVisible();
  // Más que lo que tarda en empezar sola: sigue sin pedirse.
  await page.waitForTimeout(1500);
  const video = page.locator('.serum-video');
  expect(await video.getAttribute('src')).toBeNull();
  await notice
    .getByRole('button', { name: /^(Rechazar|Aceptar y continuar)$/ })
    .click();
  await expect(video).toHaveAttribute('src', /\/media\/film\/serum-v1\//, {
    timeout: 15_000,
  });
  await context.close();
});

test('con «reducir movimiento» no hay vídeo: la gota ya está sobre la piel', async ({
  page,
}) => {
  const errors: string[] = [];
  const videos: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('request', (request) => {
    if (/\.(mp4|webm)$/.test(request.url())) videos.push(request.url());
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/es/cosmetica');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const still = await page
    .locator('picture img[src*="/media/film/serum"]')
    .evaluate((img: HTMLImageElement) => img.currentSrc);
  expect(still).toMatch(/-end\.webp$/);
  await expect(page.getByRole('button', { name: 'Pausar' })).toHaveCount(0);
  const opacity = await page
    .getByRole('list', { name: 'La rutina, paso a paso' })
    .getByRole('listitem')
    .last()
    .evaluate((el) => getComputedStyle(el).opacity);
  expect(opacity).toBe('1');
  await page.waitForTimeout(1000);
  expect(videos).toEqual([]);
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
    await expect(main).toContainText('Modo de empleo ficticio.');
    await expect(main).toContainText('Advertencia ficticia.');
    await expect(main).toContainText('Responsable ficticio, S. L.');
    // La procedencia es interna.
    await expect(main).not.toContainText('Datos ficticios de prueba');
  });

  test('sin advertencias en su idioma, la ficha las enseña en español', async ({
    page,
  }) => {
    await page.goto('/en/cosmetics/serum-de-prueba');
    await expect(page.getByRole('heading', { name: 'Warnings' })).toBeVisible();
    await expect(page.getByText('Advertencia ficticia.')).toHaveAttribute(
      'lang',
      'es',
    );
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

import { expect, test, type Page } from '@playwright/test';

/*
 * Portada con el vídeo del perfume y «La experiencia» (DECISIONS §204 y §205).
 * Necesita a su protagonista publicado: en la CI entra con lighthouse.sql y se
 * ejecuta en su propio paso; en el resto de pruebas la portada es la fija y
 * estas se omiten.
 */

async function openHome(page: Page) {
  // La portada se regenera en segundo plano: la primera visita puede traer la
  // de antes de publicar al protagonista.
  const film = page.locator('[data-hero-film]');
  if (process.env.HERO_FILM_EXPECTED === '1')
    await expect(async () => {
      await page.goto('/es');
      await expect(film).toHaveCount(1, { timeout: 1_000 });
    }).toPass({ timeout: 60_000 });
  else await page.goto('/es');
  test.skip((await film.count()) === 0, 'Sin el protagonista en esta base');
  return film;
}

const PRODUCT = '[data-cue-in="12"]';
const TITLE = '[data-cue-in="0"]';

/** Lleva el vídeo cerca de su final para no esperarlo entero. */
const nearEnd = (page: Page) =>
  page.locator('[data-hero-film] video').evaluate((video) => {
    (video as HTMLVideoElement).currentTime = 14;
  });

test('la secuencia empieza sola y acaba en el perfume', async ({ page }) => {
  const film = await openHome(page);
  const buy = film.getByRole('link', { name: /^Ver / });
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
  await expect(film.getByRole('button', { name: 'Pausar' })).toBeVisible();
  await expect(film.locator('video')).toHaveAttribute('data-ready', '');
  await expect(film.locator(PRODUCT)).toHaveCSS('opacity', '0');

  await nearEnd(page);
  await expect(
    film.getByRole('button', { name: 'Ver otra vez' }),
  ).toBeVisible();
  await expect(film.locator(PRODUCT)).toHaveCSS('opacity', '1');
  await expect(film.locator(TITLE)).toHaveCSS('opacity', '0');
  // Ocupa una pantalla: nadie ha tenido que mover la página.
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect(buy).toBeInViewport();
  // Sobre el amanecer la cabecera va en tinta.
  await expect(page.locator('header').first()).not.toHaveAttribute(
    'data-tone',
    'dark',
  );
  await buy.click();
  await expect(page).toHaveURL(/\/es\/perfume\//);
  // Al volver no se repite: se ve el perfume y se puede poner otra vez.
  await page.getByRole('link', { name: 'Inicio' }).first().click();
  await expect(film.locator(PRODUCT)).toHaveCSS('opacity', '1');
  await film.getByRole('button', { name: 'Ver otra vez' }).click();
  await expect(film.locator(TITLE)).toHaveCSS('opacity', '1');
});

test('se puede pausar y se para al salir de la pantalla', async ({ page }) => {
  const film = await openHome(page);
  const video = film.locator('video');
  await film.getByRole('button', { name: 'Pausar' }).click();
  await expect(film.getByRole('button', { name: 'Reproducir' })).toBeVisible();
  await expect(video).toHaveJSProperty('paused', true);
  await film.getByRole('button', { name: 'Reproducir' }).click();
  await expect(video).toHaveJSProperty('paused', false);
  await page.locator('#familias-titulo').scrollIntoViewIfNeeded();
  await expect(video).toHaveJSProperty('paused', true);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(video).toHaveJSProperty('paused', false);
});

test('con el tabulador se llega al perfume', async ({ page }) => {
  const film = await openHome(page);
  await expect(film.locator('video')).toHaveAttribute('data-ready', '');
  await film.getByRole('link', { name: 'Descubrir' }).first().focus();
  await page.keyboard.press('Tab');
  await expect(film.getByRole('link', { name: /^Ver / })).toBeFocused();
  await expect(film.locator(PRODUCT)).toHaveCSS('opacity', '1');
});

test('con movimiento reducido no hay vídeo y se lee todo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  const film = await openHome(page);
  await expect(film.locator('video')).toBeHidden();
  await expect(film.getByRole('button')).toHaveCount(0);
  for (const cue of await film.locator('[data-cue-in]').all())
    await expect(cue).toHaveCSS('opacity', '1');
  await page.waitForTimeout(500);
  expect(requests.filter((url) => /\.(mp4|webm)$/.test(url))).toEqual([]);
});

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('la portada enseña el titular y el perfume', async ({ page }) => {
    const film = await openHome(page);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(film.getByRole('link', { name: /^Ver / })).toBeVisible();
  });
});

test('«La experiencia» cambia con la hora y con el perfume', async ({
  page,
}) => {
  await openHome(page);
  const section = page.locator('#experiencia');
  const time = section.getByRole('slider');
  await time.scrollIntoViewIfNeeded();
  await expect(section).not.toHaveAttribute('data-tone', /.+/);
  await section.getByRole('button', { name: /^Corazón/ }).click();
  await expect(section).toHaveAttribute('data-tone', 'oud');
  await expect(time).toHaveAttribute('aria-valuetext', /horas: Corazón/);
  await time.focus();
  await page.keyboard.press('End');
  await expect(section).toHaveAttribute('data-tone', 'indigo');
  await expect(section.getByText(/^A las 12 horas, /)).toBeVisible();
  const other = section.getByRole('radio').nth(1);
  if ((await section.getByRole('radio').count()) > 1) {
    await other.check({ force: true });
    await expect(other).toBeChecked();
    // Las dunas se salen por los lados: la sección no debe correrse hacia ellas.
    expect(await section.evaluate((el) => el.scrollLeft)).toBe(0);
  }
});

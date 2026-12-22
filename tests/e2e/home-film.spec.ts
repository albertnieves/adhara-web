import { expect, test, type Page } from '@playwright/test';

/*
 * Portada con la secuencia del scroll y «La experiencia» (DECISIONS §204).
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

/** Lleva la página a un punto de la secuencia (0 a 1). */
const seek = (page: Page, progress: number) =>
  page.evaluate((value) => {
    const box = document
      .querySelector('[data-hero-film]')!
      .getBoundingClientRect();
    window.scrollTo({
      top: box.top + window.scrollY + value * (box.height - innerHeight),
      behavior: 'instant',
    });
  }, progress);

test('la secuencia avanza con el scroll y acaba en el perfume', async ({
  page,
}) => {
  const film = await openHome(page);
  const title = page.getByRole('heading', { level: 1 });
  const buy = film.getByRole('link', { name: /^Ver / });
  await expect(title).toBeInViewport();
  await expect(film.locator('[data-cue-in="86"]')).toHaveCSS('opacity', '0');

  await seek(page, 1);
  await expect(film.locator('canvas')).toHaveAttribute('data-ready', '');
  await expect(film.locator('[data-cue-in="86"]')).toHaveCSS('opacity', '1');
  await expect(film.locator('[data-cue-in="0"]')).toHaveCSS('opacity', '0');
  await expect(buy).toBeInViewport();
  // Sobre el amanecer la cabecera va en tinta, y al pasarla, en su fondo.
  await expect(
    page.locator('body > header, header').first(),
  ).not.toHaveAttribute('data-tone', 'dark');
  await buy.click();
  await expect(page).toHaveURL(/\/es\/perfume\//);
});

test('con el tabulador se llega al perfume y la página lo acompaña', async ({
  page,
}) => {
  const film = await openHome(page);
  // El lienzo listo indica que la secuencia ya escucha.
  await seek(page, 0.01);
  await expect(film.locator('canvas')).toHaveAttribute('data-ready', '');
  const buy = film.getByRole('link', { name: /^Ver / });
  await film.getByRole('link', { name: 'Saltar la secuencia' }).focus();
  await page.keyboard.press('Tab');
  await expect(buy).toBeFocused();
  await expect(film.locator('[data-cue-in="86"]')).toHaveCSS('opacity', '1');
});

test('se puede saltar la secuencia', async ({ page }) => {
  const film = await openHome(page);
  await film.getByRole('link', { name: 'Saltar la secuencia' }).click();
  await expect(
    page.getByRole('heading', { name: 'Por dónde empezar' }),
  ).toBeInViewport();
});

test('con movimiento reducido no hay recorrido y se lee todo', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const film = await openHome(page);
  await expect(film.locator('canvas')).toBeHidden();
  for (const cue of await film.locator('[data-cue-in]').all())
    await expect(cue).toHaveCSS('opacity', '1');
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await film.getByRole('link', { name: /^Ver / }).scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  expect(
    requests.filter((url) => url.includes('/media/film/')).length,
  ).toBeLessThan(3);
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

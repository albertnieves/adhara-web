import { expect, test } from '@playwright/test';

/*
 * Ayudante del panel: sin sesión no se abre la página ni se puede escribir,
 * confirmar ni leer el directorio, y la tarea programada no hace nada sin su
 * secreto.
 */

test('sin sesión el ayudante redirige al acceso', async ({ request }) => {
  const response = await request.get('/admin/asistente', { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(response.headers().location).toMatch(/\/admin\/acceso$/);
});

test('sin sesión no se puede escribir al ayudante', async ({ request }) => {
  const response = await request.post('/admin/asistente/consulta', {
    data: { text: '¿Qué está agotado?' },
    maxRedirects: 0,
  });
  expect(response.status()).toBe(307);
  expect(response.headers().location).toMatch(/\/admin\/acceso$/);
});

test('sin sesión no se confirma nada ni se lee el directorio', async ({
  request,
}) => {
  const confirm = await request.post('/admin/asistente/confirmar', {
    data: { plan: { kind: 'stock' }, confirmed: [] },
    maxRedirects: 0,
  });
  expect(confirm.status()).toBe(307);
  const names = await request.get('/admin/asistente/directorio', {
    maxRedirects: 0,
  });
  expect(names.status()).toBe(307);
});

test('la tarea programada exige su secreto', async ({ request }) => {
  const attempts: Record<string, string>[] = [
    {},
    { authorization: 'Bearer inventado' },
  ];
  for (const headers of attempts) {
    const response = await request.get('/api/cron/informe-diario', {
      headers,
    });
    // 503 sin CRON_SECRET configurado; 401 si lo está y no coincide.
    expect([401, 503]).toContain(response.status());
    expect(await response.json()).toMatchObject({ ok: false });
  }
});

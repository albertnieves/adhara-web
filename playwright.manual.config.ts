import { defineConfig, devices } from '@playwright/test';
import { CONSENT_ACCEPTED } from './tests/support/legal-consent';

/*
 * Capturas del manual del panel: `pnpm manual` recorre el panel con datos de
 * demostración en Supabase local y después monta el PDF.
 */
export default defineConfig({
  testDir: './scripts/manual',
  testMatch: /.*\.capture\.ts/,
  outputDir: './test-results/manual',
  workers: 1,
  timeout: 240_000,
  expect: { timeout: 5_000 },
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://localhost:3000',
    storageState: CONSENT_ACCEPTED,
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1.6,
    locale: 'es-ES',
    // El navegador completo, para que sus botones («Seleccionar archivo»)
    // salgan en español.
    channel: 'chromium',
    launchOptions: {
      args: ['--lang=es'],
      env: { ...process.env, LANGUAGE: 'es', LANG: 'es_ES.UTF-8' },
    },
    trace: 'off',
    screenshot: 'off',
  },
  webServer: {
    command: 'pnpm start',
    url: 'http://localhost:3000/api/health',
    reuseExistingServer: false,
  },
});

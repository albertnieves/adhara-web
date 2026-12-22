import { expect, test } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { GUIDES } from '@/modules/manual';
import { manualHash } from './hash';
import { manualHtml, paginate } from './html';
import { OUTPUT } from './paths';
import type { Shot } from './paths';

/** Monta el PDF con las capturas ya hechas y apunta la página de cada guía. */

const PAGES = 'src/modules/manual/domain/pages.generated.ts';
const PDF = 'docs/manual/manual-del-panel.pdf';
/** Vercel corta las respuestas de más de 4,5 MB. */
const MAX_BYTES = 4_000_000;

test.use({ bypassCSP: true });

test('pdf', async ({ page }) => {
  const shots = JSON.parse(
    readFileSync(`${OUTPUT}/shots.json`, 'utf8'),
  ) as Shot[];
  // Las tipografías son las de la tienda: se toman de una página suya.
  await page.goto('/admin/acceso');
  const fonts = await page.evaluate(async () => {
    const css: string[] = [];
    for (const link of document.querySelectorAll<HTMLLinkElement>(
      'link[rel=stylesheet]',
    )) {
      const text = await (await fetch(link.href)).text();
      for (const face of text.match(/@font-face\s*\{[^}]*\}/g) ?? [])
        css.push(
          face.replace(
            /url\(([^)]+)\)/g,
            (_, url: string) =>
              `url(${new URL(url.replace(/["']/g, ''), link.href).href})`,
          ),
        );
    }
    return {
      css: css.join('\n'),
      display: getComputedStyle(document.querySelector('h1')!).fontFamily,
      sans: getComputedStyle(document.body).fontFamily,
    };
  });
  expect(fonts.css).toContain('@font-face');
  await page.setContent(manualHtml(shots, fonts), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const pages = await page.evaluate(paginate);
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({
    path: PDF,
    preferCSSPageSize: true,
    printBackground: true,
    outline: true,
    tagged: true,
  });
  expect(statSync(PDF).size).toBeLessThan(MAX_BYTES);

  const rows = GUIDES.map((g) => `  '${g.id}': ${pages[g.id]},`).join('\n');
  writeFileSync(
    PAGES,
    `// Generado por \`pnpm manual\` (scripts/manual). No editar a mano.

/** Página del PDF donde empieza cada guía. */
export const MANUAL_PAGES: Readonly<Record<string, number>> = {
${rows}
};

/** Huella del texto del manual con el que se hizo el PDF. */
export const MANUAL_HASH = '${manualHash()}';
`,
  );
  execFileSync('pnpm', ['exec', 'prettier', '--write', PAGES]);
});

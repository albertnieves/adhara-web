import { BRAND_NAME } from '@/modules/brand';
import { CONSOLE_APP_COLORS } from '@/modules/control';
import { requireControl } from '@/modules/control/server';

/*
 * Manifiesto de la app de la consola (DECISIONS §204): se instala desde el
 * móvil o el ordenador y abre Hoy a pantalla completa. Solo lo recibe el
 * titular (si no, 404 como el resto de la consola) y no se guarda en
 * cachés compartidas. Sin service worker: nada de la consola queda guardado
 * en el dispositivo.
 */
export async function GET() {
  await requireControl();
  const manifest = {
    id: '/admin/control',
    name: `Consola · ${BRAND_NAME}`,
    short_name: 'Consola',
    description: 'Hoy, hitos y tareas del proyecto.',
    lang: 'es',
    dir: 'ltr',
    start_url: '/admin/control/hoy',
    // Sin barra final: el Resumen (/admin/control) también queda dentro.
    scope: '/admin/control',
    display: 'standalone',
    orientation: 'any',
    background_color: CONSOLE_APP_COLORS.background,
    theme_color: CONSOLE_APP_COLORS.theme,
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    shortcuts: [
      { name: 'Hoy', url: '/admin/control/hoy' },
      { name: 'Hitos', url: '/admin/control/hitos' },
      { name: 'Tareas', url: '/admin/control/tareas' },
    ],
  };
  return new Response(JSON.stringify(manifest), {
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'private, no-store',
    },
  });
}

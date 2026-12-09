import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Badge, Toaster } from '@/components/ui';
import type { BadgeTone } from '@/components/ui';
import { signOut } from '@/modules/auth/server';
import { BRAND_NAME } from '@/modules/brand';
import { CONSOLE_APP_COLORS, madridToday } from '@/modules/control';
import { requireControl } from '@/modules/control/server';
import { ConsoleNav, ConsoleShell } from '@/modules/control/ui';

export const metadata: Metadata = {
  title: { default: 'Consola', template: '%s · Consola' },
  // En el iPhone, «Añadir a pantalla de inicio» la abre como app.
  appleWebApp: {
    capable: true,
    title: 'Consola',
    statusBarStyle: 'black-translucent',
  },
};

export const viewport: Viewport = {
  themeColor: CONSOLE_APP_COLORS.theme,
  viewportFit: 'cover',
};

/** Dónde corre la aplicación, según Vercel; fuera de Vercel, en local. */
function environment(): { label: string; tone: BadgeTone } {
  switch (process.env.VERCEL_ENV) {
    case 'production':
      return { label: 'Producción', tone: 'accent' };
    case 'preview':
      return { label: 'Preview', tone: 'warning' };
    default:
      return { label: 'Local', tone: 'neutral' };
  }
}

const TODAY = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Madrid',
});

const footerLink =
  'text-fg-muted hover:text-fg flex min-h-9 items-center px-3 text-xs transition-colors duration-(--duration-fast)';

/**
 * Consola del titular (/admin/control): solo para quien está en la lista de
 * titulares, con business.control y MFA (si no, 404). Tono propio de consola
 * oscura. En el móvil se usan Hoy, Resumen, Hitos y Tareas (y se instala como
 * app); el resto, por debajo de 1280 px, muestra un aviso sin redirigir.
 */
export default async function ConsoleLayout({
  children,
}: {
  children: ReactNode;
}) {
  const staff = await requireControl();
  const env = environment();
  const now = new Date();

  return (
    <div
      data-tone="console"
      data-shell="console"
      className="bg-surface text-fg min-h-dvh print:min-h-0"
    >
      {/* App instalable (DECISIONS §203): el manifiesto solo lo sirve al
          titular, así que se pide con su sesión. */}
      <link
        rel="manifest"
        href="/admin/control/app.webmanifest"
        crossOrigin="use-credentials"
      />
      <ConsoleShell
        brand={BRAND_NAME}
        sidebar={
          <>
            <Link
              href="/admin/control"
              className="flex min-h-11 flex-col justify-center px-3"
            >
              <span className="flex items-center gap-2 text-base font-semibold">
                <span aria-hidden="true" className="bg-accent block size-2" />
                Consola
              </span>
              <span className="text-fg-muted text-2xs tracking-caps-sm uppercase">
                {BRAND_NAME}
              </span>
            </Link>
            <ConsoleNav />
            <div className="border-border mt-auto flex flex-col border-t pt-3">
              <Link href="/admin" className={footerLink}>
                Panel de la tienda
              </Link>
              <Link href="/es" className={footerLink} target="_blank">
                Tienda pública ↗
              </Link>
              <p className="text-fg mt-2 truncate px-3 text-xs font-semibold">
                {staff.displayName ?? staff.email}
              </p>
              <form action={signOut} className="px-3">
                <button
                  type="submit"
                  className="text-fg-muted hover:text-fg tracking-caps-sm inline-flex min-h-11 items-center text-xs uppercase transition-colors duration-(--duration-fast)"
                >
                  Cerrar sesión
                </button>
              </form>
            </div>
          </>
        }
        desktopBar={
          <header className="border-border flex min-h-10 items-center justify-between gap-4 border-b px-8">
            <p className="flex items-center gap-2 text-xs">
              <span className="text-fg-muted">Entorno</span>
              <Badge tone={env.tone}>{env.label}</Badge>
            </p>
            <p className="text-fg-muted text-xs">
              <time dateTime={madridToday(now)}>{TODAY.format(now)}</time>
              <span> · Madrid</span>
            </p>
          </header>
        }
        mobileActions={
          <>
            {env.label !== 'Producción' && (
              <Badge tone={env.tone}>{env.label}</Badge>
            )}
            <form action={signOut}>
              <button
                type="submit"
                className="text-fg-muted hover:text-fg inline-flex min-h-11 items-center px-2 text-xs"
              >
                Salir
              </button>
            </form>
          </>
        }
      >
        {children}
      </ConsoleShell>
      <Toaster />
    </div>
  );
}

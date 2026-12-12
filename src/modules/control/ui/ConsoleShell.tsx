'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { buttonClass } from '@/components/ui';
import { MOBILE_ROUTES, isMobileRoute } from '../domain/mobile';

const TAB_LABELS: Record<(typeof MOBILE_ROUTES)[number], string> = {
  '/admin/control/hoy': 'Hoy',
  '/admin/control': 'Resumen',
  '/admin/control/hitos': 'Hitos',
  '/admin/control/tareas': 'Tareas',
};

/**
 * Carcasa de la consola. En ordenador (xl), menú lateral y cabecera como
 * siempre. Por debajo, Hoy, Resumen, Hitos y Tareas se usan con una barra
 * arriba y pestañas abajo (como una app instalada); el resto de pantallas
 * muestra el aviso «Solo en ordenador». El contenido se pinta una sola vez.
 */
export function ConsoleShell({
  brand,
  sidebar,
  desktopBar,
  mobileActions,
  children,
}: {
  brand: string;
  sidebar: ReactNode;
  desktopBar: ReactNode;
  mobileActions: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const mobile = isMobileRoute(pathname);

  return (
    <>
      {mobile ? (
        <header className="border-border bg-surface-sunken sticky top-0 z-20 flex min-h-12 items-center justify-between gap-4 border-b px-4 pt-[env(safe-area-inset-top)] xl:hidden print:hidden">
          <Link
            href="/admin/control/hoy"
            className="flex min-h-11 items-center gap-2 text-base font-semibold"
          >
            <span aria-hidden="true" className="bg-accent block size-2" />
            Consola
          </Link>
          <div className="flex items-center gap-1">{mobileActions}</div>
        </header>
      ) : (
        <main className="flex min-h-dvh flex-col justify-center gap-4 px-6 py-16 xl:hidden print:hidden">
          <p className="text-fg-muted text-2xs tracking-caps font-semibold uppercase">
            Consola · {brand}
          </p>
          <h1 className="text-2xl font-semibold">Solo en ordenador</h1>
          <p className="text-fg-muted max-w-md text-sm">
            La consola se usa en ordenador, a partir de 1280 px de ancho.
          </p>
          <p className="text-fg-muted max-w-md text-sm">
            En el móvil tienes{' '}
            {MOBILE_ROUTES.map((route, i) => (
              <span key={route}>
                {i > 0 && (i === MOBILE_ROUTES.length - 1 ? ' y ' : ', ')}
                <Link href={route} className="text-fg underline">
                  {TAB_LABELS[route]}
                </Link>
              </span>
            ))}
            .
          </p>
          <Link
            href="/admin"
            className={buttonClass('outline', 'md', 'self-start')}
          >
            Panel de la tienda
          </Link>
        </main>
      )}

      <div className="min-h-dvh xl:grid xl:grid-cols-[15rem_1fr] print:block print:min-h-0">
        <aside className="border-border bg-surface-sunken sticky top-0 hidden h-dvh flex-col gap-6 overflow-y-auto overscroll-contain border-r px-3 py-5 xl:flex print:hidden">
          {sidebar}
        </aside>
        <div className={`min-w-0 ${mobile ? '' : 'hidden xl:block'}`}>
          <div className="hidden xl:block print:hidden">{desktopBar}</div>
          <div className="px-4 pt-5 pb-28 sm:px-6 xl:px-8 xl:py-6 print:p-0">
            {children}
          </div>
        </div>
      </div>

      {mobile && (
        <nav
          aria-label="Consola en el móvil"
          className="border-border bg-surface-sunken fixed inset-x-0 bottom-0 z-20 border-t pb-[env(safe-area-inset-bottom)] xl:hidden print:hidden"
        >
          <ul className="grid grid-cols-4">
            {MOBILE_ROUTES.map((route) => {
              const active =
                route === '/admin/control'
                  ? pathname === route
                  : pathname === route || pathname.startsWith(`${route}/`);
              return (
                <li key={route}>
                  <Link
                    href={route}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-14 flex-col items-center justify-center gap-1 text-xs transition-colors duration-(--duration-fast) ${
                      active ? 'text-fg font-semibold' : 'text-fg-muted'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`block h-0.5 w-6 ${active ? 'bg-accent' : 'bg-transparent'}`}
                    />
                    {TAB_LABELS[route]}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </>
  );
}

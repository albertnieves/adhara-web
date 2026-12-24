import Link from 'next/link';
import type { ReactNode } from 'react';
import { PanelNav } from '@/modules/admin/ui/PanelNav';
import type { NavItem } from '@/modules/admin/ui/PanelNav';
import { Toaster } from '@/components/ui';
import { EXAMPLES } from '@/modules/assistant';
import { AssistantProvider } from '@/modules/assistant/ui/AssistantProvider';
import {
  AssistantButton,
  AssistantShortcut,
} from '@/modules/assistant/ui/AssistantShortcut';
import { ROLE_LABELS, isAllowed } from '@/modules/auth';
import type { Permission } from '@/modules/auth';
import { requireStaff, signOut } from '@/modules/auth/server';
import { Logo } from '@/modules/brand';
import { hasControlAccess } from '@/modules/control/server';
import { enterStorefrontPreview } from '@/modules/storefront/server/preview';

const SECTIONS: (NavItem & { permission?: Permission })[] = [
  { href: '/admin', label: 'Inicio' },
  {
    href: '/admin/mostrador',
    label: 'Mostrador',
    permission: 'inventory.sell_in_store',
    group: 'Tienda',
  },
  {
    href: '/admin/inventario',
    label: 'Inventario',
    permission: 'inventory.view',
    group: 'Tienda',
  },
  {
    href: '/admin/movimientos',
    label: 'Movimientos',
    permission: 'inventory.view',
    group: 'Tienda',
  },
  {
    href: '/admin/reposicion',
    label: 'Reposición',
    permission: 'inventory.view',
    group: 'Tienda',
  },
  {
    href: '/admin/compras',
    label: 'Compras',
    permission: 'purchasing.manage',
    group: 'Tienda',
  },
  {
    href: '/admin/pedidos',
    label: 'Pedidos web',
    permission: 'orders.view',
    group: 'Web',
  },
  {
    href: '/admin/envios',
    label: 'Envíos',
    permission: 'orders.view',
    group: 'Web',
  },
  {
    href: '/admin/mensajes',
    label: 'Mensajes',
    permission: 'messages.view',
    group: 'Web',
  },
  {
    href: '/admin/clientes',
    label: 'Clientes',
    permission: 'customers.view',
    group: 'Web',
  },
  {
    href: '/admin/catalogo',
    label: 'Catálogo',
    permission: 'catalog.edit',
    group: 'Web',
  },
  {
    href: '/admin/contenido',
    label: 'Contenido',
    permission: 'content.edit',
    group: 'Web',
  },
  {
    href: '/admin/suscriptores',
    label: 'Suscriptores',
    permission: 'customers.view',
    group: 'Web',
  },
  {
    href: '/admin/descuentos',
    label: 'Descuentos y promociones',
    permission: 'promotions.manage',
    group: 'Web',
  },
  {
    href: '/admin/asistente',
    label: 'Ayudante',
    permission: 'agent.use',
    group: 'Análisis',
  },
  {
    href: '/admin/informes',
    label: 'Informes',
    permission: 'reports.view',
    group: 'Análisis',
  },
  {
    href: '/admin/configuracion',
    label: 'Configuración',
    permission: 'settings.manage',
    group: 'Administración',
  },
  {
    href: '/admin/equipo',
    label: 'Equipo',
    permission: 'staff.manage',
    group: 'Administración',
  },
];

export default async function PanelLayout({
  children,
}: {
  children: ReactNode;
}) {
  const staff = await requireStaff();
  const items = SECTIONS.filter(
    (s) =>
      !s.permission ||
      isAllowed({ role: staff.role, aal: 'aal2' }, s.permission),
  ).map(({ href, label, soon, group }) => ({ href, label, soon, group }));
  const canPreview = isAllowed(
    { role: staff.role, aal: 'aal2' },
    'catalog.edit',
  );
  // La consola es del titular: además del permiso, la lista de titulares.
  const canControl =
    isAllowed({ role: staff.role, aal: 'aal2' }, 'business.control') &&
    (await hasControlAccess(staff.supabase));
  const can = (permission: Permission) =>
    isAllowed({ role: staff.role, aal: 'aal2' }, permission);
  const examples = can('agent.use')
    ? EXAMPLES.filter((e) => can(e.permission)).map((e) => e.text)
    : null;
  const shortcut =
    'text-fg-muted hover:text-fg inline-flex min-h-11 items-center text-left text-xs tracking-caps uppercase';
  const shortcuts = (
    <>
      {canControl && (
        <Link href="/admin/control" className={shortcut}>
          Control del negocio
        </Link>
      )}
      {canPreview && (
        <form action={enterStorefrontPreview}>
          <button type="submit" className={shortcut}>
            Vista previa con borradores
          </button>
        </form>
      )}
      <a href="/admin/manual" className={shortcut} target="_blank">
        Manual del panel (PDF) ↗
      </a>
      <Link href="/es" className={shortcut} target="_blank">
        Tienda pública ↗
      </Link>
      {/* Fuera de las secciones de trabajo: la referencia de la Fase 2 (D6). */}
      <Link href="/admin/diseno" className={shortcut}>
        Sistema de diseño
      </Link>
    </>
  );

  const panel = (
    <div
      data-panel
      className="min-h-screen lg:grid lg:grid-cols-[15rem_1fr] print:block print:min-h-0"
    >
      <aside
        data-tone="dark"
        className="bg-surface text-fg sticky top-0 z-(--z-header) flex items-center justify-between gap-4 px-5 py-3 lg:z-auto lg:h-screen lg:flex-col lg:items-stretch lg:justify-start lg:gap-8 lg:overflow-y-auto lg:overscroll-contain lg:px-4 lg:py-8 print:hidden"
      >
        <Link
          href="/admin"
          className="inline-flex min-h-11 items-center lg:px-3"
          aria-label="Inicio del panel"
        >
          <Logo size="sm" />
        </Link>
        <PanelNav items={items} footer={shortcuts} />
        <div className="hidden lg:mt-auto lg:flex lg:flex-col lg:items-start lg:gap-1 lg:px-3">
          {shortcuts}
        </div>
      </aside>
      <div className="min-w-0">
        <header className="border-border flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3 sm:px-10 print:hidden">
          <p className="text-sm">
            <span className="font-semibold">
              {staff.displayName ?? staff.email}
            </span>
            <span className="text-fg-muted"> · {ROLE_LABELS[staff.role]}</span>
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {examples && <AssistantButton />}
            <form action={signOut}>
              <button
                type="submit"
                className="link-underline text-fg-muted tracking-caps inline-flex min-h-11 items-center text-xs uppercase"
              >
                Cerrar sesión
              </button>
            </form>
          </div>
        </header>
        <div className="px-5 py-8 sm:px-10 sm:py-10 print:p-0">{children}</div>
      </div>
      {examples && <AssistantShortcut examples={examples} />}
      <Toaster />
    </div>
  );
  return examples ? <AssistantProvider>{panel}</AssistantProvider> : panel;
}

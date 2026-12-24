import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { formatEuros } from '@/lib/money';
import { PageHeader, StatusBadge } from '@/modules/admin';
import { SearchField } from '@/modules/admin/ui/SearchField';
import { isAllowed } from '@/modules/auth';
import { requirePermission } from '@/modules/auth/server';
import {
  getVariantCosts,
  listAdminProducts,
} from '@/modules/catalog/server/admin';
import { enterStorefrontPreview } from '@/modules/storefront/server/preview';
import { buttonClass, Table } from '@/components/ui';

export const metadata: Metadata = { title: 'Catálogo' };

const FILTERS = [
  { value: '', label: 'Todos' },
  { value: 'draft', label: 'Borradores' },
  { value: 'published', label: 'Publicados' },
  { value: 'archived', label: 'Archivados' },
];

const CATEGORIES = [
  { value: '', label: 'Todo', category: null },
  { value: 'perfumes', label: 'Perfumes', category: 'perfume' },
  { value: 'cosmetica', label: 'Cosmética', category: 'cosmetic' },
];

function normalize(text: string) {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export default async function CatalogAdmin({
  searchParams,
}: {
  searchParams: Promise<{
    estado?: string;
    q?: string;
    pendiente?: string;
    tipo?: string;
  }>;
}) {
  const staff = await requirePermission('catalog.edit');
  const { estado = '', q = '', pendiente = '', tipo = '' } = await searchParams;
  const canStock = isAllowed(
    { role: staff.role, aal: 'aal2' },
    'inventory.view',
  );
  const canPrice = isAllowed(
    { role: staff.role, aal: 'aal2' },
    'pricing.edit_retail',
  );
  const everything = await listAdminProducts(staff.supabase, canStock);
  // «Tipo» solo sale cuando ya hay alguna cosmética (§209).
  const hasCosmetics = everything.some((p) => p.category === 'cosmetic');
  const category = CATEGORIES.find((c) => c.value === tipo)?.category ?? null;
  const all = everything.filter((p) => !category || p.category === category);
  const costs =
    pendiente === 'coste' &&
    isAllowed({ role: staff.role, aal: 'aal2' }, 'pricing.view_cost')
      ? await getVariantCosts(
          staff.supabase,
          all.flatMap((p) => p.variants.map((v) => v.id)),
        )
      : null;
  const needle = normalize(q.trim());
  const products = all
    .filter((p) => !estado || p.status === estado)
    .filter(
      (p) =>
        !pendiente ||
        (p.status !== 'archived' &&
          (pendiente === 'precio'
            ? p.variants.filter((v) => v.active).length === 0 ||
              p.variants.some((v) => v.active && v.priceCents === null)
            : pendiente === 'imagen'
              ? !p.heroUrl
              : pendiente === 'traducciones'
                ? p.missingTranslations.length > 0
                : pendiente === 'coste'
                  ? costs !== null &&
                    p.variants.some((v) => v.active && !costs.has(v.id))
                  : true)),
    )
    .filter(
      (p) => !needle || normalize(`${p.name} ${p.brandName}`).includes(needle),
    );

  return (
    <main>
      <PageHeader eyebrow="Catálogo" title="Perfumes">
        <form action={enterStorefrontPreview}>
          <button type="submit" className={buttonClass('outline')}>
            Ver tienda con borradores
          </button>
        </form>
        {canPrice && (
          <Link
            href="/admin/catalogo/precios"
            className={buttonClass('outline')}
          >
            Cambiar precios
          </Link>
        )}
        <Link
          href="/admin/catalogo/importar"
          className={buttonClass('outline')}
        >
          Importar
        </Link>
        <Link
          href="/admin/catalogo/etiquetas"
          className={buttonClass('outline')}
        >
          Etiquetas
        </Link>
        <Link href="/admin/catalogo/nuevo" className={buttonClass('primary')}>
          Nuevo perfume
        </Link>
        <Link
          href="/admin/catalogo/nuevo?tipo=cosmetica"
          className={buttonClass('outline')}
        >
          Nueva cosmética
        </Link>
      </PageHeader>

      {hasCosmetics && (
        <nav
          aria-label="Tipo de producto"
          className="mb-4 flex flex-wrap gap-2"
        >
          {CATEGORIES.map((option) => {
            const params = new URLSearchParams();
            if (option.value) params.set('tipo', option.value);
            if (estado) params.set('estado', estado);
            if (q) params.set('q', q);
            if (pendiente) params.set('pendiente', pendiente);
            const active = tipo === option.value;
            return (
              <Link
                key={option.value}
                href={`/admin/catalogo${params.size ? `?${params}` : ''}`}
                aria-current={active ? 'page' : undefined}
                className={buttonClass(active ? 'primary' : 'outline')}
              >
                {option.label}
              </Link>
            );
          })}
        </nav>
      )}

      <form className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {pendiente && (
          <>
            <input type="hidden" name="pendiente" value={pendiente} />
            <p className="text-sm">
              Pendiente: {pendiente} ·{' '}
              <Link href="/admin/catalogo" className="link-underline">
                Quitar filtro
              </Link>
            </p>
          </>
        )}
        <nav aria-label="Estado" className="flex flex-wrap gap-2">
          {FILTERS.map((filter) => {
            const count = filter.value
              ? all.filter((p) => p.status === filter.value).length
              : all.length;
            const active = estado === filter.value;
            const params = new URLSearchParams();
            if (filter.value) params.set('estado', filter.value);
            if (q) params.set('q', q);
            if (pendiente) params.set('pendiente', pendiente);
            if (tipo) params.set('tipo', tipo);
            return (
              <Link
                key={filter.value}
                href={`/admin/catalogo${params.size ? `?${params}` : ''}`}
                aria-current={active ? 'page' : undefined}
                className={buttonClass(
                  active ? 'primary' : 'outline',
                  'md',
                  'gap-1.5',
                )}
              >
                {filter.label} <span className="opacity-75">{count}</span>
              </Link>
            );
          })}
        </nav>
        {estado && <input type="hidden" name="estado" value={estado} />}
        {tipo && <input type="hidden" name="tipo" value={tipo} />}
        <SearchField
          defaultValue={q}
          placeholder="Buscar perfume o marca"
          label="Buscar en el catálogo"
          className="w-full sm:max-w-xs"
        />
      </form>

      {products.length === 0 ? (
        <p className="text-fg-muted py-16 text-center">
          {all.length === 0
            ? 'Aún no hay perfumes. Crea el primero o importa el catálogo.'
            : 'Ningún perfume coincide con el filtro.'}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <Table caption="Perfumes del catálogo" className="md:min-w-[44rem]">
            <thead>
              <tr>
                <th className="w-16" />
                <th>Perfume</th>
                <th>Estado</th>
                <th>Formatos y PVP</th>
                {canStock && <th className="text-right">Stock</th>}
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="max-md:hidden">
                    <div className="bg-stage relative size-12">
                      {p.heroUrl && (
                        <Image
                          src={p.heroUrl}
                          alt=""
                          fill
                          sizes="48px"
                          className="object-contain p-1 mix-blend-multiply brightness-[1.04]"
                        />
                      )}
                    </div>
                  </td>
                  <td data-primary>
                    <Link
                      href={`/admin/catalogo/${p.id}`}
                      className="link-underline font-display text-lg"
                    >
                      {p.name}
                    </Link>
                    <p className="text-fg-muted text-xs">
                      {p.brandName}
                      {p.category === 'cosmetic' && ' · cosmética'}
                      {p.featured && (
                        <span className="text-accent-fg"> · destacado</span>
                      )}
                    </p>
                  </td>
                  <td data-label="Estado">
                    <StatusBadge status={p.status} />
                  </td>
                  <td data-label="Formatos y PVP" className="text-sm">
                    <span>
                      {p.variants.length === 0 ? (
                        <span className="text-danger">Sin formatos</span>
                      ) : (
                        p.variants.map((v) => (
                          <span
                            key={v.id}
                            className={`mr-3 inline-block ${v.active ? '' : 'text-fg-muted line-through'}`}
                          >
                            {v.label}:{' '}
                            {v.priceCents === null ? (
                              <span className="text-danger">sin PVP</span>
                            ) : (
                              formatEuros(v.priceCents, 'es')
                            )}
                          </span>
                        ))
                      )}
                    </span>
                  </td>
                  {canStock && (
                    <td data-label="Stock" className="text-right tabular-nums">
                      {p.onHand}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
    </main>
  );
}

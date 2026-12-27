import type { Metadata } from 'next';
import Link from 'next/link';
import {
  LinkPending,
  PageHeader,
  Pagination,
  ProductThumb,
  matchesSearch,
  pageHref,
  paginate,
} from '@/modules/admin';
import { SearchField } from '@/modules/admin/ui/SearchField';
import { isAllowed } from '@/modules/auth';
import { requirePermission } from '@/modules/auth/server';
import { MOVEMENT_PERMISSIONS, MOVEMENT_TYPES } from '@/modules/inventory';
import { getDefaultLocation, listStock } from '@/modules/inventory/server';
import { StockActions } from '@/modules/inventory/ui';
import { buttonClass, Table } from '@/components/ui';

export const metadata: Metadata = { title: 'Inventario' };

export default async function Inventory({
  searchParams,
}: {
  searchParams: Promise<{ filtro?: string; q?: string; pagina?: string }>;
}) {
  const staff = await requirePermission('inventory.view');
  const { filtro = '', q = '', pagina } = await searchParams;
  const location = await getDefaultLocation(staff.supabase);
  const can = (p: Parameters<typeof isAllowed>[1]) =>
    isAllowed({ role: staff.role, aal: 'aal2' }, p);
  const movementTypes = MOVEMENT_TYPES.filter((type) => {
    const permission = MOVEMENT_PERMISSIONS[type];
    return permission !== null && can(permission);
  });

  if (!location) {
    return (
      <main>
        <PageHeader eyebrow="Inventario" title="Stock" />
        <p className="text-fg-muted">No hay ninguna ubicación activa.</p>
      </main>
    );
  }
  const rows = await listStock(staff.supabase, location.id);
  const isLow = (r: (typeof rows)[number]) =>
    r.onHand - r.reserved <= 0 ||
    (r.reorderPoint !== null && r.onHand - r.reserved <= r.reorderPoint);
  const visible = rows
    .filter((r) => filtro !== 'bajo' || (r.active && isLow(r)))
    .filter((r) =>
      matchesSearch(
        `${r.brandName} ${r.productName} ${r.variantLabel} ${r.sku ?? ''}`,
        q,
      ),
    );
  const page = paginate(visible, pagina);
  const units = rows.reduce((sum, r) => sum + r.onHand, 0);

  return (
    <main>
      <PageHeader eyebrow={location.name} title="Inventario">
        <Link href="/admin/movimientos" className={buttonClass('outline')}>
          Historial
        </Link>
      </PageHeader>

      <form className="mb-8 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <nav className="flex flex-wrap gap-2" aria-label="Filtro">
          {[
            { value: '', label: `Todo · ${rows.length}` },
            {
              value: 'bajo',
              label: `Bajo o agotado · ${rows.filter((r) => r.active && isLow(r)).length}`,
            },
          ].map((f) => (
            <Link
              key={f.value}
              href={pageHref('/admin/inventario', { filtro: f.value, q })}
              aria-current={filtro === f.value ? 'page' : undefined}
              className={buttonClass(
                filtro === f.value ? 'primary' : 'outline',
                'md',
                'relative',
              )}
            >
              {f.label}
              <LinkPending />
            </Link>
          ))}
        </nav>
        {filtro && <input type="hidden" name="filtro" value={filtro} />}
        <div className="flex flex-col gap-3 sm:flex-row-reverse sm:items-center sm:justify-between sm:gap-6 xl:flex-row">
          <p className="text-fg-muted tracking-caps-sm text-xs uppercase">
            {units} uds. en tienda
          </p>
          <SearchField
            defaultValue={q}
            placeholder="Buscar perfume, marca o SKU"
            label="Buscar en el inventario"
            className="w-full sm:w-80"
          />
        </div>
      </form>

      {visible.length === 0 ? (
        <p className="text-fg-muted py-16 text-center">
          {rows.length === 0
            ? 'No hay formatos todavía: añádelos desde el catálogo.'
            : 'Nada que mostrar con este filtro.'}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <Table caption="Stock de la tienda">
            <thead>
              <tr>
                <th className="md:max-xl:w-full">Perfume</th>
                <th className="md:max-xl:hidden">Formato</th>
                <th className="text-right">En tienda</th>
                <th className="text-right md:max-xl:hidden">Reservado</th>
                <th className="text-right">Disponible</th>
                <th className="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {page.rows.map((r) => {
                const available = r.onHand - r.reserved;
                return (
                  <tr key={r.variantId}>
                    <td data-primary>
                      <div className="flex items-center gap-3">
                        <ProductThumb src={r.imageUrl} />
                        {/* Una palabra larga se parte antes que cortar los botones. */}
                        <div className="min-w-0 md:max-xl:wrap-anywhere">
                          <Link
                            href={`/admin/catalogo/${r.productId}`}
                            className="link-underline relative"
                          >
                            {r.productName}
                            <LinkPending />
                          </Link>
                          <p className="text-fg-muted text-xs">
                            {r.brandName}
                            {/* A media anchura el formato va aquí y no en su columna. */}
                            <span className="hidden md:max-xl:inline">
                              {' '}
                              · {r.variantLabel}
                              {!r.active && ' · inactivo'}
                            </span>
                          </p>
                        </div>
                      </div>
                    </td>
                    <td
                      data-label="Formato"
                      className="text-sm md:max-xl:hidden"
                    >
                      <span>
                        {r.variantLabel}
                        {r.sku && (
                          <p className="text-fg-muted text-xs">{r.sku}</p>
                        )}
                        {!r.active && (
                          <p className="text-fg-muted text-xs">inactivo</p>
                        )}
                      </span>
                    </td>
                    <td
                      data-label="En tienda"
                      className="text-right tabular-nums"
                    >
                      {r.onHand}
                    </td>
                    <td
                      data-label="Reservado"
                      className="text-fg-muted text-right tabular-nums md:max-xl:hidden"
                    >
                      {r.reserved}
                    </td>
                    <td
                      data-label="Disponible"
                      className={`text-right font-semibold tabular-nums ${isLow(r) ? 'text-danger' : ''}`}
                    >
                      <span>
                        {available}
                        {r.reorderPoint !== null && (
                          <p className="text-fg-muted text-2xs font-normal">
                            aviso ≤ {r.reorderPoint}
                          </p>
                        )}
                      </span>
                    </td>
                    <td>
                      <StockActions
                        title={`${r.productName} · ${r.variantLabel}`}
                        variantId={r.variantId}
                        locationId={location.id}
                        onHand={r.onHand}
                        reserved={r.reserved}
                        reorderPoint={r.reorderPoint}
                        movementTypes={movementTypes}
                        canStocktake={can('inventory.stocktake')}
                        canAdjust={can('inventory.adjust')}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          <Pagination
            page={page}
            path="/admin/inventario"
            filters={{ filtro, q }}
            noun="formatos"
          />
        </div>
      )}
    </main>
  );
}

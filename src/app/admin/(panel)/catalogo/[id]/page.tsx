import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader, StatusBadge } from '@/modules/admin';
import { isAllowed } from '@/modules/auth';
import { requirePermission } from '@/modules/auth/server';
import { missingCosmeticData, productHref } from '@/modules/catalog';
import { updateProduct } from '@/modules/catalog/server/actions';
import {
  getAdminProduct,
  getVariantCosts,
  listBrands,
} from '@/modules/catalog/server/admin';
import {
  DeleteProductButton,
  MediaManager,
  ProductForm,
  ScentProfileEditor,
  StatusActions,
  TranslationEditor,
  VariantEditor,
} from '@/modules/catalog/ui';
import { getPathname } from '@/modules/i18n';
import { MOVEMENT_PERMISSIONS, MOVEMENT_TYPES } from '@/modules/inventory';
import {
  getDefaultLocation,
  listMovements,
  listStock,
} from '@/modules/inventory/server';
import { ProductStock } from '@/modules/inventory/ui';
import { enterStorefrontPreview } from '@/modules/storefront/server/preview';

export const metadata: Metadata = { title: 'Editar producto' };

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-titulo`}
      className="border-border grid scroll-mt-32 gap-6 border-t py-10 sm:gap-8 sm:py-12 lg:scroll-mt-16 xl:grid-cols-[16rem_1fr]"
    >
      <div>
        <h2 id={`${id}-titulo`} className="text-2xl font-light">
          {title}
        </h2>
        {description && (
          <p className="text-fg-muted mt-2 text-sm leading-relaxed">
            {description}
          </p>
        )}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export default async function EditProduct({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const staff = await requirePermission('catalog.edit');
  const [{ id }, { error }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [product, brands, scent] = await Promise.all([
    getAdminProduct(staff.supabase, id),
    listBrands(staff.supabase),
    staff.supabase
      .from('product_scent_profiles')
      .select(
        'top_notes, heart_notes, base_notes, key_notes, families, seasons, times_of_day, source_url, source_note',
      )
      .eq('product_id', id)
      .maybeSingle(),
  ]);
  if (!product) notFound();
  const cosmetic = product.category === 'cosmetic';
  const missing =
    cosmetic && product.status !== 'archived'
      ? missingCosmeticData(product)
      : [];
  const storePath = getPathname({
    locale: 'es',
    href: productHref({ slug: product.slug, cosmetic }),
  });
  const can = (p: Parameters<typeof isAllowed>[1]) =>
    isAllowed({ role: staff.role, aal: 'aal2' }, p);
  // Los costes solo se piden (y viajan al navegador) con pricing.view_cost.
  const canViewCost = can('pricing.view_cost');
  const costs = canViewCost
    ? Object.fromEntries(
        await getVariantCosts(
          staff.supabase,
          product.variants.map((v) => v.id),
        ),
      )
    : {};
  // Stock de este perfume en la tienda (inventory.view).
  const location = can('inventory.view')
    ? await getDefaultLocation(staff.supabase)
    : null;
  const [stockRows, movements] = location
    ? await Promise.all([
        listStock(staff.supabase, location.id, { productId: product.id }),
        listMovements(staff.supabase, { productId: product.id, limit: 8 }),
      ])
    : [[], []];
  const movementTypes = MOVEMENT_TYPES.filter((type) => {
    const permission = MOVEMENT_PERMISSIONS[type];
    return permission !== null && can(permission);
  });

  return (
    <main>
      <Link
        href="/admin/catalogo"
        className="link-underline text-fg-muted tracking-caps text-xs uppercase"
      >
        ← Catálogo
      </Link>
      <div className="mt-6">
        <PageHeader eyebrow={product.brand.name} title={product.name}>
          <StatusActions
            id={product.id}
            status={product.status}
            canPublish={can('catalog.publish')}
          />
        </PageHeader>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_button]:min-h-11">
        <StatusBadge status={product.status} />
        <Link
          href={`/admin/catalogo/${product.id}/vista-previa`}
          className="link-underline"
        >
          Vista previa de la ficha
        </Link>
        <Link
          href={`/admin/catalogo/etiquetas?producto=${product.id}`}
          className="link-underline"
        >
          Etiquetas de precio
        </Link>
        {product.status === 'published' && (
          <Link href={storePath} target="_blank" className="link-underline">
            Ver en la tienda ↗
          </Link>
        )}
        {product.status !== 'archived' && (
          <form action={enterStorefrontPreview}>
            <input type="hidden" name="path" value={storePath} />
            <button type="submit" className="link-underline">
              Ver en la tienda con borradores
            </button>
          </form>
        )}
        <span className="text-fg-muted">/{product.slug}</span>
      </div>
      {error === 'borrar' && (
        <p role="alert" className="text-danger mb-4 text-sm">
          No se pudo eliminar: tiene movimientos de stock u otros datos
          asociados. Archívalo en su lugar.
        </p>
      )}

      {missing.length > 0 && (
        <p className="border-border bg-surface-raised mb-4 border p-4 text-sm leading-relaxed">
          <strong className="font-semibold">Falta para publicar:</strong>{' '}
          {missing.join(' · ')}.
        </p>
      )}

      <nav
        aria-label="Secciones de la ficha"
        className="border-border bg-surface/95 sticky top-17 z-20 -mx-5 mb-2 flex gap-1 overflow-x-auto border-b px-5 py-2 backdrop-blur sm:-mx-10 sm:px-10 lg:top-0 print:hidden"
      >
        {[
          ['formatos', 'Formatos y PVP'],
          ...(location ? [['stock', 'Stock']] : []),
          ['datos', 'Datos'],
          ['imagenes', 'Imágenes'],
          ['textos', 'Textos'],
          ...(cosmetic ? [] : [['perfil-olfativo', 'Perfil olfativo']]),
        ].map(([anchor, label]) => (
          <a
            key={anchor}
            href={`#${anchor}`}
            className="text-fg-muted hover:text-fg hover:border-border tracking-caps-sm inline-flex min-h-11 shrink-0 items-center border border-transparent px-3 text-xs whitespace-nowrap uppercase transition-colors"
          >
            {label}
          </a>
        ))}
      </nav>

      <Section
        id="formatos"
        title="Formatos y PVP"
        description={`El PVP incluye IVA. Para publicar hace falta al menos un formato activo con precio. Los cambios quedan en el historial (Ómnibus).${canViewCost ? ' El coste es neto (sin IVA) e interno; el margen se calcula sobre el PVP sin IVA.' : ''}`}
      >
        <VariantEditor
          productId={product.id}
          canEditPrice={can('pricing.edit_retail')}
          variants={product.variants}
          costs={costs}
          canViewCost={canViewCost}
          canEditCost={can('pricing.edit_cost')}
        />
      </Section>

      {location && (
        <Section
          id="stock"
          title="Stock en tienda"
          description={`${location.name}. Cada cambio es un movimiento que queda en el historial; el stock no se edita a mano.`}
        >
          <ProductStock
            productId={product.id}
            productName={product.name}
            locationId={location.id}
            rows={stockRows}
            movements={movements}
            movementTypes={movementTypes}
            canStocktake={can('inventory.stocktake')}
            canAdjust={can('inventory.adjust')}
          />
        </Section>
      )}

      <Section
        id="datos"
        title="Datos"
        description={
          cosmetic
            ? 'Nombre, marca, país, tipo, ingredientes y persona responsable. El tipo decide el paso de la rutina.'
            : 'Nombre, marca y clasificación.'
        }
      >
        <ProductForm
          action={updateProduct}
          brands={brands}
          submitLabel="Guardar cambios"
          values={{
            id: product.id,
            name: product.name,
            brandId: product.brand.id,
            category: cosmetic ? 'cosmetic' : 'perfume',
            origin: product.origin,
            cosmeticType: product.cosmetic_type,
            skinTypes: product.skin_types,
            ingredients: product.ingredients,
            responsiblePerson: product.responsible_person,
            paoMonths: product.pao_months,
            concentration: product.concentration,
            audience: product.audience,
            unboxingScene: product.unboxing_scene,
            sourceRef: product.sourceRef,
            updatedAt: product.updated_at,
            featured: product.featured,
            position: product.position,
          }}
        />
      </Section>

      <Section
        id="imagenes"
        title="Imágenes"
        description="Cada imagen guarda su procedencia. Las que no son fotos propias se marcan como provisionales; una oficial o del catálogo deja de serlo al confirmar sus derechos, y solo entonces va al feed de Google y Meta."
      >
        <MediaManager
          productId={product.id}
          media={product.media}
          canEdit={can('media.edit')}
        />
      </Section>

      <Section
        id="textos"
        title="Textos"
        description={
          cosmetic
            ? 'Frase corta, descripción, modo de empleo y advertencias en cada idioma. En español, todo menos la frase corta es obligatorio para publicar.'
            : 'Frase corta y descripción en cada idioma. Si falta un idioma, la ficha no muestra texto.'
        }
      >
        <TranslationEditor
          productId={product.id}
          translations={product.translations}
          cosmetic={cosmetic}
        />
      </Section>

      {!cosmetic && (
        <Section
          id="perfil-olfativo"
          title="Perfil olfativo"
          description="Notas, familias, estaciones y momento del catálogo olfativo de la tienda. Solo con una fuente oficial: sin fuente, el perfume se muestra sin perfil."
        >
          <ScentProfileEditor productId={product.id} value={scent.data} />
        </Section>
      )}

      {product.status === 'draft' && (
        <Section id="eliminar" title="Eliminar">
          <DeleteProductButton id={product.id} />
        </Section>
      )}
    </main>
  );
}

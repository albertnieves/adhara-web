import type { Metadata } from 'next';
import Link from 'next/link';
import { buttonClass } from '@/components/ui';
import { PageHeader } from '@/modules/admin';
import { requirePermission } from '@/modules/auth/server';
import { createProduct } from '@/modules/catalog/server/actions';
import { listBrands } from '@/modules/catalog/server/admin';
import { ProductForm } from '@/modules/catalog/ui';

export const metadata: Metadata = { title: 'Nuevo producto' };

const KINDS = [
  { value: 'perfume', param: '', label: 'Perfume' },
  { value: 'cosmetic', param: 'cosmetica', label: 'Cosmético' },
] as const;

/**
 * Alta de un producto. El tipo (perfume o cosmético, §202) se elige aquí y no
 * cambia después: de él dependen sus datos, su ruta y su sitio en la tienda.
 */
export default async function NewProduct({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string }>;
}) {
  const { supabase } = await requirePermission('catalog.edit');
  const [brands, { tipo = '' }] = await Promise.all([
    listBrands(supabase),
    searchParams,
  ]);
  const kind = tipo === 'cosmetica' ? 'cosmetic' : 'perfume';
  return (
    <main className="max-w-3xl">
      <Link
        href="/admin/catalogo"
        className="link-underline text-fg-muted tracking-caps text-xs uppercase"
      >
        ← Catálogo
      </Link>
      <div className="mt-6">
        <PageHeader
          eyebrow="Catálogo"
          title={kind === 'cosmetic' ? 'Nuevo cosmético' : 'Nuevo perfume'}
        />
      </div>
      <nav aria-label="Tipo de producto" className="mb-6 flex gap-2">
        {KINDS.map((option) => (
          <Link
            key={option.value}
            href={`/admin/catalogo/nuevo${option.param ? `?tipo=${option.param}` : ''}`}
            aria-current={kind === option.value ? 'page' : undefined}
            className={buttonClass(
              kind === option.value ? 'primary' : 'outline',
            )}
          >
            {option.label}
          </Link>
        ))}
      </nav>
      <p className="text-fg-muted mb-8 text-sm leading-relaxed">
        {kind === 'cosmetic'
          ? 'Se crea como borrador. Después podrás añadir formatos, PVP, imágenes, los datos de cosmética (INCI, persona responsable, origen…) y sus textos, y publicarlo cuando esté completo. El tipo no se cambia después.'
          : 'Se crea como borrador. Después podrás añadir formatos, PVP, imágenes y textos, y publicarlo cuando esté completo. El tipo no se cambia después.'}
      </p>
      <ProductForm
        key={kind}
        action={createProduct}
        brands={brands}
        submitLabel="Crear borrador"
        values={{
          kind,
          name: '',
          brandId: '',
          concentration: null,
          audience: null,
          unboxingScene: null,
          sourceRef: null,
          featured: false,
          position: 0,
        }}
      />
    </main>
  );
}

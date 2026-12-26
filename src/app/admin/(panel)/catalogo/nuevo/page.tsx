import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/modules/admin';
import { requirePermission } from '@/modules/auth/server';
import { createProduct } from '@/modules/catalog/server/actions';
import { listBrands } from '@/modules/catalog/server/admin';
import { ProductForm } from '@/modules/catalog/ui';

export const metadata: Metadata = { title: 'Nuevo producto' };

export default async function NewProduct({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string }>;
}) {
  const { supabase } = await requirePermission('catalog.edit');
  const [brands, { tipo }] = await Promise.all([
    listBrands(supabase),
    searchParams,
  ]);
  const cosmetic = tipo === 'cosmetica';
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
          title={cosmetic ? 'Nueva cosmética' : 'Nuevo perfume'}
        />
      </div>
      <p className="text-fg-muted mb-8 text-sm leading-relaxed">
        Se crea como borrador. Después podrás añadir formatos, PVP, imágenes y
        textos, y publicarlo cuando esté completo.
      </p>
      <ProductForm
        action={createProduct}
        brands={brands}
        submitLabel="Crear borrador"
        values={{
          name: '',
          brandId: '',
          category: cosmetic ? 'cosmetic' : 'perfume',
          origin: null,
          cosmeticType: null,
          skinTypes: [],
          ingredients: null,
          responsiblePerson: null,
          paoMonths: null,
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

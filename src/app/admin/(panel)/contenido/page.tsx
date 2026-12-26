import Link from 'next/link';
import { LinkPending, PageHeader, ProductThumb } from '@/modules/admin';
import { contentLocale } from '@/modules/content/domain';
import { getAdminContent } from '@/modules/content/server';
import { ContentEditor } from '@/modules/content/ContentEditor';
import { getHomeShowcase } from '@/modules/storefront/server/home-showcase';
import type { ShowcaseItem } from '@/modules/storefront/server/home-showcase';
import { enterStorefrontPreview } from '@/modules/storefront/server/preview';
import { buttonClass, Eyebrow } from '@/components/ui';

function Showcased({ item, note }: { item: ShowcaseItem; note?: string }) {
  return (
    <li className="w-60 shrink-0 sm:w-auto">
      <Link
        href={`/admin/catalogo/${item.id}`}
        className="border-border hover:border-fg flex h-full items-center gap-3 border p-3 text-sm transition-colors"
      >
        <ProductThumb src={item.imageUrl} />
        <span className="min-w-0">
          {note && <Eyebrow as="span">{note}</Eyebrow>}
          <span className="block">{item.name}</span>
          <span className="text-fg-muted block text-xs">
            {item.brandName}
            {item.soldOut && ' · agotado'}
          </span>
        </span>
      </Link>
    </li>
  );
}

export default async function ContentPage({
  searchParams,
}: {
  searchParams: Promise<{ idioma?: string }>;
}) {
  const locale = contentLocale.catch('es').parse((await searchParams).idioma);
  const [doc, showcase] = await Promise.all([
    getAdminContent('home', locale),
    // Es informativo: si falla, se puede seguir editando la portada.
    getHomeShowcase().catch((error: unknown) => {
      console.error('[admin] perfumes de la portada', error);
      return null;
    }),
  ]);
  return (
    <main>
      <PageHeader eyebrow="Contenido" title="Portada de la tienda">
        <form action={enterStorefrontPreview}>
          <input type="hidden" name="path" value={`/${locale}`} />
          <button className={buttonClass('outline', 'lg')}>
            Vista previa del borrador
          </button>
        </form>
      </PageHeader>
      {showcase && (showcase.star || showcase.featured.length > 0) && (
        <section aria-labelledby="perfumes-portada" className="mb-10">
          <h2 id="perfumes-portada" className="text-2xl font-light">
            Perfumes de la portada
          </h2>
          <p className="text-fg-muted mt-2 mb-4 max-w-2xl text-sm leading-relaxed">
            Los que ve ahora quien entra en la tienda.{' '}
            {showcase.featured.some((item) => item.featured)
              ? 'La selección son los marcados como «Destacado en la portada» en su ficha: para cambiarla, marca o desmarca esa casilla.'
              : 'No hay ninguno marcado como «Destacado en la portada», así que salen los primeros del catálogo: para elegirlos tú, marca esa casilla en su ficha.'}
          </p>
          <ul className="-mx-5 flex gap-3 overflow-x-auto overscroll-x-contain px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 xl:grid-cols-4">
            {showcase.star && (
              <Showcased item={showcase.star} note="Protagonista del vídeo" />
            )}
            {showcase.featured.map((item) => (
              <Showcased key={item.id} item={item} />
            ))}
          </ul>
        </section>
      )}
      <nav aria-label="Idioma del contenido" className="mb-6 flex gap-5">
        {['es', 'ca', 'en'].map((code) => (
          <Link
            key={code}
            href={`/admin/contenido?idioma=${code}`}
            aria-current={locale === code ? 'page' : undefined}
            className="link-underline relative inline-flex min-h-11 items-center uppercase"
          >
            {code}
            <LinkPending />
          </Link>
        ))}
      </nav>
      <ContentEditor
        key={`${locale}-${doc.revision}-${doc.published_revision}`}
        kind="home"
        locale={locale}
        document={doc}
      />
    </main>
  );
}

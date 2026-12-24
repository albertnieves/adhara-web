import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { availableFirst, soldOutProductIds } from '@/modules/catalog';
import { getAvailability, listCosmetics } from '@/modules/catalog/server';
import { STORE_DEFAULTS, storeContent } from '@/modules/content';
import { readStoreContent } from '@/modules/content/server';
import { checkoutEnabled } from '@/modules/checkout/server';
import { alternatesMetadata } from '@/modules/i18n/metadata';
import { requireLocale } from '@/modules/i18n/server';
import { NewsletterSection } from '@/modules/newsletter/server';
import { CosmeticsSection, StoreVisit } from '@/modules/storefront';

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  requireLocale(locale);
  const [t, products] = await Promise.all([
    getTranslations({ locale, namespace: 'cosmetics' }),
    listCosmetics(locale),
  ]);
  return {
    title: t('title'),
    description: t('metaDescription'),
    ...alternatesMetadata('/cosmetica', locale),
    // Mientras no haya productos no se ofrece a los buscadores (tampoco sale
    // en el sitemap): sería una página sin contenido.
    ...(products.length === 0
      ? { robots: { index: false, follow: true } }
      : {}),
  };
}

/** Cosmética coreana y japonesa (DECISIONS §209). */
export default async function Cosmetics({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  requireLocale(locale);
  const [t, published] = await Promise.all([
    getTranslations('cosmetics'),
    listCosmetics(locale),
  ]);
  const store =
    published.length === 0 ? await readStoreContent('store', 'es') : null;
  // Con la venta encendida, los agotados van al final y lo dicen (§195).
  const soldOut = checkoutEnabled()
    ? soldOutProductIds(
        published,
        await getAvailability(published.map((product) => product.id)),
      )
    : new Set<string>();
  return (
    <>
      <main>
        <CosmeticsSection
          products={availableFirst(published, soldOut)}
          soldOut={[...soldOut]}
          soon={
            <StoreVisit
              store={store ? storeContent.parse(store.payload) : STORE_DEFAULTS}
              title={t('soonTitle')}
              body={t('soonBody')}
            />
          }
        />
      </main>
      <NewsletterSection />
    </>
  );
}

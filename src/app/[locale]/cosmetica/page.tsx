import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Eyebrow, Heading } from '@/components/ui';
import { Star } from '@/modules/brand';
import {
  availableFirst,
  heroMedia,
  soldOutProductIds,
} from '@/modules/catalog';
import {
  getAvailability,
  listStorefrontCosmetics,
} from '@/modules/catalog/server';
import { checkoutEnabled } from '@/modules/checkout/server';
import { alternatesMetadata } from '@/modules/i18n/metadata';
import { requireLocale } from '@/modules/i18n/server';
import {
  CollectionDeck,
  CosmeticsBrowser,
  ProductImage,
  Reveal,
  RisingWords,
  deckCards,
} from '@/modules/storefront';

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'cosmetics' });
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    ...alternatesMetadata('/cosmetica', locale),
  };
}

const PROMISES = ['Ingredients', 'Origin', 'Basket'] as const;

/**
 * Cosmética coreana y japonesa (DECISIONS §202): la misma tienda, la misma
 * cesta y las mismas tarjetas en el tono «porcelana». Sin ningún cosmético
 * publicado (o en la vista previa, sin ninguno visible) la sección no existe.
 */
export default async function Cosmetics({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  requireLocale(locale);
  const [t, published] = await Promise.all([
    getTranslations('cosmetics'),
    listStorefrontCosmetics(locale),
  ]);
  if (published.length === 0) notFound();
  // Con la venta encendida, los agotados van al final y lo dicen (§195).
  const soldOut = checkoutEnabled()
    ? soldOutProductIds(
        published,
        await getAvailability(published.map((product) => product.id)),
      )
    : new Set<string>();
  const products = availableFirst(published, soldOut);
  const cards = deckCards(products);
  const brands = new Set(products.map((product) => product.brand.slug)).size;
  const editorial = products.find((product) => heroMedia(product)) ?? null;
  return (
    <main data-tone="porcelain" className="bg-surface text-fg">
      <div className="mx-auto max-w-[90rem] overflow-x-clip px-5 pt-36 pb-24 sm:px-10 sm:pt-44">
        <div className="mb-14 grid items-center gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,36rem)]">
          <div className="max-w-3xl">
            <Eyebrow>{t('eyebrow')}</Eyebrow>
            <Heading level={1} size="display" className="mt-4">
              <RisingWords text={t('titleLead')} delay={0.1} />
              <br />
              <em className="text-accent-fg">
                <RisingWords text={t('titleAccent')} delay={0.3} />
              </em>
            </Heading>
            <Reveal delay={0.5}>
              <p className="text-fg-muted mt-8 max-w-xl text-lg leading-relaxed">
                {t('lead')}
              </p>
              <p className="text-fg-muted tracking-caps mt-4 text-xs uppercase">
                {t('summary', { count: products.length, brands })}
              </p>
            </Reveal>
          </div>
          <CollectionDeck cards={cards} label={t('deckLabel')} />
        </div>
        <CosmeticsBrowser products={products} soldOut={[...soldOut]} />
      </div>

      <section
        data-tone="celadon"
        aria-labelledby="por-que"
        className="bg-surface text-fg"
      >
        <div className="mx-auto grid max-w-[90rem] items-center gap-12 px-5 py-(--section-y) sm:px-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {editorial && (
            <Reveal className="bg-stage relative mx-auto aspect-[4/5] w-full max-w-md">
              <ProductImage
                media={heroMedia(editorial)}
                alt={`${editorial.brand.name} ${editorial.name}`}
                brand={editorial.brand.name}
                sizes="(min-width: 1024px) 28rem, 90vw"
                className="absolute inset-8"
              />
            </Reveal>
          )}
          <Reveal className={editorial ? '' : 'lg:col-span-2'}>
            <Eyebrow className="flex items-center gap-2">
              <Star className="text-accent size-3" />
              {t('whyEyebrow')}
            </Eyebrow>
            <Heading level={2} className="mt-4">
              {t('whyTitleLead')}
              <br />
              <em className="text-accent-fg">{t('whyTitleAccent')}</em>
            </Heading>
            <p className="text-fg-muted mt-6 max-w-xl text-lg leading-relaxed">
              {t('whyBody')}
            </p>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-[90rem] px-5 py-(--section-y) sm:px-10">
        <ul className="grid gap-10 md:grid-cols-3">
          {PROMISES.map((key, index) => (
            <li key={key}>
              <Reveal
                delay={index * 0.1}
                className="border-border border-t pt-6"
              >
                <Star className="text-accent size-4" />
                <h2 className="font-display mt-4 text-2xl">
                  {t(`promise${key}Title`)}
                </h2>
                <p className="text-fg-muted mt-2 leading-relaxed">
                  {t(`promise${key}Body`)}
                </p>
              </Reveal>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

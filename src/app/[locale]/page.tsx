import { readStoreContent } from '@/modules/content/server';
import { homeContent, storeContent, STORE_DEFAULTS } from '@/modules/content';
import { EmptyState, Eyebrow, Heading, buttonClass } from '@/components/ui';
import { getTranslations } from 'next-intl/server';
import { Star } from '@/modules/brand';
import {
  availableFirst,
  groupByBrand,
  heroMedia,
  soldOutProductIds,
} from '@/modules/catalog';
import {
  getAvailability,
  listStorefrontCosmetics,
  listStorefrontProducts,
} from '@/modules/catalog/server';
import { checkoutEnabled } from '@/modules/checkout/server';
import type { Metadata } from 'next';
import { Link } from '@/modules/i18n';
import { alternatesMetadata } from '@/modules/i18n/metadata';
import { requireLocale } from '@/modules/i18n/server';
import { NewsletterSection } from '@/modules/newsletter/server';
import {
  Faq,
  Hero,
  HeroCarousel,
  HouseGallery,
  ProductCard,
  ProductImage,
  Reveal,
  heroSlides,
} from '@/modules/storefront';

/** La tienda se regenera cada 5 minutos o al publicar desde el panel. */
export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return alternatesMetadata('/', locale);
}

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  requireLocale(locale);
  const [t, tCatalog, tCosmetics, products, cosmetics, editorial, store] =
    await Promise.all([
      getTranslations('home'),
      getTranslations('catalog'),
      getTranslations('cosmetics'),
      listStorefrontProducts(locale),
      listStorefrontCosmetics(locale),
      readStoreContent('home', locale),
      readStoreContent('store', 'es'),
    ]);
  const content = editorial ? homeContent.parse(editorial.payload) : null;
  const details = store ? storeContent.parse(store.payload) : STORE_DEFAULTS;
  // Con la venta encendida, lo agotado no abre la portada (§195): los
  // destacados y el carrusel ponen delante lo que se puede comprar.
  const soldOut = checkoutEnabled()
    ? soldOutProductIds(
        products,
        await getAvailability(products.map((product) => product.id)),
      )
    : new Set<string>();
  // Banda de la cosmética (§202): tres, destacados primero y sin agotados.
  const cosmeticsSoldOut = checkoutEnabled()
    ? soldOutProductIds(
        cosmetics,
        await getAvailability(cosmetics.map((product) => product.id)),
      )
    : new Set<string>();
  const skinRitual = [
    ...cosmetics.filter((p) => p.featured),
    ...cosmetics.filter((p) => !p.featured),
  ]
    .filter((p) => !cosmeticsSoldOut.has(p.id))
    .slice(0, 3);
  const featured = availableFirst(
    products.some((p) => p.featured)
      ? products.filter((p) => p.featured)
      : products,
    soldOut,
  ).slice(0, 4);
  // Un nicho por casa, con el primero de sus perfumes que tenga imagen.
  const houses = groupByBrand(products).map((brand) => ({
    slug: brand.slug,
    name: brand.name,
    count: tCatalog('count', { count: brand.products.length }),
    media:
      brand.products.map((product) => heroMedia(product)).find(Boolean) ?? null,
  }));
  const showcase = availableFirst(products, soldOut).find(
    (p) => p.unboxingScene,
  );
  const showcaseImage = showcase ? heroMedia(showcase) : null;
  // Carrusel 3D con los perfumes que tienen escena; sin ellos, la portada fija.
  const slides = heroSlides(products, soldOut);
  const hero = {
    eyebrow: content?.heroEyebrow ?? t('heroEyebrow'),
    title: content?.heroTitle ?? t('heroTitle'),
    lead: content?.heroLead ?? t('heroLead'),
    cta: content?.heroCta ?? t('heroCta'),
  };

  return (
    <>
      <main>
        {slides.length > 0 ? (
          <HeroCarousel {...hero} slides={slides} />
        ) : (
          <Hero
            {...hero}
            scroll={t('scroll')}
            imageUrl={editorial?.imageUrl ?? undefined}
            imageAlt={content?.imageAlt ?? ''}
          />
        )}

        <section className="mx-auto max-w-[90rem] px-5 py-28 sm:px-10 sm:py-36">
          <Reveal className="mb-16 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Eyebrow>{t('featuredEyebrow')}</Eyebrow>
              <Heading level={2} size="h1" className="mt-4">
                {t('featuredTitle')}
              </Heading>
            </div>
            <Link
              href="/catalogo"
              className="link-underline text-2xs tracking-caps-lg self-start uppercase sm:self-auto"
            >
              {t('featuredCta')}
            </Link>
          </Reveal>
          {featured.length === 0 ? (
            <Reveal>
              <EmptyState title={t('featuredEmpty')} />
            </Reveal>
          ) : (
            <ul className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-6 sm:gap-y-16 lg:grid-cols-4">
              {featured.map((product, index) => (
                <Reveal
                  as="li"
                  key={product.id}
                  delay={index * 0.12}
                  className="min-w-0"
                >
                  <ProductCard
                    product={product}
                    compact
                    soldOut={soldOut.has(product.id)}
                  />
                </Reveal>
              ))}
            </ul>
          )}
        </section>

        <section
          id="experiencia"
          className="bg-surface-sunken grain relative scroll-mt-18 overflow-hidden"
        >
          <div className="mx-auto grid max-w-[90rem] items-center gap-16 px-5 py-28 sm:px-10 sm:py-36 lg:grid-cols-2">
            <Reveal className="relative order-2 lg:order-1">
              <div className="bg-stage relative mx-auto aspect-square max-w-lg overflow-hidden">
                <div
                  aria-hidden
                  className="border-accent/30 absolute inset-10 rounded-full border"
                />
                <div
                  aria-hidden
                  className="border-accent/20 absolute inset-20 rounded-full border"
                />
                {showcaseImage ? (
                  <div className="absolute inset-16">
                    <ProductImage
                      media={showcaseImage}
                      brand={showcase?.brand.name ?? ''}
                      alt=""
                      sizes="(min-width: 1024px) 30vw, 70vw"
                    />
                  </div>
                ) : (
                  <Star className="text-accent/40 absolute inset-0 m-auto size-24" />
                )}
              </div>
            </Reveal>
            <Reveal delay={0.15} className="order-1 max-w-xl lg:order-2">
              <Eyebrow>{t('experienceEyebrow')}</Eyebrow>
              <Heading level={2} size="h1" className="mt-4">
                {t('experienceTitle')}
              </Heading>
              <p className="text-fg-muted mt-8 text-lg leading-relaxed">
                {t('experienceBody')}
              </p>
              {showcase && (
                <Link
                  href={{
                    pathname: '/perfume/[slug]',
                    params: { slug: showcase.slug },
                  }}
                  className={buttonClass('primary', 'lg', 'mt-10')}
                >
                  {t('experienceCta', { name: showcase.name })}
                </Link>
              )}
            </Reveal>
          </div>
        </section>

        {skinRitual.length > 0 && (
          <section
            data-tone="porcelain"
            aria-labelledby="ritual-de-la-piel"
            className="bg-surface text-fg"
          >
            <div className="mx-auto grid max-w-[90rem] items-center gap-14 px-5 py-28 sm:px-10 sm:py-36 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
              <Reveal className="max-w-md">
                <Eyebrow className="flex items-center gap-2">
                  <Star className="text-accent size-3" />
                  {tCosmetics('homeEyebrow')}
                </Eyebrow>
                <Heading
                  id="ritual-de-la-piel"
                  level={2}
                  size="h1"
                  className="mt-4"
                >
                  {tCosmetics('homeTitleLead')}
                  <br />
                  <em className="text-accent-fg">
                    {tCosmetics('homeTitleAccent')}
                  </em>
                </Heading>
                <p className="text-fg-muted mt-8 text-lg leading-relaxed">
                  {tCosmetics('homeBody')}
                </p>
                <Link
                  href="/cosmetica"
                  className={buttonClass('primary', 'lg', 'mt-10')}
                >
                  {tCosmetics('homeCta')}
                </Link>
              </Reveal>
              <ul className="grid grid-cols-2 gap-x-3 gap-y-10 sm:grid-cols-3 sm:gap-x-6">
                {skinRitual.map((product, index) => (
                  <Reveal
                    as="li"
                    key={product.id}
                    delay={index * 0.12}
                    className="min-w-0"
                  >
                    <ProductCard product={product} compact />
                  </Reveal>
                ))}
              </ul>
            </div>
          </section>
        )}

        {houses.length > 0 && (
          <section className="py-28 sm:py-36">
            <Reveal className="mx-auto mb-14 flex max-w-[90rem] flex-col gap-6 px-5 sm:flex-row sm:items-end sm:justify-between sm:px-10">
              <div className="max-w-xl">
                <Eyebrow>{t('brandsEyebrow')}</Eyebrow>
                <Heading level={2} size="h1" className="mt-4">
                  {t('brandsTitle')}
                </Heading>
                <p className="text-fg-muted mt-6 text-lg leading-relaxed">
                  {t('brandsLead')}
                </p>
              </div>
              <Link
                href="/casas"
                className="link-underline text-2xs tracking-caps-lg self-start uppercase sm:self-auto"
              >
                {t('brandsCta')}
              </Link>
            </Reveal>
            <div className="mx-auto max-w-[90rem]">
              <HouseGallery
                houses={houses}
                labels={{
                  rail: t('brandsRail'),
                  previous: t('brandsPrev'),
                  next: t('brandsNext'),
                }}
              />
            </div>
          </section>
        )}

        <section
          data-tone="dark"
          className="bg-surface text-fg relative overflow-hidden"
        >
          <Reveal className="mx-auto max-w-3xl px-5 py-32 text-center sm:px-10">
            <Star className="text-accent-fg mx-auto size-4" />
            <Eyebrow className="mt-8">{t('storeEyebrow')}</Eyebrow>
            <Heading level={2} size="h1" className="mt-4">
              {t('storeTitle')}
            </Heading>
            <p className="text-fg-muted mx-auto mt-8 max-w-md text-lg leading-relaxed">
              {content?.storeBody ?? t('storeBody')}
            </p>
            <address className="mt-6 not-italic">
              {details.address} · {details.city}
            </address>
            {details.hours && (
              <p className="mt-4 whitespace-pre-line">{details.hours}</p>
            )}
          </Reveal>
        </section>

        <Faq store={details} />
      </main>
      <NewsletterSection />
    </>
  );
}

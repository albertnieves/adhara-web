import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import { EmptyState, Heading, buttonClass } from '@/components/ui';
import {
  availableFirst,
  groupByBrand,
  heroMedia,
  lowestPrice,
  soldOutProductIds,
} from '@/modules/catalog';
import {
  getAvailability,
  listScentProfiles,
  listCosmetics,
  listStorefrontProducts,
} from '@/modules/catalog/server';
import { checkoutEnabled } from '@/modules/checkout/server';
import { homeContent, storeContent, STORE_DEFAULTS } from '@/modules/content';
import { readStoreContent } from '@/modules/content/server';
import { Link } from '@/modules/i18n';
import { alternatesMetadata } from '@/modules/i18n/metadata';
import { requireLocale } from '@/modules/i18n/server';
import { NewsletterSection } from '@/modules/newsletter/server';
import {
  Faq,
  FamilyIndex,
  HERO_FILM,
  Hero,
  HeroFilm,
  HouseGallery,
  ProductCard,
  Reveal,
  DropRings,
  SkinStory,
  StoreVisit,
  familyCounts,
  skinPicks,
} from '@/modules/storefront';

/** Perfumes de la selección y familias que se enseñan. */
const SELECTION = 6;
const FAMILIES = 8;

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
  const locale = requireLocale((await params).locale);
  const [t, tCatalog, products, cosmetics, profiles, editorial, store] =
    await Promise.all([
      getTranslations('home'),
      getTranslations('catalog'),
      listStorefrontProducts(locale),
      listCosmetics(locale),
      listScentProfiles(),
      readStoreContent('home', locale),
      readStoreContent('store', 'es'),
    ]);
  const hasCosmetics = cosmetics.length > 0;
  const content = editorial ? homeContent.parse(editorial.payload) : null;
  const details = store ? storeContent.parse(store.payload) : STORE_DEFAULTS;
  // Con la venta encendida, lo agotado no abre la portada (§195): la selección
  // y «La experiencia» ponen delante lo que se puede comprar.
  const soldOut = checkoutEnabled()
    ? soldOutProductIds(
        products,
        await getAvailability(products.map((product) => product.id)),
      )
    : new Set<string>();
  // Protagonista de la secuencia; si no está publicado, la portada fija.
  const star = products.find((product) => product.slug === HERO_FILM.slug);
  const picks = skinPicks(products, profiles, locale, {
    first: star?.slug,
    soldOut,
  });
  const starNotes = picks.find((pick) => pick.id === star?.id)?.notes ?? null;
  const featured = availableFirst(
    products.some((p) => p.featured)
      ? products.filter((p) => p.featured)
      : products.filter((p) => p !== star),
    soldOut,
  ).slice(0, SELECTION);
  // Un nicho por casa, con el primero de sus perfumes que tenga imagen.
  const houses = groupByBrand(products).map((brand) => ({
    slug: brand.slug,
    name: brand.name,
    count: tCatalog('count', { count: brand.products.length }),
    media:
      brand.products.map((product) => heroMedia(product)).find(Boolean) ?? null,
  }));
  const hero = {
    eyebrow: content?.heroEyebrow ?? t('heroEyebrow'),
    title: content?.heroTitle ?? t('heroTitle'),
    lead: content?.heroLead ?? t('heroLead'),
    cta: content?.heroCta ?? t('heroCta'),
  };

  return (
    <>
      <main>
        {star ? (
          <HeroFilm
            {...hero}
            locale={locale}
            product={{
              slug: star.slug,
              name: star.name,
              brand: star.brand.name,
              priceCents: lowestPrice(star),
              from:
                star.variants.filter((v) => v.priceCents !== null).length > 1,
              soldOut: soldOut.has(star.id),
              notes: starNotes,
            }}
          />
        ) : (
          <Hero
            {...hero}
            scroll={t('scroll')}
            imageUrl={editorial?.imageUrl ?? undefined}
            imageAlt={content?.imageAlt ?? ''}
          />
        )}

        <section
          id="seleccion"
          aria-labelledby="seleccion-titulo"
          className="mx-auto grid max-w-[90rem] scroll-mt-18 gap-x-16 gap-y-12 px-5 py-24 sm:px-10 sm:py-32 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]"
        >
          <Reveal className="lg:sticky lg:top-32 lg:self-start">
            <Heading level={2} size="h1" id="seleccion-titulo">
              {t('featuredTitle')}
            </Heading>
            <p className="text-fg-muted mt-6 max-w-sm text-lg leading-relaxed">
              {t('featuredLead')}
            </p>
            <Link
              href="/catalogo"
              className="link-underline mt-8 inline-block text-base"
            >
              {t('featuredCta')}
            </Link>
          </Reveal>
          {featured.length === 0 ? (
            <Reveal>
              <EmptyState title={t('featuredEmpty')} />
            </Reveal>
          ) : (
            <ul className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-6 sm:gap-y-16 xl:grid-cols-3">
              {featured.map((product) => (
                <li key={product.id} className="min-w-0">
                  <ProductCard
                    product={product}
                    compact
                    soldOut={soldOut.has(product.id)}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        <SkinStory picks={picks} locale={locale} />

        <FamilyIndex
          families={familyCounts(products, profiles).slice(0, FAMILIES)}
        />

        {houses.length > 0 && (
          <section
            aria-labelledby="casas-titulo"
            className="bg-surface-raised py-24 sm:py-32"
          >
            <Reveal className="mx-auto mb-14 flex max-w-[90rem] flex-col gap-6 px-5 sm:flex-row sm:items-end sm:justify-between sm:px-10">
              <div className="max-w-xl">
                <Heading level={2} size="h1" id="casas-titulo">
                  {t('brandsTitle')}
                </Heading>
                <p className="text-fg-muted mt-6 text-lg leading-relaxed">
                  {t('brandsLead')}
                </p>
              </div>
              <Link
                href="/casas"
                className="link-underline self-start text-base sm:self-auto"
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

        {/* La cosmética (§209), en su tono y con sus ondas. */}
        <section
          data-tone="celadon"
          className="bg-surface text-fg relative isolate overflow-hidden"
        >
          <DropRings
            step={null}
            className="absolute top-full left-1/2 -z-10 w-[150vw] max-w-none -translate-x-1/2 -translate-y-1/2 sm:top-1/2 sm:left-[82%] sm:w-[84vw] xl:w-[76rem]"
          />
          <Reveal className="mx-auto max-w-[90rem] px-5 pt-24 pb-48 sm:px-10 sm:py-32">
            <div className="max-w-md">
              <Heading level={2} size="h1">
                {t('cosmeticsTitle')}
              </Heading>
              <p className="text-fg-muted mt-6 text-lg leading-relaxed">
                {t(hasCosmetics ? 'cosmeticsBody' : 'cosmeticsSoon')}
              </p>
              <Link
                href="/cosmetica"
                className={buttonClass('outline', 'lg', 'mt-10')}
              >
                {t('cosmeticsCta')}
              </Link>
            </div>
          </Reveal>
        </section>

        <StoreVisit
          store={details}
          title={t('storeTitle')}
          body={content?.storeBody ?? t('storeBody')}
        />

        <Faq store={details} />
      </main>
      <NewsletterSection />
    </>
  );
}

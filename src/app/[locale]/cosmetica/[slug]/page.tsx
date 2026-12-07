import { Eyebrow, Heading } from '@/components/ui';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';
import {
  heroMedia,
  productStructuredData,
  routineCompanions,
  serializeJsonLd,
  soldOutProductIds,
} from '@/modules/catalog';
import { checkoutEnabled } from '@/modules/checkout/server';
import {
  getAvailability,
  getStorefrontCosmetic,
  listStorefrontCosmetics,
} from '@/modules/catalog/server';
import { getPathname, Link } from '@/modules/i18n';
import { siteUrl } from '@/modules/i18n/seo';
import { alternatesMetadata } from '@/modules/i18n/metadata';
import { requireLocale } from '@/modules/i18n/server';
import { Star } from '@/modules/brand';
import {
  CosmeticFacts,
  ProductCard,
  ProductStage,
  PurchasePanel,
  Reveal,
  TrackEvent,
} from '@/modules/storefront';

export const revalidate = 300;

/** Las fichas se generan en la primera visita y se revalidan (ISR). */
export function generateStaticParams() {
  return [];
}

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  requireLocale(locale);
  const product = await getStorefrontCosmetic(slug, locale);
  if (!product) return {};
  const image = heroMedia({
    ...product,
    media: product.media.filter((media) => media.origin !== 'generated_draft'),
  });
  const url = new URL(
    getPathname({
      locale,
      href: { pathname: '/cosmetica/[slug]', params: { slug } },
    }),
    siteUrl(),
  ).href;
  const t = await getTranslations({ locale, namespace: 'cosmetics' });
  const description =
    product.tagline ??
    t('metaProduct', {
      name: product.name,
      brand: product.brand.name,
      origin: t(`originLong.${product.cosmetic.originCountry}`),
    });
  const title = `${product.name} · ${product.brand.name}`;
  return {
    title,
    description,
    openGraph: {
      type: 'website',
      url,
      title,
      description,
      ...(image
        ? { images: [{ url: image.url, alt: image.alt ?? product.name }] }
        : {}),
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title,
      description,
      ...(image ? { images: [image.url] } : {}),
    },
    ...alternatesMetadata(
      { pathname: '/cosmetica/[slug]', params: { slug } },
      locale,
      ['es', ...product.translatedLocales],
    ),
  };
}

/** Ficha de un cosmético (DECISIONS §202), en el tono «porcelana». */
export default async function CosmeticPage({ params }: { params: Params }) {
  const { locale, slug } = await params;
  requireLocale(locale);
  const product = await getStorefrontCosmetic(slug, locale);
  if (!product) notFound();

  const [t, tc, all, draft] = await Promise.all([
    getTranslations(),
    getTranslations('cosmetics'),
    listStorefrontCosmetics(locale),
    draftMode(),
  ]);
  const availability = await getAvailability(all.map((item) => item.id));
  // La vista previa del personal no se mide.
  const trackSlug = draft.isEnabled ? null : product.slug;
  const soldOut = checkoutEnabled()
    ? soldOutProductIds(all, availability)
    : new Set<string>();
  const companions = routineCompanions(product, all, soldOut);
  const { cosmetic, texts } = product;
  const kindLine = [
    tc(`category.${cosmetic.category}`),
    cosmetic.routineStep
      ? tc('stepLine', { step: cosmetic.routineStep })
      : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const sections = [
    { key: 'purpose', title: tc('purpose'), body: texts?.purpose ?? null },
    { key: 'usage', title: tc('usage'), body: texts?.usage ?? null },
  ].filter((section) => section.body);

  return (
    <main data-tone="porcelain" className="bg-surface text-fg pt-18">
      {!draft.isEnabled && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(
              productStructuredData(
                product,
                new URL(
                  getPathname({
                    locale,
                    href: { pathname: '/cosmetica/[slug]', params: { slug } },
                  }),
                  siteUrl(),
                ).href,
                { enabled: checkoutEnabled(), availability },
              ),
            ),
          }}
        />
      )}
      {trackSlug && <TrackEvent slug={trackSlug} kind="view" />}
      <div className="grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="lg:sticky lg:top-18 lg:self-start">
          <ProductStage
            scene={null}
            media={product.media}
            name={product.name}
            brand={product.brand.name}
            trackSlug={trackSlug}
          />
        </div>

        <div className="px-5 py-14 sm:px-10 lg:px-16 lg:py-24">
          <Reveal>
            <Link
              href="/cosmetica"
              className="link-underline text-fg-muted text-2xs tracking-caps-lg uppercase"
            >
              ← {tc('back')}
            </Link>
            <Eyebrow className="mt-12">
              {product.brand.name} ·{' '}
              {tc(`originLong.${cosmetic.originCountry}`)}
            </Eyebrow>
            <Heading level={1} size="h1" className="mt-3">
              {product.name}
            </Heading>
            <p className="text-fg-muted font-display mt-4 text-xl italic">
              {kindLine}
            </p>
            {product.tagline && (
              <p className="text-fg-muted mt-6 max-w-md leading-relaxed">
                {product.tagline}
              </p>
            )}
          </Reveal>

          <Reveal delay={0.1} className="border-border mt-12 border-t pt-10">
            <PurchasePanel
              variants={product.variants}
              availability={availability}
              slug={product.slug}
              product={{ name: product.name, brand: product.brand.name }}
              trackView={trackSlug !== null}
              cart={checkoutEnabled() && !draft.isEnabled}
            />
          </Reveal>

          <Reveal delay={0.15} className="mt-12">
            <CosmeticFacts
              cosmetic={cosmetic}
              texture={texts?.texture ?? null}
            />
          </Reveal>

          {product.description && (
            <Reveal delay={0.2} className="border-border mt-12 border-t pt-10">
              <Eyebrow as="h2" className="mb-4">
                {t('product.description')}
              </Eyebrow>
              <p className="leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </Reveal>
          )}

          <Reveal delay={0.2} className="border-border mt-12 border-b">
            {sections.map((section, index) => (
              <details
                key={section.key}
                open={index === 0}
                className="group border-border border-t"
              >
                <Summary>{section.title}</Summary>
                <p className="pb-6 leading-relaxed whitespace-pre-line">
                  {section.body}
                </p>
              </details>
            ))}
            {cosmetic.inci && (
              <details className="group border-border border-t">
                <Summary>{tc('inci')}</Summary>
                <div className="pb-6">
                  <p className="text-sm leading-relaxed">{cosmetic.inci}</p>
                  <p className="text-fg-muted mt-3 text-xs">{tc('inciNote')}</p>
                </div>
              </details>
            )}
            <details className="group border-border border-t">
              <Summary>{tc('legal')}</Summary>
              <dl className="grid grid-cols-1 gap-x-10 gap-y-2 pb-6 text-sm sm:grid-cols-[auto_1fr] sm:gap-y-4">
                {cosmetic.responsiblePerson && (
                  <>
                    <dt className="text-fg-muted">{tc('responsible')}</dt>
                    <dd className="mb-3 sm:mb-0">
                      {cosmetic.responsiblePerson}
                    </dd>
                  </>
                )}
                <dt className="text-fg-muted">{tc('originCountry')}</dt>
                <dd className="mb-3 sm:mb-0">
                  {tc(`originLong.${cosmetic.originCountry}`)}
                </dd>
                {texts?.warnings && (
                  <>
                    <dt className="text-fg-muted">{tc('warnings')}</dt>
                    <dd className="whitespace-pre-line">{texts.warnings}</dd>
                  </>
                )}
              </dl>
            </details>
          </Reveal>
        </div>
      </div>

      {companions.length > 0 && (
        <section className="border-border mx-auto max-w-[90rem] border-t px-5 py-28 sm:px-10">
          <Reveal className="mb-14">
            <Eyebrow className="flex items-center gap-2">
              <Star className="text-accent size-3" />
              {tc('routineEyebrow')}
            </Eyebrow>
            <Heading level={2} size="h2" className="mt-4">
              {tc('routineTitle')}
            </Heading>
          </Reveal>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-6 sm:gap-y-16 lg:grid-cols-4">
            {companions.map((item, index) => (
              <Reveal
                as="li"
                key={item.id}
                delay={index * 0.1}
                className="min-w-0"
              >
                <ProductCard
                  product={item}
                  compact
                  soldOut={soldOut.has(item.id)}
                />
              </Reveal>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

/** Título de un apartado plegable, con el signo que gira al abrirlo. */
function Summary({ children }: { children: string }) {
  return (
    <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-4 [&::-webkit-details-marker]:hidden">
      <span className="tracking-caps text-xs font-semibold uppercase">
        {children}
      </span>
      <span
        aria-hidden
        className="text-accent-fg font-display text-2xl leading-none transition-transform duration-(--duration-fast) group-open:rotate-45"
      >
        +
      </span>
    </summary>
  );
}

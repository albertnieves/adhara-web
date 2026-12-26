import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';
import { Eyebrow, Heading } from '@/components/ui';
import type { LabelText } from '@/modules/catalog';
import {
  ROUTINE_STEPS,
  isCosmetic,
  productHref,
  productStructuredData,
  routineCompanions,
  routineStep,
  serializeJsonLd,
  variantLabel,
} from '@/modules/catalog';
import {
  getAvailability,
  getCosmeticLabel,
  getStorefrontProduct,
  listCosmetics,
} from '@/modules/catalog/server';
import { checkoutEnabled } from '@/modules/checkout/server';
import { Link, redirect } from '@/modules/i18n';
import { requireLocale } from '@/modules/i18n/server';
import {
  CosmeticCard,
  ProductStage,
  PurchasePanel,
  Reveal,
  DropRings,
  TrackEvent,
} from '@/modules/storefront';
import {
  productMetadata,
  productUrl,
} from '@/modules/storefront/server/product-metadata';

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
  const product = await getStorefrontProduct(slug, locale);
  if (!product?.cosmetic) return {};
  return productMetadata(product, locale);
}

/**
 * Ficha de cosmética (DECISIONS §209): la estructura de la de un perfume, en
 * celadón, con su sitio en la rutina, el tipo de piel, los ingredientes y la
 * duración una vez abierto. Solo sale lo que está rellenado.
 */
export default async function CosmeticPage({ params }: { params: Params }) {
  const { locale, slug } = await params;
  requireLocale(locale);
  const product = await getStorefrontProduct(slug, locale);
  if (!product) notFound();
  if (!isCosmetic(product))
    return redirect({ href: productHref(product), locale });

  const [t, tProduct, availability, all, label, draft] = await Promise.all([
    getTranslations('cosmetics'),
    getTranslations('product'),
    getAvailability([product.id]),
    listCosmetics(locale),
    getCosmeticLabel(product.id, locale),
    draftMode(),
  ]);
  // La vista previa del personal no se mide.
  const trackSlug = draft.isEnabled ? null : product.slug;
  const { origin, type, skinTypes, ingredients, paoMonths } = product.cosmetic;
  const step = type ? routineStep(type) : null;
  const sizes = product.variants.map(variantLabel).filter((s) => s !== '—');
  const companions = routineCompanions(product, all);
  const details = [
    [t('brand'), product.brand.name],
    [t('country'), origin && t(`origin.${origin}`)],
    [t('typeLabel'), type && t(`type.${type}`)],
    [t('skinLabel'), skinTypes.map((skin) => t(`skin.${skin}`)).join(' · ')],
    [tProduct('size'), sizes.join(' · ')],
    [t('pao'), paoMonths && t('paoMonths', { months: paoMonths })],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]));

  return (
    <main data-tone="celadon" className="bg-surface text-fg pt-18">
      {!draft.isEnabled && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(
              productStructuredData(product, productUrl(product, locale), {
                enabled: checkoutEnabled(),
                availability,
              }),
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
              ← {t('back')}
            </Link>
            <Eyebrow className="mt-12">{product.brand.name}</Eyebrow>
            <Heading level={1} size="h1" className="mt-3">
              {product.name}
            </Heading>
            {type && (
              <p className="text-fg-muted font-display mt-4 text-xl italic">
                {t(`type.${type}`)}
              </p>
            )}
            {product.tagline && (
              <p className="text-fg-muted mt-6 max-w-md leading-relaxed">
                {product.tagline}
              </p>
            )}
          </Reveal>

          {step && (
            <Reveal
              delay={0.05}
              className="border-border mt-10 flex items-center gap-6 border-t pt-8"
            >
              <DropRings step={step} className="w-40 shrink-0 sm:w-48" />
              <p>
                <span className="text-fg-muted block text-sm">
                  {t('stepPosition', {
                    position: ROUTINE_STEPS.indexOf(step) + 1,
                  })}
                </span>
                <span className="font-display text-accent-fg text-2xl">
                  {t(`step.${step}`)}
                </span>
              </p>
            </Reveal>
          )}

          <Reveal delay={0.1} className="border-border mt-10 border-t pt-10">
            <PurchasePanel
              variants={product.variants}
              availability={availability}
              slug={product.slug}
              product={{ name: product.name, brand: product.brand.name }}
              trackView={trackSlug !== null}
              cart={checkoutEnabled() && !draft.isEnabled}
            />
          </Reveal>

          {product.description && (
            <Reveal delay={0.15} className="border-border mt-12 border-t pt-10">
              <Eyebrow as="h2" className="mb-4">
                {tProduct('description')}
              </Eyebrow>
              <p className="leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </Reveal>
          )}

          {label?.usage && (
            <LabelSection title={t('usage')} text={label.usage} />
          )}

          <Reveal delay={0.2} className="border-border mt-12 border-t pt-10">
            <Eyebrow as="h2" className="mb-6">
              {tProduct('details')}
            </Eyebrow>
            <dl className="grid grid-cols-[auto_1fr] gap-x-10 gap-y-4 text-sm">
              {details.map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-fg-muted">{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </Reveal>

          {ingredients && (
            <Reveal delay={0.2} className="border-border mt-12 border-t pt-10">
              <Eyebrow as="h2" className="mb-4">
                {t('ingredients')}
              </Eyebrow>
              {/* Nombres INCI: no se traducen. */}
              <p
                translate="no"
                className="text-fg-muted text-sm leading-relaxed break-words whitespace-pre-line"
              >
                {ingredients}
              </p>
            </Reveal>
          )}

          {label?.warnings && (
            <LabelSection title={t('warnings')} text={label.warnings} />
          )}

          {label?.responsiblePerson && (
            <Reveal delay={0.2} className="border-border mt-12 border-t pt-10">
              <Eyebrow as="h2" className="mb-4">
                {t('responsible')}
              </Eyebrow>
              <p
                translate="no"
                className="text-fg-muted text-sm leading-relaxed break-words whitespace-pre-line"
              >
                {label.responsiblePerson}
              </p>
            </Reveal>
          )}
        </div>
      </div>

      {companions.length > 0 && (
        <section className="border-border mx-auto max-w-[90rem] border-t px-5 py-28 sm:px-10">
          <Reveal className="mb-14 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <Heading level={2} size="h2">
              {t('related')}
            </Heading>
            <Link
              href="/cosmetica"
              className="link-underline text-2xs tracking-caps-lg self-start uppercase sm:self-auto"
            >
              {t('viewAll')}
            </Link>
          </Reveal>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-6 sm:gap-y-16 lg:grid-cols-4">
            {companions.map((item, index) => (
              <Reveal
                as="li"
                key={item.id}
                delay={index * 0.1}
                className="min-w-0"
              >
                <CosmeticCard product={item} compact />
              </Reveal>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

/** Un texto del envase. Puede venir en español en otra página: `lang` lo marca. */
function LabelSection({ title, text }: { title: string; text: LabelText }) {
  return (
    <Reveal delay={0.2} className="border-border mt-12 border-t pt-10">
      <Eyebrow as="h2" className="mb-4">
        {title}
      </Eyebrow>
      <p
        lang={text.locale}
        className="text-sm leading-relaxed break-words whitespace-pre-line"
      >
        {text.text}
      </p>
    </Reveal>
  );
}

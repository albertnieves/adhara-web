import 'server-only';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import type { StorefrontProduct } from '@/modules/catalog';
import { heroMedia, productDetails, productHref } from '@/modules/catalog';
import { getPathname } from '@/modules/i18n';
import { alternatesMetadata } from '@/modules/i18n/metadata';
import { siteUrl } from '@/modules/i18n/seo';

/** URL absoluta de la ficha de un producto. */
export function productUrl(product: StorefrontProduct, locale: string): string {
  return new URL(getPathname({ locale, href: productHref(product) }), siteUrl())
    .href;
}

/** Metadatos de la ficha de un perfume o de una cosmética. */
export async function productMetadata(
  product: StorefrontProduct,
  locale: string,
): Promise<Metadata> {
  const image = heroMedia({
    ...product,
    media: product.media.filter((media) => media.origin !== 'generated_draft'),
  });
  const url = productUrl(product, locale);
  // Sin frase propia, la descripción se compone solo con datos de la ficha
  // (nombre, marca, concentración o tipo y formatos): nada inventado y
  // distinta en cada producto, en vez de la genérica de la portada.
  const t = await getTranslations({ locale });
  const names = { name: product.name, brand: product.brand.name };
  const { cosmetic, concentration } = product;
  const details = productDetails(
    product,
    cosmetic
      ? cosmetic.type && t(`cosmetics.type.${cosmetic.type}`)
      : concentration && t(`concentration.${concentration}`),
  );
  const composed = cosmetic
    ? details
      ? t('cosmetics.itemMeta', { ...names, details })
      : t('cosmetics.itemMetaPlain', names)
    : details
      ? t('product.metaDescription', { ...names, details })
      : t('product.metaDescriptionPlain', names);
  const title = `${product.name} · ${product.brand.name}`;
  const description = product.tagline ?? composed;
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
    // El español es la base (nombre, marca, precio); ca y en cuentan como
    // publicados cuando tienen texto propio.
    ...alternatesMetadata(productHref(product), locale, [
      'es',
      ...product.translatedLocales,
    ]),
  };
}

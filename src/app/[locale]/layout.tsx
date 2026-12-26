import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { draftMode } from 'next/headers';
import { BRAND_NAME } from '@/modules/brand';
import { routing } from '@/modules/i18n';
import { requireLocale } from '@/modules/i18n/server';
import { siteUrl } from '@/modules/i18n/seo';
import { indexingEnabled } from '@/modules/i18n/indexing';
import { StoreDocument } from '../store-document';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  const index = indexingEnabled() && !(await draftMode()).isEnabled;
  return {
    metadataBase: siteUrl(),
    title: { default: t('title'), template: `%s · ${BRAND_NAME}` },
    description: t('description'),
    robots: { index, follow: index },
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <StoreDocument locale={requireLocale(locale)}>{children}</StoreDocument>
  );
}

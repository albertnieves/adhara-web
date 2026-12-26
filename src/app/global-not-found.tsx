import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { BRAND_NAME } from '@/modules/brand';
import { requireLocale } from '@/modules/i18n/server';
import { NotFoundView } from '@/modules/storefront';
import { StoreDocument } from './store-document';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('notFound');
  // El noindex lo pone Next.
  return { title: `${t('title')} · ${BRAND_NAME}` };
}

/**
 * 404 de las direcciones que no son de ninguna ruta (DECISIONS §211). El
 * idioma lo pone el proxy en la petición; sin él (una dirección con punto,
 * como /x.php), español.
 */
export default async function GlobalNotFound() {
  return (
    <StoreDocument locale={requireLocale(await getLocale())}>
      <NotFoundView />
    </StoreDocument>
  );
}

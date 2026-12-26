'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { PageErrorView } from '@/modules/storefront/ui/PageErrorView';

/** Fallo de una página de la tienda: la cabecera y el pie siguen ahí. */
export default function StoreError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const t = useTranslations('pageError');
  const locale = useLocale();
  useEffect(() => {
    console.error('[tienda] error en la página', error.digest ?? error.message);
  }, [error]);
  return (
    <PageErrorView
      title={t('title')}
      body={t('body')}
      retryLabel={t('retry')}
      homeLabel={t('home')}
      homeHref={`/${locale}`}
      onRetry={retry}
    />
  );
}

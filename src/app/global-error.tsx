'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { Logo } from '@/modules/brand';
import { PageErrorView } from '@/modules/storefront/ui/PageErrorView';
import { fontVariables } from './fonts';
import { GLOBAL_ERROR_TEXTS } from './global-error-texts';
import './globals.css';

type ErrorLocale = keyof typeof GLOBAL_ERROR_TEXTS;

function readLocale(): ErrorLocale {
  const code = window.location.pathname.split('/')[1] ?? '';
  return code in GLOBAL_ERROR_TEXTS ? (code as ErrorLocale) : 'es';
}
const subscribe = () => () => {};

/**
 * Fallo del documento entero: ni cabecera, ni pie, ni next-intl (DECISIONS
 * §211). El idioma sale de la dirección.
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const locale = useSyncExternalStore<ErrorLocale>(
    subscribe,
    readLocale,
    () => 'es',
  );
  const text = GLOBAL_ERROR_TEXTS[locale];
  useEffect(() => {
    console.error('[web] error en el documento', error.digest ?? error.message);
  }, [error]);
  return (
    <html lang={locale} className={fontVariables}>
      <body>
        <title>{text.title}</title>
        <div className="px-5 pt-5 sm:px-10">
          <Logo />
        </div>
        <PageErrorView
          title={text.title}
          body={text.body}
          retryLabel={text.retry}
          homeLabel={text.home}
          homeHref={`/${locale}`}
          onRetry={retry}
        />
      </body>
    </html>
  );
}

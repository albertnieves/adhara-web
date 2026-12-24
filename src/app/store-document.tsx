import type { ReactNode } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { draftMode } from 'next/headers';
import { accountsEnabled } from '@/modules/account/server';
import { checkoutEnabled } from '@/modules/checkout/server';
import type { Locale } from '@/modules/i18n/seo';
import { LegalConsent } from '@/modules/legal';
import {
  Footer,
  Header,
  PreviewBanner,
  RevealScript,
} from '@/modules/storefront';
import { activeVendors, TrackingTags } from '@/modules/tracking';
import { serverTrackingConfig } from '@/modules/tracking/server';
import { fontVariables } from './fonts';
import './globals.css';

/**
 * El documento de la tienda: cabecera, pie, avisos y etiquetas. Lo usan el
 * layout de cada idioma y la 404 de las direcciones desconocidas, que Next
 * pinta sin pasar por ningún layout (DECISIONS §211).
 */
export async function StoreDocument({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  const [messages, t, draft] = await Promise.all([
    getMessages(),
    getTranslations('nav'),
    draftMode(),
  ]);
  // Analítica y publicidad (DECISIONS §179): solo los proveedores con ID, y
  // nada en la vista previa del personal.
  const tracking = serverTrackingConfig();
  return (
    <html lang={locale} className={fontVariables}>
      <body>
        <RevealScript />
        <NextIntlClientProvider locale={locale} messages={messages}>
          <a
            href="#contenido"
            className="bg-fg text-fg-inverse sr-only z-50 px-4 py-2 focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
          >
            {t('skip')}
          </a>
          <Header cart={checkoutEnabled()} account={accountsEnabled()} />
          <div id="contenido">{children}</div>
          <Footer />
          <LegalConsent vendors={activeVendors(tracking)} />
          <TrackingTags config={tracking} suppressed={draft.isEnabled} />
          {draft.isEnabled && <PreviewBanner />}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

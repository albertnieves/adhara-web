import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import messages from '../../messages/es.json';
import { STORE_DEFAULTS } from '@/modules/content';

/* Sección de cosmética sin productos: próximamente y dónde ir (§209). */

vi.mock('@/modules/i18n', () => ({
  Link: ({ children }: { children: ReactNode }) => <a>{children}</a>,
}));

const { CosmeticsSection } =
  await import('@/modules/storefront/ui/CosmeticsSection');
const { StoreVisit } = await import('@/modules/storefront/ui/StoreVisit');

describe('sección de cosmética sin productos', () => {
  const html = renderToStaticMarkup(
    <NextIntlClientProvider locale="es" messages={messages}>
      <CosmeticsSection
        products={[]}
        soon={
          <StoreVisit
            store={STORE_DEFAULTS}
            title={messages.cosmetics.soonTitle}
            body={messages.cosmetics.soonBody}
          />
        }
      />
    </NextIntlClientProvider>,
  );

  it('invita a la tienda, con su dirección y cómo llegar', () => {
    expect(html).toContain('Próximamente… ven a descubrirlos a nuestra tienda');
    expect(html).toContain(STORE_DEFAULTS.address);
    expect(html).toContain(messages.home.storeDirections);
    expect(html).toContain(messages.cosmetics.soonLead);
  });

  it('enseña los pasos, pero sin filtros ni lista vacía', () => {
    expect(html).toContain(messages.cosmetics.step.treat);
    expect(html).not.toContain('aria-pressed');
    expect(html).not.toContain('cosmetica-productos');
  });
});

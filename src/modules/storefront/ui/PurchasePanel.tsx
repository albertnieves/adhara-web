'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Badge, Button, Eyebrow, Price } from '@/components/ui';
import type { BadgeTone } from '@/components/ui';
import type { Availability, ProductVariant } from '@/modules/catalog';
import { variantLabel } from '@/modules/catalog';
import { AddToCartButton } from '@/modules/checkout/ui';
import { track } from '@/modules/tracking';
import { trackProductEvent } from './TrackEvent';

const TONE: Record<Availability, BadgeTone> = {
  in_stock: 'success',
  low_stock: 'warning',
  out_of_stock: 'neutral',
};
/** La URL no avisa de sus cambios: basta con leerla al pintar. */
const subscribe = () => () => {};
const requestedVariant = () =>
  new URLSearchParams(window.location.search).get('formato');

const LABEL: Record<Availability, 'inStock' | 'lowStock' | 'outOfStock'> = {
  in_stock: 'inStock',
  low_stock: 'lowStock',
  out_of_stock: 'outOfStock',
};

/**
 * Formato, precio y disponibilidad. Con el checkout encendido (`cart`, ver
 * WEB_CHECKOUT), «Añadir a la cesta»; si no, la compra online sigue «próximamente».
 */
export function PurchasePanel({
  variants,
  availability,
  cart = false,
  slug,
  product,
  trackView = false,
}: {
  variants: ProductVariant[];
  availability: Record<string, Availability>;
  cart?: boolean;
  /** Necesario con `cart`: la consola cuenta los añadidos por perfume. */
  slug?: string;
  /** Nombre y casa para la analítica y la publicidad aceptadas (§179). */
  product?: { name: string; brand: string };
  /**
   * Envía `view_item` al llegar, con el formato que se ve primero (el de
   * `?formato=` si viene de un anuncio, §183). No en la vista previa.
   */
  trackView?: boolean;
}) {
  const t = useTranslations('product');
  const locale = useLocale();
  // `?formato=` (anuncios y feed de productos, §180) elige el formato al
  // llegar; en el servidor y al hidratar, el primero.
  const requested = useSyncExternalStore(
    subscribe,
    requestedVariant,
    () => null,
  );
  const [chosenId, setSelectedId] = useState<string | null>(null);
  const selectedId =
    chosenId ??
    (variants.some((v) => v.id === requested) ? requested : null) ??
    variants[0]?.id ??
    null;
  const selected = variants.find((v) => v.id === selectedId) ?? null;
  const status = selected ? availability[selected.id] : undefined;

  // Una vez al llegar: el formato pedido por la URL si tiene PVP; si no, el
  // primero con PVP. Cambiar de formato después no es otra visita.
  useEffect(() => {
    if (!trackView || !product) return;
    const fromUrl = requestedVariant();
    const priced = variants.filter((v) => v.priceCents !== null);
    const shown = priced.find((v) => v.id === fromUrl) ?? priced[0];
    if (!shown || shown.priceCents === null) return;
    track({
      type: 'view_item',
      item: {
        id: shown.id,
        name: product.name,
        brand: product.brand,
        variant: variantLabel(shown),
        priceCents: shown.priceCents,
        quantity: 1,
      },
    });
    // Solo al montar: las props no cambian en la misma ficha.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-8">
      <div className="min-h-[3.25rem]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={selected?.id ?? 'none'}
            className="flex flex-wrap items-baseline gap-x-3"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.4 }}
          >
            {selected?.priceCents != null ? (
              <>
                <Price
                  cents={selected.priceCents}
                  compareAtCents={selected.compareAtCents}
                  locale={locale}
                  labels={{ from: t('from'), before: t('before') }}
                  size="lg"
                />
                <Eyebrow as="span">{t('vat')}</Eyebrow>
              </>
            ) : (
              <span className="text-fg-muted font-display text-2xl">
                {t('pricePending')}
              </span>
            )}
          </motion.p>
        </AnimatePresence>
      </div>

      {variants.length > 0 && (
        <fieldset>
          <legend className="mb-3">
            <Eyebrow as="span">{t('size')}</Eyebrow>
          </legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((variant) => (
              <button
                key={variant.id}
                type="button"
                aria-pressed={variant.id === selectedId}
                onClick={() => setSelectedId(variant.id)}
                className={`tracking-caps ease-luxe min-h-11 min-w-20 border px-4 text-xs transition-colors duration-(--duration-base) ${
                  variant.id === selectedId
                    ? 'border-action bg-action text-fg-inverse'
                    : 'border-border-strong hover:border-fg'
                }`}
              >
                {variantLabel(variant)}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {status && <Badge tone={TONE[status]}>{t(LABEL[status])}</Badge>}

      <div className="space-y-4">
        {cart &&
        slug &&
        selected?.priceCents != null &&
        status !== 'out_of_stock' ? (
          <AddToCartButton
            key={selected.id}
            variantId={selected.id}
            onAdded={() => {
              trackProductEvent(slug, 'add_to_cart');
              if (product && selected.priceCents != null)
                track({
                  type: 'add_to_cart',
                  item: {
                    id: selected.id,
                    name: product.name,
                    brand: product.brand,
                    variant: variantLabel(selected),
                    priceCents: selected.priceCents,
                    quantity: 1,
                  },
                });
            }}
          />
        ) : (
          <Button size="lg" disabled className="w-full">
            {cart && status === 'out_of_stock' ? t('outOfStock') : t('buySoon')}
          </Button>
        )}
        <p className="text-fg-muted text-sm leading-relaxed">
          {t('storeNote')}
        </p>
      </div>
    </div>
  );
}

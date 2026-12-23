import { useLocale, useTranslations } from 'next-intl';
import { Eyebrow, Heading, Price } from '@/components/ui';
import type { Cosmetic, StorefrontProduct } from '@/modules/catalog';
import {
  heroMedia,
  lowestPrice,
  productHref,
  routineStep,
  variantLabel,
} from '@/modules/catalog';
import { Link } from '@/modules/i18n';
import { CardStage } from './CardStage';
import { SandRings } from './SandGarden';

/**
 * Tarjeta de cosmética (DECISIONS §206): la de los perfumes con su sello. El
 * producto se posa ante la arena rastrillada y el surco de su paso va marcado;
 * al pasar el cursor, las ondas se abren.
 */
export function CosmeticCard({
  product,
  priority = false,
  compact = false,
  soldOut = false,
}: {
  product: Cosmetic<StorefrontProduct>;
  priority?: boolean;
  compact?: boolean;
  soldOut?: boolean;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const { origin, type } = product.cosmetic;
  const step = type ? routineStep(type) : null;
  const price = lowestPrice(product);
  const priced = product.variants.filter((v) => v.priceCents !== null);
  const media = heroMedia(product);
  const alternate = product.media.find((m) => m.url !== media?.url) ?? null;
  const sizes = product.variants.map(variantLabel).join(' · ');

  return (
    <Link href={productHref(product)} className="group block min-w-0">
      <CardStage
        media={media}
        alternate={alternate}
        alt={`${product.brand.name} ${product.name}`}
        brand={product.brand.name}
        sizes={`(min-width: 1024px) 25vw, (min-width: 640px) 45vw, ${compact ? '45vw' : '90vw'}`}
        priority={priority}
        inset={compact ? 'inset-3 sm:inset-6' : 'inset-6'}
        backdrop={
          <SandRings
            step={step}
            // Centrados en el borde de abajo de la vitrina: los surcos se abren
            // delante del envase, sin cruzarlo.
            className={`absolute left-1/2 w-[126%] max-w-none -translate-x-1/2 -translate-y-1/2 ${compact ? 'top-[calc(100%+0.75rem)] sm:top-[calc(100%+1.5rem)]' : 'top-[calc(100%+1.5rem)]'}`}
          />
        }
      >
        {step && (
          <span className="bg-surface-raised text-fg text-2xs tracking-caps absolute top-3 left-3 px-2 py-1 font-sans font-semibold uppercase">
            {t(`cosmetics.step.${step}`)}
          </span>
        )}
        {soldOut && (
          <span className="bg-fg text-fg-inverse text-2xs tracking-caps absolute right-3 bottom-3 px-2 py-1 font-sans font-semibold uppercase">
            {t('product.outOfStock')}
          </span>
        )}
      </CardStage>
      <div className={`min-w-0 ${compact ? 'mt-3 sm:mt-5' : 'mt-5'}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <Eyebrow>{product.brand.name}</Eyebrow>
          {origin && (
            <span className="text-accent-fg text-xs">
              {t(`cosmetics.origin.${origin}`)}
            </span>
          )}
        </div>
        <Heading level={3} size="h3" className="mt-1.5 line-clamp-2">
          {product.name}
        </Heading>
        <p className="text-fg-muted mt-1 text-xs">
          {[
            type ? t(`cosmetics.type.${type}`) : null,
            sizes && sizes !== '—' ? sizes : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        <p className={`text-sm ${compact ? 'mt-2 sm:mt-3' : 'mt-3'}`}>
          {price === null ? (
            t('product.pricePending')
          ) : (
            <Price
              cents={price}
              from={priced.length > 1}
              locale={locale}
              labels={{ from: t('product.from'), before: t('product.before') }}
              size="sm"
            />
          )}
        </p>
      </div>
    </Link>
  );
}

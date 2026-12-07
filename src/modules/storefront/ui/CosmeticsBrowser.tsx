'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { useDeferredValue, useMemo, useState } from 'react';
import {
  Button,
  EmptyState,
  Eyebrow,
  SearchField,
  Select,
} from '@/components/ui';
import type {
  CosmeticCategory,
  OriginCountry,
  RoutineStep,
  SkinType,
  StorefrontCosmetic,
} from '@/modules/catalog';
import {
  COSMETIC_CATEGORIES,
  ORIGIN_COUNTRIES,
  SKIN_TYPES,
  filterCosmetics,
  isSkinType,
  lowestPrice,
} from '@/modules/catalog';
import { CountLabel } from './CountLabel';
import { FilterChip } from './FilterChip';
import { ProductCard } from './ProductCard';
import { RoutineSteps } from './RoutineSteps';
import { ViewToggle } from './ViewToggle';
import { productGridClass, useCatalogView } from './catalogView';

type Sort = 'featured' | 'priceAsc' | 'priceDesc' | 'name';

const SORTS: { value: Sort; label: string }[] = [
  { value: 'featured', label: 'sortFeatured' },
  { value: 'priceAsc', label: 'sortPriceAsc' },
  { value: 'priceDesc', label: 'sortPriceDesc' },
  { value: 'name', label: 'sortName' },
];

function compare(sort: Sort) {
  return (a: StorefrontCosmetic, b: StorefrontCosmetic) => {
    if (sort === 'name') return a.name.localeCompare(b.name, 'es');
    if (sort === 'featured') return 0;
    const pa = lowestPrice(a);
    const pb = lowestPrice(b);
    if (pa === null) return pb === null ? 0 : 1;
    if (pb === null) return -1;
    return sort === 'priceAsc' ? pa - pb : pb - pa;
  };
}

/**
 * Rejilla de la cosmética (§202), hermana de `CatalogBrowser`: los mismos
 * filtros, buscador, orden, vista y `ProductCard`, con origen, categoría,
 * tipo de piel y la banda de la rutina. Solo ofrece orígenes, categorías y
 * pasos que tienen productos.
 */
export function CosmeticsBrowser({
  products,
  soldOut = [],
}: {
  products: StorefrontCosmetic[];
  /** Ids de los agotados (llegan ya al final del orden destacado). */
  soldOut?: string[];
}) {
  const soldOutIds = useMemo(() => new Set(soldOut), [soldOut]);
  const t = useTranslations('cosmetics');
  const reduced = useReducedMotion();
  const [query, setQuery] = useState('');
  const [origin, setOrigin] = useState<OriginCountry | null>(null);
  const [category, setCategory] = useState<CosmeticCategory | null>(null);
  const [step, setStep] = useState<RoutineStep | null>(null);
  const [skinType, setSkinType] = useState<SkinType | null>(null);
  const [sort, setSort] = useState<Sort>('featured');
  const [view, setView] = useCatalogView();
  const deferredQuery = useDeferredValue(query);

  const origins = ORIGIN_COUNTRIES.filter((value) =>
    products.some((p) => p.cosmetic.originCountry === value),
  );
  const categories = COSMETIC_CATEGORIES.filter((value) =>
    products.some((p) => p.cosmetic.category === value),
  );
  const steps = useMemo(
    () =>
      new Set(
        products.flatMap((p) =>
          p.cosmetic.routineStep ? [p.cosmetic.routineStep] : [],
        ),
      ),
    [products],
  );

  const visible = useMemo(
    () =>
      filterCosmetics(products, {
        origin,
        category,
        step,
        skinType,
        query: deferredQuery,
      }).sort(compare(sort)),
    [products, origin, category, step, skinType, deferredQuery, sort],
  );

  const filtered = Boolean(query || origin || category || step || skinType);
  const clear = () => {
    setQuery('');
    setOrigin(null);
    setCategory(null);
    setStep(null);
    setSkinType(null);
  };

  return (
    <div>
      <div
        role="group"
        aria-label={t('filters')}
        className="border-border flex flex-wrap items-center gap-2 border-y py-6"
      >
        {origins.length > 1 && (
          <>
            <FilterChip
              group="origin"
              active={origin === null}
              onClick={() => setOrigin(null)}
            >
              {t('allOrigins')}
            </FilterChip>
            {origins.map((value) => (
              <FilterChip
                key={value}
                group="origin"
                active={origin === value}
                onClick={() => setOrigin(origin === value ? null : value)}
              >
                {t(`origin.${value}`)}
              </FilterChip>
            ))}
            <span
              aria-hidden
              className="bg-border mx-2 hidden h-6 w-px sm:block"
            />
          </>
        )}
        {categories.map((value) => (
          <FilterChip
            key={value}
            group="category"
            active={category === value}
            onClick={() => setCategory(category === value ? null : value)}
          >
            {t(`category.${value}`)}
          </FilterChip>
        ))}
      </div>

      <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <SearchField
          label={t('search')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('search')}
          className="w-full max-w-sm"
        />
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 sm:justify-start">
          <p className="text-fg-muted tracking-caps text-xs whitespace-nowrap uppercase tabular-nums">
            <CountLabel value={visible.length}>
              {t('count', { count: visible.length })}
            </CountLabel>
          </p>
          <ViewToggle view={view} onChange={setView} />
          <label className="flex basis-full items-center gap-3 sm:basis-auto">
            <Eyebrow as="span">{t('skinType')}</Eyebrow>
            <Select
              value={skinType ?? ''}
              onChange={(event) =>
                setSkinType(
                  isSkinType(event.target.value) ? event.target.value : null,
                )
              }
              className="w-40"
            >
              <option value="">{t('allSkinTypes')}</option>
              {SKIN_TYPES.map((value) => (
                <option key={value} value={value}>
                  {t(`skin.${value}`)}
                </option>
              ))}
            </Select>
          </label>
          <label className="flex basis-full items-center gap-3 sm:basis-auto">
            <Eyebrow as="span">{t('sort')}</Eyebrow>
            <Select
              value={sort}
              onChange={(event) => setSort(event.target.value as Sort)}
              className="w-60"
            >
              {SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.label)}
                </option>
              ))}
            </Select>
          </label>
        </div>
      </div>

      <RoutineSteps active={step} available={steps} onChange={setStep} />

      {visible.length === 0 ? (
        <EmptyState
          className="mt-12"
          title={t('emptyFiltered')}
          action={
            filtered && (
              <Button variant="outline" size="sm" onClick={clear}>
                {t('clear')}
              </Button>
            )
          }
        />
      ) : (
        <motion.ul
          layout={!reduced}
          className={`mt-12 ${productGridClass(view)}`}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {visible.map((product, index) => (
              <motion.li
                key={product.id}
                className="min-w-0"
                layout={!reduced}
                initial={reduced ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{
                  duration: 0.7,
                  delay: Math.min(index, 8) * 0.04,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <div className="scroll-rise">
                  <ProductCard
                    product={product}
                    priority={index < 4}
                    compact={view === 'grid'}
                    soldOut={soldOutIds.has(product.id)}
                  />
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      )}
    </div>
  );
}

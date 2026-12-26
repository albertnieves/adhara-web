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
  Cosmetic,
  CosmeticOrigin,
  RoutineFilter,
  StorefrontProduct,
} from '@/modules/catalog';
import {
  COSMETIC_ORIGINS,
  ROUTINE_STEPS,
  matchesRoutine,
  normalizeSearch,
} from '@/modules/catalog';
import { CosmeticCard } from './CosmeticCard';
import { CountLabel } from './CountLabel';
import { FilterChip } from './FilterChip';
import { ViewToggle } from './ViewToggle';
import type { Sort } from './catalogSort';
import { SORTS, compareProducts } from './catalogSort';
import { productGridClass, useCatalogView } from './catalogView';

const FILTERS: readonly RoutineFilter[] = [...ROUTINE_STEPS, 'extra'];

/**
 * Rejilla de la cosmética: la de la colección, filtrada por paso de la rutina
 * (compartido con la lista de pasos de la entrada), país y marca. Solo salen los filtros
 * que separan algo.
 */
export function CosmeticsBrowser({
  products,
  soldOut,
  step,
  onStep,
}: {
  products: Cosmetic<StorefrontProduct>[];
  soldOut: string[];
  step: RoutineFilter | null;
  onStep: (step: RoutineFilter | null) => void;
}) {
  const t = useTranslations('cosmetics');
  const tCatalog = useTranslations('catalog');
  const reduced = useReducedMotion();
  const soldOutIds = useMemo(() => new Set(soldOut), [soldOut]);
  const [query, setQuery] = useState('');
  const [origin, setOrigin] = useState<CosmeticOrigin | null>(null);
  const [brand, setBrand] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>('featured');
  const [view, setView] = useCatalogView();
  const deferredQuery = useDeferredValue(query);

  const steps = FILTERS.filter((value) =>
    products.some((p) => matchesRoutine(p.cosmetic, value)),
  );
  const origins = COSMETIC_ORIGINS.filter((value) =>
    products.some((p) => p.cosmetic.origin === value),
  );
  const brands = useMemo(
    () =>
      [...new Map(products.map((p) => [p.brand.slug, p.brand.name]))].sort(
        (a, b) => a[1].localeCompare(b[1], 'es'),
      ),
    [products],
  );

  const visible = useMemo(() => {
    const needle = normalizeSearch(deferredQuery.trim());
    return products
      .filter((p) => !step || matchesRoutine(p.cosmetic, step))
      .filter((p) => !origin || p.cosmetic.origin === origin)
      .filter((p) => !brand || p.brand.slug === brand)
      .filter(
        (p) =>
          !needle ||
          normalizeSearch(
            `${p.name} ${p.brand.name} ${p.cosmetic.type ? t(`type.${p.cosmetic.type}`) : ''}`,
          ).includes(needle),
      )
      .sort(compareProducts(sort));
  }, [products, step, origin, brand, deferredQuery, sort, t]);

  const clear = () => {
    setQuery('');
    setOrigin(null);
    setBrand(null);
    onStep(null);
  };

  return (
    <div>
      <div className="border-border flex flex-col gap-5 border-y py-6 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label={t('stepFilter')}
          className="flex flex-wrap items-center gap-2"
        >
          {steps.map((value) => (
            <FilterChip
              key={value}
              group="routine"
              active={step === value}
              onClick={() => onStep(step === value ? null : value)}
            >
              {t(`step.${value}`)}
            </FilterChip>
          ))}
        </div>
        {(origins.length > 1 || brands.length > 1) && (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            {origins.length > 1 && (
              <div
                role="group"
                aria-label={t('country')}
                className="flex flex-wrap items-center gap-2"
              >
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
              </div>
            )}
            {brands.length > 1 && (
              <label className="flex items-center gap-3">
                <Eyebrow as="span">{t('brand')}</Eyebrow>
                <Select
                  value={brand ?? ''}
                  onChange={(event) => setBrand(event.target.value || null)}
                  className="w-52"
                >
                  <option value="">{t('allBrands')}</option>
                  {brands.map(([slug, name]) => (
                    <option key={slug} value={slug}>
                      {name}
                    </option>
                  ))}
                </Select>
              </label>
            )}
          </div>
        )}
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
          <p
            role="status"
            className="text-fg-muted tracking-caps text-xs whitespace-nowrap uppercase tabular-nums"
          >
            <CountLabel value={visible.length}>
              {t('count', { count: visible.length })}
            </CountLabel>
          </p>
          <ViewToggle view={view} onChange={setView} />
          <label className="flex min-w-0 basis-full items-center gap-3 sm:basis-auto">
            <Eyebrow as="span">{tCatalog('sort')}</Eyebrow>
            <Select
              value={sort}
              onChange={(event) => setSort(event.target.value as Sort)}
              className="w-60 min-w-0"
            >
              {SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {tCatalog(option.label)}
                </option>
              ))}
            </Select>
          </label>
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          className="mt-12"
          title={t('emptyFiltered')}
          action={
            <Button variant="outline" size="sm" onClick={clear}>
              {tCatalog('clear')}
            </Button>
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
                {/* La entrada con el scroll va dentro: el <li> lo mueve motion. */}
                <div className="scroll-rise">
                  <CosmeticCard
                    product={product}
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

'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { EmptyState, Heading, buttonClass } from '@/components/ui';
import type {
  Cosmetic,
  RoutineFilter,
  RoutineStep,
  StorefrontProduct,
} from '@/modules/catalog';
import { ROUTINE_STEPS, matchesRoutine } from '@/modules/catalog';
import { Link } from '@/modules/i18n';
import { CosmeticsBrowser } from './CosmeticsBrowser';
import { RisingWords } from './Hero';
import { SandGarden } from './SandGarden';

/**
 * Sección de cosmética coreana y japonesa (DECISIONS §206): el jardín de
 * arena, que es a la vez la entrada y el índice de la rutina, y debajo los
 * productos. Señalar un paso marca su surco; pulsarlo filtra. Sin productos,
 * los pasos son texto y la sección dice que se está preparando.
 */
export function CosmeticsSection({
  products,
  soldOut = [],
}: {
  products: Cosmetic<StorefrontProduct>[];
  soldOut?: string[];
}) {
  const t = useTranslations('cosmetics');
  const [filter, setFilter] = useState<RoutineFilter | null>(null);
  const [pointed, setPointed] = useState<RoutineStep | null>(null);
  const list = useRef<HTMLElement>(null);
  const active = pointed ?? (filter === 'extra' ? null : filter);

  const choose = (step: RoutineStep) => {
    setFilter(step);
    // El foco baja con la página: el teclado sigue por los productos.
    list.current?.focus({ preventScroll: true });
    list.current?.scrollIntoView();
  };

  return (
    <div data-tone="celadon" className="bg-surface text-fg">
      <section className="relative isolate flex flex-col overflow-hidden lg:min-h-svh">
        <div className="mx-auto w-full max-w-[90rem] px-5 pt-32 sm:px-10 sm:pt-40 lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:pt-28 lg:pb-14">
          <Heading level={1} size="display" className="max-w-[9em]">
            <RisingWords text={t('title')} delay={0.1} />
          </Heading>
          <p
            className="garden-step text-fg-muted mt-8 max-w-md text-lg leading-relaxed"
            style={{ animationDelay: '0.7s' }}
          >
            {t('lead')}
          </p>
        </div>

        {/* En el móvil, el jardín tiene su hueco; en pantallas anchas, detrás. */}
        <div className="relative h-[62vw] shrink-0 lg:static lg:h-0">
          <SandGarden
            active={active}
            className="absolute top-1/2 left-1/2 -z-10 w-[230vw] max-w-none -translate-x-1/2 -translate-y-1/2 max-lg:mask-y-from-70% lg:top-[43%] lg:left-[71%] lg:w-[165vw]"
          />
          {/* La arena se aclara bajo el titular para que se lea. */}
          <div
            aria-hidden
            className="from-surface via-surface/70 absolute inset-y-0 left-0 -z-10 w-3/5 bg-linear-to-r to-transparent max-lg:hidden"
          />
        </div>

        <ol
          aria-label={t('routine')}
          className="border-border bg-surface/85 divide-border mx-auto w-full max-w-[90rem] divide-y border-t lg:grid lg:grid-cols-5 lg:divide-x lg:divide-y-0"
        >
          {ROUTINE_STEPS.map((step, index) => {
            const available = products.some((p) =>
              matchesRoutine(p.cosmetic, step),
            );
            const on = active === step;
            const content = (
              <>
                <span
                  className={`font-display w-6 shrink-0 text-3xl leading-none font-light tabular-nums transition-colors duration-(--duration-base) ${on ? 'text-accent-fg' : 'text-fg-muted'}`}
                >
                  {index + 1}
                </span>
                <span className="min-w-0">
                  <span className="block text-base font-semibold">
                    {t(`step.${step}`)}
                  </span>
                  <span className="text-fg-muted mt-1 block text-sm leading-snug">
                    {t(`stepHint.${step}`)}
                  </span>
                </span>
              </>
            );
            const layout =
              'flex min-h-16 w-full items-start gap-4 px-5 py-5 text-left sm:px-10 lg:px-6 lg:py-7';
            return (
              <li
                key={step}
                className="garden-step relative"
                style={{ animationDelay: `${1.9 + index * 0.13}s` }}
                onPointerEnter={(event) => {
                  if (event.pointerType === 'mouse') setPointed(step);
                }}
                onPointerLeave={() => setPointed(null)}
              >
                <span
                  aria-hidden
                  className={`bg-accent absolute inset-x-0 -top-px h-0.5 origin-left transition-transform duration-(--duration-slow) ease-(--ease-luxe) ${on ? 'scale-x-100' : 'scale-x-0'}`}
                />
                {available ? (
                  <button
                    type="button"
                    aria-pressed={filter === step}
                    className={`${layout} cursor-pointer`}
                    onClick={() => choose(step)}
                    onFocus={() => setPointed(step)}
                    onBlur={() => setPointed(null)}
                  >
                    {content}
                  </button>
                ) : (
                  <div className={layout}>{content}</div>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <section
        ref={list}
        tabIndex={-1}
        aria-labelledby="cosmetica-productos"
        className="mx-auto max-w-[90rem] scroll-mt-18 px-5 pt-16 pb-28 outline-none sm:px-10 sm:pt-20 sm:pb-36"
      >
        <h2 id="cosmetica-productos" className="sr-only">
          {t('products')}
        </h2>
        {products.length === 0 ? (
          <EmptyState
            title={t('empty')}
            description={t('emptyLead')}
            action={
              <Link href="/catalogo" className={buttonClass('primary')}>
                {t('emptyCta')}
              </Link>
            }
          />
        ) : (
          <CosmeticsBrowser
            products={products}
            soldOut={soldOut}
            step={filter}
            onStep={setFilter}
          />
        )}
      </section>
    </div>
  );
}

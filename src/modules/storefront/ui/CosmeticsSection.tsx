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
import { SerumFilm } from './SerumFilm';

/**
 * Sección de cosmética coreana y japonesa (DECISIONS §209 y §210): el vídeo de
 * la gota de sérum, los pasos de la rutina, que son su índice, y debajo los
 * productos. Pulsar un paso filtra. Sin productos, los pasos son texto y la
 * sección dice que se está preparando.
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
        <div className="mx-auto w-full max-w-[90rem] px-5 pt-8 pb-10 sm:px-10 sm:pt-12 lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:pt-28 lg:pb-14">
          <Heading level={1} size="display" className="max-w-[9em]">
            <RisingWords text={t('title')} delay={0.1} />
          </Heading>
          <p
            className="cosmetics-rise text-fg-muted lg:text-fg mt-5 max-w-md text-lg leading-relaxed lg:mt-8"
            style={{ animationDelay: '0.7s' }}
          >
            {t('lead')}
          </p>
        </div>

        {/* En el móvil, el vídeo va arriba y deja sitio al título: la gota cae
            a la vista, sin deslizar, también con las barras del navegador. En
            pantallas anchas ocupa toda la entrada, detrás. */}
        <SerumFilm className="relative order-first mt-18 aspect-[4/5] max-h-[62svh] w-full shrink-0 lg:absolute lg:inset-0 lg:mt-0 lg:aspect-auto lg:max-h-none" />

        <ol
          aria-label={t('routine')}
          className="border-border bg-surface lg:bg-surface/90 divide-border w-full divide-y border-t lg:grid lg:grid-cols-5 lg:divide-x lg:divide-y-0"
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
                className="cosmetics-rise relative"
                style={{ animationDelay: `${0.9 + index * 0.09}s` }}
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

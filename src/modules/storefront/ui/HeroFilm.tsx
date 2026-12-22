'use client';

import { useTranslations } from 'next-intl';
import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type FocusEvent,
  type ReactNode,
} from 'react';
import { Heading, Price, buttonClass } from '@/components/ui';
import type { Cents } from '@/lib/money';
import { Link } from '@/modules/i18n';
import {
  FILM_CUES,
  HERO_FILM,
  PORTRAIT_QUERY,
  framePath,
  progressOf,
} from '../domain/hero-film';
import { sentenceCase, type SkinPhase } from '../domain/skin-story';
import { startFilm } from './film-engine';
import { RisingWords } from './Hero';

const TITLE_ID = 'portada-titulo';
const REDUCED = '(prefers-reduced-motion: reduce)';

export type FilmProduct = {
  slug: string;
  name: string;
  brand: string;
  priceCents: Cents | null;
  /** Hay varios formatos: «desde». */
  from: boolean;
  soldOut: boolean;
  /** Notas de su ficha; sin las tres fases no se enseña ese texto. */
  notes: Record<SkinPhase, string[]> | null;
};

function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', notify);
      return () => media.removeEventListener('change', notify);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Conexión con ahorro de datos o muy lenta (no todos los navegadores lo dicen). */
function savesData(): boolean {
  const { connection } = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  return (
    connection?.saveData === true ||
    /(^|-)2g|3g/.test(connection?.effectiveType ?? '')
  );
}

const cue = (name: keyof typeof FILM_CUES) => ({
  'data-cue-in': FILM_CUES[name][0],
  'data-cue-out': FILM_CUES[name][1],
});

function Still({ index, eager }: { index: number; eager: boolean }) {
  const { width, height } = HERO_FILM.shots.landscape;
  return (
    <picture>
      <source media={PORTRAIT_QUERY} srcSet={framePath('portrait', index)} />
      {/* Sin next/image: ya está a su tamaño y debe coincidir con el lienzo. */}
      <img
        src={framePath('landscape', index)}
        alt=""
        width={width}
        height={height}
        fetchPriority={eager ? 'high' : undefined}
        loading={eager ? undefined : 'lazy'}
        decoding="async"
        className="film-picture"
      />
    </picture>
  );
}

/**
 * Portada: una gota cae del alambique y llena el frasco del perfume
 * protagonista al ritmo del scroll, de noche a amanecer (DECISIONS §204). La
 * imagen se queda quieta mientras la sección pasa por debajo y los textos
 * entran y salen con ella.
 *
 * Con «reducir movimiento» o sin JavaScript no hay recorrido: la noche con el
 * titular, los textos seguidos y el frasco terminado (clases `film-*` de
 * globals.css). Todo el texto está en el HTML en los dos casos.
 */
export function HeroFilm({
  eyebrow,
  title,
  lead,
  cta,
  product,
  locale,
}: {
  eyebrow: string;
  title: string;
  lead: string;
  cta: string;
  product: FilmProduct;
  locale: string;
}) {
  const t = useTranslations();
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const portrait = useMedia(PORTRAIT_QUERY);
  const reduced = useMedia(REDUCED);

  useEffect(() => {
    if (reduced || !section.current || !canvas.current) return;
    return startFilm({
      section: section.current,
      canvas: canvas.current,
      shot: portrait ? 'portrait' : 'landscape',
      lite: savesData(),
    });
  }, [portrait, reduced]);

  /** Con el tabulador, la página baja hasta el texto que recibe el foco. */
  const follow = (event: FocusEvent<HTMLElement>) => {
    const text = event.target.closest<HTMLElement>('[data-cue-in]');
    const root = section.current;
    if (reduced || !root || text?.dataset.shown !== 'no') return;
    const box = root.getBoundingClientRect();
    const from = Number(text.dataset.cueIn);
    const to = Number(text.dataset.cueOut);
    // El último texto se queda; los demás, en mitad de su tramo.
    const frame =
      from === 0 ? 0 : to === HERO_FILM.frames - 1 ? to : (from + to) / 2;
    window.scrollTo({
      top:
        box.top +
        window.scrollY +
        progressOf(frame) *
          (box.height - (canvas.current?.offsetHeight ?? window.innerHeight)),
      behavior: 'instant',
    });
  };

  const tiers: { phase: SkinPhase; label: string }[] = [
    { phase: 'top', label: t('scent.top') },
    { phase: 'heart', label: t('scent.heart') },
    { phase: 'base', label: t('scent.base') },
  ];
  const { notes } = product;

  return (
    <section
      ref={section}
      aria-labelledby={TITLE_ID}
      data-tone="dark"
      data-hero-film=""
      className="film bg-surface text-fg"
      onFocusCapture={follow}
    >
      <div className="film-stage">
        <Still index={0} eager />
        <canvas ref={canvas} aria-hidden className="film-picture film-canvas" />

        <div {...cue('title')} data-shown="yes" className="film-cue film-night">
          <div className="film-copy">
            <p className="hero-lead text-accent-fg text-sm">{eyebrow}</p>
            <Heading level={1} id={TITLE_ID} size="display" className="mt-4">
              <RisingWords text={title} delay={0.15} />
            </Heading>
            <p className="hero-lead text-fg mt-6 max-w-md text-base leading-relaxed sm:text-lg">
              {lead}
            </p>
            <div className="hero-cta mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
              <Link href="/catalogo" className={buttonClass('primary', 'lg')}>
                {cta}
              </Link>
              <a
                href="#seleccion"
                className="film-motion-only link-underline text-sm"
              >
                {t('home.filmSkip')}
              </a>
            </div>
          </div>
          <span
            aria-hidden
            className="film-motion-only bg-fg/20 absolute bottom-0 left-1/2 h-16 w-px overflow-hidden"
          >
            <span className="animate-scroll-cue bg-accent-fg absolute inset-0" />
          </span>
        </div>

        <FilmText name="drop" title={t('home.filmDropTitle')}>
          <p className="text-fg mt-5 max-w-sm text-base leading-relaxed sm:text-lg">
            {t('home.filmDropBody')}
          </p>
        </FilmText>

        {notes && (
          <FilmText
            name="notes"
            title={t('home.filmNotesTitle', { name: product.name })}
          >
            <dl className="mt-6 max-w-sm space-y-4 sm:mt-8 sm:space-y-6">
              {tiers.map(({ phase, label }) => (
                <div key={phase} {...cue(phase)} className="film-line">
                  <dt className="text-accent-fg text-sm">{label}</dt>
                  <dd className="font-display mt-1 text-xl leading-snug sm:text-2xl">
                    {sentenceCase(notes[phase].slice(0, 4), locale)}
                  </dd>
                </div>
              ))}
            </dl>
          </FilmText>
        )}

        <div
          {...cue('product')}
          data-tone="light"
          className="film-cue film-dawn text-fg"
        >
          <div className="film-still">
            <Still index={HERO_FILM.frames - 1} eager={false} />
          </div>
          <div className="film-copy">
            <p className="text-base">{product.brand}</p>
            <Heading level={2} size="display" className="mt-2">
              {product.name}
            </Heading>
            <p className="mt-5 text-lg">
              {product.soldOut ? (
                t('product.outOfStock')
              ) : product.priceCents === null ? (
                t('product.pricePending')
              ) : (
                <Price
                  cents={product.priceCents}
                  from={product.from}
                  locale={locale}
                  labels={{
                    from: t('product.from'),
                    before: t('product.before'),
                  }}
                  size="lg"
                />
              )}
            </p>
            <Link
              href={{
                pathname: '/perfume/[slug]',
                params: { slug: product.slug },
              }}
              className={buttonClass('primary', 'lg', 'mt-7')}
            >
              {t('home.filmProductCta', { name: product.name })}
            </Link>
            <p className="mt-6 max-w-xs text-xs leading-relaxed">
              {t('home.filmRecreation')}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function FilmText({
  name,
  title,
  children,
}: {
  name: 'drop' | 'notes';
  title: string;
  children: ReactNode;
}) {
  return (
    <div {...cue(name)} className="film-cue film-night">
      <div className="film-copy">
        <Heading level={2} size="h1">
          {title}
        </Heading>
        {children}
      </div>
    </div>
  );
}

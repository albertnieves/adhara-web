'use client';

import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { Heading, buttonClass } from '@/components/ui';
import { Link } from '@/modules/i18n';
import {
  PHASE_CENTRE,
  SKIN_PHASES,
  dunePath,
  elapsedAt,
  phaseAt,
  ridge,
  sentenceCase,
  type SkinPhase,
  type SkinPick,
} from '../domain/skin-story';
import { ProductImage } from './ProductImage';

/** Día, atardecer y noche: el fondo sigue la hora del perfume. */
const TONES: Record<SkinPhase, string | undefined> = {
  top: undefined,
  heart: 'oud',
  base: 'indigo',
};
const DUNE_HEIGHT = 220;
const OPACITY: Record<SkinPhase, string> = {
  top: 'opacity-35',
  heart: 'opacity-30',
  base: 'opacity-25',
};

/**
 * «La experiencia» (DECISIONS §206): qué se huele de un perfume a cada hora.
 * Las tres dunas son la presencia orientativa de la salida, el corazón y el
 * fondo; el control mueve el sol por encima, cambia la frase y anochece. Las
 * tres listas de notas están siempre a la vista.
 */
export function SkinStory({
  picks,
  locale,
}: {
  picks: SkinPick[];
  locale: string;
}) {
  const t = useTranslations('home');
  const tScent = useTranslations('scent');
  const id = useId();
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState(PHASE_CENTRE.top);
  const pick = picks[index] ?? picks[0];
  if (!pick) return null;

  const phase = phaseAt(value);
  const elapsed = elapsedAt(value);
  const moment = t(elapsed.unit === 'min' ? 'skinMinutes' : 'skinHours', {
    count: elapsed.count,
  });
  const list = new Intl.ListFormat(locale, { type: 'conjunction' });
  const lower = (names: string[]) =>
    names.map((name) => name.toLocaleLowerCase(locale));

  // overflow-clip y no hidden: las dunas se salen por los lados y, al enfocar
  // un perfume, el navegador desplazaría la sección hacia ellas.
  return (
    <section
      id="experiencia"
      aria-labelledby={`${id}-title`}
      data-tone={TONES[phase]}
      className={`text-fg relative scroll-mt-18 overflow-clip transition-colors duration-1000 ease-(--ease-luxe) motion-reduce:transition-none ${phase === 'top' ? 'bg-surface-sunken' : 'bg-surface'}`}
    >
      <div className="mx-auto max-w-[90rem] px-5 pt-24 sm:px-10 sm:pt-32">
        <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end">
          <Heading level={2} size="h1" id={`${id}-title`}>
            {t('experienceTitle')}
          </Heading>
          <p className="text-fg-muted max-w-lg text-lg leading-relaxed">
            {t('experienceBody')}
          </p>
        </div>

        {picks.length > 1 && (
          <fieldset className="mt-14">
            <legend className="text-sm">{t('skinPick')}</legend>
            <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
              {picks.map((item, i) => (
                <label
                  key={item.id}
                  className="border-border has-checked:border-fg has-focus-visible:outline-focus flex min-w-0 cursor-pointer items-center gap-3 border p-2 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 sm:gap-4 sm:p-3"
                >
                  <input
                    type="radio"
                    name={`${id}-pick`}
                    value={item.id}
                    checked={i === index}
                    onChange={() => setIndex(i)}
                    className="sr-only"
                  />
                  <span className="bg-stage relative block aspect-[4/5] w-12 shrink-0 overflow-hidden rounded-t-full sm:w-16">
                    <span className="absolute inset-1 block">
                      <ProductImage
                        media={item.media}
                        alt=""
                        brand=""
                        sizes="4rem"
                      />
                    </span>
                  </span>
                  <span className="min-w-0">
                    <span className="font-display line-clamp-3 text-base leading-tight sm:text-xl">
                      {item.name}
                    </span>
                    <span className="text-fg-muted mt-1 block text-xs">
                      {item.brand}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {/* Alto fijo: al cambiar la frase no se mueve lo de debajo. */}
        <div className="mt-8 flex min-h-56 items-end lining-nums sm:min-h-52 lg:min-h-44">
          <Heading size="h2" className="max-w-5xl">
            {t('skinSentence', {
              moment,
              name: pick.name,
              notes: list.format(lower(pick.notes[phase].slice(0, 4))),
            })}
          </Heading>
        </div>
      </div>

      <div className="mx-auto mt-10 max-w-[90rem] px-5 sm:px-10">
        <div className="relative h-36 sm:h-56" aria-hidden>
          <svg
            viewBox={`-600 0 2200 ${DUNE_HEIGHT}`}
            preserveAspectRatio="none"
            className="text-accent absolute inset-y-0 -left-[60%] h-full w-[220%] max-w-none"
          >
            {SKIN_PHASES.map((key) => (
              <path
                key={key}
                d={dunePath(key, DUNE_HEIGHT)}
                className={`fill-current transition-opacity duration-700 motion-reduce:transition-none ${key === phase ? 'opacity-90' : OPACITY[key]}`}
              />
            ))}
          </svg>
          <span
            className="bg-accent-fg absolute size-5 -translate-x-1/2 translate-y-1/2 rounded-full"
            style={{
              left: `${value}%`,
              bottom: `calc(${(ridge(value) * 100).toFixed(1)}% + 1.25rem)`,
            }}
          />
        </div>
        <label htmlFor={`${id}-time`} className="sr-only">
          {t('skinRange')}
        </label>
        <input
          id={`${id}-time`}
          type="range"
          min={0}
          max={100}
          value={value}
          onChange={(event) => setValue(Number(event.target.value))}
          aria-valuetext={`${moment}: ${tScent(phase)}`}
          className="time-range relative -mt-5.5 block w-full"
        />

        <ul className="mt-4 grid grid-cols-3 gap-x-4 pb-4 sm:gap-x-8">
          {SKIN_PHASES.map((key) => (
            <li key={key} className="min-w-0">
              <button
                type="button"
                aria-pressed={key === phase}
                onClick={() => setValue(PHASE_CENTRE[key])}
                className="group flex min-h-11 w-full flex-col items-start text-left"
              >
                <span
                  className={`font-display border-b text-2xl transition-colors sm:text-3xl ${key === phase ? 'border-accent' : 'group-hover:border-border-strong border-transparent'}`}
                >
                  {tScent(key)}
                </span>
                <span className="text-fg-muted mt-1 text-xs">
                  {t(`skinWindow.${key}`)}
                </span>
              </button>
              <p
                className={`mt-3 text-sm leading-relaxed sm:text-base ${key === phase ? 'text-fg' : 'text-fg-muted'}`}
              >
                {sentenceCase(pick.notes[key], locale)}
              </p>
            </li>
          ))}
        </ul>

        <div className="border-border mt-10 flex flex-col gap-8 border-t py-10 lg:flex-row lg:items-center lg:justify-between">
          <p className="text-fg-muted max-w-xl text-sm leading-relaxed">
            {t('skinNote')}
          </p>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link
              href={{
                pathname: '/perfume/[slug]',
                params: { slug: pick.slug },
              }}
              className={buttonClass('primary', 'lg')}
            >
              {t('skinCta', { name: pick.name })}
            </Link>
            <Link href="/recorrido-olfativo" className="link-underline text-sm">
              {t('skinJourney')}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

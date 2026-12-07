'use client';

import { useTranslations } from 'next-intl';
import type { RoutineStep } from '@/modules/catalog';
import { ROUTINE_STEPS } from '@/modules/catalog';

/**
 * Banda «Tu rutina, paso a paso» de la cosmética (§202): cada paso filtra la
 * rejilla; el activo va en la superficie sobre la banda hundida. Un paso sin
 * productos no se puede elegir. En el móvil, una fila compacta de cinco.
 */
export function RoutineSteps({
  active,
  available,
  onChange,
}: {
  active: RoutineStep | null;
  /** Pasos con algún producto. */
  available: ReadonlySet<RoutineStep>;
  onChange: (step: RoutineStep | null) => void;
}) {
  const t = useTranslations('cosmetics');
  return (
    <section
      aria-labelledby="rutina"
      className="bg-surface-sunken mt-10 grid gap-5 p-3 sm:gap-6 sm:p-8 lg:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] lg:items-center"
    >
      <h2
        id="rutina"
        className="font-display px-2 pt-2 text-3xl leading-tight sm:p-0 sm:text-4xl"
      >
        {t('routineTitleLead')}{' '}
        <em className="text-accent-fg lg:block">{t('routineTitleAccent')}</em>
      </h2>
      <ol
        aria-label={t('routineLabel')}
        className="grid grid-cols-5 gap-1 sm:gap-3"
      >
        {ROUTINE_STEPS.map((step) => {
          const on = active === step;
          const disabled = !available.has(step);
          return (
            <li key={step} className="min-w-0">
              <button
                type="button"
                aria-pressed={on}
                disabled={disabled}
                onClick={() => onChange(on ? null : step)}
                className={`ease-luxe flex h-full min-h-11 w-full flex-col items-center gap-1 border px-0.5 py-3 text-center transition-colors duration-(--duration-fast) disabled:cursor-not-allowed disabled:opacity-45 sm:items-start sm:px-4 sm:text-left ${
                  on
                    ? 'border-border-strong bg-surface'
                    : 'hover:bg-surface/60 border-transparent'
                }`}
              >
                <span className="font-display text-accent-fg text-2xl leading-none sm:text-3xl">
                  {step}
                </span>
                <span className="text-2xs sm:tracking-caps-sm w-full truncate font-semibold sm:uppercase">
                  {t(`step.${step}`)}
                </span>
                <span className="text-fg-muted hidden text-xs sm:block">
                  {t(`stepHint.${step}`)}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

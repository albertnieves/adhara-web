import { useTranslations } from 'next-intl';
import { Eyebrow } from '@/components/ui';
import type { CosmeticDetails } from '@/modules/catalog';

/**
 * Cuadro de datos de un cosmético (§202): textura, paso de la rutina y meses
 * tras abrir, solo los que tiene la ficha; debajo, los tipos de piel (sin
 * ninguno declarado, «todo tipo de piel»). Nada se rellena si falta.
 */
export function CosmeticFacts({
  cosmetic,
  texture,
}: {
  cosmetic: CosmeticDetails;
  texture: string | null;
}) {
  const t = useTranslations('cosmetics');
  const facts = [
    texture ? { label: t('texture'), value: texture } : null,
    cosmetic.routineStep
      ? {
          label: t('routineStep'),
          value: `${cosmetic.routineStep} · ${t(`step.${cosmetic.routineStep}`)}`,
        }
      : null,
    cosmetic.paoMonths
      ? {
          label: t('pao'),
          value: t('paoValue', { months: cosmetic.paoMonths }),
        }
      : null,
  ].filter((fact): fact is { label: string; value: string } => fact !== null);
  return (
    <div>
      {facts.length > 0 && (
        <dl
          aria-label={t('facts')}
          className="bg-surface-sunken grid grid-cols-1 gap-px sm:grid-cols-3"
        >
          {facts.map((fact) => (
            <div key={fact.label} className="bg-surface-raised p-4">
              <dt className="text-fg-muted text-2xs tracking-caps uppercase">
                {fact.label}
              </dt>
              <dd className="font-display mt-1 text-xl">{fact.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <Eyebrow as="h2" className="mt-8 mb-3">
        {t('skinTypes')}
      </Eyebrow>
      <ul className="flex flex-wrap gap-2">
        {(cosmetic.skinTypes.length ? cosmetic.skinTypes : [null]).map(
          (skin) => (
            <li
              key={skin ?? 'all'}
              className="border-border-strong text-2xs tracking-caps-sm border px-3 py-1.5 font-semibold uppercase"
            >
              {skin ? t(`skin.${skin}`) : t('allSkin')}
            </li>
          ),
        )}
      </ul>
    </div>
  );
}

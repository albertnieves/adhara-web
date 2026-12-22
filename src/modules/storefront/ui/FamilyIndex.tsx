import { useTranslations } from 'next-intl';
import { Heading, Icon } from '@/components/ui';
import type { ScentFamily } from '@/modules/catalog';
import { Link } from '@/modules/i18n';
import { Reveal } from './Reveal';

/**
 * Entrada a la colección por cómo huele (DECISIONS §204): las familias con más
 * perfumes, cada una con lo que se reconoce en ella y un enlace al recorrido
 * olfativo ya respondido con esa familia.
 */
export function FamilyIndex({
  families,
}: {
  families: { family: ScentFamily; count: number }[];
}) {
  const t = useTranslations();
  if (families.length === 0) return null;
  return (
    <section
      aria-labelledby="familias-titulo"
      className="mx-auto max-w-[90rem] px-5 py-24 sm:px-10 sm:py-32"
    >
      <Reveal className="max-w-3xl">
        <Heading level={2} size="h1" id="familias-titulo">
          {t('home.familiesTitle')}
        </Heading>
        <p className="text-fg-muted mt-6 text-lg leading-relaxed">
          {t('home.familiesLead')}
        </p>
      </Reveal>
      <ul className="border-border mt-14 grid border-t md:grid-cols-2 md:gap-x-16">
        {families.map(({ family, count }) => (
          <li key={family} className="border-border border-b">
            <Link
              href={{
                pathname: '/recorrido-olfativo',
                query: { familias: family },
              }}
              className="group flex items-center gap-6 py-6"
            >
              <span className="min-w-0 flex-1">
                <span className="font-display block text-3xl leading-tight font-light transition-transform duration-700 ease-(--ease-luxe) group-hover:translate-x-2 sm:text-4xl">
                  {t(`family.${family}`)}
                </span>
                <span className="text-fg-muted mt-1.5 block text-sm">
                  {t(`home.familyHint.${family}`)}
                </span>
              </span>
              <span className="text-fg-muted text-sm whitespace-nowrap tabular-nums">
                {t('catalog.count', { count })}
              </span>
              <Icon
                name="arrow"
                direction="right"
                className="text-accent-fg size-4 shrink-0"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

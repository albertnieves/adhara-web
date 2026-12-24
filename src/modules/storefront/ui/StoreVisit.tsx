import { useTranslations } from 'next-intl';
import { Heading, buttonClass } from '@/components/ui';
import type { StoreContent } from '@/modules/content';
import { Reveal } from './Reveal';

/**
 * La tienda física, con lo que hace falta para ir: dirección, horario y
 * teléfono salen del panel. El enlace abre el mapa en otra web, sin incrustar
 * nada de terceros en la página.
 */
export function StoreVisit({
  store,
  title,
  body,
}: {
  store: StoreContent;
  title: string;
  body: string;
}) {
  const t = useTranslations('home');
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${store.address}, ${store.city}`,
  )}`;
  return (
    <section
      aria-labelledby="tienda-titulo"
      data-tone="oud"
      className="bg-surface text-fg grain relative overflow-hidden"
    >
      <Reveal className="relative mx-auto grid max-w-[90rem] gap-x-16 gap-y-12 px-5 py-24 sm:px-10 sm:py-32 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end">
        <div>
          <Heading level={2} size="h1" id="tienda-titulo">
            {title}
          </Heading>
          <p className="text-fg-muted mt-6 max-w-lg text-lg leading-relaxed">
            {body}
          </p>
        </div>
        <div className="border-border-strong border-t pt-8">
          <address className="font-display text-2xl leading-snug font-light not-italic lining-nums sm:text-3xl">
            {store.address}
            <br />
            {store.city}
          </address>
          {store.hours && (
            <p className="text-fg-muted mt-4 text-base whitespace-pre-line">
              {store.hours}
            </p>
          )}
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
            <a
              href={map}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass('primary', 'lg')}
            >
              {t('storeDirections')}
            </a>
            {store.phone && (
              <a
                href={`tel:${store.phone.replace(/[^+\d]/g, '')}`}
                className="link-underline text-base"
              >
                {t('storeCall')} {store.phone}
              </a>
            )}
          </div>
        </div>
      </Reveal>
    </section>
  );
}

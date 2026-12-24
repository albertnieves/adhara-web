import { useLocale, useTranslations } from 'next-intl';
import { buttonClass, Eyebrow, Heading, SearchField } from '@/components/ui';
import { getPathname, Link } from '@/modules/i18n';

const EXITS = [
  { href: '/catalogo', label: 'collection' },
  { href: '/catalogo-olfativo', label: 'scentCatalog' },
  { href: '/cosmetica', label: 'cosmetics' },
  { href: '/', label: 'home' },
] as const;

/**
 * Página 404 de la tienda (DECISIONS §211): qué ha pasado y por dónde seguir.
 * La búsqueda es un formulario normal hacia la página de resultados: funciona
 * aunque el código de la página no llegue a cargar.
 */
export function NotFoundView() {
  const t = useTranslations('notFound');
  const tNav = useTranslations('nav');
  const tSearch = useTranslations('search');
  const locale = useLocale();
  return (
    <main className="mx-auto grid max-w-[90rem] gap-14 px-5 pt-36 pb-28 sm:px-10 sm:pt-44 sm:pb-36 lg:grid-cols-2 lg:gap-24">
      <div className="max-w-xl">
        <Eyebrow>404</Eyebrow>
        <Heading level={1} size="h1" className="mt-4">
          {t('title')}
        </Heading>
        <p className="text-fg-muted mt-6 max-w-md leading-relaxed">
          {t('lead')}
        </p>
        <form
          role="search"
          action={getPathname({ href: '/buscar', locale })}
          className="mt-10 flex flex-col gap-3 sm:flex-row"
        >
          <SearchField
            name="q"
            label={tSearch('label')}
            placeholder={tSearch('placeholder')}
            enterKeyHint="search"
            autoComplete="off"
            className="flex-1"
          />
          <button type="submit" className={buttonClass('primary', 'md')}>
            {tNav('search')}
          </button>
        </form>
      </div>
      <nav aria-label={t('exits')}>
        <ul className="border-border divide-border divide-y border-y">
          {EXITS.map(({ href, label }) => (
            <li key={href}>
              <Link href={href} className="group block py-5 sm:py-6">
                <span className="font-display group-hover:text-accent-fg text-3xl font-light transition-colors duration-(--duration-fast)">
                  {tNav(label)}
                </span>
                <span className="text-fg-muted mt-1 block text-sm">
                  {t(`exit.${label}`)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}

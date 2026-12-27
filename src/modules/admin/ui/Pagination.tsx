import Link from 'next/link';
import { buttonClass } from '@/components/ui';
import { pageHref } from '../pagination';
import type { Page } from '../pagination';
import { LinkPending } from './LinkPending';

/** Pie de una lista larga: qué filas se ven y paso de página. */
export function Pagination({
  page,
  path,
  filters,
  noun,
}: {
  page: Omit<Page<unknown>, 'rows'>;
  path: string;
  /** Filtros vigentes, para conservarlos al pasar de página. */
  filters: Readonly<Record<string, string | undefined>>;
  /** Qué se cuenta, en plural: «perfumes». */
  noun: string;
}) {
  if (page.pages < 2) return null;
  const step = (to: number, label: string, rel: 'prev' | 'next') =>
    to >= 1 && to <= page.pages ? (
      <Link
        href={pageHref(path, filters, to)}
        rel={rel}
        className={buttonClass('outline', 'md', 'relative')}
      >
        {label}
        <LinkPending />
      </Link>
    ) : (
      <span
        aria-disabled="true"
        className={buttonClass('outline', 'md', 'pointer-events-none')}
      >
        {label}
      </span>
    );
  return (
    <nav
      aria-label="Páginas"
      className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3"
    >
      <p className="text-fg-muted text-sm tabular-nums">
        {page.first}–{page.last} de {page.total} {noun} · página {page.page} de{' '}
        {page.pages}
      </p>
      <div className="flex gap-2">
        {step(page.page - 1, 'Anterior', 'prev')}
        {step(page.page + 1, 'Siguiente', 'next')}
      </div>
    </nav>
  );
}

/** Filas por página en las listas largas del panel (DECISIONS §212). */
export const PAGE_SIZE = 50;

/** Nombre del parámetro de la URL. */
export const PAGE_PARAM = 'pagina';

export type Page<T> = {
  rows: T[];
  page: number;
  pages: number;
  total: number;
  /** Primera y última fila que se ven, contando desde 1 (0 si no hay). */
  first: number;
  last: number;
};

/**
 * Trozo de una lista. Una página que ya no existe (o un valor raro en la URL)
 * lleva a la más cercana: nunca una lista vacía con resultados.
 */
export function paginate<T>(
  items: readonly T[],
  requested: string | undefined,
  size = PAGE_SIZE,
): Page<T> {
  const total = items.length;
  const pages = Math.max(1, Math.ceil(total / size));
  const wanted = /^\d{1,6}$/.test(requested ?? '') ? Number(requested) : 1;
  const page = Math.min(Math.max(1, wanted), pages);
  const start = (page - 1) * size;
  const rows = items.slice(start, start + size);
  return {
    rows,
    page,
    pages,
    total,
    first: total ? start + 1 : 0,
    last: start + rows.length,
  };
}

/** Dirección de una página conservando los filtros; la 1, sin parámetro. */
export function pageHref(
  path: string,
  filters: Readonly<Record<string, string | undefined>>,
  page = 1,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters))
    if (value) params.set(key, value);
  if (page > 1) params.set(PAGE_PARAM, String(page));
  return params.size ? `${path}?${params}` : path;
}

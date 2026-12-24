'use client';

import { usePathname } from 'next/navigation';
import { cardClass, Skeleton } from '@/components/ui';

function Header() {
  return (
    <div className="border-border mb-10 border-b pb-8">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-4 h-10 w-56 sm:w-72" />
    </div>
  );
}

/** Mientras carga una lista: buscador y filas con el hueco de la foto. */
function ListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div role="status" aria-busy="true" aria-label="Cargando">
      <Header />
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:justify-between">
        <Skeleton className="h-11 w-full sm:w-72" />
        <Skeleton className="h-11 w-full sm:w-64" />
      </div>
      <ul className="divide-border border-border divide-y border-y">
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} className="flex items-center gap-4 py-3">
            <Skeleton className="size-14 shrink-0" />
            <div className="min-w-0 flex-1">
              <Skeleton className="h-4 w-2/3 sm:w-64" />
              <Skeleton className="mt-2 h-3 w-24" />
            </div>
            <Skeleton className="h-4 w-12 shrink-0" />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Mientras carga una ficha: cabecera y apartados. */
function RecordSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Cargando">
      <Skeleton className="mb-6 h-3 w-20" />
      <Header />
      {Array.from({ length: 3 }, (_, i) => (
        <div
          key={i}
          className="border-border grid gap-6 border-t py-10 xl:grid-cols-[16rem_1fr]"
        >
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-40 w-full" />
        </div>
      ))}
    </div>
  );
}

/** Tarjetas: el inicio y lo que no es ni lista ni ficha. */
function CardsSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Cargando">
      <Header />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={cardClass({ className: 'h-32' })} />
        ))}
      </div>
    </div>
  );
}

const RECORD = /^\/admin\/(?:catalogo|pedidos)\/[0-9a-f-]{36}$/;
const LISTS = new Set([
  '/admin/catalogo',
  '/admin/inventario',
  '/admin/movimientos',
  '/admin/pedidos',
]);

/** Estructura tenue de la pantalla a la que se va, para que no dé un salto. */
export function PanelSkeleton() {
  const pathname = usePathname();
  if (RECORD.test(pathname)) return <RecordSkeleton />;
  return LISTS.has(pathname) ? <ListSkeleton /> : <CardsSkeleton />;
}

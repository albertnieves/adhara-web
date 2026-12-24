'use client';

import { useLinkStatus } from 'next/link';

/**
 * Señal de que un enlace pulsado está cargando (DECISIONS §212): una línea en
 * su borde inferior. Va dentro de un `<Link>` con `relative`. Aparece con un
 * breve retraso, así que en las cargas rápidas no parpadea.
 */
export function LinkPending() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden="true"
      data-pending={pending || undefined}
      className="link-pending"
    />
  );
}

'use client';

import { memo, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

/** Algo más que `--duration-base` (400 ms): lo que tarda en salir. */
export const EXIT_MS = 450;

/**
 * Presencia de una superposición (DECISIONS §211): el contenido sigue montado
 * mientras dura la salida, para que no se deslice un panel vacío, y se
 * desmonta después. `round` cambia en cada apertura: con él como `key`, un
 * formulario reabierto empieza limpio aunque se abra a media salida.
 */
export function useExit(open: boolean) {
  const [state, setState] = useState({ open, present: open, round: 0 });
  if (state.open !== open)
    setState({
      open,
      present: true,
      round: open ? state.round + 1 : state.round,
    });
  useEffect(() => {
    if (open || !state.present) return;
    const timer = window.setTimeout(
      () => setState((s) => (s.open ? s : { ...s, present: false })),
      EXIT_MS,
    );
    return () => window.clearTimeout(timer);
  }, [open, state.present]);
  return { present: open || state.present, round: state.round };
}

/**
 * Conserva lo último que se pintó mientras `frozen`: quien abre la
 * superposición suele vaciar su contenido en el mismo momento en que la cierra.
 */
export const Frozen = memo(
  function Frozen({ children }: { frozen: boolean; children: ReactNode }) {
    return children;
  },
  (_, next) => next.frozen,
);

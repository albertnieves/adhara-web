/*
 * Cuándo empieza solo un vídeo de entrada: el de la portada (DECISIONS §207) y
 * el de la cosmética (§210).
 */

/** Conexión con ahorro de datos o lenta (no todos los navegadores lo dicen). */
export function savesData(): boolean {
  const { connection } = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  return (
    connection?.saveData === true ||
    /(^|-)2g|3g/.test(connection?.effectiveType ?? '')
  );
}

/**
 * Llama a `begin` con la página ya cargada y sin avisos abiertos: el de cookies
 * la tapa, y quien entra por primera vez se perdería el vídeo.
 */
export function whenClear(begin: () => void, signal: AbortSignal): void {
  const check = () => {
    if (signal.aborted) return;
    const notice = document.querySelector('dialog[open]');
    if (notice) notice.addEventListener('close', check, { once: true, signal });
    else begin();
  };
  // Un respiro tras la carga: el aviso de cookies se abre al hidratar.
  const settle = () => window.setTimeout(check, 400);
  if (document.readyState === 'complete') settle();
  else window.addEventListener('load', settle, { once: true, signal });
}

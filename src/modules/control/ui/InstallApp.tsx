'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Button } from '@/components/ui';

/** Evento de Chrome y Edge para instalar la app (aún sin tipo en el DOM). */
type InstallPromptEvent = Event & { prompt: () => Promise<void> };

const DISMISSED = 'consola-instalar-oculto';

function subscribe() {
  return () => {};
}

/** Abierta ya como app (pantalla completa o desde la pantalla de inicio). */
function standalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator && navigator.standalone === true)
  );
}

function iosSafari() {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
}

/**
 * Cómo tener la consola como app en el móvil: en Chrome y Edge, el botón
 * del navegador; en el iPhone, «Compartir → Añadir a pantalla de inicio».
 * No sale si ya se abre como app o si se ha cerrado el aviso.
 */
export function InstallApp() {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const [hidden, setHidden] = useState(false);
  const mode = useSyncExternalStore(
    subscribe,
    () =>
      standalone() || localStorage.getItem(DISMISSED) === '1'
        ? 'none'
        : iosSafari()
          ? 'ios'
          : 'other',
    () => 'none' as const,
  );

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  if (hidden || mode === 'none' || (mode === 'other' && !prompt)) return null;

  function dismiss() {
    localStorage.setItem(DISMISSED, '1');
    setHidden(true);
  }

  return (
    <aside
      aria-label="Instalar la consola"
      className="border-border bg-surface-raised mb-6 flex flex-wrap items-center justify-between gap-3 border px-4 py-3 text-sm xl:hidden"
    >
      <p className="min-w-0 flex-[1_1_14rem]">
        {mode === 'ios'
          ? 'Tenla como app: toca Compartir y luego «Añadir a pantalla de inicio».'
          : 'Tenla como app en el móvil, con su icono y a pantalla completa.'}
      </p>
      <span className="flex items-center gap-2">
        {prompt && (
          <Button
            variant="primary"
            size="md"
            onClick={async () => {
              await prompt.prompt();
              setPrompt(null);
            }}
          >
            Instalar
          </Button>
        )}
        <Button variant="subtle" size="md" onClick={dismiss}>
          Ahora no
        </Button>
      </span>
    </aside>
  );
}

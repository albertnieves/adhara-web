'use client';

import { useEffect } from 'react';
import { Sheet, buttonClass } from '@/components/ui';
import { AssistantPanel } from './AssistantPanel';
import { useAssistant } from './AssistantProvider';

/** Botón de la cabecera del panel. */
export function AssistantButton() {
  const { setOpen } = useAssistant();
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className={buttonClass('outline')}
    >
      Pedir ayuda
    </button>
  );
}

/**
 * El ayudante en un panel lateral desde cualquier pantalla: con «Pedir
 * ayuda» o Ctrl+K (⌘+K en Mac). Esc lo cierra; la conversación sigue ahí.
 */
export function AssistantShortcut({ examples }: { examples: string[] }) {
  const { open, setOpen } = useAssistant();
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((value) => !value);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);
  return (
    <Sheet
      open={open}
      onClose={() => setOpen(false)}
      title="Ayudante"
      description="Ctrl+K o ⌘+K para abrir y cerrar."
    >
      <AssistantPanel
        examples={examples}
        compact
        onNavigate={() => setOpen(false)}
      />
    </Sheet>
  );
}

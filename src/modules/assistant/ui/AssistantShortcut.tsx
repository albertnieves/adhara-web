'use client';

import { useEffect, useState } from 'react';
import { Sheet } from '@/components/ui';
import { AssistantPanel } from './AssistantPanel';

/**
 * Ctrl+K (⌘+K en Mac) abre el ayudante en un panel lateral desde cualquier
 * pantalla del panel; Esc lo cierra.
 */
export function AssistantShortcut({ examples }: { examples: string[] }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((value) => !value);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <Sheet
      open={open}
      onClose={() => setOpen(false)}
      title="Ayudante"
      description="Ctrl+K o ⌘+K para abrir y cerrar."
    >
      <AssistantPanel examples={examples} compact />
    </Sheet>
  );
}

'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import type { ActionPlan, AssistantReply, Hints } from '../domain/commands';

/*
 * Conversación con el ayudante. Vive en el layout del panel para que siga
 * ahí al cambiar de pantalla (los pasos se leen mientras se hacen) y
 * desaparezca al salir. No se guarda en el navegador.
 */

export type PreviewState = 'open' | 'sending' | 'confirmed' | 'cancelled';

type NewEntry =
  | { role: 'user'; text: string }
  | {
      role: 'assistant';
      /** Texto que produjo esta respuesta (para las aclaraciones). */
      text: string;
      reply: AssistantReply;
      state: PreviewState;
    };
export type Entry = NewEntry & { id: number };

export type CatalogEntry = {
  id: string;
  name: string;
  label: string;
  draft: boolean;
  thumb: string | null;
};
export type AssistantCatalog = { names: string[]; products: CatalogEntry[] };

type AssistantState = {
  open: boolean;
  setOpen: Dispatch<SetStateAction<boolean>>;
  entries: Entry[];
  draft: string;
  setDraft: Dispatch<SetStateAction<string>>;
  busy: boolean;
  /** null mientras no ha llegado. */
  catalog: AssistantCatalog | null;
  loadCatalog: () => void;
  send: (text: string, hints?: Hints, productId?: string) => Promise<void>;
  confirm: (id: number, plan: ActionPlan, confirmed: string[]) => Promise<void>;
  cancel: (id: number) => void;
};

const AssistantContext = createContext<AssistantState | null>(null);

export function useAssistant(): AssistantState {
  const value = useContext(AssistantContext);
  if (!value) throw new Error('Falta AssistantProvider');
  return value;
}

async function post(url: string, body: unknown): Promise<AssistantReply> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!response.ok)
      return {
        kind: 'error',
        message:
          response.status === 400
            ? 'No he podido leer esa orden. Prueba a escribirla de otra forma.'
            : 'No se pudo completar. Recarga la página e inténtalo de nuevo.',
      };
    return (await response.json()) as AssistantReply;
  } catch {
    return {
      kind: 'error',
      message: 'Sin conexión con el panel. Inténtalo de nuevo.',
    };
  }
}

export function AssistantProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [catalog, setCatalog] = useState<AssistantCatalog | null>(null);
  const nextId = useRef(0);
  const sending = useRef(false);
  const confirming = useRef(false);
  const loading = useRef(false);

  const add = useCallback((entry: NewEntry) => {
    const id = nextId.current++;
    setEntries((list) => [...list, { ...entry, id }]);
  }, []);

  const setState = useCallback((id: number, state: PreviewState) => {
    setEntries((list) =>
      list.map((e) =>
        e.id === id && e.role === 'assistant' ? { ...e, state } : e,
      ),
    );
  }, []);

  const send = useCallback(
    async (text: string, hints?: Hints, productId?: string) => {
      const clean = text.trim();
      if (!clean || sending.current) return;
      sending.current = true;
      setBusy(true);
      add({ role: 'user', text: clean });
      setDraft('');
      const reply = await post('/admin/asistente/consulta', {
        text: clean,
        ...(hints ? { hints } : {}),
        ...(productId ? { productId } : {}),
      });
      add({ role: 'assistant', text: clean, reply, state: 'open' });
      setBusy(false);
      sending.current = false;
    },
    [add],
  );

  const confirm = useCallback(
    async (id: number, plan: ActionPlan, confirmed: string[]) => {
      // Un doble clic no envía dos veces.
      if (confirming.current) return;
      confirming.current = true;
      setState(id, 'sending');
      const reply = await post('/admin/asistente/confirmar', {
        plan,
        confirmed,
      });
      setState(id, reply.kind === 'done' ? 'confirmed' : 'open');
      add({ role: 'assistant', text: '', reply, state: 'open' });
      confirming.current = false;
    },
    [add, setState],
  );

  const cancel = useCallback(
    (id: number) => setState(id, 'cancelled'),
    [setState],
  );

  const loadCatalog = useCallback(() => {
    if (loading.current) return;
    loading.current = true;
    void fetch('/admin/asistente/directorio')
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        setCatalog((await r.json()) as AssistantCatalog);
      })
      .catch(() => {
        // Se vuelve a pedir la próxima vez que haga falta.
        loading.current = false;
      });
  }, []);

  const value = useMemo(
    () => ({
      open,
      setOpen,
      entries,
      draft,
      setDraft,
      busy,
      catalog,
      loadCatalog,
      send,
      confirm,
      cancel,
    }),
    [open, entries, draft, busy, catalog, loadCatalog, send, confirm, cancel],
  );
  return <AssistantContext value={value}>{children}</AssistantContext>;
}

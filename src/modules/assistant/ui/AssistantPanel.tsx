'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  Button,
  Card,
  Checkbox,
  Table,
  Textarea,
  buttonClass,
} from '@/components/ui';
import type {
  ActionPlan,
  AssistantReply,
  Hints,
  ReplyBlock,
} from '../domain/commands';
import { suggest } from '../domain/phrases';
import { normalize } from '../domain/text';

/*
 * Ayudante del panel (DECISIONS §201): escribe o dicta una orden, el
 * servidor responde con una respuesta, una pregunta o una vista previa, y
 * nada cambia hasta pulsar «Confirmar».
 */

/* Reconocimiento de voz del navegador (Chrome/Edge), declarado a mano. */
type SpeechResult = { transcript: string };
type SpeechEvent = {
  results: ArrayLike<ArrayLike<SpeechResult> & { isFinal: boolean }>;
};
type SpeechRecognizer = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechEvent) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type SpeechConstructor = new () => SpeechRecognizer;

function speechConstructor(): SpeechConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechConstructor;
    webkitSpeechRecognition?: SpeechConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const VOICE_NOTICE_KEY = 'asistente:aviso-voz';
const VOICE_NOTICE =
  'El dictado de Chrome envía el audio a Google para transcribirlo.';

type PreviewState = 'open' | 'sending' | 'confirmed' | 'cancelled';

type NewEntry =
  | { role: 'user'; text: string }
  | {
      role: 'assistant';
      /** Texto que produjo esta respuesta (para las aclaraciones). */
      text: string;
      reply: AssistantReply;
      state: PreviewState;
    };
type Entry = NewEntry & { id: number };

const noSubscription = () => () => {};

function euros(cents: number | null): string {
  return cents === null
    ? '—'
    : `${(cents / 100).toFixed(2).replace('.', ',')} €`;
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

function Blocks({ title, blocks }: { title: string; blocks: ReplyBlock[] }) {
  return (
    <div className="space-y-3">
      {blocks.map((block, index) => {
        if (block.kind === 'text')
          return (
            <p key={index} className="leading-relaxed">
              {block.text}
            </p>
          );
        if (block.kind === 'link')
          return (
            <a
              key={index}
              href={block.href}
              className="link-underline inline-flex min-h-11 items-center text-sm"
            >
              {block.label} →
            </a>
          );
        return (
          <div key={index} className="overflow-x-auto">
            <Table caption={title} stacked={false} density="compact">
              <thead>
                <tr>
                  {block.columns.map((column) => (
                    <th key={column}>{column}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, r) => (
                  <tr key={r}>
                    {row.map((cell, c) => (
                      <td key={c}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        );
      })}
    </div>
  );
}

function PlanLines({ plan }: { plan: ActionPlan }) {
  if (plan.kind === 'reorder_point')
    return (
      <p>
        {plan.label}: aviso {plan.before ?? 'sin aviso'} →{' '}
        {plan.after ?? 'sin aviso'}
      </p>
    );
  if (plan.kind === 'prices')
    return (
      <div className="overflow-x-auto">
        <Table caption={plan.title} stacked={false} density="compact">
          <thead>
            <tr>
              <th>Formato</th>
              <th className="text-right">PVP ahora</th>
              <th className="text-right">PVP nuevo</th>
              <th className="text-right">Tachado</th>
            </tr>
          </thead>
          <tbody>
            {plan.rows.map((row) => (
              <tr key={row.variantId}>
                <td>{row.label}</td>
                <td className="text-right tabular-nums">
                  {euros(row.beforeCents)}
                </td>
                <td className="text-right tabular-nums">
                  {euros(row.afterCents)}
                </td>
                <td className="text-right tabular-nums">
                  {row.compareAtAfterCents === null ? (
                    'sin tachado'
                  ) : (
                    <s>{euros(row.compareAtAfterCents)}</s>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    );
  return (
    <ul className="space-y-1">
      {plan.lines.map((line) => (
        <li key={line.variantId}>
          {line.label}: {line.onHandBefore} → quedarán {line.onHandAfter}
        </li>
      ))}
    </ul>
  );
}

function Preview({
  summary,
  plan,
  state,
  onConfirm,
  onCancel,
}: {
  summary: string;
  plan: ActionPlan;
  state: PreviewState;
  onConfirm: (confirmed: string[]) => void;
  onCancel: () => void;
}) {
  const required = plan.kind === 'prices' ? plan.confirm : [];
  const excluded = plan.kind === 'prices' ? plan.excluded : [];
  const [checked, setChecked] = useState<string[]>([]);
  const ready = required.every((c) => checked.includes(c.code));
  const open = state === 'open' || state === 'sending';
  return (
    <Card className="space-y-4 text-sm">
      <p className="font-semibold">{summary}</p>
      <PlanLines plan={plan} />
      {excluded.length > 0 && (
        <details>
          <summary className="min-h-11 cursor-pointer py-2">
            {excluded.length} fuera de la rebaja
          </summary>
          <ul className="text-fg-muted mt-2 space-y-1">
            {excluded.map((e, i) => (
              <li key={i}>
                {e.label}: {e.why}
              </li>
            ))}
          </ul>
        </details>
      )}
      {open && required.length > 0 && (
        <div className="space-y-1">
          {required.map((c) => (
            <Checkbox
              key={c.code}
              label={c.label}
              checked={checked.includes(c.code)}
              onChange={(event) =>
                setChecked((list) =>
                  event.target.checked
                    ? [...list, c.code]
                    : list.filter((code) => code !== c.code),
                )
              }
            />
          ))}
        </div>
      )}
      {open ? (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            disabled={state === 'sending' || !ready}
            onClick={() => onConfirm(checked)}
          >
            {state === 'sending' ? 'Registrando…' : 'Confirmar'}
          </Button>
          <Button
            variant="outline"
            disabled={state === 'sending'}
            onClick={onCancel}
          >
            Cancelar
          </Button>
        </div>
      ) : (
        <p className="text-fg-muted">
          {state === 'confirmed'
            ? 'Confirmado.'
            : 'Cancelado; no se ha cambiado nada.'}
        </p>
      )}
    </Card>
  );
}

export function AssistantPanel({
  examples,
  compact = false,
}: {
  examples: string[];
  compact?: boolean;
}) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [names, setNames] = useState<string[] | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState(false);
  // Solo en el navegador: en el servidor no hay dictado.
  const canDictate = useSyncExternalStore(
    noSubscription,
    () => speechConstructor() !== null,
    () => false,
  );
  const nextId = useRef(0);
  const confirming = useRef(false);
  const recognizer = useRef<SpeechRecognizer | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const inputId = compact ? 'orden-ayudante-rapida' : 'orden-ayudante';

  useEffect(() => {
    return () => recognizer.current?.stop();
  }, []);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'nearest' });
  }, [entries]);

  const allowed = new Set(examples);
  const typed = draft.trim();
  const phraseHints = typed
    ? suggest(typed, () => true, 6)
        .filter((s) => allowed.has(s) && s !== typed)
        .slice(0, 3)
    : [];
  const lastWord = normalize(typed).split(' ').at(-1) ?? '';
  const nameHints =
    names && lastWord.length >= 3
      ? names
          .filter((n) =>
            normalize(n)
              .split(' ')
              .some((w) => w.startsWith(lastWord)),
          )
          .slice(0, 4)
      : [];

  function add(entry: NewEntry) {
    const id = nextId.current++;
    setEntries((list) => [...list, { ...entry, id }]);
    return id;
  }

  async function send(text: string, hints?: Hints) {
    const clean = text.trim();
    if (!clean || busy) return;
    setBusy(true);
    add({ role: 'user', text: clean });
    setDraft('');
    const reply = await post('/admin/asistente/consulta', {
      text: clean,
      ...(hints ? { hints } : {}),
    });
    add({ role: 'assistant', text: clean, reply, state: 'open' });
    setBusy(false);
  }

  function setState(id: number, state: PreviewState) {
    setEntries((list) =>
      list.map((e) =>
        e.id === id && e.role === 'assistant' ? { ...e, state } : e,
      ),
    );
  }

  async function confirm(id: number, plan: ActionPlan, confirmed: string[]) {
    // Un doble clic no envía dos veces.
    if (confirming.current) return;
    confirming.current = true;
    setState(id, 'sending');
    const reply = await post('/admin/asistente/confirmar', { plan, confirmed });
    setState(id, reply.kind === 'done' ? 'confirmed' : 'open');
    add({ role: 'assistant', text: '', reply, state: 'open' });
    confirming.current = false;
  }

  function dictate() {
    const Recognition = speechConstructor();
    if (!Recognition) return;
    if (!window.localStorage.getItem(VOICE_NOTICE_KEY)) {
      window.localStorage.setItem(VOICE_NOTICE_KEY, '1');
      setVoiceNotice(true);
    }
    if (listening) {
      recognizer.current?.stop();
      return;
    }
    const r = new Recognition();
    r.lang = 'es-ES';
    r.interimResults = false;
    r.continuous = false;
    r.onresult = (event) => {
      const said = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? '')
        .join(' ')
        .trim();
      // Se escribe en la caja; no se envía solo.
      if (said) setDraft((d) => (d.trim() ? `${d.trim()} ${said}` : said));
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    recognizer.current = r;
    setListening(true);
    r.start();
  }

  function replaceLastWord(name: string) {
    const words = draft.trimEnd().split(/\s+/);
    words.pop();
    setDraft(`${[...words, name].join(' ')} `);
  }

  return (
    <Card
      padding="none"
      className={compact ? 'flex flex-col' : 'flex min-h-[28rem] flex-col'}
    >
      <div
        role="region"
        aria-label="Conversación con el ayudante"
        className="flex-1 space-y-5 overflow-y-auto px-5 py-5 text-sm"
        aria-live="polite"
        aria-busy={busy}
      >
        {entries.length === 0 && (
          <div>
            <p className="text-fg-muted">
              Escribe o dicta una orden. Las consultas responden al momento; lo
              que cambia stock o precios se enseña antes y solo se hace al
              confirmar.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {examples.slice(0, compact ? 4 : 8).map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => setDraft(example)}
                  className="border-border hover:border-fg min-h-11 border px-3 text-left transition-colors"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        )}
        {entries.map((entry) => {
          if (entry.role === 'user')
            return (
              <p
                key={entry.id}
                className="bg-surface-sunken ml-auto max-w-[85%] px-4 py-3"
              >
                {entry.text}
              </p>
            );
          const { reply } = entry;
          switch (reply.kind) {
            case 'answer':
              return (
                <div key={entry.id} className="space-y-2">
                  <p className="font-semibold">{reply.title}</p>
                  <Blocks title={reply.title} blocks={reply.blocks} />
                </div>
              );
            case 'clarify':
              return (
                <div key={entry.id} className="space-y-3">
                  <p>{reply.question}</p>
                  <div className="flex flex-wrap gap-2">
                    {reply.options.map((option) => (
                      <Button
                        key={option.label}
                        variant="outline"
                        disabled={busy}
                        onClick={() => void send(entry.text, option.hints)}
                      >
                        {option.label}
                      </Button>
                    ))}
                  </div>
                </div>
              );
            case 'preview':
              return (
                <Preview
                  key={entry.id}
                  summary={reply.summary}
                  plan={reply.plan}
                  state={entry.state}
                  onConfirm={(confirmed) =>
                    void confirm(entry.id, reply.plan, confirmed)
                  }
                  onCancel={() => setState(entry.id, 'cancelled')}
                />
              );
            case 'done':
              return (
                <div key={entry.id} className="space-y-2">
                  <p role="status">{reply.message}</p>
                  {reply.undoable && (
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={() => void send('deshacer')}
                    >
                      Deshacer
                    </Button>
                  )}
                </div>
              );
            case 'not_understood':
              return (
                <div key={entry.id} className="space-y-3">
                  <p>{reply.message}</p>
                  {reply.suggestions.length > 0 && (
                    <>
                      <p className="text-fg-muted">Por ejemplo:</p>
                      <div className="flex flex-wrap gap-2">
                        {reply.suggestions.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setDraft(s)}
                            className="border-border hover:border-fg min-h-11 border px-3 text-left transition-colors"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            case 'error':
              return (
                <p key={entry.id} role="alert" className="text-danger">
                  {reply.message}
                </p>
              );
          }
        })}
        {busy && (
          <p className="text-fg-muted flex items-center gap-3">
            <span
              aria-hidden="true"
              className="border-fg/40 size-4 animate-spin rounded-full border border-t-transparent"
            />
            Pensando…
          </p>
        )}
        <div ref={bottom} />
      </div>

      <form
        className="border-border space-y-2 border-t p-3"
        onSubmit={(event) => {
          event.preventDefault();
          void send(draft);
        }}
      >
        {(phraseHints.length > 0 || nameHints.length > 0) && (
          <div className="flex flex-wrap gap-2" aria-label="Sugerencias">
            {phraseHints.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setDraft(s)}
                className="border-border hover:border-fg min-h-11 border px-3 text-left text-xs transition-colors"
              >
                {s}
              </button>
            ))}
            {nameHints.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => replaceLastWord(n)}
                className="border-border hover:border-fg bg-surface-sunken min-h-11 border px-3 text-left text-xs transition-colors"
              >
                {n}
              </button>
            ))}
          </div>
        )}
        {voiceNotice && (
          <p className="text-fg-muted text-xs" role="note">
            {VOICE_NOTICE}
          </p>
        )}
        <div className="flex items-end gap-2">
          <label className="sr-only" htmlFor={inputId}>
            Orden para el ayudante
          </label>
          <Textarea
            id={inputId}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onFocus={() => {
              if (names !== null) return;
              setNames([]);
              void fetch('/admin/asistente/directorio')
                .then((r) => (r.ok ? r.json() : { names: [] }))
                .then((data: { names?: unknown }) =>
                  setNames(
                    Array.isArray(data.names)
                      ? data.names.filter(
                          (n): n is string => typeof n === 'string',
                        )
                      : [],
                  ),
                )
                .catch(() => setNames([]));
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                void send(draft);
              }
            }}
            rows={2}
            maxLength={500}
            placeholder="Por ejemplo: han entrado 50 de Mandarin Sky"
            className="flex-1 resize-none!"
          />
          {canDictate && (
            <button
              type="button"
              onClick={dictate}
              aria-pressed={listening}
              title={VOICE_NOTICE}
              className={buttonClass('outline')}
            >
              {listening ? 'Parar' : 'Dictar'}
            </button>
          )}
          <button
            type="submit"
            disabled={!draft.trim() || busy}
            className={buttonClass('primary')}
          >
            Enviar
          </button>
        </div>
      </form>
    </Card>
  );
}

'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Button, Card, Checkbox, Textarea, buttonClass } from '@/components/ui';
import type { ActionPlan, Hints } from '../domain/commands';
import { suggest } from '../domain/phrases';
import { normalize } from '../domain/text';
import { useAssistant } from './AssistantProvider';
import type { PreviewState } from './AssistantProvider';
import { ReplyBlocks } from './ReplyBlocks';

/*
 * Ayudante del panel (DECISIONS §201 y §204): escribe o dicta una pregunta
 * o una orden, el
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

const PRODUCT_PATH = /^\/admin\/catalogo\/([0-9a-f-]{36})(?:\/|$)/;

const noSubscription = () => () => {};

function euros(cents: number | null): string {
  return cents === null
    ? '—'
    : `${(cents / 100).toFixed(2).replace('.', ',')} €`;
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
      <ul aria-label={plan.title} className="divide-border divide-y">
        {plan.rows.map((row) => (
          <li key={row.variantId} className="py-2.5">
            <p className="font-medium">{row.label}</p>
            <p className="mt-1 font-mono text-xs tabular-nums">
              <span className="text-fg-muted">{euros(row.beforeCents)} → </span>
              <span>{euros(row.afterCents)}</span>
              {row.compareAtAfterCents === null ? (
                <span className="text-fg-muted"> · sin tachado</span>
              ) : (
                <>
                  <span className="text-fg-muted"> · tachado </span>
                  <s>{euros(row.compareAtAfterCents)}</s>
                </>
              )}
            </p>
          </li>
        ))}
      </ul>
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
  onNavigate,
}: {
  examples: string[];
  compact?: boolean;
  /** Se ha pulsado un enlace a otra parte del panel. */
  onNavigate?: () => void;
}) {
  const {
    entries,
    draft,
    setDraft,
    busy,
    catalog,
    loadCatalog,
    send: sendMessage,
    confirm,
    cancel,
  } = useAssistant();
  // «Este perfume» es el de la ficha abierta.
  const openProductId = usePathname().match(PRODUCT_PATH)?.[1];
  const [listening, setListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState(false);
  // Solo en el navegador: en el servidor no hay dictado.
  const canDictate = useSyncExternalStore(
    noSubscription,
    () => speechConstructor() !== null,
    () => false,
  );
  const recognizer = useRef<SpeechRecognizer | null>(null);
  const last = useRef<HTMLParagraphElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const inputId = compact ? 'orden-ayudante-rapida' : 'orden-ayudante';

  useEffect(() => {
    return () => recognizer.current?.stop();
  }, []);
  useEffect(() => {
    // En el panel lateral, la última pregunta queda arriba y la respuesta se
    // lee desde el principio. Espera a que el diálogo esté abierto.
    const frame = requestAnimationFrame(() =>
      compact
        ? last.current?.scrollIntoView({ block: 'start' })
        : bottom.current?.scrollIntoView({ block: 'nearest' }),
    );
    return () => cancelAnimationFrame(frame);
  }, [entries, compact]);

  const lastQuestion = entries.findLast((e) => e.role === 'user')?.id;
  const allowed = new Set(examples);
  const typed = draft.trim();
  const phraseHints = typed
    ? suggest(typed, () => true, 6)
        .filter((s) => allowed.has(s) && s !== typed)
        .slice(0, 3)
    : [];
  const lastWord = normalize(typed).split(' ').at(-1) ?? '';
  const nameHints =
    lastWord.length >= 3
      ? (catalog?.names ?? [])
          .filter((n) =>
            normalize(n)
              .split(' ')
              .some((w) => w.startsWith(lastWord)),
          )
          .slice(0, 4)
      : [];

  function send(text: string, hints?: Hints, productId?: string) {
    return sendMessage(text, hints, productId ?? openProductId);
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
      if (said)
        setDraft((d: string) => (d.trim() ? `${d.trim()} ${said}` : said));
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
              Pregunta cómo se hace algo o pide una tarea, con tus palabras. Lo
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
                ref={entry.id === lastQuestion ? last : undefined}
                className="bg-surface-sunken ml-auto max-w-[85%] scroll-mt-32 px-4 py-3"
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
                  <ReplyBlocks
                    title={reply.title}
                    blocks={reply.blocks}
                    catalog={catalog}
                    onLoadCatalog={loadCatalog}
                    onNavigate={onNavigate}
                    onAsk={(question, productId) =>
                      void send(
                        question,
                        { pins: {}, intent: 'help' },
                        productId ?? undefined,
                      )
                    }
                  />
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
                  onCancel={() => cancel(entry.id)}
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
        className={`border-border bg-surface space-y-2 border-t p-3 ${compact ? 'sticky bottom-0' : ''}`}
        onSubmit={(event) => {
          event.preventDefault();
          void send(draft);
        }}
      >
        {(phraseHints.length > 0 || nameHints.length > 0) && (
          // En una sola fila que se desplaza: así escribir no mueve la caja.
          <div
            role="group"
            className="-mx-3 flex gap-2 overflow-x-auto overscroll-x-contain px-3 pb-1"
            aria-label="Sugerencias"
          >
            {phraseHints.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setDraft(s)}
                className="border-border hover:border-fg min-h-11 shrink-0 border px-3 text-left text-xs whitespace-nowrap transition-colors"
              >
                {s}
              </button>
            ))}
            {nameHints.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => replaceLastWord(n)}
                className="border-border hover:border-fg bg-surface-sunken min-h-11 shrink-0 border px-3 text-left text-xs whitespace-nowrap transition-colors"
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
        <div className="space-y-2">
          <label className="sr-only" htmlFor={inputId}>
            Orden para el ayudante
          </label>
          <Textarea
            id={inputId}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            data-autofocus={compact ? '' : undefined}
            onFocus={loadCatalog}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                void send(draft);
              }
            }}
            rows={3}
            maxLength={500}
            placeholder="Por ejemplo: quiero cambiar la foto de un perfume"
            className="w-full resize-none!"
          />
          <div className="flex justify-end gap-2">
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
        </div>
      </form>
    </Card>
  );
}

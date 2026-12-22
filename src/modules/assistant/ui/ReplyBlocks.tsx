'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useId, useState } from 'react';
import { Input, buttonClass } from '@/components/ui';
import type { ProductCard, ReplyBlock } from '../domain/commands';
import { productHref } from '../domain/product-link';
import { normalize } from '../domain/text';
import type { AssistantCatalog } from './AssistantProvider';

/** Lo que va entre «» es un botón o un campo del panel: en negrita. */
function Marked({ text }: { text: string }) {
  return text
    .split(/(«[^»]+»)/)
    .map((part, i) =>
      part.startsWith('«') ? <strong key={i}>{part}</strong> : part,
    );
}

function Thumb({ src }: { src: string | null }) {
  return (
    <span className="bg-stage relative block size-14 shrink-0">
      {src && (
        <Image
          src={src}
          alt=""
          fill
          sizes="56px"
          className="object-contain p-1 mix-blend-multiply"
        />
      )}
    </span>
  );
}

function Product({
  card,
  onNavigate,
}: {
  card: ProductCard;
  onNavigate?: () => void;
}) {
  return (
    <li className="border-border space-y-3 border p-3">
      <div className="flex gap-3">
        <Thumb src={card.thumb} />
        <div className="min-w-0">
          <p className="font-semibold">{card.label}</p>
          {card.facts.map((fact) => (
            <p key={fact} className="text-fg-muted text-xs leading-relaxed">
              {fact}
            </p>
          ))}
        </div>
      </div>
      {card.actions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {card.actions.map((action, i) => (
            <Link
              key={action.label}
              href={action.href}
              prefetch={false}
              onClick={onNavigate}
              className={buttonClass(i === 0 ? 'primary' : 'outline')}
            >
              {action.label}
            </Link>
          ))}
        </div>
      )}
    </li>
  );
}

const PICKER_LIMIT = 6;

function Picker({
  block,
  catalog,
  onLoadCatalog,
  onNavigate,
}: {
  block: Extract<ReplyBlock, { kind: 'picker' }>;
  catalog: AssistantCatalog | null;
  onLoadCatalog: () => void;
  onNavigate?: () => void;
}) {
  const id = useId();
  const [query, setQuery] = useState(block.query);
  useEffect(onLoadCatalog, [onLoadCatalog]);
  const words = normalize(query).split(' ').filter(Boolean);
  const matches = (catalog?.products ?? []).filter((p) => {
    const label = normalize(p.label);
    return words.every((w) => label.includes(w));
  });
  return (
    <div className="border-border space-y-3 border p-3">
      <label htmlFor={id} className="block font-semibold">
        {block.question}
      </label>
      <Input
        id={id}
        type="text"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Nombre o marca"
        autoComplete="off"
      />
      {catalog === null ? (
        <p className="text-fg-muted">Cargando perfumes…</p>
      ) : (
        <ul className="divide-border divide-y" aria-label="Perfumes">
          {matches.slice(0, PICKER_LIMIT).map((p) => (
            <li key={p.id}>
              <Link
                href={productHref(block.target, p)}
                prefetch={false}
                onClick={onNavigate}
                className="hover:bg-surface-sunken flex min-h-11 items-center gap-3 py-1.5 transition-colors"
              >
                <Thumb src={p.thumb} />
                <span>
                  {p.label}
                  {p.draft && (
                    <span className="text-fg-muted block text-xs">
                      Borrador
                    </span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {catalog !== null && (
        <p className="text-fg-muted text-xs" role="status">
          {matches.length === 0
            ? 'Ninguno con ese nombre. Los archivados se buscan en Catálogo.'
            : matches.length > PICKER_LIMIT
              ? `Hay ${matches.length}. Escribe el nombre para encontrarlo.`
              : ''}
        </p>
      )}
    </div>
  );
}

/** Contenido de una respuesta del ayudante. */
export function ReplyBlocks({
  title,
  blocks,
  catalog,
  onLoadCatalog,
  onNavigate,
  onAsk,
}: {
  title: string;
  blocks: ReplyBlock[];
  catalog: AssistantCatalog | null;
  onLoadCatalog: () => void;
  onNavigate?: () => void;
  onAsk: (question: string, productId: string | null) => void;
}) {
  return (
    <div className="space-y-4">
      {blocks.map((block, index) => {
        switch (block.kind) {
          case 'text':
            return (
              <p key={index} className="leading-relaxed">
                <Marked text={block.text} />
              </p>
            );
          case 'link': {
            const className =
              'link-underline inline-flex min-h-11 items-center text-sm';
            return (
              <div key={index}>
                {block.newTab ? (
                  <a href={block.href} target="_blank" className={className}>
                    {block.label} ↗
                  </a>
                ) : (
                  <Link
                    href={block.href}
                    prefetch={false}
                    onClick={onNavigate}
                    className={className}
                  >
                    {block.label} →
                  </Link>
                )}
              </div>
            );
          }
          case 'steps':
            return (
              <ol key={index} aria-label={title} className="space-y-3">
                {block.steps.map((step, i) => (
                  <li key={i} className="flex gap-3 leading-relaxed">
                    <span
                      aria-hidden="true"
                      className="border-border flex size-6 shrink-0 items-center justify-center rounded-full border text-xs tabular-nums"
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <Marked text={step} />
                    </span>
                  </li>
                ))}
              </ol>
            );
          case 'tips':
            return (
              <div
                key={index}
                className="bg-surface-sunken space-y-2 px-4 py-3 leading-relaxed"
              >
                <p className="font-semibold">Conviene saber</p>
                {block.tips.map((tip) => (
                  <p key={tip}>
                    <Marked text={tip} />
                  </p>
                ))}
              </div>
            );
          case 'problems':
            return (
              <div key={index} className="space-y-2">
                <p className="font-semibold">Si sale un aviso</p>
                <dl className="space-y-3 leading-relaxed">
                  {block.items.map((item) => (
                    <div key={item.message}>
                      <dt className="text-fg-muted">«{item.message}»</dt>
                      <dd>
                        <Marked text={item.solution} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            );
          case 'products':
            return (
              <ul key={index} aria-label="Perfumes" className="space-y-3">
                {block.items.map((card) => (
                  <Product key={card.id} card={card} onNavigate={onNavigate} />
                ))}
              </ul>
            );
          case 'picker':
            return (
              <Picker
                key={index}
                block={block}
                catalog={catalog}
                onLoadCatalog={onLoadCatalog}
                onNavigate={onNavigate}
              />
            );
          case 'related':
            return (
              <div key={index} className="space-y-2">
                <p className="text-fg-muted">{block.label}</p>
                <div className="flex flex-wrap gap-2">
                  {block.questions.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => onAsk(question, block.productId)}
                      className="border-border hover:border-fg min-h-11 border px-3 text-left transition-colors"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            );
          case 'table':
            // El panel mide 26 rem (columna o Ctrl+K): cada fila es una ficha,
            // la primera celda encabeza y el resto va como «columna: valor».
            return (
              <ul
                key={index}
                aria-label={title}
                className="divide-border divide-y"
              >
                {block.rows.map((row, r) => (
                  <li key={r} className="py-2.5">
                    <p className="font-medium">{row[0]}</p>
                    <dl className="text-fg-muted mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs">
                      {row.slice(1).map((cell, c) => (
                        <div key={c} className="flex justify-between gap-2">
                          <dt>{block.columns[c + 1]}</dt>
                          <dd className="text-fg font-mono tabular-nums">
                            {cell}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </li>
                ))}
              </ul>
            );
        }
      })}
    </div>
  );
}

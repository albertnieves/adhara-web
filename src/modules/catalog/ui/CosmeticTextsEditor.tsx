'use client';

import { useState } from 'react';
import { FormMessage, useAdminAction } from '@/modules/admin';
import { Field, Input, SubmitButton, Textarea } from '@/components/ui';
import { saveCosmeticTranslation } from '../server/actions';

const LOCALES = [
  { code: 'es', label: 'Español' },
  { code: 'ca', label: 'Català' },
  { code: 'en', label: 'English' },
] as const;

export type CosmeticTextValues = {
  locale: string;
  texture: string | null;
  purpose: string | null;
  usage: string | null;
  warnings: string | null;
};

function CosmeticTextForm({
  productId,
  locale,
  value,
}: {
  productId: string;
  locale: string;
  value?: CosmeticTextValues;
}) {
  const { state, pending, onSubmit } = useAdminAction(saveCosmeticTranslation);
  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="locale" value={locale} />
      <Field
        label="Textura"
        hint="Por ejemplo: «Esencia ligera», «Crema rica»."
      >
        <Input
          name="texture"
          maxLength={200}
          defaultValue={value?.texture ?? ''}
        />
      </Field>
      <Field
        label="Para qué sirve"
        hint="Lo que dice el fabricante o el distribuidor, sin promesas que no figuren en su documentación."
      >
        <Textarea
          name="purpose"
          rows={4}
          maxLength={4000}
          defaultValue={value?.purpose ?? ''}
          className="leading-relaxed"
        />
      </Field>
      <Field label="Cómo se usa" hint="Modo de empleo del envase.">
        <Textarea
          name="usage"
          rows={4}
          maxLength={4000}
          defaultValue={value?.usage ?? ''}
          className="leading-relaxed"
        />
      </Field>
      <Field
        label="Advertencias"
        hint="Precauciones del envase (uso externo, evitar el contacto con los ojos…)."
      >
        <Textarea
          name="warnings"
          rows={3}
          maxLength={4000}
          defaultValue={value?.warnings ?? ''}
          className="leading-relaxed"
        />
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pending={pending} variant="outline">
          Guardar texto
        </SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

/**
 * Textos de la ficha de un cosmético por idioma (§202). Para publicar hacen
 * falta en español «Para qué sirve», «Cómo se usa» y «Advertencias»; en
 * catalán e inglés, lo que falte se muestra en español.
 */
export function CosmeticTextsEditor({
  productId,
  texts,
}: {
  productId: string;
  texts: CosmeticTextValues[];
}) {
  const [active, setActive] = useState<string>('es');
  return (
    <div>
      <div role="tablist" className="border-border mb-6 flex gap-1 border-b">
        {LOCALES.map((locale) => (
          <button
            key={locale.code}
            type="button"
            role="tab"
            aria-selected={active === locale.code}
            onClick={() => setActive(locale.code)}
            className={`tracking-caps -mb-px min-h-11 border-b-2 px-4 py-3 text-xs uppercase ${
              active === locale.code
                ? 'border-fg text-fg'
                : 'text-fg-muted border-transparent'
            }`}
          >
            {locale.label}
          </button>
        ))}
      </div>
      {LOCALES.map((locale) => (
        <div key={locale.code} hidden={active !== locale.code}>
          <CosmeticTextForm
            productId={productId}
            locale={locale.code}
            value={texts.find((t) => t.locale === locale.code)}
          />
        </div>
      ))}
    </div>
  );
}

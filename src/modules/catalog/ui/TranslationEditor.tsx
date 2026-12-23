'use client';

import { useState } from 'react';
import { FormMessage, useAdminAction } from '@/modules/admin';
import { saveTranslation } from '../server/actions';
import { Field, Input, SubmitButton, Textarea } from '@/components/ui';

const LOCALES = [
  { code: 'es', label: 'Español' },
  { code: 'ca', label: 'Català' },
  { code: 'en', label: 'English' },
] as const;

export type TranslationValues = {
  locale: string;
  tagline: string | null;
  description: string | null;
  usage: string | null;
  warnings: string | null;
};

function TranslationForm({
  productId,
  locale,
  value,
  cosmetic,
}: {
  productId: string;
  locale: string;
  value?: TranslationValues;
  cosmetic: boolean;
}) {
  const { state, pending, onSubmit } = useAdminAction(saveTranslation);
  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="locale" value={locale} />
      <Field label="Frase corta" hint="Se muestra bajo el nombre en la ficha.">
        <Input
          name="tagline"
          maxLength={200}
          defaultValue={value?.tagline ?? ''}
        />
      </Field>
      <Field
        label="Descripción"
        hint="Solo información verificada (catálogo o fuente oficial)."
      >
        <Textarea
          name="description"
          rows={6}
          maxLength={4000}
          defaultValue={value?.description ?? ''}
          className="leading-relaxed"
        />
      </Field>
      {cosmetic && (
        <>
          <Field label="Modo de empleo" hint="Copiado del envase.">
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
            hint={
              locale === 'es'
                ? 'Copiadas del envase, sin resumir.'
                : 'Copiadas del envase. Si faltan, la ficha las enseña en español.'
            }
          >
            <Textarea
              name="warnings"
              rows={4}
              maxLength={4000}
              defaultValue={value?.warnings ?? ''}
              className="leading-relaxed"
            />
          </Field>
        </>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pending={pending} variant="outline">
          Guardar texto
        </SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function TranslationEditor({
  productId,
  translations,
  cosmetic = false,
}: {
  productId: string;
  translations: TranslationValues[];
  /** Añade el modo de empleo y las advertencias (§209). */
  cosmetic?: boolean;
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
          <TranslationForm
            productId={productId}
            locale={locale.code}
            value={translations.find((t) => t.locale === locale.code)}
            cosmetic={cosmetic}
          />
        </div>
      ))}
    </div>
  );
}

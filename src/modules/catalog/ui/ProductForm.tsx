'use client';

import { useState } from 'react';
import type { ActionState } from '@/modules/admin';
import { FormMessage, useAdminAction } from '@/modules/admin';
import { UNBOXING_SCENES } from '@/modules/unboxing';
import type { ProductKind } from '../domain/product';
import {
  AUDIENCES,
  CONCENTRATIONS,
  CONCENTRATION_NAMES,
} from '../domain/product';
import {
  Checkbox,
  Field,
  Input,
  Select,
  SubmitButton,
  Textarea,
} from '@/components/ui';

const AUDIENCE_LABELS: Record<string, string> = {
  women: 'Mujer',
  men: 'Hombre',
  unisex: 'Unisex',
};

export type ProductFormValues = {
  id?: string;
  updatedAt?: string;
  /** Se elige al crear y no cambia (§202). */
  kind: ProductKind;
  name: string;
  brandId: string;
  concentration: string | null;
  audience: string | null;
  unboxingScene: string | null;
  sourceRef: string | null;
  featured: boolean;
  position: number;
};

export function ProductForm({
  action,
  brands,
  values,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  brands: { id: string; name: string }[];
  values: ProductFormValues;
  submitLabel: string;
}) {
  const { state, pending, onSubmit } = useAdminAction(action);
  const [newBrand, setNewBrand] = useState(brands.length === 0);
  return (
    <form onSubmit={onSubmit} className="grid gap-6 md:grid-cols-2">
      <input type="hidden" name="expected" value={values.updatedAt ?? ''} />
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <input type="hidden" name="kind" value={values.kind} />
      <Field label="Nombre" className="md:col-span-2">
        <Input
          name="name"
          required
          maxLength={120}
          defaultValue={values.name}
          className="font-display! text-xl!"
        />
      </Field>
      <div className="flex flex-col gap-1.5">
        <Field label="Marca">
          {newBrand ? (
            <Input
              name="newBrand"
              placeholder="Nombre de la nueva marca"
              maxLength={80}
              required
            />
          ) : (
            <Select name="brandId" defaultValue={values.brandId} required>
              <option value="">Elige una marca</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {brands.length > 0 && (
          <button
            type="button"
            onClick={() => setNewBrand((v) => !v)}
            className="link-underline text-fg-muted inline-flex min-h-11 items-center self-start text-xs"
          >
            {newBrand ? 'Elegir una marca existente' : '+ Nueva marca'}
          </button>
        )}
      </div>
      {values.kind === 'perfume' && (
        <>
          <Field label="Concentración">
            <Select
              name="concentration"
              defaultValue={values.concentration ?? ''}
            >
              <option value="">Sin indicar</option>
              {CONCENTRATIONS.map((c) => (
                <option key={c} value={c}>
                  {CONCENTRATION_NAMES[c]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Para">
            <Select name="audience" defaultValue={values.audience ?? ''}>
              <option value="">Sin indicar</option>
              {AUDIENCES.map((a) => (
                <option key={a} value={a}>
                  {AUDIENCE_LABELS[a]}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Escena 3D de unboxing"
            hint="Solo los perfumes del piloto tienen escena por ahora."
          >
            <Select
              name="unboxingScene"
              defaultValue={values.unboxingScene ?? ''}
            >
              <option value="">Sin escena (imagen)</option>
              {UNBOXING_SCENES.map((scene) => (
                <option key={scene} value={scene}>
                  {scene}
                </option>
              ))}
            </Select>
          </Field>
        </>
      )}
      <Field
        label="Procedencia de los datos"
        hint={
          values.kind === 'cosmetic'
            ? 'Por ejemplo: «Ficha del distribuidor, pedido 2026-12». Obligatoria para publicar un cosmético. No se muestra en la tienda.'
            : 'Por ejemplo: «CATALOGO global 2026, p. 12». No se muestra en la tienda.'
        }
        className="md:col-span-2"
      >
        <Textarea
          name="sourceRef"
          rows={2}
          maxLength={500}
          defaultValue={values.sourceRef ?? ''}
        />
      </Field>
      <Field label="Orden en la colección" hint="Menor primero.">
        <Input
          name="position"
          type="number"
          min={0}
          defaultValue={values.position}
        />
      </Field>
      <Checkbox
        name="featured"
        defaultChecked={values.featured}
        label="Destacado en la portada"
        className="self-end"
      />
      <div className="flex flex-col gap-4 md:col-span-2">
        <FormMessage state={state} />
        <div>
          <SubmitButton pending={pending}>{submitLabel}</SubmitButton>
        </div>
      </div>
    </form>
  );
}

'use client';

import { useState } from 'react';
import type { ActionState } from '@/modules/admin';
import { FormMessage, useAdminAction } from '@/modules/admin';
import { UNBOXING_SCENES } from '@/modules/unboxing';
import type { ProductCategory } from '../domain/cosmetics';
import {
  CATEGORY_NAMES,
  COSMETIC_ORIGINS,
  COSMETIC_TYPES,
  COSMETIC_TYPE_NAMES,
  ORIGIN_NAMES,
  PRODUCT_CATEGORIES,
  ROUTINE_STEPS,
  ROUTINE_STEP_NAMES,
  SKIN_TYPES,
  SKIN_TYPE_NAMES,
  isCosmeticType,
  routineStep,
} from '../domain/cosmetics';
import {
  AUDIENCES,
  CONCENTRATIONS,
  CONCENTRATION_NAMES,
} from '../domain/product';
import {
  Checkbox,
  Field,
  Fieldset,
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
  name: string;
  brandId: string;
  category: ProductCategory;
  origin: string | null;
  cosmeticType: string | null;
  skinTypes: string[];
  ingredients: string | null;
  responsiblePerson: string | null;
  paoMonths: number | null;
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
  const [category, setCategory] = useState(values.category);
  const cosmetic = category === 'cosmetic';
  return (
    <form onSubmit={onSubmit} className="grid gap-6 md:grid-cols-2">
      <input type="hidden" name="expected" value={values.updatedAt ?? ''} />
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <Field label="Nombre" className="md:col-span-2">
        <Input
          name="name"
          required
          maxLength={120}
          defaultValue={values.name}
          className="font-display! text-xl!"
        />
      </Field>
      <Field
        label="Tipo de producto"
        hint="Decide la sección de la tienda: la colección o la cosmética."
        className="md:col-span-2"
      >
        <Select
          name="category"
          value={category}
          onChange={(event) =>
            setCategory(event.target.value as ProductCategory)
          }
        >
          {PRODUCT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_NAMES[c]}
            </option>
          ))}
        </Select>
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
      {cosmetic ? (
        <CosmeticFields values={values} />
      ) : (
        <PerfumeFields values={values} />
      )}
      <Field
        label="Procedencia de los datos"
        hint="Por ejemplo: «CATALOGO global 2026, p. 12». No se muestra en la tienda."
        className="md:col-span-2"
      >
        <Textarea
          name="sourceRef"
          rows={2}
          maxLength={500}
          defaultValue={values.sourceRef ?? ''}
        />
      </Field>
      <Field
        label={cosmetic ? 'Orden en la sección' : 'Orden en la colección'}
        hint="Menor primero."
      >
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
        label={cosmetic ? 'Destacado en su sección' : 'Destacado en la portada'}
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

function PerfumeFields({ values }: { values: ProductFormValues }) {
  return (
    <>
      <Field label="Concentración">
        <Select name="concentration" defaultValue={values.concentration ?? ''}>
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
        <Select name="unboxingScene" defaultValue={values.unboxingScene ?? ''}>
          <option value="">Sin escena (imagen)</option>
          {UNBOXING_SCENES.map((scene) => (
            <option key={scene} value={scene}>
              {scene}
            </option>
          ))}
        </Select>
      </Field>
    </>
  );
}

/** Datos de una cosmética (§209); el paso de la rutina sale del tipo. */
function CosmeticFields({ values }: { values: ProductFormValues }) {
  const [type, setType] = useState(values.cosmeticType ?? '');
  const step = isCosmeticType(type) ? routineStep(type) : null;
  return (
    <>
      <Field label="País de origen" hint="Obligatorio para publicar.">
        <Select name="origin" defaultValue={values.origin ?? ''}>
          <option value="">Sin indicar</option>
          {COSMETIC_ORIGINS.map((origin) => (
            <option key={origin} value={origin}>
              {ORIGIN_NAMES[origin]}
            </option>
          ))}
        </Select>
      </Field>
      <Field
        label="Tipo de cosmética"
        hint={
          type === ''
            ? 'Obligatorio para publicar.'
            : step
              ? `Paso ${ROUTINE_STEPS.indexOf(step) + 1} de la rutina: ${ROUTINE_STEP_NAMES[step].toLowerCase()}.`
              : 'Fuera de la rutina facial: sale en «Otros cuidados».'
        }
      >
        <Select
          name="cosmeticType"
          value={type}
          onChange={(event) => setType(event.target.value)}
        >
          <option value="">Sin indicar</option>
          {COSMETIC_TYPES.map((value) => (
            <option key={value} value={value}>
              {COSMETIC_TYPE_NAMES[value]}
            </option>
          ))}
        </Select>
      </Field>
      <Field
        label="Meses una vez abierto"
        hint="El número del tarro abierto del envase: 6M, 12M…"
      >
        <Input
          name="paoMonths"
          type="number"
          min={1}
          max={60}
          defaultValue={values.paoMonths ?? ''}
        />
      </Field>
      <Fieldset
        legend="Tipo de piel"
        hint="Solo si lo dice la marca. Si no, déjalo sin marcar."
        className="md:col-span-2"
      >
        <div className="grid gap-x-6 sm:grid-cols-3">
          {SKIN_TYPES.map((skin) => (
            <Checkbox
              key={skin}
              name="skinTypes"
              value={skin}
              defaultChecked={values.skinTypes.includes(skin)}
              label={SKIN_TYPE_NAMES[skin]}
            />
          ))}
        </div>
      </Fieldset>
      <Field
        label="Ingredientes (INCI)"
        hint="La lista completa, copiada del envase o de la web de la marca."
        className="md:col-span-2"
      >
        <Textarea
          name="ingredients"
          rows={5}
          maxLength={6000}
          defaultValue={values.ingredients ?? ''}
        />
      </Field>
      <Field
        label="Persona responsable en la UE"
        hint="Nombre y dirección, como en el envase. Sale en la ficha."
        className="md:col-span-2"
      >
        <Textarea
          name="responsiblePerson"
          rows={2}
          maxLength={500}
          defaultValue={values.responsiblePerson ?? ''}
        />
      </Field>
    </>
  );
}

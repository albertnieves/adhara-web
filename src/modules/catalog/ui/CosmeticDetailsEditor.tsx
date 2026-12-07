'use client';

import { FormMessage, useAdminAction } from '@/modules/admin';
import {
  Checkbox,
  Field,
  Fieldset,
  Input,
  Select,
  SubmitButton,
  Textarea,
} from '@/components/ui';
import {
  COSMETIC_CATEGORIES,
  COSMETIC_CATEGORY_NAMES,
  ORIGIN_COUNTRIES,
  ORIGIN_COUNTRY_NAMES,
  ROUTINE_STEPS,
  ROUTINE_STEP_NAMES,
  SKIN_TYPES,
  SKIN_TYPE_NAMES,
} from '../domain/cosmetic';
import { saveCosmeticDetails } from '../server/actions';

export type CosmeticDetailsValues = {
  category: string;
  routine_step: number | null;
  origin_country: string;
  skin_types: string[];
  pao_months: number | null;
  inci: string | null;
  responsible_person: string | null;
} | null;

/**
 * Datos de cosmética del panel (§202). Solo datos del envase o de la ficha
 * del distribuidor: si falta uno, se deja vacío (CLAUDE.md, «Datos de
 * producto»). INCI y persona responsable son obligatorios para publicar.
 */
export function CosmeticDetailsEditor({
  productId,
  value,
}: {
  productId: string;
  value: CosmeticDetailsValues;
}) {
  const { state, pending, onSubmit } = useAdminAction(saveCosmeticDetails);
  return (
    <form onSubmit={onSubmit} className="grid gap-6 md:grid-cols-2">
      <input type="hidden" name="productId" value={productId} />
      <Field label="Categoría">
        <Select name="category" defaultValue={value?.category ?? ''} required>
          <option value="">Elige una categoría</option>
          {COSMETIC_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {COSMETIC_CATEGORY_NAMES[category]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Origen" hint="País de fabricación, según el envase.">
        <Select
          name="originCountry"
          defaultValue={value?.origin_country ?? ''}
          required
        >
          <option value="">Elige el origen</option>
          {ORIGIN_COUNTRIES.map((country) => (
            <option key={country} value={country}>
              {ORIGIN_COUNTRY_NAMES[country]}
            </option>
          ))}
        </Select>
      </Field>
      <Field
        label="Paso de la rutina"
        hint="Vacío si no forma parte de la rutina (labios, mascarillas puntuales…)."
      >
        <Select
          name="routineStep"
          defaultValue={value?.routine_step?.toString() ?? ''}
        >
          <option value="">Fuera de la rutina</option>
          {ROUTINE_STEPS.map((step) => (
            <option key={step} value={step}>
              {ROUTINE_STEP_NAMES[step]}
            </option>
          ))}
        </Select>
      </Field>
      <Field
        label="Meses tras abrir (PAO)"
        hint="El número del símbolo del tarro abierto del envase."
      >
        <Input
          name="paoMonths"
          type="number"
          min={1}
          max={60}
          defaultValue={value?.pao_months ?? ''}
        />
      </Field>
      <Fieldset
        legend="Tipos de piel"
        hint="Solo si el fabricante los indica; sin ninguno, la ficha dice «todo tipo de piel»."
        className="md:col-span-2"
      >
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {SKIN_TYPES.map((skin) => (
            <Checkbox
              key={skin}
              name="skinTypes"
              value={skin}
              defaultChecked={value?.skin_types.includes(skin)}
              label={SKIN_TYPE_NAMES[skin]}
            />
          ))}
        </div>
      </Fieldset>
      <Field
        label="Ingredientes (INCI)"
        hint="Copiados del envase real, en el mismo orden. Obligatorio para publicar."
        className="md:col-span-2"
      >
        <Textarea
          name="inci"
          rows={5}
          maxLength={8000}
          defaultValue={value?.inci ?? ''}
          className="leading-relaxed"
        />
      </Field>
      <Field
        label="Persona responsable en la UE"
        hint="Nombre y dirección, tal como figuran en el envase. Obligatoria para publicar."
        className="md:col-span-2"
      >
        <Textarea
          name="responsiblePerson"
          rows={2}
          maxLength={500}
          defaultValue={value?.responsible_person ?? ''}
        />
      </Field>
      <div className="flex flex-wrap items-center gap-3 md:col-span-2">
        <SubmitButton pending={pending} variant="outline">
          Guardar datos de cosmética
        </SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

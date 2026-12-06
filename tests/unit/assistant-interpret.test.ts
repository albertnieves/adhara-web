import { describe, expect, it } from 'vitest';
import {
  normalize,
  parseDayRange,
  parsePercentBp,
  wordsToDigits,
} from '@/modules/assistant/domain/text';

describe('texto', () => {
  it('normaliza mayúsculas, tildes, signos y espacios', () => {
    expect(normalize('  Han ENTRADO 50 de Mandarín Sky!! ')).toBe(
      'han entrado 50 de mandarin sky',
    );
    expect(normalize('¿Cuánto queda de Añil?')).toBe('cuanto queda de añil');
  });

  it('pasa los números en palabra a cifras', () => {
    expect(wordsToDigits('han entrado cincuenta y dos de khamrah')).toBe(
      'han entrado 52 de khamrah',
    );
    expect(wordsToDigits('una docena de asad')).toBe('12 de asad');
    expect(wordsToDigits('media docena de asad')).toBe('6 de asad');
    expect(wordsToDigits('retira doscientos treinta de asad')).toBe(
      'retira 230 de asad',
    );
    expect(wordsToDigits('han entrado mil de asad')).toBe(
      'han entrado 1000 de asad',
    );
  });

  it('lee porcentajes de 1 a 90', () => {
    expect(parsePercentBp('rebaja un 15 por ciento')).toBe(1500);
    expect(parsePercentBp('pon al -15%')).toBe(1500);
    expect(parsePercentBp('rebaja un 12,5 %')).toBe(1250);
    expect(parsePercentBp('rebaja un 95 %')).toBeNull();
    expect(parsePercentBp('rebaja los de otoño')).toBeNull();
  });

  it('lee periodos en días de la tienda', () => {
    const today = '2026-12-05';
    expect(parseDayRange('que entro ayer', today)).toEqual({
      from: '2026-12-04',
      to: '2026-12-04',
    });
    expect(parseDayRange('hoy', today)).toEqual({ from: today, to: today });
    expect(parseDayRange('ultimos 7 dias', today)).toEqual({
      from: '2026-11-29',
      to: '2026-12-05',
    });
    expect(parseDayRange('esta semana', today)).toEqual({
      from: '2026-11-30',
      to: '2026-12-05',
    });
    expect(parseDayRange('la semana pasada', today)).toEqual({
      from: '2026-11-23',
      to: '2026-11-29',
    });
    expect(parseDayRange('este mes', today)).toEqual({
      from: '2026-12-01',
      to: '2026-12-05',
    });
    expect(parseDayRange('el mes pasado', today)).toEqual({
      from: '2026-11-01',
      to: '2026-11-30',
    });
    expect(parseDayRange('en noviembre', today)).toEqual({
      from: '2026-11-01',
      to: '2026-11-30',
    });
    expect(parseDayRange('en diciembre', '2026-03-02')).toEqual({
      from: '2025-12-01',
      to: '2025-12-31',
    });
    expect(parseDayRange('del 3/11 al 10/11', today)).toEqual({
      from: '2026-11-03',
      to: '2026-11-10',
    });
    expect(parseDayRange('el 3/11', today)).toEqual({
      from: '2026-11-03',
      to: '2026-11-03',
    });
    expect(parseDayRange('stock de asad', today)).toBeNull();
  });
});

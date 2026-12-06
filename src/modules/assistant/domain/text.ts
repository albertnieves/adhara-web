import type { BasisPoints } from '@/lib/money';

/*
 * Lectura del texto que escribe o dicta el personal: normalización,
 * números en palabra, porcentajes y periodos en días de la tienda.
 * Todo es puro: «hoy» llega como parámetro.
 */

/** Máximo de unidades por línea de una orden de stock. */
export const QUANTITY_MAX = 10_000;

/** Minúsculas, sin tildes (la «ñ» se conserva), sin signos y espacios simples. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/ñ/g, '\u0000')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\u0000/g, 'ñ')
    .replace(/[^a-z0-9ñ%,./\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const UNITS: Record<string, number> = {
  cero: 0,
  uno: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
  once: 11,
  doce: 12,
  trece: 13,
  catorce: 14,
  quince: 15,
  dieciseis: 16,
  diecisiete: 17,
  dieciocho: 18,
  diecinueve: 19,
  veinte: 20,
  veintiun: 21,
  veintiuno: 21,
  veintiuna: 21,
  veintidos: 22,
  veintitres: 23,
  veinticuatro: 24,
  veinticinco: 25,
  veintiseis: 26,
  veintisiete: 27,
  veintiocho: 28,
  veintinueve: 29,
};
const TENS: Record<string, number> = {
  treinta: 30,
  cuarenta: 40,
  cincuenta: 50,
  sesenta: 60,
  setenta: 70,
  ochenta: 80,
  noventa: 90,
};
const HUNDREDS: Record<string, number> = {
  cien: 100,
  ciento: 100,
  doscientos: 200,
  doscientas: 200,
  trescientos: 300,
  trescientas: 300,
  cuatrocientos: 400,
  cuatrocientas: 400,
  quinientos: 500,
  quinientas: 500,
  seiscientos: 600,
  seiscientas: 600,
  setecientos: 700,
  setecientas: 700,
  ochocientos: 800,
  ochocientas: 800,
  novecientos: 900,
  novecientas: 900,
};
/** Palabras tras las que «un/una» es una cantidad y no un artículo. */
const AFTER_ONE = new Set(['de', 'del', 'unidad', 'bote', 'frasco']);

function isNumberWord(token: string | undefined): boolean {
  return (
    token !== undefined &&
    (token in UNITS ||
      token in TENS ||
      token in HUNDREDS ||
      token === 'mil' ||
      token === 'un' ||
      token === 'una')
  );
}

/** Lee un número en palabra desde `start`; null si no empieza ninguno. */
function readNumber(
  tokens: readonly string[],
  start: number,
): { value: number; next: number } | null {
  let total = 0;
  let current = 0;
  let i = start;
  let read = false;
  while (i < tokens.length) {
    const token = tokens[i]!;
    if (token in HUNDREDS) current += HUNDREDS[token]!;
    else if (token in TENS) {
      current += TENS[token]!;
      const unit = tokens[i + 2];
      if (
        tokens[i + 1] === 'y' &&
        unit !== undefined &&
        unit in UNITS &&
        UNITS[unit]! < 10
      ) {
        current += UNITS[unit]!;
        i += 2;
      }
    } else if (token in UNITS) current += UNITS[token]!;
    else if (token === 'un' || token === 'una') current += 1;
    else if (token === 'mil') {
      total += (current || 1) * 1000;
      current = 0;
    } else break;
    read = true;
    i++;
  }
  return read ? { value: total + current, next: i } : null;
}

/** Sustituye los números escritos con letra (0–1000, docenas) por cifras. */
export function wordsToDigits(text: string): string {
  const tokens = text.split(' ').filter(Boolean);
  const out: string[] = [];
  for (let i = 0; i < tokens.length;) {
    const token = tokens[i]!;
    if (token === 'media' && tokens[i + 1] === 'docena') {
      out.push('6');
      i += 2;
      continue;
    }
    // «por ciento» y «por cien» no son un número.
    if (
      !isNumberWord(token) ||
      (token.startsWith('cien') && out.at(-1) === 'por')
    ) {
      out.push(token);
      i++;
      continue;
    }
    const read = readNumber(tokens, i)!;
    const span = read.next - i;
    const after = tokens[read.next];
    if (after === 'docena' || after === 'docenas') {
      out.push(String(read.value * 12));
      i = read.next + 1;
      continue;
    }
    // «un/una» sueltos solo son cantidad delante de «de» o al final.
    if (
      span === 1 &&
      (token === 'un' || token === 'una') &&
      after !== undefined &&
      !AFTER_ONE.has(after)
    ) {
      out.push(token);
      i++;
      continue;
    }
    out.push(String(read.value));
    i = read.next;
  }
  return out.join(' ');
}

const PERCENT = /(-?\d+(?:[.,]\d{1,2})?)\s*(?:%|por ?cien(?:to)?\b)/;
const PERCENT_AL = /\bal\s+-?(\d+(?:[.,]\d{1,2})?)(?!\s*(?:\/|ml\b))/;

/** Porcentaje de una rebaja (1–90 %) en puntos básicos; null si no hay. */
export function parsePercentBp(text: string): BasisPoints | null {
  const clean = wordsToDigits(normalize(text));
  const match = clean.match(PERCENT) ?? clean.match(PERCENT_AL);
  if (!match) return null;
  const value = Math.abs(Number(match[1]!.replace(',', '.')));
  if (!Number.isFinite(value) || value < 1 || value > 90) return null;
  return Math.round(value * 100) as BasisPoints;
}

export type DayRange = { from: string; to: string };

const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

function toDate(day: string): Date {
  return new Date(`${day}T00:00:00Z`);
}
function toDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}
function addDays(day: string, days: number): string {
  const date = toDate(day);
  date.setUTCDate(date.getUTCDate() + days);
  return toDay(date);
}
function monthRange(year: number, month: number): DayRange {
  const from = toDay(new Date(Date.UTC(year, month, 1)));
  const to = toDay(new Date(Date.UTC(year, month + 1, 0)));
  return { from, to };
}
function minDay(a: string, b: string): string {
  return a < b ? a : b;
}

/** Día de una fecha dd/mm[/aaaa]; sin año, la última vez que ocurrió. */
function dayFrom(
  d: string,
  m: string,
  y: string | undefined,
  today: string,
): string | null {
  const day = Number(d);
  const month = Number(m);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  let year = y
    ? Number(y.length === 2 ? `20${y}` : y)
    : Number(today.slice(0, 4));
  const build = () =>
    `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  let value = build();
  if (!y && value > today) {
    year--;
    value = build();
  }
  return toDay(toDate(value)) === value ? value : null;
}

const DATE = String.raw`(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?`;
const RANGE = new RegExp(
  String.raw`\b(?:del?|desde el) ${DATE} (?:al|hasta el) ${DATE}`,
);
const SINGLE = new RegExp(String.raw`(?:^|\s)(?:el )?${DATE}(?:\s|$)`);

/** Periodo de días de la tienda que nombra el texto; null si no nombra ninguno. */
export function parseDayRange(text: string, today: string): DayRange | null {
  const clean = ` ${wordsToDigits(normalize(text))} `;
  const range = clean.match(RANGE);
  if (range) {
    const from = dayFrom(range[1]!, range[2]!, range[3], today);
    const to = dayFrom(range[4]!, range[5]!, range[6], today);
    return from && to && from <= to ? { from, to } : null;
  }
  const single = clean.match(SINGLE);
  if (single) {
    const day = dayFrom(single[1]!, single[2]!, single[3], today);
    return day ? { from: day, to: day } : null;
  }
  if (/\santeayer\s/.test(clean)) {
    const day = addDays(today, -2);
    return { from: day, to: day };
  }
  if (/\sayer\s/.test(clean)) {
    const day = addDays(today, -1);
    return { from: day, to: day };
  }
  if (/\shoy\s/.test(clean)) return { from: today, to: today };

  const weekday = (toDate(today).getUTCDay() + 6) % 7; // lunes = 0
  const monday = addDays(today, -weekday);
  if (/\s(?:esta|en la) semana\s/.test(clean) && !/pasada/.test(clean))
    return { from: monday, to: today };
  if (/\s(?:la )?semana pasada\s/.test(clean))
    return { from: addDays(monday, -7), to: addDays(monday, -1) };

  const last = clean.match(
    /\s(?:los )?ultimos (\d+) dias\s|\slos (\d+) ultimos dias\s/,
  );
  if (last) {
    const days = Number(last[1] ?? last[2]);
    if (days < 1 || days > 366) return null;
    return { from: addDays(today, -(days - 1)), to: today };
  }
  if (/\sultima semana\s/.test(clean))
    return { from: addDays(today, -6), to: today };
  if (/\sultimo mes\s/.test(clean))
    return { from: addDays(today, -29), to: today };

  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7)) - 1;
  if (/\s(?:el )?mes pasado\s/.test(clean))
    return monthRange(month === 0 ? year - 1 : year, (month + 11) % 12);
  if (/\seste mes\s/.test(clean))
    return { from: monthRange(year, month).from, to: today };

  const named = clean.match(
    new RegExp(String.raw`\s(?:en|de|durante) (${MONTHS.join('|')})\s`),
  );
  if (named) {
    const index = MONTHS.indexOf(named[1]!);
    const range = monthRange(index > month ? year - 1 : year, index);
    return { from: range.from, to: minDay(range.to, today) };
  }
  return null;
}

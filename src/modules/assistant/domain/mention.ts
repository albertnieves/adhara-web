import type { Directory, DirectoryProduct } from './directory';
import { resolveProduct, searchable } from './directory';
import { isPanelWord } from './guides';
import { normalize, wordsToDigits } from './text';

/*
 * Qué perfume nombra una pregunta escrita en lenguaje corriente («quiero
 * cambiar la foto de 9AM»). Primero, el nombre tal cual; después, con
 * alguna falta; si solo se nombra la casa, sus perfumes.
 */

export type Mention =
  | { kind: 'none' }
  | { kind: 'product'; product: DirectoryProduct; rest: string }
  | { kind: 'several'; products: DirectoryProduct[]; rest: string }
  | { kind: 'brand'; brandName: string; rest: string };

function tokensOf(text: string): string[] {
  return normalize(text)
    .replace(/[-.,/%]/g, ' ')
    .split(' ')
    .filter(Boolean);
}

/** Dónde aparece `name` en la frase, sin contar los espacios («9 am» = «9AM»). */
function locate(
  tokens: readonly string[],
  name: string,
): { from: number; to: number } | null {
  const target = tokensOf(name).join('');
  if (!target) return null;
  for (let from = 0; from < tokens.length; from++) {
    let joined = '';
    for (let to = from; to < tokens.length; to++) {
      joined += tokens[to]!;
      if (joined === target) return { from, to: to + 1 };
      if (joined.length >= target.length) break;
    }
  }
  return null;
}

function without(
  tokens: readonly string[],
  from: number,
  to: number,
  brandName?: string,
): string {
  let rest = [...tokens.slice(0, from), ...tokens.slice(to)];
  const brand = brandName ? locate(rest, brandName) : null;
  if (brand) rest = [...rest.slice(0, brand.from), ...rest.slice(brand.to)];
  return rest.join(' ');
}

export function findMention(question: string, directory: Directory): Mention {
  const tokens = tokensOf(wordsToDigits(normalize(question)));
  const products = searchable(directory, true);

  // 1. El nombre exacto; gana el más largo («9PM Elixir» antes que «9PM»).
  const found = products
    .map((product) => ({ product, at: locate(tokens, product.name) }))
    .filter(
      (
        f,
      ): f is { product: DirectoryProduct; at: { from: number; to: number } } =>
        f.at !== null,
    )
    // Un nombre que es una palabra corriente del panel necesita su casa.
    .filter(
      ({ product, at }) =>
        !tokens.slice(at.from, at.to).every(isPanelWord) ||
        locate(tokens, product.brandName) !== null,
    )
    .map((f) => ({ ...f, length: normalize(f.product.name).length }))
    .sort((a, b) => b.length - a.length);
  if (found.length) {
    const longest = found.filter((f) => f.length === found[0]!.length);
    const branded = longest.filter((f) => locate(tokens, f.product.brandName));
    const chosen = branded.length ? branded : longest;
    const { product, at } = chosen[0]!;
    const rest = without(tokens, at.from, at.to, product.brandName);
    return chosen.length === 1
      ? { kind: 'product', product, rest }
      : { kind: 'several', products: chosen.map((f) => f.product), rest };
  }

  // 2. Solo la casa, y como mucho unas palabras más que no se reconocen.
  const brands = [...new Set(products.map((p) => p.brandName))].sort(
    (a, b) => b.length - a.length,
  );
  const brandName = brands.find((b) => locate(tokens, b) !== null);
  const at = brandName ? locate(tokens, brandName)! : null;

  // 3. Lo que queda sin las palabras del panel, con alguna falta.
  const unknown = tokens.filter(
    (t, i) => !(at && i >= at.from && i < at.to) && !isPanelWord(t),
  );
  const name = unknown.join(' ');
  if (name.replace(/\d/g, '').length >= 3) {
    const pool = brandName
      ? products.filter((p) => p.brandName === brandName)
      : products;
    const match = resolveProduct(name, pool, {
      candidate: 0.75,
      withoutFormats: true,
    });
    const rest = tokens
      .filter((t, i) => !(at && i >= at.from && i < at.to) && isPanelWord(t))
      .join(' ');
    if (match.kind === 'ok')
      return { kind: 'product', product: match.product, rest };
    if (match.kind === 'choose_product')
      return { kind: 'several', products: match.options, rest };
  }
  if (brandName && at)
    return { kind: 'brand', brandName, rest: without(tokens, at.from, at.to) };
  return { kind: 'none' };
}

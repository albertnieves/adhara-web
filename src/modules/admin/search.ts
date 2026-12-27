/** Minúsculas y sin tildes, para comparar lo que se busca. */
function plain(text: string) {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/**
 * Buscador de las listas del panel: cada palabra debe estar, en cualquier
 * orden. «lattafa khamrah» y «khamrah lattafa» encuentran lo mismo.
 */
export function matchesSearch(text: string, query: string): boolean {
  const haystack = plain(text);
  return plain(query)
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}

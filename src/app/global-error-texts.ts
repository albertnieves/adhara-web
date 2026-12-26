/*
 * Copia de `pageError` de messages/*.json (una prueba comprueba que coinciden):
 * la página de fallo va en todas las páginas y no puede arrastrar los mensajes de
 * los tres idiomas.
 */
export const GLOBAL_ERROR_TEXTS = {
  es: {
    title: 'Algo ha fallado',
    body: 'No hemos podido cargar esta página. Suele ser algo momentáneo: vuelve a intentarlo en unos segundos.',
    retry: 'Volver a intentarlo',
    home: 'Volver al inicio',
  },
  ca: {
    title: 'Alguna cosa ha fallat',
    body: 'No hem pogut carregar aquesta pàgina. Sol ser una cosa momentània: torna-ho a provar d’aquí a uns segons.',
    retry: 'Torna-ho a provar',
    home: 'Torna a l’inici',
  },
  en: {
    title: 'Something went wrong',
    body: 'We could not load this page. It is usually temporary: please try again in a few seconds.',
    retry: 'Try again',
    home: 'Back to home',
  },
};

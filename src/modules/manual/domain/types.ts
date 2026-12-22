import type { Permission } from '@/modules/auth';

/*
 * Manual del panel: una sola fuente para el PDF (scripts/manual) y para las
 * respuestas del ayudante. Lo que va entre «» es el texto exacto de un botón,
 * campo o apartado del panel; una prueba unitaria comprueba que sigue en el
 * código.
 */

/** Apartados de la ficha del perfume (`id` de cada sección). */
export type ProductSection =
  | 'formatos'
  | 'stock'
  | 'datos'
  | 'imagenes'
  | 'textos'
  | 'perfil-olfativo'
  | 'eliminar';

/** Dónde se hace con un perfume concreto: su ficha o su fila de Inventario. */
export type ProductTarget =
  { page: 'ficha'; section: ProductSection | null } | { page: 'inventario' };

export type Figure = {
  /** Captura de scripts/manual/shots.ts. */
  shot: string;
  caption: string;
  /** Va después de este paso (1 = el primero); 0, antes de empezar. */
  after: number;
};

export type Problem = { message: string; solution: string };

export type Guide = {
  id: string;
  title: string;
  /** Para qué sirve, en una o dos frases. */
  summary: string;
  /** Camino en el panel, como en el menú. */
  place: string;
  /** Pantalla donde se hace; null si no es una sola. */
  href: string | null;
  /** Permiso necesario; null, cualquiera del equipo. */
  permission: Permission | null;
  /** Solo si se hace sobre un perfume concreto. */
  product?: ProductTarget;
  steps: readonly string[];
  tips?: readonly string[];
  problems?: readonly Problem[];
  figures?: readonly Figure[];
  /** Guías que siguen a esta, en orden, para acabar lo que empieza. */
  next?: readonly string[];
  /** Cómo lo preguntaría una persona: con esto lo encuentra el ayudante. */
  asks: readonly string[];
};

export type Chapter = {
  id: string;
  title: string;
  intro: string;
  guides: readonly Guide[];
};

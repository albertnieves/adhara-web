/** Capturas y datos intermedios del manual (fuera del repositorio). */
export const OUTPUT = 'output/manual';

/** Una captura y dónde están los controles que se numeran, en píxeles CSS. */
export type Shot = {
  name: string;
  width: number;
  height: number;
  marks: { n: number; x: number; y: number; width: number; height: number }[];
};

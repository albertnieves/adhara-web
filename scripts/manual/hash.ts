import { createHash } from 'node:crypto';
import { CHAPTERS, GLOSSARY, ROLE_TABLE } from '@/modules/manual';

/** Huella del texto: dice si el PDF se hizo con el manual de ahora. */
export function manualHash(): string {
  return createHash('sha256')
    .update(JSON.stringify([CHAPTERS, GLOSSARY, ROLE_TABLE]))
    .digest('hex')
    .slice(0, 16);
}

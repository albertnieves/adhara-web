import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/*
 * Índice de la guía del panel para el ayudante: cada apartado `##` o `###`
 * de docs/ADMIN_OPERATIONS.md con su texto sin marcas. Una prueba unitaria
 * falla si el índice no coincide con la guía.
 *
 *   node scripts/build-assistant-help.ts
 */

const GUIDE = 'docs/ADMIN_OPERATIONS.md';
const OUTPUT = 'src/modules/assistant/domain/help-index.generated.ts';

export type HelpSection = { id: string; title: string; text: string };

function slug(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9ñ]+/g, '-')
    .replace(/^-|-$/g, '');
}

function plain(markdown: string): string {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*[-*] /gm, '- ')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function buildHelpSections(markdown: string): HelpSection[] {
  const sections: HelpSection[] = [];
  let current: { title: string; lines: string[] } | null = null;
  const flush = () => {
    if (current)
      sections.push({
        id: slug(current.title),
        title: current.title,
        text: plain(current.lines.join('\n')),
      });
  };
  for (const line of markdown.split('\n')) {
    const heading = line.match(/^#{2,3} (.+)$/);
    if (heading) {
      flush();
      current = { title: heading[1]!.trim(), lines: [] };
    } else if (current) current.lines.push(line);
  }
  flush();
  return sections.filter((section) => section.text);
}

function main() {
  const sections = buildHelpSections(readFileSync(GUIDE, 'utf8'));
  const source = `// Generado por scripts/build-assistant-help.ts a partir de ${GUIDE}. No editar a mano.\n\nexport const HELP_SECTIONS: readonly {\n  id: string;\n  title: string;\n  text: string;\n}[] = ${JSON.stringify(sections)};\n`;
  const formatted = execFileSync(
    './node_modules/.bin/prettier',
    ['--stdin-filepath', OUTPUT],
    { input: source, encoding: 'utf8' },
  );
  writeFileSync(OUTPUT, formatted);
  console.log(`${sections.length} apartados en ${OUTPUT}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main();

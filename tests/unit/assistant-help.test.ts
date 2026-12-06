import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { HELP_ROUTES, searchHelp } from '@/modules/assistant/domain/help';
import { HELP_SECTIONS } from '@/modules/assistant/domain/help-index.generated';
import { buildHelpSections } from '../../scripts/build-assistant-help';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));

describe('ayuda del panel', () => {
  it('el índice está al día con la guía', () => {
    const guide = readFileSync(`${ROOT}/docs/ADMIN_OPERATIONS.md`, 'utf8');
    expect(
      HELP_SECTIONS,
      'Ejecuta node scripts/build-assistant-help.ts',
    ).toEqual(buildHelpSections(guide));
  });

  it('cada apartado tiene título y texto', () => {
    expect(HELP_SECTIONS.length).toBeGreaterThan(10);
    for (const section of HELP_SECTIONS) {
      expect(section.title).not.toBe('');
      expect(section.text.length).toBeGreaterThan(20);
      expect(section.text).not.toMatch(/\]\(|\*\*/);
    }
  });

  it('encuentra cómo se hace una devolución', () => {
    expect(searchHelp('como se hace una devolucion')[0]?.title).toBe(
      'Pedidos web',
    );
  });

  it('enlaza los códigos de descuento a su pantalla', () => {
    const [first] = searchHelp('crear un codigo de descuento');
    expect(first?.title).toBe('Códigos de descuento');
    expect(first?.href).toBe('/admin/descuentos');
  });

  it('el extracto es corto', () => {
    for (const hit of searchHelp('envios y transportistas'))
      expect(hit.excerpt.length).toBeLessThanOrEqual(601);
  });

  it('sin coincidencias no devuelve nada', () => {
    expect(searchHelp('zzzz')).toEqual([]);
  });

  it('las rutas apuntan al panel y a apartados que existen', () => {
    const ids = new Set(HELP_SECTIONS.map((s) => s.id));
    for (const [id, href] of Object.entries(HELP_ROUTES)) {
      expect(ids.has(id), id).toBe(true);
      expect(href).toMatch(/^\/admin(\/|$)/);
    }
  });
});

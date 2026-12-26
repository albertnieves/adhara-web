import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import ca from '../../messages/ca.json';
import en from '../../messages/en.json';
import es from '../../messages/es.json';
import { GLOBAL_ERROR_TEXTS } from '@/app/global-error-texts';

/* Páginas de fallo interno de la tienda (DECISIONS §211). */

vi.mock('@/app/fonts', () => ({ fontVariables: 'fuentes' }));

const { default: GlobalError } = await import('@/app/global-error');

describe('fallo del documento entero', () => {
  it('dice lo mismo que los mensajes de cada idioma', () => {
    expect(GLOBAL_ERROR_TEXTS).toEqual({
      es: es.pageError,
      ca: ca.pageError,
      en: en.pageError,
    });
  });

  it('se puede reintentar o volver, sin enseñar el error', () => {
    const html = renderToStaticMarkup(
      <GlobalError error={new Error('clave interna')} retry={() => {}} />,
    );
    expect(html).toContain(es.pageError.title);
    expect(html).toContain(es.pageError.retry);
    expect(html).toContain('href="/es"');
    expect(html).not.toContain('clave interna');
  });
});

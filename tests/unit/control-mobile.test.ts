import { describe, expect, it } from 'vitest';
import { MOBILE_ROUTES, isMobileRoute } from '@/modules/control';

describe('consola en el móvil', () => {
  it('Resumen solo en su ruta exacta', () => {
    expect(isMobileRoute('/admin/control')).toBe(true);
    expect(isMobileRoute('/admin/control/costes')).toBe(false);
    expect(isMobileRoute('/admin/control/negocio')).toBe(false);
  });

  it('Hoy, Hitos y Tareas con sus subrutas', () => {
    expect(isMobileRoute('/admin/control/hoy')).toBe(true);
    expect(isMobileRoute('/admin/control/tareas/abc')).toBe(true);
    expect(isMobileRoute('/admin/control/hitos/nuevo')).toBe(true);
    expect(isMobileRoute('/admin/control/hitosx')).toBe(false);
  });

  it('Hoy es la primera: el inicio de la app', () => {
    expect(MOBILE_ROUTES[0]).toBe('/admin/control/hoy');
  });
});

/*
 * Pantallas de la consola que también se usan en el móvil (DECISIONS §204):
 * Hoy, el Resumen del proyecto, Hitos y Tareas. El resto sigue siendo solo
 * para ordenador. Hoy va primero: es el inicio de la app instalada.
 */
export const MOBILE_ROUTES = [
  '/admin/control/hoy',
  '/admin/control',
  '/admin/control/hitos',
  '/admin/control/tareas',
] as const;

/** El Resumen cuenta solo en su ruta exacta; las demás, con sus subrutas. */
export function isMobileRoute(pathname: string): boolean {
  return MOBILE_ROUTES.some((route) =>
    route === '/admin/control'
      ? pathname === route
      : pathname === route || pathname.startsWith(`${route}/`),
  );
}

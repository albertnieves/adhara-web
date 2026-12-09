import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const { paymentCheck } = await import('@/modules/control/server/opening');

// Clave de ejemplo de la documentación de Redsys (pública, de pruebas).
const KEY = 'sq7HjrUOBfKmC576ILgskD5srU870gJ7';

const live = {
  VERCEL_ENV: 'production',
  REDSYS_MERCHANT_CODE: '999008881',
  REDSYS_TERMINAL: '1',
  REDSYS_SECRET_KEY: KEY,
  REDSYS_ENVIRONMENT: 'live',
};

describe('comprobación del pago en real', () => {
  it('fuera de Production no se comprueba', () => {
    expect(paymentCheck({ ...live, VERCEL_ENV: 'preview' })).toEqual({
      key: 'payment_live',
      state: 'unknown',
      detail: 'Solo se comprueba en Production',
    });
    expect(paymentCheck({}).state).toBe('unknown');
  });

  it('sin datos del TPV: pendiente', () => {
    expect(paymentCheck({ VERCEL_ENV: 'production' })).toEqual({
      key: 'payment_live',
      state: 'pending',
      detail: 'Pago sin configurar',
    });
  });

  it('con el entorno de pruebas del banco: pendiente', () => {
    expect(
      paymentCheck({
        ...live,
        REDSYS_ENVIRONMENT: 'test',
        WEB_CHECKOUT_TEST: '1',
      }),
    ).toEqual({
      key: 'payment_live',
      state: 'pending',
      detail: 'Pago en pruebas (entorno test)',
    });
  });

  it('en real y sin la venta en pruebas: hecho', () => {
    expect(paymentCheck(live)).toEqual({
      key: 'payment_live',
      state: 'ok',
      detail: 'Pago real activo',
    });
  });

  it('en real con el interruptor de pruebas puesto: pendiente', () => {
    expect(paymentCheck({ ...live, WEB_CHECKOUT_TEST: '1' })).toEqual({
      key: 'payment_live',
      state: 'pending',
      detail: 'Quitar WEB_CHECKOUT_TEST de Production',
    });
  });

  it('nunca enseña la clave ni el número de comercio', () => {
    const cases = [
      live,
      { ...live, REDSYS_ENVIRONMENT: 'test', WEB_CHECKOUT_TEST: '1' },
      { ...live, WEB_CHECKOUT_TEST: '1' },
    ];
    for (const env of cases) {
      const { detail } = paymentCheck(env);
      expect(detail).not.toContain(KEY);
      expect(detail).not.toContain('999008881');
    }
  });
});

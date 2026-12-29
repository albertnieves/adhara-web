'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/ui';
import { Link, usePathname } from '@/modules/i18n';
import { CART_COOKIE, CART_EVENT, cartCount, parseCart } from '../domain/cart';

/** Artículos de la cesta según la cookie (no hay nada que ocultar en ella). */
function readCount(): number {
  const prefix = `${CART_COOKIE}=`;
  const cookie = document.cookie
    .split('; ')
    .find((part) => part.startsWith(prefix));
  if (!cookie) return 0;
  try {
    return cartCount(
      parseCart(decodeURIComponent(cookie.slice(prefix.length))),
    );
  } catch {
    return 0;
  }
}

/**
 * Enlace de la cabecera a la cesta: la bolsa y, si hay algo, el número de
 * artículos. El nombre para lectores de pantalla lo da `linkLabel`.
 */
export function CartLink({ className = '' }: { className?: string }) {
  const t = useTranslations('cart');
  const pathname = usePathname();
  const [count, setCount] = useState(0);

  useEffect(() => {
    const update = () => setCount(readCount());
    update();
    window.addEventListener(CART_EVENT, update);
    window.addEventListener('focus', update);
    return () => {
      window.removeEventListener(CART_EVENT, update);
      window.removeEventListener('focus', update);
    };
    // Al cambiar de página (p. ej., tras pedir), se vuelve a contar.
  }, [pathname]);

  return (
    <Link
      href="/cesta"
      aria-label={t('linkLabel', { count })}
      aria-current={pathname === '/cesta' ? 'page' : undefined}
      // El margen alinea el dibujo, no la zona de 44 px, con el borde.
      className={`relative -mr-3 inline-flex size-11 items-center justify-center ${className}`}
    >
      <Icon name="cart" />
      {count > 0 && (
        <span className="bg-fg text-fg-inverse text-2xs absolute top-1 left-6 min-w-4 rounded-full px-1 text-center tabular-nums">
          {count}
        </span>
      )}
    </Link>
  );
}

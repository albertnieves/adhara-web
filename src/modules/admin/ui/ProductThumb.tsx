'use client';

import Image from 'next/image';
import { useState } from 'react';
import { Star } from '@/modules/brand';

const SIZES = {
  sm: { box: 'size-10', px: 40, star: 'size-3' },
  md: { box: 'size-14', px: 56, star: 'size-4' },
} as const;

/**
 * Foto pequeña de un producto en las listas del panel (DECISIONS §212). Es de
 * apoyo: el nombre va siempre al lado, así que no se anuncia. Sin foto, o si
 * no se puede cargar, queda la estrella de la casa y nunca un icono roto.
 */
export function ProductThumb({
  src,
  size = 'md',
}: {
  src: string | null | undefined;
  size?: keyof typeof SIZES;
}) {
  // Se guarda qué dirección falló: si llega otra foto, se vuelve a intentar.
  const [failed, setFailed] = useState<string | null>(null);
  const { box, px, star } = SIZES[size];
  return (
    <span
      aria-hidden="true"
      className={`bg-stage relative flex shrink-0 items-center justify-center overflow-hidden ${box}`}
    >
      {src && failed !== src ? (
        <Image
          src={src}
          alt=""
          // Medida fija: dos direcciones por foto en vez de dieciséis.
          width={px}
          height={px}
          onError={() => setFailed(src)}
          className="size-full object-contain p-1 mix-blend-multiply brightness-[1.04]"
        />
      ) : (
        <Star className={`text-border-strong ${star}`} />
      )}
    </span>
  );
}

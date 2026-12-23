import type { RoutineStep } from '@/modules/catalog';
import { ROUTINE_STEPS } from '@/modules/catalog';

/*
 * Las ondas de la gota (DECISIONS §207): cinco, una por paso de la rutina, de
 * dentro afuera. Cada una son tres líneas finas, y cada línea, una sombra y
 * una luz.
 */

/** Aplastamiento de los círculos: se ven desde arriba y de lado. */
const TILT = 0.38;
const LINES = [-19, 0, 19];
const radius = (index: number) => 118 + index * 94;

function ellipse(rx: number, dy: number): string {
  const ry = rx * TILT;
  return `M${-rx} ${dy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0`;
}

const ringPath = (index: number, dy = 0) =>
  LINES.map((line) => ellipse(radius(index) + line, dy)).join('');

/**
 * Bajo cada producto, en la ficha y en la portada. `step` marca la de su paso.
 * Dentro de un `group`, las ondas se abren al pasar el cursor.
 */
export function DropRings({
  step,
  className = '',
}: {
  step: RoutineStep | null;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="-520 -210 1040 420"
      fill="none"
      className={`pointer-events-none overflow-visible ${className}`}
    >
      {ROUTINE_STEPS.map((name, index) => {
        const active = name === step;
        return (
          <g
            key={name}
            className="drop-ripple"
            style={{ transitionDelay: `${index * 60}ms` }}
          >
            <path
              d={ringPath(index, 2)}
              className="stroke-surface-raised"
              strokeWidth={2}
            />
            <path
              d={ringPath(index)}
              className={active ? 'stroke-accent' : 'stroke-border-strong'}
              strokeOpacity={active ? 1 : 0.42}
              strokeWidth={active ? 2.6 : 1.3}
            />
          </g>
        );
      })}
    </svg>
  );
}

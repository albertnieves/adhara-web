import type { CSSProperties } from 'react';
import type { RoutineStep } from '@/modules/catalog';
import { ROUTINE_STEPS } from '@/modules/catalog';

/*
 * El jardín de arena de la cosmética (DECISIONS §206). La gota está en el
 * origen (0, 0) y alrededor hay cinco surcos, uno por paso de la rutina: del
 * primero, junto a la gota, al último. Cada surco son las tres púas de un
 * rastrillo, y cada púa, una línea de sombra y otra de luz.
 */

/** Aplastamiento de los círculos: la arena se ve desde arriba y de lado. */
const TILT = 0.38;
const TINES = [-19, 0, 19];
const ringRadius = (index: number) => 118 + index * 94;

function ellipsePath(rx: number, dy = 0): string {
  const ry = rx * TILT;
  return `M${-rx} ${dy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0`;
}
/** Las tres púas de un surco, desplazadas `dy` para la línea de luz. */
const ringPath = (index: number, dy = 0) =>
  TINES.map((tine) => ellipsePath(ringRadius(index) + tine, dy)).join('');

/** Un surco: sombra y luz. `active` lo marca con el esmalte. */
function Furrow({ index, active }: { index: number; active: boolean }) {
  return (
    <>
      <path
        d={ringPath(index, 2)}
        className="stroke-surface-raised"
        strokeWidth={2}
      />
      <path
        d={ringPath(index)}
        className={`sand-line ${active ? 'stroke-accent' : 'stroke-border-strong'}`}
        strokeOpacity={active ? 1 : 0.42}
        strokeWidth={active ? 2.6 : 1.3}
      />
    </>
  );
}

/** Franjas rectas de arena rastrillada; se abren hacia quien mira. */
const BANDS = (() => {
  const bands: { shade: string; light: string }[] = [];
  let y = -640;
  while (y < 640) {
    let shade = '';
    let light = '';
    for (let bundle = 0; bundle < 5; bundle++) {
      const depth = 0.42 + ((y + 640) / 1280) * 1.16;
      for (const tine of TINES) {
        const at = (y + tine * TILT * depth).toFixed(1);
        shade += `M-1300 ${at}H1300`;
        light += `M-1300 ${(Number(at) + 1.8).toFixed(1)}H1300`;
      }
      y += 94 * TILT * depth;
    }
    bands.push({ shade, light });
  }
  return bands;
})();

/**
 * La escena entera, con su entrada (clases `garden-*` de globals.css): se
 * coloca con la gota en el punto que diga quien la usa. Adorno: lo que cuenta
 * está escrito al lado, en la lista de pasos.
 */
export function SandGarden({
  active,
  className = '',
}: {
  active: RoutineStep | null;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="-1200 -640 2400 1280"
      fill="none"
      className={`pointer-events-none overflow-visible ${className}`}
    >
      <defs>
        <radialGradient id="gota" cx="0.36" cy="0.28" r="0.85">
          <stop offset="0" style={stop('surface-raised')} />
          <stop offset="0.55" style={stop('stage')} />
          <stop offset="1" style={stop('accent')} />
        </radialGradient>
      </defs>
      {BANDS.map((band, index) => (
        <g
          key={index}
          className="garden-furrow"
          style={{ animationDelay: `${index * 0.09}s` }}
        >
          <path
            d={band.light}
            className="stroke-surface-raised"
            strokeWidth={1.8}
          />
          <path
            d={band.shade}
            className="stroke-border-strong"
            strokeOpacity={0.3}
            strokeWidth={1.2}
          />
        </g>
      ))}
      {/* La arena que alisa la onda, antes de quedar marcada. */}
      <ellipse
        rx={ringRadius(4) + 56}
        ry={(ringRadius(4) + 56) * TILT}
        className="garden-bed fill-surface"
      />
      {ROUTINE_STEPS.map((step, index) => (
        <g
          key={step}
          className="garden-ring"
          style={{ animationDelay: `${1.7 + index * 0.13}s` }}
        >
          <Furrow index={index} active={active === step} />
        </g>
      ))}
      {ROUTINE_STEPS.map((step, index) => {
        const y = ringRadius(index) * TILT;
        const on = active === step;
        return (
          <g
            key={step}
            className="garden-stone max-lg:hidden"
            style={{ animationDelay: `${2.5 + index * 0.13}s` }}
          >
            <ellipse
              cy={y}
              rx={17}
              ry={13}
              className={`transition-colors duration-(--duration-base) ${on ? 'fill-accent-fg' : 'fill-surface-raised stroke-border-strong'}`}
              strokeOpacity={0.5}
            />
            <text
              y={y + 4.5}
              textAnchor="middle"
              className={`text-xs font-semibold ${on ? 'fill-fg-inverse' : 'fill-fg-muted'}`}
            >
              {index + 1}
            </text>
          </g>
        );
      })}
      <g className="garden-tear">
        <path
          d="M0 -58C9 -34 20 -22 20 -8A20 20 0 0 1 -20 -8C-20 -22 -9 -34 0 -58Z"
          fill="url(#gota)"
        />
      </g>
      <g className="garden-bead">
        <ellipse
          cy={6}
          rx={46}
          ry={15}
          className="fill-accent-fg"
          fillOpacity={0.22}
        />
        <ellipse cy={-12} rx={39} ry={25} fill="url(#gota)" />
        <ellipse
          cx={-13}
          cy={-22}
          rx={9}
          ry={4}
          transform="rotate(-18 -13 -22)"
          className="fill-surface-raised"
        />
      </g>
    </svg>
  );
}

function stop(token: string): CSSProperties {
  return { stopColor: `var(--color-${token})` };
}

/**
 * Los cinco surcos, sin animación de entrada: bajo cada producto, en la ficha
 * y en la portada. `step` marca el de su paso. Dentro de un `group`, las ondas
 * se abren al pasar el cursor.
 */
export function SandRings({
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
      {ROUTINE_STEPS.map((name, index) => (
        <g
          key={name}
          className="sand-ripple"
          style={{ transitionDelay: `${index * 60}ms` }}
        >
          <Furrow index={index} active={name === step} />
        </g>
      ))}
    </svg>
  );
}

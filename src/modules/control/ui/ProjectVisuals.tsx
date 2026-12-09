import Link from 'next/link';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui';
import type { BadgeTone } from '@/components/ui';
import type { CheckKey } from '../domain/labels';
import { TASK_OWNER_LABELS, TASK_STATUS_LABELS } from '../domain/labels';
import type {
  BurnupPoint,
  CheckMap,
  ControlActivity,
  ControlMilestone,
  CriterionState,
  MilestoneHealth,
  MilestoneProgress,
} from '../domain/milestones';
import {
  CRITERION_LABELS,
  CRITERION_TONES,
  HEALTH_LABELS,
  HEALTH_TONES,
  activityVerb,
  criterionState,
  daysToTarget,
  staleDays,
} from '../domain/milestones';
import type { IsoDate } from '../domain/months';
import { dayLabel, madridToday, shortDayLabel } from '../domain/months';
import type { ControlTask } from '../domain/work';
import { isDueSoon, isOpenTask, isOverdue } from '../domain/work';
import { TaskDoneToggle } from './ControlForms';
import { madridDateTime } from '../domain/format';

/*
 * Piezas visuales del proyecto (DECISIONS §203): semáforo de criterios,
 * salud y progreso de los hitos, burn-up y actividad. Solo tokens del
 * sistema de diseño; el color acompaña siempre a un texto.
 */

const DOT: Record<(typeof CRITERION_TONES)[CriterionState], string> = {
  success: 'bg-success',
  danger: 'bg-danger',
  warning: 'bg-warning',
  neutral: 'bg-border-strong',
};

/** Punto de color con su estado escrito al lado. */
export function CriterionDot({
  state,
  hideLabel = false,
}: {
  state: CriterionState;
  hideLabel?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2 text-xs">
      <span
        aria-hidden="true"
        className={`size-2.5 shrink-0 rounded-full ${DOT[CRITERION_TONES[state]]} ${state === 'auto_done' ? 'ring-success ring-offset-surface ring-1 ring-offset-2' : ''}`}
      />
      <span className={hideLabel ? 'sr-only' : 'text-fg-muted'}>
        {CRITERION_LABELS[state]}
      </span>
    </span>
  );
}

export function HealthBadge({ health }: { health: MilestoneHealth }) {
  return (
    <Badge tone={HEALTH_TONES[health] satisfies BadgeTone}>
      {HEALTH_LABELS[health]}
    </Badge>
  );
}

/** «Faltan 7 días», «Vence hoy», «Pasó hace 9 días» o nada sin fecha. */
export function targetText(targetOn: IsoDate | null, today: IsoDate) {
  const days = daysToTarget(targetOn, today);
  if (days === null || targetOn === null) return null;
  if (days === 0) return 'Vence hoy';
  if (days > 0)
    return `${days === 1 ? 'Falta 1 día' : `Faltan ${days} días`} · ${dayLabel(targetOn)}`;
  return `${days === -1 ? 'Pasó ayer' : `Pasó hace ${-days} días`} · ${dayLabel(targetOn)}`;
}

/** Barra de progreso simple, con su fracción para lectores de pantalla. */
export function ProgressBar({
  done,
  total,
  label,
  size = 'sm',
}: {
  done: number;
  total: number;
  label: string;
  size?: 'sm' | 'lg';
}) {
  const share = total === 0 ? 0 : done / total;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
      aria-valuetext={`${done} de ${total}`}
      className={`bg-surface-sunken w-full overflow-hidden rounded-full ${size === 'lg' ? 'h-2.5' : 'h-1.5'}`}
    >
      <div
        className="bg-accent h-full rounded-full"
        style={{ width: `${Math.round(share * 100)}%` }}
      />
    </div>
  );
}

/** Orden del raíl: lo hecho a la izquierda, lo que falla a la derecha. */
const RAIL_ORDER: Record<CriterionState, number> = {
  done: 0,
  auto_done: 1,
  in_progress: 2,
  pending: 3,
  unknown: 4,
  overdue: 5,
  blocked: 6,
  mismatch: 7,
};

/**
 * Raíl segmentado: un tramo por criterio, coloreado por su estado. Es la
 * pieza que se ve de lejos en el Resumen: cuánto queda y qué falla.
 */
export function MilestoneRail({
  items,
}: {
  items: readonly { id: string; title: string; state: CriterionState }[];
}) {
  if (items.length === 0) return null;
  const sorted = [...items].sort(
    (a, b) => RAIL_ORDER[a.state] - RAIL_ORDER[b.state],
  );
  return (
    <ol className="flex h-3 w-full gap-0.5" aria-label="Criterios por estado">
      {sorted.map((item) => (
        <li
          key={item.id}
          title={`${item.title}: ${CRITERION_LABELS[item.state]}`}
          className={`min-w-1 flex-1 first:rounded-l-full last:rounded-r-full ${DOT[CRITERION_TONES[item.state]]} ${item.state === 'pending' || item.state === 'unknown' ? 'opacity-60' : ''}`}
        >
          <span className="sr-only">
            {item.title}: {CRITERION_LABELS[item.state]}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Tarjeta de un hito para la lista y el Resumen. */
export function MilestoneCard({
  milestone,
  progress,
  health,
  today,
  href,
}: {
  milestone: ControlMilestone;
  progress: MilestoneProgress;
  health: MilestoneHealth;
  today: IsoDate;
  href: string;
}) {
  const when = targetText(milestone.targetOn, today);
  const unit = progress.basis === 'criteria' ? 'criterios' : 'tareas';
  return (
    <Link
      href={href}
      className="border-border bg-surface-raised hover:border-border-strong focus-visible:outline-accent flex h-full flex-col gap-3 border px-4 py-4 transition-colors duration-(--duration-fast)"
    >
      <span className="flex items-start justify-between gap-3">
        <span className="min-w-0 text-base font-semibold text-balance">
          {milestone.title}
        </span>
        <HealthBadge health={health} />
      </span>
      <ProgressBar
        done={progress.done}
        total={progress.total}
        label={`Progreso de «${milestone.title}»`}
      />
      <span className="text-fg-muted flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs">
        <span className="font-mono tabular-nums">
          {progress.total === 0
            ? 'Sin tareas'
            : `${progress.done} de ${progress.total} ${unit}`}
          {progress.mismatches > 0 && (
            <span className="text-danger">
              {' '}
              · {progress.mismatches} no cuadra
              {progress.mismatches === 1 ? '' : 'n'}
            </span>
          )}
        </span>
        {when && <span>{when}</span>}
      </span>
    </Link>
  );
}

/** Un criterio en la lista del camino: estado, título, responsable y dato. */
export function CriterionRow({
  task,
  state,
  detail,
  action,
}: {
  task: ControlTask;
  state: CriterionState;
  detail?: string;
  action?: ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
      <CriterionDot state={state} hideLabel />
      <span className="min-w-0 flex-[1_1_14rem]">
        <Link
          href={`/admin/control/tareas/${task.id}`}
          className={`inline-flex min-h-11 items-center text-sm hover:underline ${state === 'done' ? 'text-fg-muted' : ''}`}
        >
          {task.title}
        </Link>
        <span className="text-fg-muted block text-xs">
          {CRITERION_LABELS[state]} · {TASK_OWNER_LABELS[task.owner]}
          {task.dueOn && ` · para el ${dayLabel(task.dueOn)}`}
          {detail && (
            <>
              {' · '}
              <span
                className={state === 'mismatch' ? 'text-danger' : undefined}
              >
                {detail}
              </span>
            </>
          )}
        </span>
      </span>
      {action}
    </li>
  );
}

/** Estado y dato de cada tarea con su comprobación. */
export function criterionView(
  task: ControlTask,
  checks: CheckMap,
  today: IsoDate,
): { state: CriterionState; detail?: string } {
  const check = task.checkKey
    ? checks.get(task.checkKey as CheckKey)
    : undefined;
  return {
    state: criterionState(task, check, today),
    detail: check?.detail,
  };
}

// ---------------------------------------------------------------------------
// Burn-up
// ---------------------------------------------------------------------------

const W = 640;
const H = 200;
const PAD = { top: 14, right: 104, bottom: 28, left: 32 };

/**
 * Alcance (tareas del hito) frente a hechas, día a día, con la previsión de
 * fin al ritmo de los últimos 14 días en discontinua. Un eje; leyenda con
 * nombre al final de cada línea; cada día lleva su cifra en el título.
 */
export function BurnupChart({
  points,
  forecast,
  targetOn,
}: {
  points: readonly BurnupPoint[];
  forecast: IsoDate | null;
  targetOn: IsoDate | null;
}) {
  if (points.length < 2) return null;
  const last = points.at(-1)!;
  const max = Math.max(1, ...points.map((p) => p.scope));
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (i / (points.length - 1)) * innerW;
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH;
  const path = (key: 'scope' | 'done') =>
    points
      .map(
        (p, i) =>
          `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`,
      )
      .join(' ');
  const targetIndex = targetOn
    ? points.findIndex((p) => p.day === targetOn)
    : -1;
  const ticks = [0, Math.round(max / 2), max].filter(
    (v, i, all) => all.indexOf(v) === i,
  );
  const step = Math.max(1, Math.ceil(points.length / 6));
  const caption =
    forecast === null
      ? 'Sin ritmo suficiente para prever el final.'
      : forecast === last.day && last.done === last.scope
        ? 'Todo hecho.'
        : `Al ritmo de las dos últimas semanas, se termina el ${dayLabel(forecast)}.`;

  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="font-semibold">Tareas del hito y hechas, por día</span>
        <span className="text-fg-muted text-xs">{caption}</span>
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Burn-up: ${last.done} hechas de ${last.scope} el ${dayLabel(last.day)}. ${caption}`}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(t)}
              y2={y(t)}
              className="stroke-border"
              strokeWidth={1}
            />
            <text
              x={PAD.left - 6}
              y={y(t)}
              dy="0.32em"
              textAnchor="end"
              className="fill-fg-muted font-mono text-[14px]"
            >
              {t}
            </text>
          </g>
        ))}
        {points.map((p, i) =>
          i % step === 0 || i === points.length - 1 ? (
            <text
              key={p.day}
              x={x(i)}
              y={H - 6}
              textAnchor="middle"
              className="fill-fg-muted text-[14px]"
            >
              {shortDayLabel(p.day)}
            </text>
          ) : null,
        )}
        {targetIndex >= 0 && (
          <g>
            <line
              x1={x(targetIndex)}
              x2={x(targetIndex)}
              y1={PAD.top}
              y2={PAD.top + innerH}
              className="stroke-warning"
              strokeWidth={1}
              strokeDasharray="2 3"
            />
            <text
              x={x(targetIndex) + 4}
              y={PAD.top + 8}
              className="fill-fg-muted text-[14px]"
            >
              Objetivo
            </text>
          </g>
        )}
        <path
          d={path('scope')}
          fill="none"
          className="stroke-fg-muted"
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <path
          d={path('done')}
          fill="none"
          className="stroke-accent"
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <text
          x={W - PAD.right + 8}
          y={y(last.scope)}
          dy="0.32em"
          className="fill-fg text-[15px]"
        >
          {last.scope} en total
        </text>
        <text
          x={W - PAD.right + 8}
          y={
            y(last.done) +
            (Math.abs(y(last.done) - y(last.scope)) < 14 ? 14 : 0)
          }
          dy="0.32em"
          className="fill-fg text-[15px]"
        >
          {last.done} hechas
        </text>
        {points.map((p, i) => (
          <rect
            key={p.day}
            x={x(i) - innerW / (points.length - 1) / 2}
            y={PAD.top}
            width={innerW / (points.length - 1)}
            height={innerH}
            className="hover:fill-fg/5 fill-transparent"
          >
            <title>{`${dayLabel(p.day)}: ${p.done} hechas de ${p.scope}`}</title>
          </rect>
        ))}
      </svg>
      <details className="text-fg-muted mt-2 text-xs">
        <summary className="inline-flex min-h-11 cursor-pointer items-center">
          Ver los datos
        </summary>
        <table className="mt-2 w-full max-w-sm font-mono tabular-nums">
          <thead>
            <tr>
              <th className="text-left font-semibold">Día</th>
              <th className="text-right font-semibold">En total</th>
              <th className="text-right font-semibold">Hechas</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.day}>
                <td>{dayLabel(p.day)}</td>
                <td className="text-right">{p.scope}</td>
                <td className="text-right">{p.done}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

// ---------------------------------------------------------------------------
// Actividad
// ---------------------------------------------------------------------------

function activityHref(a: ControlActivity): string | null {
  if (!a.entityId || a.action.endsWith('_deleted')) return null;
  return a.entity === 'control_task'
    ? `/admin/control/tareas/${a.entityId}`
    : `/admin/control/hitos/${a.entityId}`;
}

/** Línea de tiempo de los últimos cambios de tareas e hitos. */
export function ActivityList({
  items,
  now,
}: {
  items: readonly ControlActivity[];
  now: Date;
}) {
  if (items.length === 0)
    return (
      <p className="text-fg-muted text-sm">
        Aún no hay cambios. Lo que se cree, termine o borre aparecerá aquí.
      </p>
    );
  const today = madridToday(now);
  return (
    <ol className="border-border relative ml-1 border-l">
      {items.map((a) => {
        const href = activityHref(a);
        const day = madridToday(new Date(a.at));
        const when =
          day === today
            ? `Hoy, ${madridDateTime(a.at).split(' ').at(-1)}`
            : madridDateTime(a.at);
        return (
          <li key={a.id} className="relative py-2 pl-4">
            <span
              aria-hidden="true"
              className={`absolute top-3.5 -left-[3.5px] size-1.5 rounded-full ${a.status === 'done' ? 'bg-success' : a.action.endsWith('_deleted') ? 'bg-danger' : 'bg-border-strong'}`}
            />
            <p className="text-fg-muted text-xs">
              {activityVerb(a)} · <time dateTime={a.at}>{when}</time>
            </p>
            {href ? (
              <Link href={href} className="text-sm hover:underline">
                {a.title ?? 'Sin título'}
              </Link>
            ) : (
              <p className="text-fg-muted text-sm line-through">
                {a.title ?? 'Sin título'}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}

// ---------------------------------------------------------------------------
// Fila de tarea (Hoy y Tareas)
// ---------------------------------------------------------------------------

const STATUS_TONES: Record<ControlTask['status'], BadgeTone> = {
  pending: 'neutral',
  in_progress: 'accent',
  blocked: 'warning',
  done: 'success',
};

/**
 * Una tarea en una lista: título, estado, criterio, responsable, fecha, hito
 * y días sin movimiento (como el «rotting» de Pipedrive), con el botón de
 * hecha a la derecha.
 */
export function TaskRow({
  task,
  today,
  milestoneTitle,
  detail,
}: {
  task: ControlTask;
  today: IsoDate;
  milestoneTitle?: string;
  /** Dato de la comprobación que no cuadra (solo para esos criterios). */
  detail?: string;
}) {
  const open = isOpenTask(task);
  const overdue = open && isOverdue(task, today);
  const soon = open && isDueSoon(task, today);
  const stale = staleDays(task, today);
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
      <div className="min-w-0 flex-[1_1_16rem]">
        <Link
          href={`/admin/control/tareas/${task.id}`}
          className={`inline-flex min-h-11 items-center text-sm hover:underline ${open || detail ? '' : 'text-fg-muted line-through'}`}
        >
          {task.title}
        </Link>
        <p className="text-fg-muted flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          {detail && !open ? (
            <Badge tone="danger">{CRITERION_LABELS.mismatch}</Badge>
          ) : (
            <Badge tone={STATUS_TONES[task.status]}>
              {TASK_STATUS_LABELS[task.status]}
            </Badge>
          )}
          {task.criterion && <Badge tone="accent">Criterio</Badge>}
          <span>{TASK_OWNER_LABELS[task.owner]}</span>
          {task.priority === 'high' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-fg">Prioridad alta</span>
            </>
          )}
          {task.dueOn && (
            <>
              <span aria-hidden="true">·</span>
              <span
                className={
                  overdue ? 'text-danger font-semibold' : soon ? 'text-fg' : ''
                }
              >
                {overdue ? 'Vencida el ' : 'Para el '}
                {dayLabel(task.dueOn)}
              </span>
            </>
          )}
          {milestoneTitle && (
            <>
              <span aria-hidden="true">·</span>
              <span>{milestoneTitle}</span>
            </>
          )}
          {stale !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-warning">
                Sin movimiento hace {stale} días
              </span>
            </>
          )}
          {detail && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-danger">{detail}</span>
            </>
          )}
        </p>
      </div>
      <TaskDoneToggle id={task.id} status={task.status} title={task.title} />
    </li>
  );
}

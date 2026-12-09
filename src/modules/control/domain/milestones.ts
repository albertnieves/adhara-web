import type { CheckKey } from './labels';
import type { IsoDate } from './months';
import { addDays, daysBetween, madridToday } from './months';
import type { CheckResult } from './opening-checks';
import type { ControlTask } from './work';
import { isOpenTask, isOverdue } from './work';

/**
 * Hitos del proyecto (DECISIONS §203): progreso, semáforo de sus criterios,
 * salud (como las «project updates» de Linear), burn-up con previsión (Jira,
 * Linear) y lo que pide atención hoy (Asana «My Tasks», HubSpot «Today»,
 * tratos estancados de Pipedrive).
 */

export type ControlMilestone = {
  id: string;
  title: string;
  description: string | null;
  targetOn: IsoDate | null;
  position: number;
  featured: boolean;
  archived: boolean;
  createdAt: string;
};

export type CheckMap = ReadonlyMap<CheckKey, CheckResult>;

// ---------------------------------------------------------------------------
// Criterios
// ---------------------------------------------------------------------------

export type CriterionState =
  | 'done'
  | 'mismatch'
  | 'auto_done'
  | 'in_progress'
  | 'blocked'
  | 'overdue'
  | 'pending'
  | 'unknown';

export const CRITERION_LABELS: Readonly<Record<CriterionState, string>> = {
  done: 'Hecho',
  mismatch: 'No cuadra',
  auto_done: 'Hecho solo',
  in_progress: 'En curso',
  blocked: 'Bloqueada',
  overdue: 'Vencida',
  pending: 'Pendiente',
  unknown: 'Sin dato',
};

/** Tono de cada estado en el semáforo. */
export const CRITERION_TONES: Readonly<
  Record<CriterionState, 'success' | 'danger' | 'warning' | 'neutral'>
> = {
  done: 'success',
  auto_done: 'success',
  mismatch: 'danger',
  blocked: 'danger',
  overdue: 'danger',
  in_progress: 'warning',
  pending: 'neutral',
  unknown: 'neutral',
};

/**
 * Estado de una tarea en el semáforo, contrastando la marca de hecha con su
 * comprobación (si la tiene).
 */
export function criterionState(
  task: ControlTask,
  check: CheckResult | undefined,
  today: IsoDate,
): CriterionState {
  if (task.status === 'done') {
    if (!check || check.state === 'ok') return 'done';
    return check.state === 'pending' ? 'mismatch' : 'unknown';
  }
  if (check?.state === 'ok') return 'auto_done';
  if (task.status === 'blocked') return 'blocked';
  if (isOverdue(task, today)) return 'overdue';
  if (task.status === 'in_progress') return 'in_progress';
  return 'pending';
}

function checkOf(task: ControlTask, checks: CheckMap): CheckResult | undefined {
  return task.checkKey ? checks.get(task.checkKey) : undefined;
}

// ---------------------------------------------------------------------------
// Progreso y salud
// ---------------------------------------------------------------------------

export type MilestoneProgress = {
  total: number;
  done: number;
  /** Criterios marcados como hechos que los datos contradicen. */
  mismatches: number;
  basis: 'criteria' | 'tasks';
};

/** Las tareas que cuentan para el hito: sus criterios, o todas si no tiene. */
export function milestoneScope(
  milestone: Pick<ControlMilestone, 'id'>,
  tasks: readonly ControlTask[],
): { tasks: ControlTask[]; basis: 'criteria' | 'tasks' } {
  const own = tasks.filter((t) => t.milestoneId === milestone.id);
  const criteria = own.filter((t) => t.criterion);
  return criteria.length > 0
    ? { tasks: criteria, basis: 'criteria' }
    : { tasks: own, basis: 'tasks' };
}

export function milestoneProgress(
  milestone: Pick<ControlMilestone, 'id'>,
  tasks: readonly ControlTask[],
  checks: CheckMap,
  today: IsoDate,
): MilestoneProgress {
  const scope = milestoneScope(milestone, tasks);
  const states = scope.tasks.map((t) =>
    criterionState(t, checkOf(t, checks), today),
  );
  return {
    total: states.length,
    done: states.filter((s) => s === 'done').length,
    mismatches: states.filter((s) => s === 'mismatch').length,
    basis: scope.basis,
  };
}

export type MilestoneHealth = 'done' | 'on_track' | 'at_risk' | 'off_track';

export const HEALTH_LABELS: Readonly<Record<MilestoneHealth, string>> = {
  done: 'Completado',
  on_track: 'En marcha',
  at_risk: 'En riesgo',
  off_track: 'Retrasado',
};

export const HEALTH_TONES: Readonly<
  Record<MilestoneHealth, 'success' | 'danger' | 'warning' | 'accent'>
> = {
  done: 'success',
  on_track: 'accent',
  at_risk: 'warning',
  off_track: 'danger',
};

/**
 * Salud automática: completado; retrasado si pasó la fecha; en riesgo si un
 * criterio está bloqueado o no cuadra, o si falta más trabajo que tiempo
 * (desde la creación del hito hasta su fecha); si no, en marcha.
 */
export function milestoneHealth(
  milestone: ControlMilestone,
  tasks: readonly ControlTask[],
  checks: CheckMap,
  today: IsoDate,
): MilestoneHealth {
  const progress = milestoneProgress(milestone, tasks, checks, today);
  if (progress.total > 0 && progress.done === progress.total) return 'done';
  if (milestone.targetOn !== null && today > milestone.targetOn)
    return 'off_track';
  const scope = milestoneScope(milestone, tasks).tasks;
  const troubled = scope.some((t) => {
    const state = criterionState(t, checkOf(t, checks), today);
    return state === 'blocked' || state === 'mismatch';
  });
  if (troubled) return 'at_risk';
  if (milestone.targetOn !== null && progress.total > 0) {
    const start = madridToday(new Date(milestone.createdAt));
    const span = daysBetween(start, milestone.targetOn);
    if (span > 0) {
      const timeLeft = daysBetween(today, milestone.targetOn) / span;
      const workLeft = 1 - progress.done / progress.total;
      if (workLeft > timeLeft) return 'at_risk';
    }
  }
  return 'on_track';
}

/** Días hasta la fecha objetivo (negativo si ya pasó). */
export function daysToTarget(
  targetOn: IsoDate | null,
  today: IsoDate,
): number | null {
  return targetOn === null ? null : daysBetween(today, targetOn);
}

/** Destacado primero, después por posición; los archivados al final. */
export function sortMilestones(
  milestones: readonly ControlMilestone[],
): ControlMilestone[] {
  return [...milestones].sort(
    (a, b) =>
      Number(a.archived) - Number(b.archived) ||
      Number(b.featured) - Number(a.featured) ||
      a.position - b.position ||
      a.createdAt.localeCompare(b.createdAt),
  );
}

// ---------------------------------------------------------------------------
// Burn-up y previsión
// ---------------------------------------------------------------------------

export type BurnupPoint = { day: IsoDate; scope: number; done: number };

/** Tareas existentes y hechas al final de cada día (hora de Madrid). */
export function burnup(
  tasks: readonly ControlTask[],
  from: IsoDate,
  to: IsoDate,
): BurnupPoint[] {
  const created = tasks.map((t) => madridToday(new Date(t.createdAt)));
  const completed = tasks
    .filter((t) => t.status === 'done' && t.completedAt !== null)
    .map((t) => madridToday(new Date(t.completedAt!)));
  const points: BurnupPoint[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) {
    points.push({
      day,
      scope: created.filter((d) => d <= day).length,
      done: completed.filter((d) => d <= day).length,
    });
  }
  return points;
}

/** Días hacia atrás con los que se mide el ritmo. */
export const PACE_DAYS = 14;

/**
 * Fecha prevista de fin al ritmo de los últimos 14 días (extrapolación
 * lineal). Null si no hay ritmo; hoy si ya está todo hecho.
 */
export function forecastCompletion(
  tasks: readonly ControlTask[],
  today: IsoDate,
): IsoDate | null {
  const remaining = tasks.filter(isOpenTask).length;
  if (tasks.length > 0 && remaining === 0) return today;
  const since = addDays(today, -PACE_DAYS);
  const recent = tasks.filter(
    (t) =>
      t.status === 'done' &&
      t.completedAt !== null &&
      madridToday(new Date(t.completedAt)) > since,
  ).length;
  if (recent === 0 || remaining === 0) return null;
  return addDays(today, Math.ceil((remaining * PACE_DAYS) / recent));
}

// ---------------------------------------------------------------------------
// Hoy
// ---------------------------------------------------------------------------

/** Días sin cambios a partir de los que una tarea en marcha está estancada. */
export const STALE_DAYS = 7;

/** Días sin movimiento de una tarea en curso o bloqueada; null si no lo está. */
export function staleDays(task: ControlTask, today: IsoDate): number | null {
  if (task.status !== 'in_progress' && task.status !== 'blocked') return null;
  const days = daysBetween(madridToday(new Date(task.updatedAt)), today);
  return days >= STALE_DAYS ? days : null;
}

export type FocusBuckets = {
  mismatches: ControlTask[];
  overdue: ControlTask[];
  today: ControlTask[];
  week: ControlTask[];
  stale: ControlTask[];
};

/**
 * Lo que pide atención, cada tarea en un solo grupo y del más urgente al
 * menos: criterios que no cuadran, vencidas, para hoy, próximos 7 días y
 * estancadas.
 */
export function focusBuckets(
  tasks: readonly ControlTask[],
  checks: CheckMap,
  today: IsoDate,
): FocusBuckets {
  const buckets: FocusBuckets = {
    mismatches: [],
    overdue: [],
    today: [],
    week: [],
    stale: [],
  };
  const weekEnd = addDays(today, 7);
  for (const task of tasks) {
    if (
      task.criterion &&
      criterionState(task, checkOf(task, checks), today) === 'mismatch'
    ) {
      buckets.mismatches.push(task);
      continue;
    }
    if (!isOpenTask(task)) continue;
    if (isOverdue(task, today)) buckets.overdue.push(task);
    else if (task.dueOn === today) buckets.today.push(task);
    else if (task.dueOn !== null && task.dueOn <= weekEnd)
      buckets.week.push(task);
    else if (staleDays(task, today) !== null) buckets.stale.push(task);
  }
  return buckets;
}

// ---------------------------------------------------------------------------
// Actividad (línea de tiempo como la de HubSpot, a partir de la auditoría)
// ---------------------------------------------------------------------------

export type ControlActivity = {
  id: number;
  action: string;
  entity: 'control_task' | 'control_milestone';
  entityId: string | null;
  title: string | null;
  status: string | null;
  at: string;
};

const TASK_STATUS_VERBS: Readonly<Record<string, string>> = {
  done: 'Tarea hecha',
  blocked: 'Tarea bloqueada',
  in_progress: 'Tarea en curso',
};

/** «Nueva tarea», «Tarea hecha», «Hito borrado»… */
export function activityVerb(activity: ControlActivity): string {
  switch (activity.action) {
    case 'control.task_created':
      return 'Nueva tarea';
    case 'control.task_updated':
      return (
        (activity.status && TASK_STATUS_VERBS[activity.status]) ??
        'Tarea actualizada'
      );
    case 'control.task_deleted':
      return 'Tarea borrada';
    case 'control.milestone_created':
      return 'Nuevo hito';
    case 'control.milestone_updated':
      return 'Hito actualizado';
    case 'control.milestone_deleted':
      return 'Hito borrado';
    default:
      return 'Cambio';
  }
}

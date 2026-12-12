import { describe, expect, it } from 'vitest';
import type {
  CheckKey,
  CheckResult,
  ControlMilestone,
  ControlTask,
} from '@/modules/control';
import {
  activityVerb,
  burnup,
  criterionState,
  daysToTarget,
  factChecks,
  focusBuckets,
  forecastCompletion,
  milestoneHealth,
  milestoneProgress,
  sortMilestones,
  staleDays,
} from '@/modules/control';

const TODAY = '2026-12-09';

function task(partial: Partial<ControlTask>): ControlTask {
  return {
    id: partial.title ?? 't',
    title: 'Tarea',
    area: 'project',
    status: 'pending',
    priority: 'normal',
    owner: 'me',
    dueOn: null,
    notes: null,
    completedAt: null,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-08T10:00:00Z',
    milestoneId: null,
    criterion: false,
    checkKey: null,
    ...partial,
  };
}

function milestone(partial: Partial<ControlMilestone>): ControlMilestone {
  return {
    id: 'm',
    title: 'Abrir la venta online',
    description: null,
    targetOn: '2026-12-16',
    position: 1,
    featured: false,
    archived: false,
    createdAt: '2026-12-02T10:00:00Z',
    ...partial,
  };
}

function checks(...results: CheckResult[]): Map<CheckKey, CheckResult> {
  return new Map(results.map((r) => [r.key, r]));
}

const weightsPending: CheckResult = {
  key: 'weights',
  state: 'pending',
  detail: '0 de 50 formatos con peso',
};
const weightsOk: CheckResult = { ...weightsPending, state: 'ok' };
const weightsUnknown: CheckResult = { ...weightsPending, state: 'unknown' };

describe('comprobaciones con los datos de la base', () => {
  it('formatos, peso máximo, envío y pedidos sin pagar, con su frase', () => {
    const results = factChecks({
      publishedVariants: 50,
      weightedVariants: 0,
      maxWeightG: 1000,
      peninsulaActive: true,
      peninsulaServices: 1,
      staleUnpaidOrders: 4,
    });
    expect(results).toEqual([
      { key: 'weights', state: 'pending', detail: '0 de 50 formatos con peso' },
      {
        key: 'max_weight',
        state: 'pending',
        detail: 'Peso máximo con envío: 1 kg (hacen falta 5 kg)',
      },
      {
        key: 'shipping_on',
        state: 'ok',
        detail: 'Envío a la península activo (1 servicio)',
      },
      {
        key: 'test_orders',
        state: 'pending',
        detail: '4 pedidos sin pagar de más de 24 h',
      },
    ]);
  });

  it('todo en orden', () => {
    const results = factChecks({
      publishedVariants: 50,
      weightedVariants: 50,
      maxWeightG: 5000,
      peninsulaActive: true,
      peninsulaServices: 2,
      staleUnpaidOrders: 0,
    });
    expect(results.map((r) => r.state)).toEqual(['ok', 'ok', 'ok', 'ok']);
    expect(results[0]?.detail).toBe('50 de 50 formatos con peso');
  });

  it('sin envío: zona apagada o sin servicios', () => {
    const [, , shipping] = factChecks({
      publishedVariants: 1,
      weightedVariants: 1,
      maxWeightG: null,
      peninsulaActive: false,
      peninsulaServices: 0,
      staleUnpaidOrders: 0,
    });
    expect(shipping).toEqual({
      key: 'shipping_on',
      state: 'pending',
      detail: 'Envío a la península apagado',
    });
  });

  it('si no se pudo leer, sin dato (nunca verde)', () => {
    const results = factChecks(null);
    expect(results.map((r) => r.state)).toEqual([
      'unknown',
      'unknown',
      'unknown',
      'unknown',
    ]);
    expect(results.every((r) => r.detail === 'No se pudo leer')).toBe(true);
  });
});

describe('estado de un criterio', () => {
  it('hecha pero los datos dicen otra cosa: no cuadra', () => {
    expect(
      criterionState(
        task({ status: 'done', checkKey: 'weights' }),
        weightsPending,
        TODAY,
      ),
    ).toBe('mismatch');
  });
  it('abierta con la comprobación cumplida: hecho solo', () => {
    expect(
      criterionState(task({ checkKey: 'weights' }), weightsOk, TODAY),
    ).toBe('auto_done');
  });
  it('hecha y confirmada, o hecha sin comprobación: hecho', () => {
    expect(criterionState(task({ status: 'done' }), weightsOk, TODAY)).toBe(
      'done',
    );
    expect(criterionState(task({ status: 'done' }), undefined, TODAY)).toBe(
      'done',
    );
  });
  it('hecha sin poder leer los datos: sin dato', () => {
    expect(
      criterionState(task({ status: 'done' }), weightsUnknown, TODAY),
    ).toBe('unknown');
  });
  it('bloqueada, vencida, en curso y pendiente', () => {
    expect(criterionState(task({ status: 'blocked' }), undefined, TODAY)).toBe(
      'blocked',
    );
    expect(
      criterionState(task({ dueOn: '2026-12-01' }), undefined, TODAY),
    ).toBe('overdue');
    expect(
      criterionState(task({ status: 'in_progress' }), undefined, TODAY),
    ).toBe('in_progress');
    expect(criterionState(task({}), weightsPending, TODAY)).toBe('pending');
  });
});

describe('progreso de un hito', () => {
  const m = milestone({});
  it('con criterios, cuenta solo los criterios', () => {
    const tasks = [
      task({ title: 'a', milestoneId: 'm', criterion: true, status: 'done' }),
      task({
        title: 'b',
        milestoneId: 'm',
        criterion: true,
        status: 'done',
        checkKey: 'weights',
      }),
      task({ title: 'c', milestoneId: 'm', criterion: true }),
      task({ title: 'd', milestoneId: 'm', status: 'done' }),
      task({ title: 'e', milestoneId: 'm', status: 'done' }),
      task({ title: 'f', milestoneId: 'otro', criterion: true }),
    ];
    expect(milestoneProgress(m, tasks, checks(weightsPending), TODAY)).toEqual({
      total: 3,
      done: 1,
      mismatches: 1,
      basis: 'criteria',
    });
  });
  it('sin criterios, cuenta todas sus tareas', () => {
    const tasks = [
      task({ title: 'a', milestoneId: 'm', status: 'done' }),
      task({ title: 'b', milestoneId: 'm', status: 'done' }),
      task({ title: 'c', milestoneId: 'm' }),
      task({ title: 'd', milestoneId: 'm', status: 'blocked' }),
    ];
    expect(milestoneProgress(m, tasks, checks(), TODAY)).toEqual({
      total: 4,
      done: 2,
      mismatches: 0,
      basis: 'tasks',
    });
  });
  it('sin tareas, a cero', () => {
    expect(milestoneProgress(m, [], checks(), TODAY)).toEqual({
      total: 0,
      done: 0,
      mismatches: 0,
      basis: 'tasks',
    });
  });
});

describe('salud de un hito', () => {
  const m = milestone({ createdAt: '2026-12-02T10:00:00Z' });
  const open = (title: string, extra: Partial<ControlTask> = {}) =>
    task({ title, milestoneId: 'm', criterion: true, ...extra });

  it('completo: hecho', () => {
    const tasks = [open('a', { status: 'done' })];
    expect(milestoneHealth(m, tasks, checks(), TODAY)).toBe('done');
  });
  it('pasada la fecha sin completar: retrasado', () => {
    expect(
      milestoneHealth(
        milestone({ targetOn: '2026-11-30' }),
        [open('a')],
        checks(),
        TODAY,
      ),
    ).toBe('off_track');
  });
  it('un criterio bloqueado o que no cuadra: en riesgo', () => {
    expect(
      milestoneHealth(m, [open('a', { status: 'blocked' })], checks(), TODAY),
    ).toBe('at_risk');
    expect(
      milestoneHealth(
        m,
        [open('a', { status: 'done', checkKey: 'weights' })],
        checks(weightsPending),
        TODAY,
      ),
    ).toBe('at_risk');
  });
  it('falta más trabajo que tiempo: en riesgo', () => {
    // Del 02/12 al 16/12 son 14 días; el 09/12 queda la mitad del tiempo.
    const tasks = [
      open('a', { status: 'done' }),
      open('b'),
      open('c'),
      open('d'),
    ];
    expect(milestoneHealth(m, tasks, checks(), TODAY)).toBe('at_risk');
  });
  it('al ritmo: en marcha', () => {
    const tasks = [open('a', { status: 'done' }), open('b')];
    expect(milestoneHealth(m, tasks, checks(), TODAY)).toBe('on_track');
  });
  it('sin fecha y sin bloqueos: en marcha', () => {
    expect(
      milestoneHealth(
        milestone({ targetOn: null }),
        [open('a'), open('b')],
        checks(),
        TODAY,
      ),
    ).toBe('on_track');
  });
});

describe('fechas y orden de los hitos', () => {
  it('días hasta la fecha objetivo', () => {
    expect(daysToTarget('2026-12-16', TODAY)).toBe(7);
    expect(daysToTarget('2026-11-30', TODAY)).toBe(-9);
    expect(daysToTarget(null, TODAY)).toBeNull();
  });
  it('destacado primero, luego posición, archivados al final', () => {
    const list = sortMilestones([
      milestone({ id: 'arch', position: 0, archived: true }),
      milestone({ id: 'b', position: 2 }),
      milestone({ id: 'a', position: 1 }),
      milestone({ id: 'feat', position: 3, featured: true }),
    ]);
    expect(list.map((m) => m.id)).toEqual(['feat', 'a', 'b', 'arch']);
  });
});

describe('burn-up y previsión', () => {
  const tasks = [
    task({ title: 'a', createdAt: '2026-12-01T09:00:00Z' }),
    task({
      title: 'b',
      createdAt: '2026-12-01T09:00:00Z',
      status: 'done',
      completedAt: '2026-12-03T18:00:00Z',
    }),
    task({
      title: 'c',
      createdAt: '2026-12-04T09:00:00Z',
      status: 'done',
      completedAt: '2026-12-05T18:00:00Z',
    }),
  ];
  it('alcance y hechas por día, en hora de Madrid', () => {
    expect(burnup(tasks, '2026-12-02', '2026-12-05')).toEqual([
      { day: '2026-12-02', scope: 2, done: 0 },
      { day: '2026-12-03', scope: 2, done: 1 },
      { day: '2026-12-04', scope: 3, done: 1 },
      { day: '2026-12-05', scope: 3, done: 2 },
    ]);
  });
  it('previsión al ritmo de los últimos 14 días', () => {
    // 2 hechas en 14 días: 1 cada 7 días; falta 1 → 7 días después de hoy.
    expect(forecastCompletion(tasks, TODAY)).toBe('2026-12-16');
  });
  it('sin ritmo no hay previsión; terminado, hoy', () => {
    expect(forecastCompletion([task({})], TODAY)).toBeNull();
    expect(
      forecastCompletion(
        [task({ status: 'done', completedAt: '2026-12-03T18:00:00Z' })],
        TODAY,
      ),
    ).toBe(TODAY);
  });
});

describe('Hoy: en qué fijarse', () => {
  it('estancada: en curso o bloqueada sin cambios en 7 días', () => {
    expect(
      staleDays(
        task({ status: 'in_progress', updatedAt: '2026-12-01T10:00:00Z' }),
        TODAY,
      ),
    ).toBe(8);
    expect(
      staleDays(
        task({ status: 'in_progress', updatedAt: '2026-12-05T10:00:00Z' }),
        TODAY,
      ),
    ).toBeNull();
    expect(
      staleDays(task({ updatedAt: '2026-11-01T10:00:00Z' }), TODAY),
    ).toBeNull();
  });

  it('cada tarea en un solo grupo, del más urgente al menos', () => {
    const tasks = [
      task({ title: 'vencida', dueOn: '2026-12-01' }),
      task({ title: 'hoy', dueOn: TODAY }),
      task({ title: 'semana', dueOn: '2026-12-14' }),
      task({ title: 'lejos', dueOn: '2027-01-30' }),
      task({
        title: 'estancada',
        status: 'blocked',
        updatedAt: '2026-11-20T10:00:00Z',
      }),
      task({
        title: 'no cuadra',
        status: 'done',
        milestoneId: 'm',
        criterion: true,
        checkKey: 'weights',
      }),
      task({
        title: 'vencida y estancada',
        status: 'in_progress',
        dueOn: '2026-12-02',
        updatedAt: '2026-11-20T10:00:00Z',
      }),
      task({ title: 'hecha', status: 'done', dueOn: '2026-12-01' }),
    ];
    const buckets = focusBuckets(tasks, checks(weightsPending), TODAY);
    const titles = (list: readonly ControlTask[]) => list.map((t) => t.title);
    expect(titles(buckets.mismatches)).toEqual(['no cuadra']);
    expect(titles(buckets.overdue)).toEqual(['vencida', 'vencida y estancada']);
    expect(titles(buckets.today)).toEqual(['hoy']);
    expect(titles(buckets.week)).toEqual(['semana']);
    expect(titles(buckets.stale)).toEqual(['estancada']);
  });
});

describe('actividad del control', () => {
  const base = {
    id: 1,
    entity: 'control_task' as const,
    entityId: 'x',
    title: 'Pesar los formatos',
    status: null,
    at: '2026-12-09T10:00:00Z',
  };
  it('describe cada cambio con un verbo', () => {
    expect(activityVerb({ ...base, action: 'control.task_created' })).toBe(
      'Nueva tarea',
    );
    expect(
      activityVerb({ ...base, action: 'control.task_updated', status: 'done' }),
    ).toBe('Tarea hecha');
    expect(
      activityVerb({
        ...base,
        action: 'control.task_updated',
        status: 'blocked',
      }),
    ).toBe('Tarea bloqueada');
    expect(
      activityVerb({
        ...base,
        action: 'control.task_updated',
        status: 'pending',
      }),
    ).toBe('Tarea actualizada');
    expect(activityVerb({ ...base, action: 'control.task_deleted' })).toBe(
      'Tarea borrada',
    );
    expect(
      activityVerb({
        ...base,
        entity: 'control_milestone',
        action: 'control.milestone_created',
      }),
    ).toBe('Nuevo hito');
    expect(
      activityVerb({
        ...base,
        entity: 'control_milestone',
        action: 'control.milestone_deleted',
      }),
    ).toBe('Hito borrado');
  });
});

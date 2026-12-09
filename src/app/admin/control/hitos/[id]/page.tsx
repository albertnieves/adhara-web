import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ControlTask } from '@/modules/control';
import {
  TASK_STATUS_LABELS,
  addDays,
  burnup,
  forecastCompletion,
  isOpenTask,
  madridToday,
  milestoneHealth,
  milestoneProgress,
  milestoneScope,
  sortTasks,
} from '@/modules/control';
import {
  listActivity,
  loadProject,
  requireControl,
} from '@/modules/control/server';
import {
  ActivityList,
  BurnupChart,
  ConsoleHeader,
  ConsoleNotice,
  CriterionRow,
  HealthBadge,
  MilestoneRail,
  ProgressBar,
  QuickAddTask,
  TaskDoneToggle,
  criterionView,
  targetText,
} from '@/modules/control/ui';
import { buttonClass } from '@/components/ui';

export const metadata: Metadata = { title: 'Hito' };

/** Días como máximo que dibuja el burn-up. */
const BURNUP_DAYS = 60;

export default async function MilestonePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { supabase } = await requireControl();
  const { id } = await params;
  const [{ tasks, milestones, checks }, activity] = await Promise.all([
    loadProject(supabase),
    listActivity(supabase, 200),
  ]);
  const milestone = milestones.find((m) => m.id === id);
  if (!milestone) notFound();

  const now = new Date();
  const today = madridToday(now);
  const own = sortTasks(tasks.filter((t) => t.milestoneId === milestone.id));
  const scope = milestoneScope(milestone, tasks);
  const progress = milestoneProgress(milestone, tasks, checks, today);
  const health = milestoneHealth(milestone, tasks, checks, today);
  const criteria = own.filter((t) => t.criterion);
  const others = own.filter((t) => !t.criterion);
  const views = new Map(
    criteria.map((t) => [t.id, criterionView(t, checks, today)]),
  );
  const unit = progress.basis === 'criteria' ? 'criterios' : 'tareas';
  const when = targetText(milestone.targetOn, today);

  const firstDay = [milestone.createdAt, ...scope.tasks.map((t) => t.createdAt)]
    .map((at) => madridToday(new Date(at)))
    .sort()[0]!;
  const from =
    firstDay < addDays(today, -BURNUP_DAYS + 1)
      ? addDays(today, -BURNUP_DAYS + 1)
      : firstDay;
  const points = burnup(scope.tasks, from, today);
  const forecast = forecastCompletion(scope.tasks, today);

  const ids = new Set([milestone.id, ...own.map((t) => t.id)]);
  const history = activity
    .filter((a) => a.entityId !== null && ids.has(a.entityId))
    .slice(0, 15);

  return (
    <main>
      <ConsoleHeader
        section="Hitos"
        title={milestone.title}
        description={milestone.description ?? undefined}
      >
        <Link
          href={`/admin/control/hitos/${milestone.id}/editar`}
          className={buttonClass('outline', 'md')}
        >
          Editar el hito
        </Link>
        <Link
          href="/admin/control/hitos"
          className={buttonClass('subtle', 'md')}
        >
          Todos los hitos
        </Link>
      </ConsoleHeader>

      <section
        aria-label="Progreso"
        className="border-border bg-surface-raised mb-8 border px-5 py-5"
      >
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="font-mono text-3xl font-semibold tabular-nums">
              {progress.done}
              <span className="text-fg-muted text-xl">
                {' '}
                de {progress.total}
              </span>
            </span>
            <span className="text-fg-muted text-sm">{unit} cumplidos</span>
          </p>
          <p className="flex flex-wrap items-center gap-3 text-sm">
            <HealthBadge health={health} />
            {when && <span className="text-fg-muted">{when}</span>}
          </p>
        </div>
        {criteria.length > 0 ? (
          <MilestoneRail
            items={criteria.map((t) => ({
              id: t.id,
              title: t.title,
              state: views.get(t.id)!.state,
            }))}
          />
        ) : (
          <ProgressBar
            size="lg"
            done={progress.done}
            total={progress.total}
            label={`Progreso de «${milestone.title}»`}
          />
        )}
      </section>

      {progress.mismatches > 0 && (
        <div className="mb-8">
          <ConsoleNotice tone="danger" title="Hay criterios que no cuadran">
            {progress.mismatches === 1
              ? 'Un criterio está marcado como hecho, pero los datos dicen otra cosa.'
              : `${progress.mismatches} criterios están marcados como hechos, pero los datos dicen otra cosa.`}{' '}
            Revisa el dato junto a cada uno.
          </ConsoleNotice>
        </div>
      )}

      <div className="grid gap-10 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0 space-y-10">
          <section aria-labelledby="criterios">
            <h2 id="criterios" className="mb-1 text-lg font-semibold">
              Criterios para cerrarlo
            </h2>
            {criteria.length === 0 ? (
              <p className="text-fg-muted text-sm">
                Aún no tiene criterios, así que el progreso cuenta todas sus
                tareas. Marca como criterio las que de verdad lo cierran.
              </p>
            ) : (
              <ul className="divide-border border-border divide-y border-y">
                {criteria.map((t) => {
                  const view = views.get(t.id)!;
                  return (
                    <CriterionRow
                      key={t.id}
                      task={t}
                      state={view.state}
                      detail={view.detail}
                      action={
                        view.state === 'auto_done' ? (
                          <TaskDoneToggle
                            id={t.id}
                            status={t.status}
                            title={t.title}
                          />
                        ) : undefined
                      }
                    />
                  );
                })}
              </ul>
            )}
          </section>

          <section aria-labelledby="tareas-hito">
            <h2 id="tareas-hito" className="mb-3 text-lg font-semibold">
              {criteria.length === 0 ? 'Tareas' : 'Otras tareas del hito'}
            </h2>
            <QuickAddTask
              label="Añadir tarea al hito"
              defaultMilestoneId={milestone.id}
            />
            {others.length > 0 && (
              <ul className="divide-border border-border mt-4 divide-y border-y">
                {others.map((t) => (
                  <TaskLine key={t.id} task={t} />
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="min-w-0 space-y-10">
          <section aria-labelledby="ritmo">
            <h2 id="ritmo" className="mb-3 text-lg font-semibold">
              Ritmo
            </h2>
            {points.length < 2 ? (
              <p className="text-fg-muted text-sm">
                El gráfico sale cuando el hito lleve más de un día abierto.
              </p>
            ) : (
              <BurnupChart
                points={points}
                forecast={forecast}
                targetOn={milestone.targetOn}
              />
            )}
          </section>
          <section aria-labelledby="actividad">
            <h2 id="actividad" className="mb-3 text-lg font-semibold">
              Actividad
            </h2>
            <ActivityList items={history} now={now} />
          </section>
        </aside>
      </div>
    </main>
  );
}

function TaskLine({ task }: { task: ControlTask }) {
  const open = isOpenTask(task);
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
      <Link
        href={`/admin/control/tareas/${task.id}`}
        className={`inline-flex min-h-11 min-w-0 flex-1 items-center text-sm hover:underline ${open ? '' : 'text-fg-muted line-through'}`}
      >
        {task.title}
      </Link>
      <span className="text-fg-muted text-xs">
        {TASK_STATUS_LABELS[task.status]}
      </span>
      <TaskDoneToggle id={task.id} status={task.status} title={task.title} />
    </li>
  );
}

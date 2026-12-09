import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CHECK_LABELS, madridToday } from '@/modules/control';
import { loadProject, requireControl } from '@/modules/control/server';
import {
  ConsoleHeader,
  CriterionDot,
  DeleteControlItem,
  TaskDoneToggle,
  TaskForm,
  criterionView,
} from '@/modules/control/ui';
import { buttonClass, Card } from '@/components/ui';

export const metadata: Metadata = { title: 'Tarea' };

export default async function TaskPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { supabase } = await requireControl();
  const { id } = await params;
  const { tasks, milestones, checks } = await loadProject(supabase);
  const task = tasks.find((t) => t.id === id);
  if (!task) notFound();
  const today = madridToday();
  const milestone = milestones.find((m) => m.id === task.milestoneId);
  const view = criterionView(task, checks, today);
  // Los archivados solo salen si la tarea ya es de uno.
  const options = milestones
    .filter((m) => !m.archived || m.id === task.milestoneId)
    .map((m) => ({ id: m.id, title: m.title }));

  return (
    <main className="max-w-4xl">
      <ConsoleHeader section="Tareas" title={task.title}>
        {milestone && (
          <Link
            href={`/admin/control/hitos/${milestone.id}`}
            className={buttonClass('outline', 'md')}
          >
            Ver «{milestone.title}»
          </Link>
        )}
        <Link
          href="/admin/control/tareas"
          className={buttonClass('subtle', 'md')}
        >
          Todas las tareas
        </Link>
      </ConsoleHeader>

      {task.checkKey && (
        <section
          aria-label="Comprobación"
          className="border-border bg-surface-raised mb-6 flex flex-wrap items-center justify-between gap-4 border px-4 py-3"
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold">
              Comprobación: {CHECK_LABELS[task.checkKey]}
            </p>
            <p className="text-fg-muted mt-1 flex flex-wrap items-center gap-x-3 text-xs">
              <CriterionDot state={view.state} />
              {view.detail && <span>{view.detail}</span>}
            </p>
          </div>
          {view.state === 'auto_done' && (
            <TaskDoneToggle
              id={task.id}
              status={task.status}
              title={task.title}
            />
          )}
        </section>
      )}

      <Card as="section">
        <TaskForm task={task} milestones={options} />
      </Card>
      <section className="border-border mt-14 border-t pt-8">
        <h2 className="mb-3 text-lg font-semibold">Borrar</h2>
        <DeleteControlItem kind="task" id={task.id} name={task.title} />
      </section>
    </main>
  );
}

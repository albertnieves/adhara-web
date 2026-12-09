import type { Metadata } from 'next';
import Link from 'next/link';
import type {
  CheckMap,
  ControlMilestone,
  ControlTask,
  IsoDate,
} from '@/modules/control';
import {
  focusBuckets,
  madridToday,
  milestoneHealth,
  milestoneProgress,
} from '@/modules/control';
import { loadProject, requireControl } from '@/modules/control/server';
import {
  ConsoleHeader,
  ConsoleSection,
  HealthBadge,
  InstallApp,
  MilestoneRail,
  QuickAddTask,
  TaskRow,
  criterionView,
  targetText,
} from '@/modules/control/ui';
import { EmptyState } from '@/components/ui';

export const metadata: Metadata = { title: 'Hoy' };

const LONG_DAY = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'Europe/Madrid',
});

/**
 * Hoy (como «My Tasks» de Asana o «Today» de HubSpot): lo que pide atención
 * ahora, en una sola columna que también sirve en el móvil.
 */
export default async function TodayPage() {
  const { supabase } = await requireControl();
  const now = new Date();
  const today = madridToday(now);
  const { tasks, milestones, checks } = await loadProject(supabase);
  const buckets = focusBuckets(tasks, checks, today);
  const titles = new Map(milestones.map((m) => [m.id, m.title]));
  const open = milestones.filter((m) => !m.archived);
  const featured = open.find((m) => m.featured) ?? null;
  const total =
    buckets.mismatches.length +
    buckets.overdue.length +
    buckets.today.length +
    buckets.week.length +
    buckets.stale.length;

  const groups: {
    id: string;
    title: string;
    items: ControlTask[];
    detail?: boolean;
  }[] = [
    {
      id: 'no-cuadran',
      title: 'No cuadran con los datos',
      items: buckets.mismatches,
      detail: true,
    },
    { id: 'vencidas', title: 'Vencidas', items: buckets.overdue },
    { id: 'para-hoy', title: 'Para hoy', items: buckets.today },
    { id: 'semana', title: 'Próximos 7 días', items: buckets.week },
    { id: 'estancadas', title: 'Sin movimiento', items: buckets.stale },
  ];

  const day = LONG_DAY.format(now);

  return (
    <main className="max-w-3xl">
      <ConsoleHeader
        section="Proyecto"
        title="Hoy"
        description={`${day.charAt(0).toUpperCase()}${day.slice(1)}. ${
          total === 0
            ? 'Nada urgente.'
            : total === 1
              ? 'Una cosa pide atención.'
              : `${total} cosas piden atención.`
        }`}
      />

      <InstallApp />
      <QuickAddTask
        milestones={open.map((m) => ({ id: m.id, title: m.title }))}
        defaultMilestoneId={featured?.id ?? ''}
      />

      {featured && (
        <FeaturedLine
          milestone={featured}
          tasks={tasks}
          checks={checks}
          today={today}
        />
      )}

      {total === 0 ? (
        <div className="mt-10">
          <EmptyState
            title="Nada urgente hoy"
            description="Ni vencidas, ni para esta semana, ni criterios que no cuadren. Las tareas sin fecha siguen en Tareas."
          />
        </div>
      ) : (
        groups
          .filter((g) => g.items.length > 0)
          .map((g) => (
            <ConsoleSection
              key={g.id}
              id={g.id}
              title={`${g.title} (${g.items.length})`}
            >
              <ul className="divide-border border-border divide-y border-y">
                {g.items.map((t) => (
                  <TaskRow
                    key={t.id}
                    task={t}
                    today={today}
                    milestoneTitle={
                      t.milestoneId ? titles.get(t.milestoneId) : undefined
                    }
                    detail={
                      g.detail
                        ? criterionView(t, checks, today).detail
                        : undefined
                    }
                  />
                ))}
              </ul>
            </ConsoleSection>
          ))
      )}
    </main>
  );
}

function FeaturedLine({
  milestone,
  tasks,
  checks,
  today,
}: {
  milestone: ControlMilestone;
  tasks: ControlTask[];
  checks: CheckMap;
  today: IsoDate;
}) {
  const progress = milestoneProgress(milestone, tasks, checks, today);
  const criteria = tasks.filter(
    (t) => t.milestoneId === milestone.id && t.criterion,
  );
  const when = targetText(milestone.targetOn, today);
  return (
    <Link
      href={`/admin/control/hitos/${milestone.id}`}
      className="border-border hover:border-border-strong mt-6 block border px-4 py-3 transition-colors duration-(--duration-fast)"
    >
      <span className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
        <span className="font-semibold">Camino a {milestone.title}</span>
        <span className="text-fg-muted flex items-center gap-2 text-xs">
          <span className="font-mono tabular-nums">
            {progress.done} de {progress.total}
          </span>
          {when && <span>· {when}</span>}
          <HealthBadge
            health={milestoneHealth(milestone, tasks, checks, today)}
          />
        </span>
      </span>
      <MilestoneRail
        items={criteria.map((t) => ({
          id: t.id,
          title: t.title,
          state: criterionView(t, checks, today).state,
        }))}
      />
    </Link>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import type { ControlTask } from '@/modules/control';
import {
  AREA_LABELS,
  CONTROL_AREAS,
  countTasks,
  criterionState,
  isOneOf,
  isOpenTask,
  madridToday,
  sortTasks,
} from '@/modules/control';
import { loadProject, requireControl } from '@/modules/control/server';
import {
  ConsoleHeader,
  ConsoleSection,
  FilterLinks,
  QuickAddTask,
  TaskRow,
} from '@/modules/control/ui';
import { buttonClass, EmptyState } from '@/components/ui';

export const metadata: Metadata = { title: 'Tareas' };

const VIEWS = {
  abiertas: 'Abiertas',
  hechas: 'Hechas',
  todas: 'Todas',
} as const;
type View = keyof typeof VIEWS;

/** «ninguno» = sin hito; un id = ese hito; null = todos, agrupados. */
type MilestoneFilter = string | null;

function filterHref(view: View, area: string | null, hito: MilestoneFilter) {
  const params = new URLSearchParams();
  if (view !== 'abiertas') params.set('ver', view);
  if (area) params.set('area', area);
  if (hito) params.set('hito', hito);
  const query = params.toString();
  return `/admin/control/tareas${query ? `?${query}` : ''}`;
}

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ ver?: string; area?: string; hito?: string }>;
}) {
  const { supabase } = await requireControl();
  const query = await searchParams;
  const view: View =
    query.ver === 'hechas' || query.ver === 'todas' ? query.ver : 'abiertas';
  const area = isOneOf(CONTROL_AREAS, query.area) ? query.area : null;
  const today = madridToday();
  const { tasks, milestones, checks } = await loadProject(supabase);
  const open = milestones.filter((m) => !m.archived);
  const hito: MilestoneFilter =
    query.hito === 'ninguno' || milestones.some((m) => m.id === query.hito)
      ? query.hito!
      : null;
  const titles = new Map(milestones.map((m) => [m.id, m.title]));
  const counts = countTasks(tasks, today);
  const shown = sortTasks(tasks).filter(
    (t) =>
      (!area || t.area === area) &&
      (hito === null ||
        (hito === 'ninguno'
          ? t.milestoneId === null
          : t.milestoneId === hito)) &&
      (view === 'todas' || (view === 'abiertas') === isOpenTask(t)),
  );
  const mismatchDetail = (t: ControlTask) => {
    if (!t.criterion || !t.checkKey) return undefined;
    const check = checks.get(t.checkKey);
    return criterionState(t, check, today) === 'mismatch'
      ? check?.detail
      : undefined;
  };

  // Sin filtro de hito, agrupadas por hito (en su orden) y al final sin hito.
  const groups =
    hito === null
      ? [
          ...milestones.map((m) => ({
            id: `hito-${m.id}`,
            title: m.title,
            href: `/admin/control/hitos/${m.id}`,
            items: shown.filter((t) => t.milestoneId === m.id),
          })),
          {
            id: 'sin-hito',
            title: 'Sin hito',
            href: undefined,
            items: shown.filter((t) => t.milestoneId === null),
          },
        ].filter((g) => g.items.length > 0)
      : [];

  return (
    <main>
      <ConsoleHeader
        section="Proyecto"
        title="Tareas"
        description={`${counts.open} abiertas · ${counts.overdue} vencidas · ${counts.blocked} bloqueadas · ${counts.waitingOnClient} esperan al cliente`}
      >
        <Link
          href={`/admin/control/tareas/nueva${area ? `?area=${area}` : hito && hito !== 'ninguno' ? `?hito=${hito}` : ''}`}
          className={buttonClass('primary', 'md')}
        >
          Nueva tarea
        </Link>
      </ConsoleHeader>

      <QuickAddTask
        milestones={open.map((m) => ({ id: m.id, title: m.title }))}
        defaultMilestoneId={hito && hito !== 'ninguno' ? hito : ''}
      />

      <div className="mt-6 mb-8 flex flex-col gap-3">
        <FilterLinks
          label="Estado"
          options={(Object.keys(VIEWS) as View[]).map((v) => ({
            href: filterHref(v, area, hito),
            label: VIEWS[v],
            active: v === view,
          }))}
        />
        <FilterLinks
          label="Hito"
          options={[
            {
              href: filterHref(view, area, null),
              label: 'Todos los hitos',
              active: hito === null,
            },
            ...open.map((m) => ({
              href: filterHref(view, area, m.id),
              label: m.title,
              active: hito === m.id,
            })),
            {
              href: filterHref(view, area, 'ninguno'),
              label: 'Sin hito',
              active: hito === 'ninguno',
            },
          ]}
        />
        <FilterLinks
          label="Área"
          options={[
            {
              href: filterHref(view, null, hito),
              label: 'Todas las áreas',
              active: area === null,
            },
            ...CONTROL_AREAS.map((a) => ({
              href: filterHref(view, a, hito),
              label: AREA_LABELS[a],
              active: a === area,
            })),
          ]}
        />
      </div>

      {shown.length === 0 ? (
        <EmptyState
          title={view === 'hechas' ? 'Ninguna tarea hecha' : 'Nada pendiente'}
          description={
            tasks.length === 0
              ? 'Apunta lo que falta por hacer en el proyecto o en el negocio, quién tiene que moverlo y para cuándo.'
              : undefined
          }
        />
      ) : hito === null ? (
        groups.map((g, i) => (
          <ConsoleSection
            key={g.id}
            id={g.id}
            title={g.title}
            className={i === 0 ? '' : 'mt-10'}
            action={
              g.href ? (
                <Link
                  href={g.href}
                  className="text-fg-muted text-xs hover:underline"
                >
                  Ver el hito
                </Link>
              ) : undefined
            }
          >
            <ul className="divide-border border-border divide-y border-y">
              {g.items.map((t) => (
                <TaskRow
                  key={t.id}
                  task={t}
                  today={today}
                  detail={mismatchDetail(t)}
                />
              ))}
            </ul>
          </ConsoleSection>
        ))
      ) : (
        <ul className="divide-border border-border divide-y border-y">
          {shown.map((t) => (
            <TaskRow
              key={t.id}
              task={t}
              today={today}
              milestoneTitle={
                t.milestoneId ? titles.get(t.milestoneId) : undefined
              }
              detail={mismatchDetail(t)}
            />
          ))}
        </ul>
      )}
    </main>
  );
}

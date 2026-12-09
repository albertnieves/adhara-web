import type { Metadata } from 'next';
import Link from 'next/link';
import {
  isOpenTask,
  madridToday,
  milestoneHealth,
  milestoneProgress,
} from '@/modules/control';
import { loadProject, requireControl } from '@/modules/control/server';
import {
  ConsoleHeader,
  FilterLinks,
  MilestoneCard,
} from '@/modules/control/ui';
import { buttonClass, EmptyState } from '@/components/ui';

export const metadata: Metadata = { title: 'Hitos' };

export default async function MilestonesPage({
  searchParams,
}: {
  searchParams: Promise<{ ver?: string }>;
}) {
  const { supabase } = await requireControl();
  const archived = (await searchParams).ver === 'archivados';
  const today = madridToday();
  const { tasks, milestones, checks } = await loadProject(supabase);
  const shown = milestones.filter((m) => m.archived === archived);
  const loose = tasks.filter((t) => t.milestoneId === null && isOpenTask(t));

  return (
    <main>
      <ConsoleHeader
        section="Proyecto"
        title="Hitos"
        description="Las etapas del proyecto con fecha. Cada una se cierra cuando se cumplen sus criterios, y los que tienen comprobación se contrastan con los datos reales."
      >
        <Link
          href="/admin/control/hitos/nuevo"
          className={buttonClass('primary', 'md')}
        >
          Nuevo hito
        </Link>
      </ConsoleHeader>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <FilterLinks
          label="Vista"
          options={[
            {
              href: '/admin/control/hitos',
              label: 'Abiertos',
              active: !archived,
            },
            {
              href: '/admin/control/hitos?ver=archivados',
              label: 'Archivados',
              active: archived,
            },
          ]}
        />
        {loose.length > 0 && (
          <Link
            href="/admin/control/tareas?hito=ninguno"
            className="text-fg-muted text-sm hover:underline"
          >
            {loose.length === 1
              ? '1 tarea abierta sin hito'
              : `${loose.length} tareas abiertas sin hito`}
          </Link>
        )}
      </div>

      {shown.length === 0 ? (
        <EmptyState
          title={archived ? 'Ningún hito archivado' : 'Ningún hito abierto'}
          description={
            archived
              ? undefined
              : 'Crea una etapa con fecha, por ejemplo «Abrir la venta online», y marca qué tareas la cierran.'
          }
        />
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {shown.map((m) => (
            <li key={m.id}>
              <MilestoneCard
                milestone={m}
                progress={milestoneProgress(m, tasks, checks, today)}
                health={milestoneHealth(m, tasks, checks, today)}
                today={today}
                href={`/admin/control/hitos/${m.id}`}
              />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

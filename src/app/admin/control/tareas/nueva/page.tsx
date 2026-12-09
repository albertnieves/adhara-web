import type { Metadata } from 'next';
import Link from 'next/link';
import { CONTROL_AREAS, isOneOf } from '@/modules/control';
import { listMilestones, requireControl } from '@/modules/control/server';
import { ConsoleHeader, TaskForm } from '@/modules/control/ui';
import { buttonClass, Card } from '@/components/ui';

export const metadata: Metadata = { title: 'Nueva tarea' };

export default async function NewTaskPage({
  searchParams,
}: {
  searchParams: Promise<{ area?: string; hito?: string }>;
}) {
  const { supabase } = await requireControl();
  const { area, hito } = await searchParams;
  const milestones = (await listMilestones(supabase)).filter(
    (m) => !m.archived,
  );
  return (
    <main className="max-w-4xl">
      <ConsoleHeader section="Tareas" title="Nueva tarea">
        <Link
          href="/admin/control/tareas"
          className={buttonClass('outline', 'md')}
        >
          Todas las tareas
        </Link>
      </ConsoleHeader>
      <Card as="section">
        <TaskForm
          defaultArea={isOneOf(CONTROL_AREAS, area) ? area : 'project'}
          milestones={milestones.map((m) => ({ id: m.id, title: m.title }))}
          defaultMilestoneId={
            milestones.some((m) => m.id === hito) ? hito : undefined
          }
        />
      </Card>
    </main>
  );
}

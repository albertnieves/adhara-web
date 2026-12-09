import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { listMilestones, requireControl } from '@/modules/control/server';
import {
  ConsoleHeader,
  DeleteControlItem,
  MilestoneForm,
} from '@/modules/control/ui';
import { buttonClass, Card } from '@/components/ui';

export const metadata: Metadata = { title: 'Editar hito' };

export default async function EditMilestonePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { supabase } = await requireControl();
  const { id } = await params;
  const milestone = (await listMilestones(supabase)).find((m) => m.id === id);
  if (!milestone) notFound();
  return (
    <main className="max-w-4xl">
      <ConsoleHeader section="Hitos" title={`Editar «${milestone.title}»`}>
        <Link
          href={`/admin/control/hitos/${milestone.id}`}
          className={buttonClass('outline', 'md')}
        >
          Volver al hito
        </Link>
      </ConsoleHeader>
      <Card as="section">
        <MilestoneForm milestone={milestone} />
      </Card>
      <section className="border-border mt-14 border-t pt-8">
        <h2 className="mb-1 text-lg font-semibold">Borrar</h2>
        <p className="text-fg-muted mb-3 text-sm">
          Sus tareas se conservan: quedan sin hito y dejan de ser criterio.
        </p>
        <DeleteControlItem
          kind="milestone"
          id={milestone.id}
          name={milestone.title}
        />
      </section>
    </main>
  );
}

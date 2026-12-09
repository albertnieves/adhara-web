import type { Metadata } from 'next';
import Link from 'next/link';
import { listMilestones, requireControl } from '@/modules/control/server';
import { ConsoleHeader, MilestoneForm } from '@/modules/control/ui';
import { buttonClass, Card } from '@/components/ui';

export const metadata: Metadata = { title: 'Nuevo hito' };

export default async function NewMilestonePage() {
  const { supabase } = await requireControl();
  const milestones = await listMilestones(supabase);
  const nextPosition =
    milestones.reduce((max, m) => Math.max(max, m.position), -10) + 10;
  return (
    <main className="max-w-4xl">
      <ConsoleHeader section="Hitos" title="Nuevo hito">
        <Link
          href="/admin/control/hitos"
          className={buttonClass('outline', 'md')}
        >
          Todos los hitos
        </Link>
      </ConsoleHeader>
      <Card as="section">
        <MilestoneForm nextPosition={Math.min(nextPosition, 10_000)} />
      </Card>
    </main>
  );
}

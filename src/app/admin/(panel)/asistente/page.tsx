import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/modules/admin';
import {
  DAILY_TASK_KEYS,
  DAILY_TASK_PERMISSIONS,
  EXAMPLES,
  isReportDay,
  previousDay,
} from '@/modules/assistant';
import {
  canStoreReports,
  collectDailyReport,
  getStoredReport,
  listHistory,
  listReportDays,
} from '@/modules/assistant/server';
import { AssistantPanel } from '@/modules/assistant/ui/AssistantPanel';
import {
  DailyReportView,
  reportDayLabel,
} from '@/modules/assistant/ui/DailyReportView';
import { GenerateReportButton } from '@/modules/assistant/ui/GenerateReportButton';
import { isAllowed } from '@/modules/auth';
import { requirePermission } from '@/modules/auth/server';
import { madridDay } from '@/modules/reports';
import { buttonClass } from '@/components/ui';

export const metadata: Metadata = { title: 'Ayudante' };

const STATUS_LABELS: Record<string, string> = {
  answered: 'Respondida',
  previewed: 'Vista previa',
  executed: 'Hecha',
  failed: 'Con error',
  not_understood: 'No entendida',
};

const TIME = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Europe/Madrid',
});

export default async function AssistantPage({
  searchParams,
}: {
  searchParams: Promise<{ dia?: string }>;
}) {
  const staff = await requirePermission('agent.use');
  const can = (permission: Parameters<typeof isAllowed>[1]) =>
    isAllowed({ role: staff.role, aal: 'aal2' }, permission);
  const visibleTasks = new Set(
    DAILY_TASK_KEYS.filter((key) => can(DAILY_TASK_PERMISSIONS[key])),
  );
  const { dia } = await searchParams;
  const today = madridDay(new Date());
  const day = isReportDay(dia) && dia <= today ? dia : today;
  const [stored, days, history] = await Promise.all([
    getStoredReport(staff.supabase, day),
    listReportDays(staff.supabase),
    listHistory(staff, 20),
  ]);
  const examples = EXAMPLES.filter((e) => can(e.permission)).map((e) => e.text);
  const live = stored ? null : await collectDailyReport(staff.supabase, day);
  const report = stored?.report ?? live?.report ?? null;
  const shortcuts = [
    { day: today, label: 'Hoy' },
    { day: previousDay(today), label: 'Ayer' },
    ...days
      .filter((d) => d.day < previousDay(today))
      .slice(0, 7)
      .map((d) => ({ day: d.day, label: reportDayLabel(d.day) })),
  ];

  return (
    <main>
      <PageHeader eyebrow="Ayudante" title="Informe del día">
        <a
          href="#ayudante"
          className={buttonClass('outline', 'md', 'xl:hidden')}
        >
          Ayudante ↓
        </a>
      </PageHeader>

      <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="min-w-0">
          <nav aria-label="Días" className="mb-6 flex flex-wrap gap-2">
            {shortcuts.map((s) => (
              <Link
                key={s.day}
                href={
                  s.day === today
                    ? '/admin/asistente'
                    : `/admin/asistente?dia=${s.day}`
                }
                aria-current={s.day === day ? 'page' : undefined}
                className={buttonClass(s.day === day ? 'primary' : 'outline')}
              >
                {s.label}
              </Link>
            ))}
          </nav>

          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <p className="text-fg-muted text-sm first-letter:uppercase">
              {reportDayLabel(day)}
              {day === today && ' · hasta ahora'}
              <span className="block text-xs">
                {stored
                  ? `Guardado el ${TIME.format(new Date(stored.generatedAt))}${stored.generatedBy ? '' : ' por la tarea programada'}.`
                  : 'Calculado en directo; sin guardar.'}
              </span>
            </p>
            {canStoreReports() && can('reports.view') && (
              <GenerateReportButton
                day={day}
                label={stored ? 'Actualizar informe' : 'Guardar informe'}
              />
            )}
          </div>

          {report ? (
            <DailyReportView
              report={report}
              summary={stored?.summary ?? null}
              visibleTasks={visibleTasks}
            />
          ) : (
            <p className="text-fg-muted">No hay ninguna ubicación activa.</p>
          )}
        </div>

        <aside
          aria-labelledby="ayudante"
          className="xl:sticky xl:top-8 xl:self-start"
        >
          <h2
            id="ayudante"
            className="mb-4 scroll-mt-22 text-2xl font-light lg:scroll-mt-6"
          >
            Pide algo al ayudante
          </h2>
          <AssistantPanel examples={examples} />
          <p className="text-fg-muted mt-3 text-xs">
            Desde cualquier pantalla: «Pedir ayuda», arriba a la derecha, o
            Ctrl+K (⌘+K en Mac).{' '}
            <a
              href="/admin/manual"
              target="_blank"
              className="link-underline text-fg"
            >
              Manual del panel (PDF) ↗
            </a>
          </p>
          {history.length > 0 && (
            <details className="mt-6 text-sm">
              <summary className="min-h-11 cursor-pointer py-2">
                Tus últimas órdenes
              </summary>
              <ul className="mt-2 space-y-2">
                {history.map((h) => (
                  <li key={h.id} className="flex justify-between gap-3">
                    <span className="min-w-0 break-words">{h.text}</span>
                    <span className="text-fg-muted shrink-0 text-xs">
                      {STATUS_LABELS[h.status] ?? h.status} ·{' '}
                      {TIME.format(new Date(h.createdAt))}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </aside>
      </div>
    </main>
  );
}

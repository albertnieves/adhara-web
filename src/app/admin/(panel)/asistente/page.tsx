import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/modules/admin';
import {
  DAILY_TASK_KEYS,
  DAILY_TASK_PERMISSIONS,
  isReportDay,
  previousDay,
} from '@/modules/assistant';
import {
  canStoreReports,
  collectDailyReport,
  getStoredReport,
  listReportDays,
} from '@/modules/assistant/server';
import {
  DailyReportView,
  reportDayLabel,
} from '@/modules/assistant/ui/DailyReportView';
import { GenerateReportButton } from '@/modules/assistant/ui/GenerateReportButton';
import { isAllowed } from '@/modules/auth';
import { requirePermission } from '@/modules/auth/server';
import { madridDay } from '@/modules/reports';
import { buttonClass } from '@/components/ui';

export const metadata: Metadata = { title: 'Asistente' };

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
  const [stored, days] = await Promise.all([
    getStoredReport(staff.supabase, day),
    listReportDays(staff.supabase),
  ]);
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
      <PageHeader eyebrow="Ayudante" title="Informe del día" />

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
      </div>
    </main>
  );
}

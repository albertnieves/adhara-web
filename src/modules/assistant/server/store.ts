import 'server-only';
import { createJobClient } from '@/lib/supabase/privileged';
import type { DailyReport } from '../domain/daily-report';
import { summarizeDailyReport } from '../domain/daily-summary';
import { collectDailyReport } from './daily-report';

/** Guardar informes necesita la clave privilegiada del servidor. */
export function canStoreReports(): boolean {
  return Boolean(process.env.SUPABASE_SECRET_KEY);
}

export type GenerateResult =
  | {
      ok: true;
      report: DailyReport;
      summary: string;
    }
  | { ok: false; message: string };

/**
 * Genera, resume con plantilla y guarda el informe de un día. Solo se llama desde la tarea
 * programada (tras CRON_SECRET) o desde una acción que ya autorizó agent.use
 * con MFA; los datos se leen y se escriben en el servidor, nunca llegan del
 * navegador.
 */
export async function generateAndStoreDailyReport({
  day,
  generatedBy,
  now = new Date(),
}: {
  day: string;
  generatedBy: string | null;
  now?: Date;
}): Promise<GenerateResult> {
  const job = createJobClient();
  if (!job)
    return {
      ok: false,
      message:
        'Falta SUPABASE_SECRET_KEY en el servidor: el informe se ve en directo, pero no se puede guardar.',
    };
  const collected = await collectDailyReport(job, day, now);
  if (!collected)
    return { ok: false, message: 'No hay ninguna ubicación activa.' };
  const { report, locationId } = collected;

  // Resumen con plantilla: sin llamadas de pago (DECISIONS §201).
  const summary = summarizeDailyReport(report);

  const { error } = await job.from('daily_reports').upsert(
    {
      location_id: locationId,
      report_date: report.day,
      facts: report,
      summary,
      summary_model: 'plantilla',
      summary_at: new Date().toISOString(),
      generated_at: report.generatedAt,
      generated_by: generatedBy,
    },
    { onConflict: 'location_id,report_date' },
  );
  if (error) throw new Error(error.message);
  return { ok: true, report, summary };
}

'use server';

import { revalidatePath } from 'next/cache';
import type { ActionState } from '@/modules/admin';
import { fail, ok } from '@/modules/admin';
import { requirePermission } from '@/modules/auth/server';
import { madridDay } from '@/modules/reports';
import { isReportDay } from '../domain/daily-report';
import { generateAndStoreDailyReport } from './store';

/**
 * Genera, resume con plantilla y guarda el informe de un día desde el
 * panel. Requiere reports.view con MFA; los datos se calculan en el servidor.
 */
export async function generateDailyReportNow(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const staff = await requirePermission('reports.view');
  const day = formData.get('day');
  const today = madridDay(new Date());
  if (!isReportDay(day) || day > today) return fail('Elige un día válido.');

  try {
    const result = await generateAndStoreDailyReport({
      day,
      generatedBy: staff.userId,
    });
    if (!result.ok) return fail(result.message);
    revalidatePath('/admin/asistente');
    revalidatePath('/admin');
    return ok('Informe guardado.');
  } catch (error) {
    console.error('[asistente] generar informe', error);
    return fail('No se pudo generar el informe. Prueba de nuevo.');
  }
}

import type { DailyReport, ReportItem } from './daily-report';

/*
 * Resumen del informe diario con plantilla (DECISIONS §201): viñetas con lo
 * urgente primero y la actividad al final. Sale solo de los datos del
 * informe: nada inventado y sin importes.
 */

const MAX_WORDS = 140;
const LISTED = 3;

function words(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

function names(items: readonly ReportItem[], total: number): string {
  const shown = items
    .slice(0, LISTED)
    .map((i) => `${i.product} ${i.variant} (${i.brand})`);
  const rest = total - shown.length;
  return rest > 0 ? `${shown.join(', ')} y ${rest} más` : shown.join(', ');
}

export function summarizeDailyReport(report: DailyReport): string {
  const body: string[] = [];
  // Agotados y stock bajo van aparte, con nombres.
  for (const task of report.tasks)
    if (task.key !== 'out' && task.key !== 'low')
      body.push(`- ${task.label}: ${task.count} (${task.href}).`);
  const { outOfStock, low } = report.stock;
  if (outOfStock.count)
    body.push(
      `- Agotados: ${outOfStock.count} (${names(outOfStock.items, outOfStock.count)}).`,
    );
  if (low.count)
    body.push(`- Stock bajo: ${low.count} (${names(low.items, low.count)}).`);
  if (!body.length) body.push('- Sin avisos hoy.');

  const u = report.activity.units;
  const activity = report.activity.movements
    ? `- Actividad: ${u.received} recibidas, ${u.sold} vendidas, ${u.returned} devueltas y ${u.lost} perdidas.`
    : '- Sin movimientos de stock.';

  const total = (lines: string[]) => words([...lines, activity].join(' '));
  if (total(body) <= MAX_WORDS) return [...body, activity].join('\n');
  const kept = [...body];
  let more = `- Y ${body.length} avisos más en el informe.`;
  while (kept.length) {
    kept.pop();
    more = `- Y ${body.length - kept.length} avisos más en el informe.`;
    if (total([...kept, more]) <= MAX_WORDS) break;
  }
  return [...kept, more, activity].join('\n');
}

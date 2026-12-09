import 'server-only';
import type { StaffContext } from '@/modules/auth/server';
import { redsysConfig } from '@/modules/payments/server/config';
import { BACKUP_STALE_HOURS, hoursSince } from '../domain/backup';
import type { CheckKey } from '../domain/labels';
import { REPO_MIGRATIONS, migrationDiff } from '../domain/migrations';
import type { CheckResult, OpeningFacts } from '../domain/opening-checks';
import { factChecks } from '../domain/opening-checks';
import { getSystemStatus, listBackups } from './system';

/*
 * Comprobaciones de la apertura con datos reales (DECISIONS §203). Solo
 * estados y frases: el valor de una variable de entorno nunca sale de aquí.
 */

type Supabase = StaffContext['supabase'];

/**
 * Pago en real: datos del TPV completos, entorno «live» y sin el interruptor
 * de la venta en pruebas. Mide el despliegue que se está viendo, así que
 * fuera de Production no dice nada.
 */
export function paymentCheck(
  env: Record<string, string | undefined>,
): CheckResult {
  const key = 'payment_live';
  if (env.VERCEL_ENV !== 'production')
    return {
      key,
      state: 'unknown',
      detail: 'Solo se comprueba en Production',
    };
  const config = redsysConfig(env);
  if (!config) return { key, state: 'pending', detail: 'Pago sin configurar' };
  if (config.environment === 'test')
    return {
      key,
      state: 'pending',
      detail: 'Pago en pruebas (entorno test)',
    };
  if (env.WEB_CHECKOUT_TEST === '1')
    return {
      key,
      state: 'pending',
      detail: 'Quitar WEB_CHECKOUT_TEST de Production',
    };
  return { key, state: 'ok', detail: 'Pago real activo' };
}

async function loadOpeningFacts(supabase: Supabase): Promise<OpeningFacts> {
  const { data, error } = await supabase
    .rpc('admin_control_opening_facts')
    .single();
  if (error) throw new Error(error.message);
  return {
    publishedVariants: data.published_variants,
    weightedVariants: data.weighted_variants,
    maxWeightG: data.max_weight_g,
    peninsulaActive: data.peninsula_active,
    peninsulaServices: data.peninsula_services,
    staleUnpaidOrders: data.stale_unpaid_orders,
  };
}

function failed(key: CheckKey): CheckResult {
  return { key, state: 'unknown', detail: 'No se pudo leer' };
}

/** Todas las comprobaciones; una lectura que falla da «sin dato». */
export async function loadOpeningChecks(
  supabase: Supabase,
  now: Date,
  env: Record<string, string | undefined> = process.env,
): Promise<Map<CheckKey, CheckResult>> {
  const [facts, backups, status] = await Promise.allSettled([
    loadOpeningFacts(supabase),
    listBackups(supabase, 30),
    getSystemStatus(supabase),
  ]);
  for (const result of [facts, backups, status])
    if (result.status === 'rejected')
      console.error('[consola] comprobaciones', result.reason);

  const results: CheckResult[] = [
    paymentCheck(env),
    ...factChecks(facts.status === 'fulfilled' ? facts.value : null),
  ];

  if (backups.status === 'fulfilled') {
    const lastOk = backups.value.find(
      (b) => b.kind === 'scheduled' && b.status === 'ok',
    );
    const hours = lastOk ? hoursSince(lastOk.createdAt, now) : null;
    results.push(
      hours !== null && hours <= BACKUP_STALE_HOURS
        ? {
            key: 'backups',
            state: 'ok',
            detail: `Última copia diaria hace ${Math.floor(hours)} h`,
          }
        : {
            key: 'backups',
            state: 'pending',
            detail:
              hours === null
                ? 'Todavía no hay ninguna copia diaria'
                : `La última copia diaria es de hace ${Math.floor(hours)} h`,
          },
    );
  } else results.push(failed('backups'));

  if (status.status === 'fulfilled' && status.value.migrations) {
    const pending = migrationDiff(REPO_MIGRATIONS, status.value.migrations)
      .pending.length;
    results.push(
      pending === 0
        ? {
            key: 'migrations',
            state: 'ok',
            detail: 'Base al día con el código',
          }
        : {
            key: 'migrations',
            state: 'pending',
            detail: `${pending} ${pending === 1 ? 'migración' : 'migraciones'} sin aplicar`,
          },
    );
  } else results.push(failed('migrations'));

  return new Map(results.map((r) => [r.key, r]));
}

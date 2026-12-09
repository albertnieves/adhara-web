import 'server-only';

export {
  listActivity,
  listCosts,
  listDeliveries,
  listMilestones,
  listMonthFacts,
  listTasks,
} from './server/admin';
export { loadOpeningChecks, paymentCheck } from './server/opening';
export { loadProject } from './server/project';
export type { ProjectData } from './server/project';
export { hasControlAccess, requireControl } from './server/access';
export {
  listAttention,
  listVariantEvents,
  listVariantSeries,
} from './server/metrics';
export type { VariantEvent } from './server/metrics';
export {
  getSystemStatus,
  listAssistantCommands,
  listAssistantUsage,
  listBackups,
  listDataQuality,
} from './server/system';
export type {
  AssistantCommandRow,
  AssistantUsageRow,
  BackupRecord,
  QualityIssue,
  QualitySeverity,
  SystemStatus,
} from './server/system';
export { backupSourceFrom, buildBackup } from './server/backup';
export type { BackupSource, BuiltBackup, ExportTable } from './server/backup';
export {
  backupsTokenConfigured,
  getPlatformBackups,
} from './server/supabase-backups';
export type { PlatformBackups } from './server/supabase-backups';
export { TRACKED_VARIABLES, getEnvStatus } from './server/env-status';
export type { EnvStatus } from './server/env-status';
export { loadProductMetrics } from './server/products';
export type { ProductMetrics, ProductMetricsSet } from './server/products';

export {
  DAILY_REPORT_VERSION,
  DAILY_TASK_KEYS,
  DAILY_TASK_PERMISSIONS,
  buildDailyReport,
  isReportDay,
  previousDay,
} from './domain/daily-report';
export type {
  DailyReport,
  DailyReportInput,
  DailyTask,
  DailyTaskKey,
  ReportItem,
} from './domain/daily-report';
export { summarizeDailyReport } from './domain/daily-summary';
export {
  CHAT_SYSTEM,
  DAILY_SUMMARY_SYSTEM,
  chatContext,
} from './domain/prompts';
export {
  ASSISTANT_MOVEMENTS,
  COMMAND_KINDS,
  TEXT_MAX,
  actionPlanSchema,
  confirmInput,
  messageInput,
} from './domain/commands';
export type {
  ActionPlan,
  AssistantMovement,
  AssistantReply,
  CommandKind,
  DayRange,
  GroupSelector,
  Hints,
  ParsedCommand,
  PriceRow,
  ProductRef,
  RemovalReason,
  ReplyBlock,
  StockLine,
  StockLineRef,
} from './domain/commands';
export { interpret } from './domain/interpret';
export { EXAMPLES, suggest } from './domain/phrases';

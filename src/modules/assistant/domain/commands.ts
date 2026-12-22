import { z } from 'zod';
import type { BasisPoints } from '@/lib/money';
import type { ScentFamily, Season } from '@/modules/catalog';
import type { MovementType } from '@/modules/inventory';
import type { PriceEnding, PriceIssueCode } from '@/modules/pricing';
import { PRICE_ISSUE_LABELS } from '@/modules/pricing';
import type { ProductTarget } from '@/modules/manual';
import type { DayRange } from './text';
import { QUANTITY_MAX } from './text';

/*
 * Lo que el ayudante entiende (ParsedCommand), lo que propone antes de
 * cambiar nada (ActionPlan) y lo que responde (AssistantReply). El plan
 * vuelve del navegador al confirmar: por eso tiene esquema zod.
 */

export type { DayRange };

export type ProductRef = { text: string; sizeMl: number | null };

export type GroupSelector =
  | { kind: 'season'; season: Season }
  | { kind: 'family'; family: ScentFamily }
  | { kind: 'brand'; text: string }
  | { kind: 'products'; refs: ProductRef[] }
  | { kind: 'all' };

export type RemovalReason = 'damage' | 'tester' | 'other';

export type StockLineRef = { quantity: number; ref: ProductRef };

export type ParsedCommand =
  | {
      kind: 'stock_query';
      ref: ProductRef | null;
      brand: string | null;
      onlyLow: boolean;
    }
  | {
      kind: 'movements_query';
      range: DayRange | null;
      movementType: MovementType | null;
      ref: ProductRef | null;
    }
  | { kind: 'sales_query'; range: DayRange }
  | { kind: 'reorder_query' }
  | { kind: 'daily_report'; day: string | null }
  | { kind: 'order_query'; number: string }
  | { kind: 'orders_pending' }
  | { kind: 'catalog_pending' }
  | { kind: 'help'; question: string }
  /** «¿Cuánto cuesta 9AM?», «abre 9AM»: la tarjeta del perfume. */
  | { kind: 'product_query'; question: string }
  | { kind: 'receive'; lines: StockLineRef[] }
  | {
      kind: 'remove';
      reason: RemovalReason | null;
      note: string;
      lines: StockLineRef[];
    }
  /** quantity = unidades contadas. */
  | { kind: 'stocktake'; lines: StockLineRef[] }
  | { kind: 'reorder_point'; ref: ProductRef; value: number | null }
  | {
      kind: 'sale';
      percentBp: BasisPoints;
      group: GroupSelector;
      ending: PriceEnding;
      includeDrafts: boolean;
    }
  | { kind: 'end_sale'; group: GroupSelector; includeDrafts: boolean }
  | { kind: 'undo' }
  | { kind: 'invalid'; message: string }
  | { kind: 'unknown'; suggestions: string[] };

export type CommandKind = ParsedCommand['kind'];

export const COMMAND_KINDS = [
  'stock_query',
  'movements_query',
  'sales_query',
  'reorder_query',
  'daily_report',
  'order_query',
  'orders_pending',
  'catalog_pending',
  'help',
  'product_query',
  'receive',
  'remove',
  'stocktake',
  'reorder_point',
  'sale',
  'end_sale',
  'undo',
  'invalid',
  'unknown',
] as const satisfies readonly CommandKind[];

/** Respuestas a una aclaración: el cliente reenvía el mismo texto con estas pistas. */
export type Hints = {
  pins: Record<string, string>;
  reason?: RemovalReason;
  intent?: CommandKind;
};

/** Un perfume que se puede pulsar para ir a donde se cambia. */
export type ProductCard = {
  id: string;
  label: string;
  thumb: string | null;
  /** Estado, precio y unidades; sin costes. */
  facts: string[];
  actions: { label: string; href: string }[];
};

export type ReplyBlock =
  | { kind: 'text'; text: string }
  | { kind: 'table'; columns: string[]; rows: string[][] }
  | { kind: 'link'; label: string; href: string; newTab?: boolean }
  /** Pasos del manual; lo que va entre «» es un botón o un campo. */
  | { kind: 'steps'; steps: string[] }
  | { kind: 'tips'; tips: string[] }
  | { kind: 'problems'; items: { message: string; solution: string }[] }
  | { kind: 'products'; items: ProductCard[] }
  /** Buscador de perfumes: elegir uno abre `target` con ese perfume. */
  | {
      kind: 'picker';
      question: string;
      query: string;
      target: ProductTarget;
    }
  /** Otras guías, parecidas o las que siguen: cada una se pregunta al pulsar. */
  | {
      kind: 'related';
      label: string;
      questions: string[];
      productId: string | null;
    };

export type StockLine = {
  variantId: string;
  label: string;
  quantity: number;
  onHandBefore: number;
  onHandAfter: number;
  requestId: string;
};

export type PriceRow = {
  variantId: string;
  label: string;
  reviewId: string;
  beforeCents: number;
  afterCents: number;
  compareAtBeforeCents: number | null;
  compareAtAfterCents: number | null;
};

export const ASSISTANT_MOVEMENTS = [
  'PURCHASE_RECEIPT',
  'DAMAGE_LOSS',
  'TESTER_ALLOCATION',
  'MANUAL_ADJUSTMENT',
] as const satisfies readonly MovementType[];
export type AssistantMovement = (typeof ASSISTANT_MOVEMENTS)[number];

export type ActionPlan =
  | {
      kind: 'stock';
      movement: AssistantMovement;
      reason: string;
      lines: StockLine[];
      undoes: number | null;
    }
  /** quantity = unidades contadas. */
  | { kind: 'stocktake'; reason: string; lines: StockLine[] }
  | {
      kind: 'reorder_point';
      variantId: string;
      label: string;
      before: number | null;
      after: number | null;
      undoes: number | null;
    }
  | {
      kind: 'prices';
      title: string;
      rows: PriceRow[];
      excluded: { label: string; why: string }[];
      confirm: { code: PriceIssueCode; label: string }[];
      undoes: number | null;
    };

export type AssistantReply =
  | { kind: 'answer'; title: string; blocks: ReplyBlock[] }
  | {
      kind: 'clarify';
      question: string;
      options: { label: string; hints: Hints }[];
    }
  | { kind: 'preview'; summary: string; plan: ActionPlan }
  | {
      kind: 'done';
      message: string;
      commandId: number | null;
      undoable: boolean;
    }
  | { kind: 'not_understood'; message: string; suggestions: string[] }
  | { kind: 'error'; message: string };

/* Esquemas de lo que llega del navegador. */

export const TEXT_MAX = 500;
const MAX_PRICE_ROWS = 300;
const MAX_STOCK_LINES = 50;

const PRICE_ISSUE_CODES = Object.keys(PRICE_ISSUE_LABELS) as [
  PriceIssueCode,
  ...PriceIssueCode[],
];
const priceIssueCode = z.enum(PRICE_ISSUE_CODES);
const label = z.string().trim().min(1).max(200);
const reason = z.string().trim().max(300);
const cents = z.number().int().min(1).max(10_000_000);
const undoes = z.number().int().positive().nullable();

const hintsSchema = z.object({
  pins: z
    .record(z.string().max(TEXT_MAX), z.uuid())
    .refine((pins) => Object.keys(pins).length <= 20, 'Demasiadas pistas'),
  reason: z.enum(['damage', 'tester', 'other']).optional(),
  intent: z.enum(COMMAND_KINDS).optional(),
});

export const messageInput = z.object({
  text: z.string().trim().min(1).max(TEXT_MAX),
  hints: hintsSchema.optional(),
  /** Ficha abierta en el panel, para entender «este perfume». */
  productId: z.uuid().optional(),
});

const stockLine = (min: number) =>
  z.object({
    variantId: z.uuid(),
    label,
    quantity: z.number().int().min(min).max(QUANTITY_MAX),
    onHandBefore: z.number().int(),
    onHandAfter: z.number().int(),
    requestId: z.uuid(),
  });

export const actionPlanSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('stock'),
    movement: z.enum(ASSISTANT_MOVEMENTS),
    reason,
    lines: z.array(stockLine(1)).min(1).max(MAX_STOCK_LINES),
    undoes,
  }),
  z.object({
    kind: z.literal('stocktake'),
    reason,
    lines: z.array(stockLine(0)).min(1).max(MAX_STOCK_LINES),
  }),
  z.object({
    kind: z.literal('reorder_point'),
    variantId: z.uuid(),
    label,
    before: z.number().int().min(0).max(100_000).nullable(),
    after: z.number().int().min(0).max(100_000).nullable(),
    undoes,
  }),
  z.object({
    kind: z.literal('prices'),
    title: label,
    rows: z
      .array(
        z.object({
          variantId: z.uuid(),
          label,
          reviewId: z.uuid(),
          beforeCents: cents,
          afterCents: cents,
          compareAtBeforeCents: cents.nullable(),
          compareAtAfterCents: cents.nullable(),
        }),
      )
      .min(1)
      .max(MAX_PRICE_ROWS),
    excluded: z
      .array(z.object({ label, why: z.string().max(300) }))
      .max(MAX_PRICE_ROWS * 2),
    confirm: z.array(z.object({ code: priceIssueCode, label: z.string() })),
    undoes,
  }),
]) satisfies z.ZodType<ActionPlan>;

export const confirmInput = z.object({
  plan: actionPlanSchema,
  confirmed: z.array(priceIssueCode).max(PRICE_ISSUE_CODES.length),
});

# Ayudante del panel sin IA de pago — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sustituir el asistente con Claude por un ayudante con intérprete propio (coste cero) que responde consultas, explica el panel y ejecuta acciones de stock y rebajas con confirmación, deshacer e historial.

**Architecture:** El texto pasa por un intérprete puro (`domain/`) que produce una orden estructurada. El servidor resuelve los perfumes contra un directorio leído con la sesión de quien escribe y, según la orden, responde una consulta, pide una aclaración o devuelve un plan de acción. La confirmación envía el plan a otra ruta que revalida y ejecuta con las mismas RPC del panel (`admin_inventory_once`, `admin_set_reorder_point`, `admin_review_price` / `admin_apply_price_review`). Todo queda en `public.assistant_commands`.

**Tech Stack:** Next.js 16 App Router (webpack), TypeScript 6 estricto, zod 4, Supabase (RLS, pgTAP), Vitest 5, Playwright 1.63. Sin dependencias nuevas; se elimina `@anthropic-ai/sdk`.

**Spec:** `docs/superpowers/specs/2026-12-05-ayudante-sin-ia-design.md`

## Global Constraints

- Sin `any`; lógica en `src/modules/assistant/` (`domain/` puro, `server/` con `import 'server-only'`); el cliente solo importa `@/modules/assistant` (index.ts).
- Sin librerías nuevas: normalización, búsqueda aproximada y buscador de la guía escritos a mano.
- Nunca `createJobClient` ni `createAuthAdminClient` en el ayudante: siempre `staff.supabase`.
- Dinero en céntimos (`Cents`) y porcentajes en puntos básicos (`BasisPoints`); 15 % = 1500.
- Toda acción: `requirePermission('agent.use')` en la ruta + permiso propio de la acción (`MOVEMENT_PERMISSIONS[tipo]`, `inventory.stocktake`, `inventory.adjust`, `pricing.edit_retail`).
- Nunca se elige un perfume o formato ante la duda: se devuelve `clarify`.
- Rebajas: solo formatos activos de productos `published` (con «incluidos borradores», también `draft`); se excluyen los que ya tienen `compare_at` (`on_sale`), los sin precio y los que bloquea Ómnibus; máximo `MAX_BULK_ROWS` (300). Redondeo `exact` salvo «acabado en ,95» (`ends_95`) o «redondeando a euros» (`ends_00`).
- Deshacer: solo la última acción ejecutada por esa persona y dentro de 30 minutos.
- Cantidades por línea: enteros de 1 a 10 000; recuento de 0 a 10 000; aviso de stock bajo de 0 a 100 000 o «sin aviso».
- Textos del usuario: máximo 500 caracteres.
- Español en toda la interfaz; textos breves como el resto del panel (`docs/DESIGN_SYSTEM.md`).
- Commits en `claude/festive-volta-nphbp0`, mensajes en español, con las líneas `Co-Authored-By` y `Claude-Session` de la sesión. Nada de PR salvo que la pida el usuario.
- La migración no se aplica en `atelier-dev` sin el permiso del usuario.

## Review Focus

1. **Doble clic o reintento de red al confirmar** → no se duplica nada: cada línea lleva su `requestId` desde la previsualización y la ejecución lo reutiliza (prueba en la Tarea 8).
2. **El stock o el precio cambian entre la previsualización y la confirmación** → la SQL manda: el resultado muestra las unidades reales que quedan y, en precios, las filas que fallan se listan sin ocultar las aplicadas (pruebas en las Tareas 8 y 9).
3. **Nombres que se contienen** («Asad» frente a «Asad Bourbon») o palabras comunes a casa y perfume → si el nombre exacto completo coincide, gana. Si no, se pregunta (prueba en la Tarea 4).
4. **Cantidades absurdas** («han entrado 0», «han entrado 50000», «retira -3») → «Cantidad no válida» sin previsualizar nada (prueba en la Tarea 3).
5. **Plan manipulado en el navegador** (formato inexistente, tipo de movimiento que la persona no puede registrar, `requestId` que no es un UUID) → se rechaza con el permiso o la validación del servidor (prueba en la Tarea 11).

---

## Mapa de archivos

```
src/modules/assistant/
  domain/
    text.ts              normalización, números en palabra, cantidades, porcentajes, fechas
    commands.ts          tipos ParsedCommand, ProductRef, GroupSelector, Hints, AssistantReply, ActionPlan (+ esquemas zod del plan)
    phrases.ts           tabla de intenciones y ejemplos (sugerencias)
    interpret.ts         interpret(text, today) → ParsedCommand
    directory.ts         tipos del directorio y resolveRef / resolveGroup (búsqueda aproximada)
    help-index.generated.ts  (generado) apartados de la guía
    help.ts              searchHelp(question) → HelpHit[] y mapa apartado → ruta
    sale-plan.ts         planSale / planEndSale (puros, sobre reviewPriceChange)
    undo.ts              invertPlan(plan) para stock y aviso
    answers.ts           plantillas de respuestas de consulta
    daily-summary.ts     summarizeDailyReport(report) con plantillas
  server/
    directory.ts         loadDirectory(supabase)
    queries.ts           runQuery(staff, command, now) → AssistantReply   (lecturas que antes estaban en tools.ts)
    stock-actions.ts     previewStock / executeStock
    price-actions.ts     previewSale / previewEndSale / executePrices
    history.ts           logCommand / lastUndoable
    assistant.ts         handleMessage(staff, input, now) y handleConfirm(staff, input)
    store.ts             (modificado) resumen con plantilla
  ui/
    AssistantPanel.tsx   chat, tarjetas, aclaraciones, confirmar/deshacer, sugerencias, micrófono
    AssistantShortcut.tsx  Ctrl/⌘ + K con panel lateral
src/app/admin/(panel)/asistente/consulta/route.ts    (reescrita) POST mensaje
src/app/admin/(panel)/asistente/confirmar/route.ts   (nueva) POST confirmación
src/app/admin/(panel)/asistente/directorio/route.ts  (nueva) GET nombres para autocompletar
scripts/build-assistant-help.ts
supabase/migrations/20261205120000_assistant_commands.sql
supabase/tests/database/28_assistant_commands.test.sql
tests/unit/assistant-interpret.test.ts, assistant-directory.test.ts, assistant-help.test.ts,
  assistant-sale.test.ts, assistant-actions.test.ts, assistant.test.ts (reescrita)
tests/integration/assistant.spec.ts, tests/e2e/admin-assistant.spec.ts (modificada)
Se borran: server/claude.ts, server/summary.ts, server/chat.ts, server/tools.ts, domain/prompts.ts,
  ui/AssistantChat.tsx, src/modules/control/domain/assistant-pricing.ts, tests/unit/assistant-pricing.test.ts
```

---

### Task 1: Normalización y cantidades

**Files:**

- Create: `src/modules/assistant/domain/text.ts`
- Test: `tests/unit/assistant-interpret.test.ts`

**Interfaces:**

- Produces:
  - `normalize(text: string): string`: minúsculas, sin tildes ni diéresis, «ñ» se conserva, signos salvo `% , . / -` pasan a espacio y los espacios se colapsan.
  - `wordsToDigits(text: string): string`: sustituye los números en palabra de 0 a 1000 («cincuenta y dos» → `52`, «una docena» → `12`, «media docena» → `6`, «un/una» antes de sustantivo → `1`) dentro de un texto ya normalizado.
  - `parsePercentBp(text: string): BasisPoints | null`: «15 %», «15%», «15 por ciento», «-15 %», «al 15» → `1500`; acepta del 1 % al 90 %; fuera de rango, `null`.
  - `parseDayRange(text: string, today: string): { from: string; to: string } | null`: «hoy», «ayer», «esta semana» (lunes a hoy), «la semana pasada», «este mes», «el mes pasado», «últimos N días» (N incluye hoy), «en noviembre» (del año en curso o del anterior si aún no ha llegado), «del 3/11 al 10/11», «el 3/11». Días `AAAA-MM-DD` en Europe/Madrid.
  - `QUANTITY_MAX = 10_000`.

- [ ] **Step 1: Write the failing test** (bloque `describe('texto')`)

```ts
expect(normalize('  Han ENTRADO 50 de Mandarín Sky!! ')).toBe(
  'han entrado 50 de mandarin sky',
);
expect(wordsToDigits('han entrado cincuenta y dos de khamrah')).toBe(
  'han entrado 52 de khamrah',
);
expect(wordsToDigits('una docena de asad')).toBe('12 de asad');
expect(parsePercentBp('rebaja un 15 por ciento')).toBe(1500);
expect(parsePercentBp('pon al -15%')).toBe(1500);
expect(parsePercentBp('rebaja un 95 %')).toBeNull();
expect(parseDayRange('que entro ayer', '2026-12-05')).toEqual({
  from: '2026-12-04',
  to: '2026-12-04',
});
expect(parseDayRange('ultimos 7 dias', '2026-12-05')).toEqual({
  from: '2026-11-29',
  to: '2026-12-05',
});
expect(parseDayRange('esta semana', '2026-12-05')).toEqual({
  from: '2026-11-30',
  to: '2026-12-05',
});
expect(parseDayRange('en noviembre', '2026-12-05')).toEqual({
  from: '2026-11-01',
  to: '2026-11-30',
});
expect(parseDayRange('del 3/11 al 10/11', '2026-12-05')).toEqual({
  from: '2026-11-03',
  to: '2026-11-10',
});
expect(parseDayRange('stock de asad', '2026-12-05')).toBeNull();
```

- [ ] **Step 2: Run it to verify it fails**: `pnpm exec vitest run tests/unit/assistant-interpret.test.ts`. Expected: FAIL, el módulo no existe.
- [ ] **Step 3: Implement `text.ts`** with the signatures above. Usa `isReportDay` de `../domain/daily-report` para validar los días.
- [ ] **Step 4: Run it to verify it passes**: same command, PASS.
- [ ] **Step 5: Commit** `git commit -m "Ayudante: normalización, números y fechas del intérprete"`

---

### Task 2: Tipos de órdenes y respuestas

**Files:**

- Create: `src/modules/assistant/domain/commands.ts`
- Modify: `src/modules/assistant/index.ts` (exportar tipos y esquemas)
- Test: `tests/unit/assistant-actions.test.ts`

**Interfaces:**

- Produces (exactamente estos nombres, los usan todas las tareas siguientes):

```ts
export type ProductRef = { text: string; sizeMl: number | null };
export type GroupSelector =
  | { kind: 'season'; season: Season }
  | { kind: 'family'; family: ScentFamily }
  | { kind: 'brand'; text: string }
  | { kind: 'products'; refs: ProductRef[] }
  | { kind: 'all' };
export type DayRange = { from: string; to: string };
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
  | { kind: 'receive'; lines: StockLineRef[] }
  | {
      kind: 'remove';
      reason: RemovalReason | null;
      note: string;
      lines: StockLineRef[];
    }
  | { kind: 'stocktake'; lines: StockLineRef[] } // quantity = contado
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
  | { kind: 'invalid'; message: string } // p. ej. «Cantidad no válida»
  | { kind: 'unknown'; suggestions: string[] };

/** Respuestas a una aclaración: el cliente reenvía el mismo texto con estas pistas. */
export type Hints = {
  pins: Record<string, string>;
  reason?: RemovalReason;
  intent?: ParsedCommand['kind'];
};

export type ReplyBlock =
  | { kind: 'text'; text: string }
  | { kind: 'table'; columns: string[]; rows: string[][] }
  | { kind: 'link'; label: string; href: string };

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
export type ActionPlan =
  | {
      kind: 'stock';
      movement:
        | 'PURCHASE_RECEIPT'
        | 'DAMAGE_LOSS'
        | 'TESTER_ALLOCATION'
        | 'MANUAL_ADJUSTMENT';
      reason: string;
      lines: StockLine[];
      undoes: number | null;
    }
  | { kind: 'stocktake'; reason: string; lines: StockLine[] } // quantity = contado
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

export const messageInput: z.ZodType<{ text: string; hints?: Hints }>; // text 1..500 tras trim; pins ≤ 20, valores uuid
export const actionPlanSchema: z.ZodType<ActionPlan>; // uuid en variantId/requestId/reviewId; cantidades enteras dentro de los límites globales; ≤ 300 filas
export const confirmInput: z.ZodType<{
  plan: ActionPlan;
  confirmed: PriceIssueCode[];
}>;
```

- [ ] **Step 1: Write the failing test** (`describe('plan de acción')`): `actionPlanSchema` acepta un plan `stock` válido. Rechaza `quantity: 0`, `quantity: 10001`, `variantId: 'x'`, `requestId: 'x'`, `movement: 'SALE_ONLINE'` y 301 filas de `prices`. `messageInput` rechaza un texto vacío o de 501 caracteres.
- [ ] **Step 2: Run** `pnpm exec vitest run tests/unit/assistant-actions.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `commands.ts`** (tipos de `Season`/`ScentFamily` de `@/modules/catalog`, `PriceEnding`/`PriceIssueCode` de `@/modules/pricing`, `MovementType` de `@/modules/inventory`).
- [ ] **Step 4: Run**. Expected: PASS.
- [ ] **Step 5: Commit** `"Ayudante: tipos de órdenes, planes y respuestas"`

---

### Task 3: Intérprete

**Files:**

- Create: `src/modules/assistant/domain/phrases.ts`, `src/modules/assistant/domain/interpret.ts`
- Test: `tests/unit/assistant-interpret.test.ts` (bloque `describe('interpretar')`)

**Interfaces:**

- Consumes: Task 1 (`normalize`, `wordsToDigits`, `parsePercentBp`, `parseDayRange`, `QUANTITY_MAX`), Task 2 (`ParsedCommand`, `Hints`).
- Produces:
  - `interpret(text: string, today: string, hints?: Hints): ParsedCommand`. `hints.intent` fuerza la intención cuando se respondió a «¿querías decir…?».
  - `EXAMPLES: readonly { text: string; permission: Permission }[]`: órdenes de ejemplo para la interfaz y las sugerencias (al menos una por intención).
  - `suggest(text: string, permissions: (p: Permission) => boolean, limit?: number): string[]`: los ejemplos más parecidos a un texto no entendido, o que empiezan por lo escrito.

Enfoque: la tabla `INTENTS` de `phrases.ts` asocia a cada intención sus disparadores normalizados con un peso. Gana la de mayor puntuación. Si hay empate y ninguna intención está forzada por `hints`, devuelve `unknown` con las dos opciones como sugerencias. Después de quitar el disparador, la cantidad y los conectores («de», «del», «unidades», «uds», «botes», «frascos»), lo que queda es el `ProductRef.text`. «100 ml», «de 100» y «el de 100» van a `sizeMl`. Las líneas se parten por `,`, `y` y saltos de línea **solo** cuando cada trozo lleva su propia cantidad.

- [ ] **Step 1: Write the failing tests**, con estas frases y resultados:

```ts
const t = '2026-12-05';
expect(interpret('han entrado 50 de mandarin sky', t)).toEqual({
  kind: 'receive',
  lines: [{ quantity: 50, ref: { text: 'mandarin sky', sizeMl: null } }],
});
expect(
  interpret('Entran 50 de Mandarin Sky, 20 de Khamrah 100 ml y 12 de Asad', t),
).toEqual({
  kind: 'receive',
  lines: [
    { quantity: 50, ref: { text: 'mandarin sky', sizeMl: null } },
    { quantity: 20, ref: { text: 'khamrah', sizeMl: 100 } },
    { quantity: 12, ref: { text: 'asad', sizeMl: null } },
  ],
});
expect(interpret('retira 2 de khamrah, rotos', t)).toMatchObject({
  kind: 'remove',
  reason: 'damage',
  lines: [{ quantity: 2 }],
});
expect(interpret('quita 1 de asad para tester', t)).toMatchObject({
  kind: 'remove',
  reason: 'tester',
});
expect(interpret('retira 3 de asad', t)).toMatchObject({
  kind: 'remove',
  reason: null,
});
expect(interpret('de khamrah hay 8', t)).toMatchObject({
  kind: 'stocktake',
  lines: [{ quantity: 8, ref: { text: 'khamrah' } }],
});
expect(interpret('rebaja un 15% los perfumes de otoño', t)).toEqual({
  kind: 'sale',
  percentBp: 1500,
  group: { kind: 'season', season: 'autumn' },
  ending: 'exact',
  includeDrafts: false,
});
expect(
  interpret('descuento del 10 % a los amaderados acabado en ,95', t),
).toMatchObject({
  group: { kind: 'family', family: 'woody' },
  ending: 'ends_95',
});
expect(
  interpret('rebaja 20% a todo lattafa incluidos borradores', t),
).toMatchObject({
  group: { kind: 'brand', text: 'lattafa' },
  includeDrafts: true,
});
expect(interpret('quita la rebaja de otoño', t)).toEqual({
  kind: 'end_sale',
  group: { kind: 'season', season: 'autumn' },
  includeDrafts: false,
});
expect(interpret('avisa cuando queden 3 de asad', t)).toMatchObject({
  kind: 'reorder_point',
  value: 3,
});
expect(interpret('cuanto queda de khamrah', t)).toMatchObject({
  kind: 'stock_query',
  ref: { text: 'khamrah' },
});
expect(interpret('que esta agotado', t)).toMatchObject({
  kind: 'stock_query',
  onlyLow: true,
});
expect(interpret('que entro ayer', t)).toMatchObject({
  kind: 'movements_query',
  range: { from: '2026-12-04', to: '2026-12-04' },
  movementType: 'PURCHASE_RECEIPT',
});
expect(interpret('que se vendio mas en noviembre', t)).toMatchObject({
  kind: 'sales_query',
  range: { from: '2026-11-01', to: '2026-11-30' },
});
expect(interpret('que deberia pedir', t)).toEqual({ kind: 'reorder_query' });
expect(interpret('como va el pedido 1043', t)).toEqual({
  kind: 'order_query',
  number: '1043',
});
expect(interpret('pedidos pendientes de enviar', t)).toEqual({
  kind: 'orders_pending',
});
expect(interpret('como se hace una devolucion', t)).toMatchObject({
  kind: 'help',
});
expect(interpret('deshaz lo ultimo', t)).toEqual({ kind: 'undo' });
expect(interpret('han entrado 0 de asad', t)).toEqual({
  kind: 'invalid',
  message: 'Cantidad no válida: de 1 a 10.000 unidades.',
});
expect(interpret('han entrado 50000 de asad', t)).toMatchObject({
  kind: 'invalid',
});
expect(interpret('retira -3 de asad', t)).toMatchObject({
  kind: 'remove',
  lines: [{ quantity: 3 }],
});
expect(interpret('ponme un cafe', t)).toMatchObject({ kind: 'unknown' });
expect(
  (interpret('ponme un cafe', t) as { suggestions: string[] }).suggestions
    .length,
).toBeLessThanOrEqual(3);
```

- [ ] **Step 2: Run** `pnpm exec vitest run tests/unit/assistant-interpret.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `phrases.ts` and `interpret.ts`.** Para temporadas y familias, el texto se compara con `SEASON_NAMES` y `SCENT_FAMILY_NAMES` normalizados, en singular y plural y en masculino y femenino («amaderados», «amaderadas», «cítricos»…). Se marca como `brand` cuando el resto empieza por «todo/todos los/de» seguido de una palabra que no es temporada ni familia. La comprobación contra las casas reales se hace en la Tarea 4.
- [ ] **Step 4: Run**. Expected: PASS.
- [ ] **Step 5: Commit** `"Ayudante: intérprete de órdenes en español"`

---

### Task 4: Directorio y búsqueda de perfumes

**Files:**

- Create: `src/modules/assistant/domain/directory.ts`, `src/modules/assistant/server/directory.ts`
- Test: `tests/unit/assistant-directory.test.ts`

**Interfaces:**

- Consumes: Task 2 (`ProductRef`, `GroupSelector`, `Hints`).
- Produces:

```ts
export type DirectoryVariant = {
  variantId: string;
  label: string;
  sizeMl: number | null;
  sku: string | null;
  active: boolean;
  retailCents: number | null;
  compareAtCents: number | null;
  updatedAt: string;
};
export type DirectoryProduct = {
  productId: string;
  name: string;
  brandId: string;
  brandName: string;
  status: ProductStatus;
  seasons: Season[];
  families: ScentFamily[];
  hasProfile: boolean;
  variants: DirectoryVariant[];
};
export type Directory = readonly DirectoryProduct[];
export type RefResolution =
  | { kind: 'ok'; product: DirectoryProduct; variant: DirectoryVariant }
  | { kind: 'choose_product'; options: DirectoryProduct[] } // ≤ 5
  | {
      kind: 'choose_variant';
      product: DirectoryProduct;
      options: DirectoryVariant[];
    }
  | { kind: 'not_found'; closest: string[] }; // ≤ 3 nombres «Casa Nombre»
export function variantLabel(p: DirectoryProduct, v: DirectoryVariant): string; // «Khamrah 100 ml (Lattafa)»
export function resolveRef(
  ref: ProductRef,
  directory: Directory,
  pins: Record<string, string>,
): RefResolution;
export function resolveGroup(
  group: GroupSelector,
  directory: Directory,
  includeDrafts: boolean,
  pins: Record<string, string>,
):
  | {
      kind: 'ok';
      variants: { product: DirectoryProduct; variant: DirectoryVariant }[];
      missingProfile: number;
    }
  | {
      kind: 'unresolved';
      ref: ProductRef;
      resolution: Exclude<RefResolution, { kind: 'ok' }>;
    }
  | { kind: 'unknown_brand'; closest: string[] };
// server/directory.ts
export async function loadDirectory(supabase: Supabase): Promise<Directory>;
```

Reglas de `resolveRef`:

- Las pistas mandan: si `pins[normalize(ref.text)]` es un `variantId` del directorio, `ok`.
- Solo productos no archivados y formatos activos.
- Puntuación por producto: nombre normalizado igual al texto, o «casa + nombre» igual al texto → 1. Si no, la media de la mejor coincidencia de cada token del texto con los tokens de «casa nombre», donde la coincidencia es `1 − distancia de Damerau-Levenshtein / longitud mayor`. El SKU exacto da 1.
- Se acepta un único producto con puntuación ≥ 0,8 y al menos 0,15 por encima del segundo. Una coincidencia exacta gana siempre a las parciales («asad» elige «Asad» frente a «Asad Bourbon»). Si hay varios ≥ 0,6, `choose_product`. Si no, `not_found`.
- Formato: si `sizeMl` coincide con uno, ese. Si el producto tiene un solo formato activo, ese. Si no, `choose_variant`.

`loadDirectory` lee `products` (id, name, status, brand_id, brands(name)), `product_variants` (id, label, size_ml, sku, active, retail_price_cents, compare_at_price_cents, updated_at) y `product_scent_profiles` (product_id, seasons, families) con `fetchAll`.

- [ ] **Step 1: Write the failing tests** con un directorio de prueba: Lattafa Khamrah (100 ml), Lattafa Asad (100 ml), Lattafa Asad Bourbon (100 ml), Armaf Club de Nuit (105 ml), Mandarin Sky (Lattafa, 50 y 100 ml, otoño), Erba Pura (borrador, otoño) y un archivado:

```ts
expect(resolveRef({ text: 'khamra', sizeMl: null }, dir, {})).toMatchObject({
  kind: 'ok',
  variant: { label: '100 ml' },
});
expect(resolveRef({ text: 'asad', sizeMl: null }, dir, {})).toMatchObject({
  kind: 'ok',
  product: { name: 'Asad' },
});
expect(
  resolveRef({ text: 'mandarin sky', sizeMl: null }, dir, {}),
).toMatchObject({ kind: 'choose_variant' });
expect(resolveRef({ text: 'mandarin sky', sizeMl: 50 }, dir, {})).toMatchObject(
  { kind: 'ok', variant: { sizeMl: 50 } },
);
expect(resolveRef({ text: 'lattafa', sizeMl: null }, dir, {})).toMatchObject({
  kind: 'choose_product',
});
expect(resolveRef({ text: 'xyz', sizeMl: null }, dir, {})).toMatchObject({
  kind: 'not_found',
});
expect(
  resolveRef({ text: 'mandarin sky', sizeMl: null }, dir, {
    'mandarin sky': ID_MS_50,
  }),
).toMatchObject({ kind: 'ok', variant: { variantId: ID_MS_50 } });
const autumn = resolveGroup(
  { kind: 'season', season: 'autumn' },
  dir,
  false,
  {},
);
expect(autumn).toMatchObject({ kind: 'ok' }); // Mandarin Sky 50 y 100; Erba Pura no (borrador)
expect(
  resolveGroup({ kind: 'brand', text: 'latafa' }, dir, false, {}),
).toMatchObject({ kind: 'ok' });
expect(
  resolveGroup({ kind: 'brand', text: 'zzz' }, dir, false, {}),
).toMatchObject({ kind: 'unknown_brand' });
expect(variantLabel(khamrah, khamrah.variants[0])).toBe(
  'Khamrah 100 ml (Lattafa)',
);
```

Añade además una prueba de `missingProfile` (los publicados sin perfil se cuentan).

- [ ] **Step 2: Run** `pnpm exec vitest run tests/unit/assistant-directory.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** both files.
- [ ] **Step 4: Run**. Expected: PASS.
- [ ] **Step 5: Commit** `"Ayudante: directorio y búsqueda aproximada de perfumes"`

---

### Task 5: Ayuda del panel

**Files:**

- Create: `scripts/build-assistant-help.ts`, `src/modules/assistant/domain/help-index.generated.ts` (generado), `src/modules/assistant/domain/help.ts`
- Test: `tests/unit/assistant-help.test.ts`

**Interfaces:**

- Produces:
  - Script: `node scripts/build-assistant-help.ts` escribe `export const HELP_SECTIONS: readonly { id: string; title: string; text: string }[]`. Cada `##` y `###` de `docs/ADMIN_OPERATIONS.md` es un apartado, con `id` en forma de slug del título. El script formatea la salida con Prettier.
  - `buildHelpSections(markdown: string): { id: string; title: string; text: string }[]`, exportada desde el script para la prueba de sincronía (el script la ejecuta solo si es el módulo principal).
  - `searchHelp(question: string, limit?: number): { id: string; title: string; excerpt: string; href: string | null }[]`: puntuación por términos normalizados, con el título valiendo el triple y sinónimos (`devolver|devolucion|reembolso`, `descuento|rebaja|promocion|codigo`, `envio|transportista|etiqueta`, `stock|inventario|existencias`, `entrada|recepcion|recibir`). El extracto contiene los 1–2 párrafos con más términos, como máximo 600 caracteres.
  - `HELP_ROUTES: Record<string, string>`: id del apartado → ruta del panel. Cubre todos los apartados que tienen pantalla (por ejemplo `pedidos-web` → `/admin/pedidos`, `codigos-de-descuento` → `/admin/descuentos`).

- [ ] **Step 1: Write the failing tests**:
  - `buildHelpSections(readFileSync('docs/ADMIN_OPERATIONS.md','utf8'))` es igual a `HELP_SECTIONS`. Mensaje si falla: «Ejecuta node scripts/build-assistant-help.ts».
  - `searchHelp('como se hace una devolucion')[0].title` es «Pedidos web».
  - `searchHelp('crear un codigo de descuento')[0].href` es `/admin/descuentos`.
  - `searchHelp('zzzz')` devuelve `[]`.
  - Todos los valores de `HELP_ROUTES` empiezan por `/admin/` y sus claves existen en `HELP_SECTIONS`.
- [ ] **Step 2: Run** `pnpm exec vitest run tests/unit/assistant-help.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the script, run it, and implement `help.ts`.
- [ ] **Step 4: Run**. Expected: PASS. Ajusta los títulos esperados a los reales de la guía si hace falta.
- [ ] **Step 5: Commit** `"Ayudante: índice y buscador de la guía del panel"`

---

### Task 6: Tabla del historial

**Files:**

- Create: `supabase/migrations/20261205120000_assistant_commands.sql`, `supabase/tests/database/28_assistant_commands.test.sql`
- Modify: `src/lib/supabase/database.types.ts` (regenerado), `src/modules/control/domain/migrations.ts` (añadir `['20261205120000', 'assistant_commands']`)

**Interfaces:**

- Produces: tabla `public.assistant_commands`:
  - `id bigint identity pk`
  - `user_id uuid default auth.uid() references auth.users on delete set null`
  - `text text not null check (char_length between 1 and 500)`
  - `intent text not null check (char_length <= 40)`
  - `status text not null check (status in ('answered','previewed','executed','failed','not_understood'))`
  - `payload jsonb not null default '{}' check (pg_column_size(payload) <= 65536)`
  - `undoes_id bigint references public.assistant_commands(id)`
  - `created_at timestamptz not null default now()`

  Índice `(user_id, created_at desc)`. Trigger `private.reject_mutation()` antes de update o delete. Se revocan los permisos a `anon` y el update, delete y truncate a `authenticated`. Políticas como `assistant_usage` (ver `20261002044249_assistant_daily_reports.sql`):
  - Insertar: `user_id = auth.uid()`, `agent.use` y `aal2`.
  - Leer: lo propio, o todo con `staff.manage`.

- [ ] **Step 1: Write the pgTAP test** (plan con número fijo, como `06_assistant.test.sql`). Debe comprobar que:
  - la tabla existe y tiene RLS;
  - una persona con `agent.use` y `aal2` inserta lo suyo;
  - no puede insertar con otro `user_id`;
  - sin `aal2` no inserta;
  - solo ve sus filas;
  - un administrador con `staff.manage` ve todas;
  - update y delete fallan;
  - `anon` no lee;
  - un `status` desconocido falla el check.
- [ ] **Step 2: Run** `pnpm exec supabase start` and `pnpm test:db`. Expected: FAIL en `28_`.
- [ ] **Step 3: Write the migration.**
- [ ] **Step 4: Run** `pnpm exec supabase db reset --local && pnpm test:db`. Expected: todas pasan. Después ejecuta `pnpm exec supabase gen types typescript --local > src/lib/supabase/database.types.ts`, formatéalo con Prettier y ejecuta `node scripts/check-db-types.ts` (sin diferencias) y `pnpm exec vitest run tests/unit/migrations-list.test.ts` (PASS).
- [ ] **Step 5: Commit** `"Ayudante: historial de órdenes (assistant_commands) con RLS y pgTAP"`

---

### Task 7: Consultas

**Files:**

- Create: `src/modules/assistant/domain/answers.ts`, `src/modules/assistant/server/queries.ts`
- Copia las lecturas de `src/modules/assistant/server/tools.ts` a `queries.ts`; `tools.ts` se borra en la Tarea 13 junto con `chat.ts`
- Test: `tests/unit/assistant-actions.test.ts` (bloque `describe('respuestas')`)

**Interfaces:**

- Consumes: Task 2 (`ParsedCommand`, `AssistantReply`), Task 4 (`loadDirectory`, `resolveRef`), Task 5 (`searchHelp`).
- Produces:
  - `runQuery(staff: StaffContext, command: Extract<ParsedCommand, { kind: 'stock_query' | 'movements_query' | 'sales_query' | 'reorder_query' | 'daily_report' | 'order_query' | 'orders_pending' | 'catalog_pending' | 'help' }>, hints: Hints, now: Date): Promise<AssistantReply>`.
  - Plantillas puras en `answers.ts`, una por consulta, que reciben las filas ya leídas y devuelven `AssistantReply` de tipo `answer`: `stockAnswer(rows, filter)`, `movementsAnswer(rows)`, `salesAnswer(rows, range)`, `reorderAnswer(watch)`, `dailyReportAnswer(report)`, `orderAnswer(detail)`, `pendingOrdersAnswer(rows)`, `catalogPendingAnswer(counts)` y `helpAnswer(hits)`. Cada una termina con un bloque `link` a su pantalla. Si no hay filas, responden con una frase y nunca con una tabla vacía.

Permisos por consulta:

- stock, movimientos, reposición e informe: `inventory.view`;
- ventas: `reports.view`;
- pedidos: `orders.view`;
- pendientes del catálogo: `catalog.edit`;
- ayuda: ninguno.

Sin permiso, la respuesta es `answer` con el texto «No tienes permiso para ver …». Los pedidos se leen con `listWebOrders(…, { withCustomer: false })` y `getWebOrder`, y solo se muestran el número, el estado, la fecha, las unidades y el enlace `/admin/pedidos/<id>`. Si `stock_query` trae `ref` y `resolveRef` no da `ok`, se devuelve `clarify` (opciones con `hints.pins`) o «No encuentro “…”. ¿Querías decir …?».

- [ ] **Step 1: Write the failing tests**, solo con las plantillas puras:
  - `stockAnswer` con dos filas devuelve una tabla con las columnas `['Perfume', 'Formato', 'En tienda', 'Reservado', 'Disponible']` y un enlace a `/admin/inventario`.
  - Sin filas, el texto contiene «No hay».
  - `orderAnswer` no incluye ningún campo de cliente.
  - `helpAnswer([])` contiene «No encuentro eso en la guía».
- [ ] **Step 2: Run**. Expected: FAIL.
- [ ] **Step 3: Implement** `answers.ts` and `queries.ts` (lecturas copiadas de `tools.ts`).
- [ ] **Step 4: Run** the tests and `pnpm typecheck`. Expected: PASS. Si `chat.ts` deja de compilar, se borra en la Tarea 13.
- [ ] **Step 5: Commit** `"Ayudante: consultas con plantillas y permisos"`

---

### Task 8: Acciones de stock

**Files:**

- Create: `src/modules/assistant/server/stock-actions.ts`, `src/modules/assistant/domain/undo.ts`
- Test: `tests/unit/assistant-actions.test.ts` (bloques `describe('stock')` y `describe('deshacer stock')`)

**Interfaces:**

- Consumes: Tasks 2 and 4. `applyMovement`, `MOVEMENT_PERMISSIONS`, `MOVEMENT_LABELS` de `@/modules/inventory`; `listStock`, `getDefaultLocation` de `@/modules/inventory/server`; `isAllowed` de `@/modules/auth`; `describeDbError` de `@/modules/admin`.
- Produces:
  - `previewStock(staff: StaffContext, command: Extract<ParsedCommand, { kind: 'receive' | 'remove' | 'stocktake' | 'reorder_point' }>, hints: Hints, directory: Directory): Promise<AssistantReply>`. Devuelve `preview` y nunca escribe.
  - `executeStock(staff: StaffContext, plan: Extract<ActionPlan, { kind: 'stock' | 'stocktake' | 'reorder_point' }>): Promise<{ ok: boolean; message: string; results: { label: string; ok: boolean; onHandAfter: number | null; error: string | null }[] }>`.
  - `undo.ts`: con `MANUAL_ADJUSTMENT` y la cantidad contraria, motivo `Deshacer: <motivo original>`, `requestId` nuevos (`crypto.randomUUID()`) y `undoes` = id del comando original (parámetro `commandId: number`). Firma: `invertStockPlan(plan: Extract<ActionPlan, { kind: 'stock' | 'stocktake' | 'reorder_point' }>, commandId: number, onHandNow: Map<string, number>): ActionPlan`. El recuento se invierte como ajuste de `-(contado − antes)`.

Correspondencia orden → movimiento:

- `receive` → `PURCHASE_RECEIPT`, con el motivo «Entrada (ayudante)».
- `remove` + `damage` → `DAMAGE_LOSS`.
- `remove` + `tester` → `TESTER_ALLOCATION`.
- `remove` + `other` → `MANUAL_ADJUSTMENT` con cantidad negativa.

`DAMAGE_LOSS` y `MANUAL_ADJUSTMENT` exigen motivo. Se usa la nota del usuario o, si no la hay, «Retirada (ayudante): rotura» o «Retirada (ayudante): otro». Si `remove.reason` es `null` y `hints.reason` no existe, se devuelve `clarify` con «¿Por qué se retiran?» y las opciones Rotura o merma, Tester y Otro motivo, cada una con `hints.reason`.

La previsualización calcula `onHandAfter` con `applyMovement`. Si alguna línea da error (stock negativo), se devuelve `error` con la línea y las unidades actuales. Sin el permiso del tipo, se devuelve `error` con «No tienes permiso para …».

`executeStock` comprueba el permiso otra vez para cada línea y llama a `admin_inventory_once` con `p_request_id: line.requestId`. El recuento usa `kind: 'stocktake'` con `counted: line.quantity`. El aviso usa `admin_set_reorder_point`. Al terminar se llama a `revalidatePath('/admin', 'layout')` y `revalidatePath('/', 'layout')`. Un fallo en una línea no detiene las demás.

- [ ] **Step 1: Write the failing tests** con un `supabase` falso que registra las llamadas a `rpc`:
  - Previsualizar «retira 3 de asad» sin motivo devuelve `clarify` con 3 opciones.
  - Previsualizar una entrada de 50 con 12 en tienda devuelve una línea `onHandBefore 12 → onHandAfter 62` con `requestId` UUID, y el `supabase` falso no recibe ningún `rpc`.
  - Con el rol `viewer`, sin `inventory.adjust`, una retirada por rotura devuelve `error`.
  - `executeStock` del mismo plan dos veces envía el **mismo** `p_request_id` las dos veces (Review Focus 1).
  - Si el `rpc` responde con error en la línea 2 de 3, las líneas 1 y 3 salen `ok` y la 2 lleva el mensaje de `describeDbError` (Review Focus 2).
  - `invertStockPlan` de una entrada de 50 da `MANUAL_ADJUSTMENT` −50 con un `requestId` distinto y `undoes` igual al id.
  - `invertStockPlan` de un recuento de 12 → 8 da un ajuste de +4.
- [ ] **Step 2: Run** `pnpm exec vitest run tests/unit/assistant-actions.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** both files.
- [ ] **Step 4: Run**. Expected: PASS.
- [ ] **Step 5: Commit** `"Ayudante: entradas, retiradas, recuentos y avisos con confirmación"`

---

### Task 9: Rebajas con precio tachado

**Files:**

- Create: `src/modules/assistant/domain/sale-plan.ts`, `src/modules/assistant/server/price-actions.ts`
- Test: `tests/unit/assistant-sale.test.ts`

**Interfaces:**

- Consumes: Tasks 2 and 4. `reviewPriceChange`, `adjustRetailPrice`, `VAT_GENERAL_BP`, `PROVISIONAL_PRICING_POLICY`, `MAX_BULK_ROWS`, `PRICE_ISSUE_LABELS`, `lowestPriceInWindow` de `@/modules/pricing`; `getVariantCosts` de `@/modules/catalog/server/admin`.
- Produces:
  - `planSale(items: { label: string; variant: DirectoryVariant }[], percentBp: BasisPoints, ending: PriceEnding, history: Map<string, PricePeriod[]>, costs: Map<string, number | null>, at: Date): { rows: { variantId: string; label: string; beforeCents: number; afterCents: number; compareAtAfterCents: number; confirm: PriceIssueCode[] }[]; excluded: { label: string; why: string }[] }`. Exclusiones y su texto `why`:
    - ya rebajado → «Ya está rebajado»;
    - sin precio → «Sin PVP»;
    - sin historial → «Sin historial de precios (Ómnibus)»;
    - Ómnibus → «Su precio más bajo de los últimos 30 días es X €; no se puede tachar un precio mayor».
  - `planEndSale(items, costs, at)`: misma forma, con `afterCents = compareAt`, `compareAtAfterCents = null` y exclusión «No está rebajado».
  - `previewSale(staff, command: Extract<ParsedCommand, { kind: 'sale' | 'end_sale' }>, hints, directory): Promise<AssistantReply>`. Requiere `pricing.edit_retail`. Resuelve el grupo con `resolveGroup` (no resuelto → `clarify`; casa desconocida → `not_understood` con las casas más parecidas). Con más de 300 formatos, `error` con «Son N formatos; el máximo por cambio es 300. Acota por casa o temporada.». Lee el historial con `admin_variant_price_history` y los costes solo si `pricing.view_cost`. Para cada fila no excluida llama a `admin_review_price` (`p_expected` = `updatedAt`, `p_compare_at` = PVP actual en rebaja o `null` al quitarla, `p_required` = confirmaciones). Devuelve `preview` con `plan.kind = 'prices'`. El texto `summary` dice, por ejemplo, «Rebaja del 15 % en 12 formatos de otoño. 3 publicados sin perfil olfativo no entran.».
  - `executePrices(staff, plan: Extract<ActionPlan, { kind: 'prices' }>, confirmed: PriceIssueCode[]): Promise<{ ok: boolean; message: string; failures: string[] }>`. Para cada fila llama a `admin_apply_price_review(p_review_id, p_confirmed)`. Los fallos se acumulan sin detener el resto. Si se aplica algo, revalida `/` y `/admin`.

- [ ] **Step 1: Write the failing tests** (solo `planSale` y `planEndSale`, puros):
  - 45,00 € menos el 15 % da 38,25 €, con `compareAtAfterCents 4500` y redondeo `exact`.
  - Con `ends_95` da 37,95 € o 38,95 € según `adjustRetailPrice`; usa el valor que devuelva la función.
  - Un formato con `compareAtCents` queda excluido con «Ya está rebajado».
  - Si el historial tiene 39,00 € hace 10 días y el PVP actual es 45,00 €, queda excluido por Ómnibus con «39,00 €» en `why`.
  - Si `costs` hace el margen negativo, `confirm` contiene `below_cost`.
  - Con `costs` vacío, `confirm` no contiene `below_cost`, y no se muestra coste a quien no lo puede ver.
  - `planEndSale` de 38,25 € tachado 45,00 € da `afterCents 4500` y `compareAtAfterCents null`.
- [ ] **Step 2: Run** `pnpm exec vitest run tests/unit/assistant-sale.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** both files.
- [ ] **Step 4: Run**. Expected: PASS. Añade en `assistant-actions.test.ts` una prueba de `executePrices` con un `rpc` falso que falla en una fila: el mensaje cuenta las aplicadas y `failures` tiene 1 (Review Focus 2).
- [ ] **Step 5: Commit** `"Ayudante: rebajas con precio tachado y quitar rebaja"`

---

### Task 10: Historial y deshacer

**Files:**

- Create: `src/modules/assistant/server/history.ts`
- Test: `tests/unit/assistant-actions.test.ts` (bloque `describe('historial')`)

**Interfaces:**

- Consumes: Task 6 (tabla), Tasks 8–9.
- Produces:
  - `logCommand(staff: StaffContext, entry: { text: string; intent: string; status: 'answered' | 'previewed' | 'executed' | 'failed' | 'not_understood'; payload: Json; undoesId?: number | null }): Promise<number | null>`. Devuelve `null` si la tabla no existe (códigos `42P01` / `PGRST205`) o si hay error, y nunca lanza.
  - `lastUndoable(staff: StaffContext, now: Date): Promise<{ id: number; plan: ActionPlan; createdAt: string } | null>`: la última fila propia con `status = 'executed'` de los últimos 30 minutos, que no se haya deshecho (no hay otra fila `executed` con `undoes_id` = su id) y que no sea a su vez un deshacer.
  - `listHistory(staff: StaffContext, limit: number): Promise<{ id: number; text: string; intent: string; status: string; createdAt: string }[]>`.
  - `historyAvailable(staff: StaffContext): Promise<boolean>`.

Deshacer precios: `lastUndoable` devuelve el plan `prices` ejecutado. El servidor (Tarea 11) crea revisiones nuevas con `beforeCents` y `compareAtBeforeCents` de cada fila. Si el `retail_price_cents` actual ya no es `afterCents`, la fila se excluye con «Cambió después; no se deshace».

- [ ] **Step 1: Write the failing tests** con un `supabase` falso:
  - `logCommand` con un error `PGRST205` devuelve `null` sin lanzar.
  - `lastUndoable` ignora las filas de hace más de 30 minutos y las que ya tienen un deshacer.
- [ ] **Step 2: Run**. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run**. Expected: PASS.
- [ ] **Step 5: Commit** `"Ayudante: historial y última acción para deshacer"`

---

### Task 11: Orquestador y rutas

**Files:**

- Create: `src/modules/assistant/server/assistant.ts`, `src/app/admin/(panel)/asistente/confirmar/route.ts`, `src/app/admin/(panel)/asistente/directorio/route.ts`
- Modify: `src/app/admin/(panel)/asistente/consulta/route.ts` (reescrita), `src/modules/assistant/server.ts` (exportaciones)
- Test: `tests/unit/assistant-actions.test.ts` (bloque `describe('orquestador')`), `tests/e2e/admin-assistant.spec.ts`

**Interfaces:**

- Consumes: Tasks 3, 4, 7, 8, 9 and 10.
- Produces:
  - `handleMessage(staff: StaffContext, input: { text: string; hints?: Hints }, now: Date): Promise<AssistantReply>`. Hace `interpret`, carga el directorio solo si la orden lo necesita y delega en `runQuery`, `previewStock` o `previewSale`. `undo` usa `lastUndoable` y después `invertStockPlan` o la inversión de precios, y devuelve `preview` (o `answer` con «No hay nada que deshacer en los últimos 30 minutos.»). Si el historial no está disponible: «Deshacer necesita el historial, que aún no está activado.». Para `invalid` devuelve `error`. Para `unknown`, `not_understood` con el mensaje «No te he entendido.» y las sugerencias filtradas por permisos. Registra cada mensaje con `logCommand`: `answered`, `previewed` o `not_understood`.
  - `handleConfirm(staff: StaffContext, input: { plan: ActionPlan; confirmed: PriceIssueCode[] }): Promise<AssistantReply>`. Ejecuta con `executeStock` o `executePrices`, registra `executed` o `failed` con el plan en `payload` y `undoesId = plan.undoes`, y devuelve `done` con `undoable: commandId !== null`.
  - Ruta POST `/admin/asistente/consulta`: `requirePermission('agent.use')`, la misma comprobación de origen que la ruta actual, `messageInput.safeParse` (400 si no pasa) y respuesta `Response.json(await handleMessage(...))` con `Cache-Control: private, no-store`.
  - Ruta POST `/admin/asistente/confirmar`: igual, con `confirmInput` y `handleConfirm`.
  - Ruta GET `/admin/asistente/directorio`: `agent.use`. Devuelve `{ names: string[] }` con «Nombre» y «Casa Nombre» de los productos no archivados, ordenados y sin precios.

- [ ] **Step 1: Write the failing tests**:
  - Unitarias con `handleConfirm` y un `staff` de rol `viewer`: un plan `stock` con `movement: 'MANUAL_ADJUSTMENT'` devuelve `error` sin llamar al `rpc`.
  - Un plan con un `variantId` que no es UUID lo rechaza `confirmInput` (Review Focus 5).
  - E2E (`tests/e2e/admin-assistant.spec.ts`, sustituye las pruebas del chat antiguo): sin sesión, `POST /admin/asistente/consulta` con `{ text: '¿Qué está agotado?' }` da 307 al acceso; `POST /admin/asistente/confirmar` y `GET /admin/asistente/directorio`, también 307. Se mantiene la prueba de la tarea programada.
- [ ] **Step 2: Run** `pnpm exec vitest run tests/unit/assistant-actions.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `assistant.ts` and the three routes.
- [ ] **Step 4: Run** the unit tests. Expected: PASS. Run `pnpm typecheck`. Expected: PASS, salvo `chat.ts`, `claude.ts` y `summary.ts` si aún los importa algo; en ese caso se borran en la Tarea 13.
- [ ] **Step 5: Commit** `"Ayudante: orquestador y rutas de mensaje, confirmación y directorio"`

---

### Task 12: Informe diario con plantilla

**Files:**

- Create: `src/modules/assistant/domain/daily-summary.ts`
- Modify: `src/modules/assistant/server/store.ts`, `src/modules/assistant/server/actions.ts` (quitar `MAX_MANUAL_PER_DAY` y la consulta a `assistant_usage`), `src/modules/assistant/ui/GenerateReportButton.tsx` (texto «Guardar informe»)
- Delete: `src/modules/assistant/server/summary.ts`
- Test: `tests/unit/assistant.test.ts` (bloque `describe('resumen con plantilla')`)

**Interfaces:**

- Produces: `summarizeDailyReport(report: DailyReport): string`. Viñetas que empiezan por «- »:
  - primero, las tareas del informe por urgencia (como el orden de `report.tasks`), con su cifra y su pantalla;
  - después, agotados y stock bajo;
  - al final, una línea de actividad (o «Sin movimientos de stock.»).

  Como máximo 140 palabras: si sobran, la penúltima línea dice «- Y N avisos más en el informe.». En `store.ts`, `summary = summarizeDailyReport(report)`, `summary_model = 'plantilla'` y sin `note`.

- [ ] **Step 1: Write the failing tests**:
  - Con el informe de prueba que ya usa `assistant.test.ts`, el resumen empieza por «- », contiene las cifras de agotados y termina con la línea de actividad.
  - Un informe vacío da «- Sin avisos hoy.\n- Sin movimientos de stock.».
  - Ningún resumen pasa de 140 palabras.
  - El resumen no contiene «€».
- [ ] **Step 2: Run**. Expected: FAIL.
- [ ] **Step 3: Implement** and update `store.ts` and `actions.ts`.
- [ ] **Step 4: Run**. Expected: PASS.
- [ ] **Step 5: Commit** `"Informe diario: resumen con plantilla, sin Claude"`

---

### Task 13: Retirada de Claude, guardas, consola y documentación

**Files:**

- Delete: `src/modules/assistant/server/chat.ts`, `src/modules/assistant/server/tools.ts`, `src/modules/assistant/server/claude.ts`, `src/modules/assistant/domain/prompts.ts`, `src/modules/control/domain/assistant-pricing.ts`, `tests/unit/assistant-pricing.test.ts`
- Modify:
  - `package.json` y `pnpm-lock.yaml` (`pnpm remove @anthropic-ai/sdk`);
  - `src/modules/assistant/index.ts` y `src/modules/assistant/server.ts`;
  - `src/modules/control/server/env-status.ts` y `src/modules/control/index.ts`, `src/app/admin/control/sistema/page.tsx` (quitar `ANTHROPIC_API_KEY` y `ASSISTANT_DAILY_LIMIT`);
  - `src/app/admin/control/asistente/page.tsx` (actividad del ayudante);
  - `src/app/admin/(panel)/page.tsx` (lo que dependa de `isAssistantConfigured`);
  - `.env.example`;
  - `tests/unit/assistant.test.ts` (sustituir el bloque «el asistente solo lee»);
  - `docs/ADMIN_OPERATIONS.md` (apartado «Asistente e informe diario» y regenerar el índice);
  - `docs/DECISIONS.md` (§201), `docs/STATUS.md`, `docs/SECURITY.md`, `CLAUDE.md`, `AGENTS.md` (solo si mencionan el SDK o la clave);
  - `scripts/scan-secrets.ts`, si busca la clave de Anthropic (mantener la búsqueda: sigue siendo un secreto que no debe subirse).

**Interfaces:**

- Produces: consola `/admin/control/asistente` con lecturas de `assistant_commands` (requiere `staff.manage`, que ve todo):
  - órdenes por día de los últimos 30 días, por `intent`;
  - acciones ejecutadas y deshechas;
  - las 20 frases `not_understood` más recientes.

  El uso histórico de `assistant_usage` se muestra como «Uso de Claude (histórico)», sin cálculo de coste nuevo.

- [ ] **Step 1: Write the failing guard tests** en `tests/unit/assistant.test.ts` (`describe('el ayudante escribe solo al confirmar')`):
  - Las RPC de `queries.ts`, `directory.ts`, `assistant.ts` (salvo las llamadas que delega), `domain/*` y `history.ts` no incluyen `admin_inventory_once`, `admin_set_reorder_point` ni `admin_apply_price_review`.
  - Esas tres solo aparecen en `stock-actions.ts` (`executeStock`) y `price-actions.ts` (`executePrices`).
  - `admin_review_price` solo aparece en `price-actions.ts`.
  - Ningún archivo de `src/modules/assistant/` contiene `createJobClient` ni `createAuthAdminClient`, salvo `server/store.ts` (informe diario, tarea programada).
  - Ningún archivo de `src/` importa `@anthropic-ai/sdk` y `package.json` no lo lista.
  - Las únicas escrituras con `.from(...).insert` del ayudante son `assistant_commands.insert` en `history.ts`.
- [ ] **Step 2: Run** `pnpm exec vitest run tests/unit/assistant.test.ts`. Expected: FAIL (el SDK sigue instalado).
- [ ] **Step 3: Remove** the files and the dependency and update the console and the docs. DECISIONS §201 debe recoger:
  - el porqué (el coste);
  - el enfoque A y los descartados;
  - que §15 y §79 dejan de valer en «solo lee»;
  - la confirmación, el deshacer y el historial;
  - el precio tachado;
  - el resumen con plantilla;
  - el dictado de Chrome, que envía el audio a Google;
  - las decisiones de diseño §7.
- [ ] **Step 4: Run** `pnpm check`. Expected: lint, tipos, unitarias y build en verde. Run `pnpm format:check` and `pnpm scan:secrets`. Expected: PASS.
- [ ] **Step 5: Commit** `"Ayudante: retirada de Claude, guardas de escritura, consola y documentación (§201)"`

---

### Task 14: Interfaz del ayudante y atajo

**Files:**

- Create: `src/modules/assistant/ui/AssistantPanel.tsx`, `src/modules/assistant/ui/AssistantShortcut.tsx`
- Delete: `src/modules/assistant/ui/AssistantChat.tsx`
- Modify: `src/app/admin/(panel)/asistente/page.tsx` (usa `AssistantPanel` e historial propio con `listHistory(staff, 20)`), `src/app/admin/(panel)/layout.tsx` (monta `AssistantShortcut` si `isAllowed(..., 'agent.use')`)
- Test: `tests/integration/assistant.spec.ts`

**Interfaces:**

- Consumes: rutas de la Tarea 11; `EXAMPLES` y `suggest` de la Tarea 3 (desde `@/modules/assistant`); tipos de la Tarea 2.
- Produces:
  - `AssistantPanel({ examples: string[]; compact?: boolean })`: lista de mensajes y caja de texto.
    - `answer`: bloques de texto, tabla y enlace.
    - `clarify`: botones que reenvían el mismo texto con `hints` combinadas.
    - `preview`: tarjeta con la tabla antes → después, los excluidos plegados, las casillas de `confirm` con su etiqueta, y los botones «Confirmar» (desactivado mientras envía, para que un doble clic no envíe dos veces) y «Cancelar».
    - `done`: mensaje y botón «Deshacer» si `undoable` (envía el texto «deshacer»).
    - `not_understood`: sugerencias en botones.

    Sugerencias al escribir: `suggest(draft)` y nombres del directorio (`GET /admin/asistente/directorio`, cargado la primera vez que se enfoca). Micrófono con `window.SpeechRecognition ?? window.webkitSpeechRecognition`, `lang = 'es-ES'`; si no existe, no se muestra. La primera vez muestra el aviso «El dictado de Chrome envía el audio a Google para transcribirlo.» y lo recuerda en `localStorage` (`asistente:aviso-voz`). El texto dictado va a la caja y no se envía solo. Tipos del reconocimiento declarados a mano en el archivo, sin `any`.

  - `AssistantShortcut()`: escucha `keydown` con `(e.ctrlKey || e.metaKey) && e.key === 'k'` y abre un panel lateral (`role="dialog"`, `aria-label="Ayudante"`, Escape cierra) con `AssistantPanel compact`. Usa los componentes de `@/components/ui` y los semánticos del sistema de diseño.

- [ ] **Step 1: Write the failing integration tests** (`tests/integration/assistant.spec.ts`, con el titular de `support.ts` y los datos sembrados en local):
  - «han entrado 5 de <perfume sembrado con un formato>» muestra la tarjeta «→ quedarán N+5». Al confirmar, Inventario muestra N+5. «Deshacer» y confirmar dejan N.
  - Un perfume con dos formatos sin decir cuál muestra dos botones de formato.
  - «rebaja un 10 % a todo <casa sembrada>» muestra la tarjeta con precios tachados. Al confirmar, la ficha pública muestra el precio tachado. «quita la rebaja de <casa>» lo devuelve.
  - Ctrl + K en `/admin/inventario` abre el diálogo «Ayudante».
  - Una persona con rol `viewer` (sin `pricing.edit_retail`) que pide una rebaja ve «No tienes permiso».
  - Doble clic en «Confirmar» en una entrada suma una sola vez.
- [ ] **Step 2: Run** `pnpm exec supabase start` and `pnpm test:e2e:local -- tests/integration/assistant.spec.ts --trace off`. Expected: FAIL.
- [ ] **Step 3: Implement** the components and wire the page and the layout.
- [ ] **Step 4: Run** the same command. Expected: PASS. Añade la pantalla a la auditoría de diseño de `layout-audit.spec.ts` si la lista de pantallas es explícita.
- [ ] **Step 5: Commit** `"Ayudante: interfaz con tarjetas, sugerencias, voz y Ctrl+K"`

---

### Task 15: Verificación final y entrega

- [ ] **Step 1:** `pnpm check`. Expected: verde.
- [ ] **Step 2:** `pnpm format:check && pnpm scan:secrets`. Expected: verde.
- [ ] **Step 3:** `pnpm test:e2e -- --trace off` (después de `pnpm build`). Expected: verde.
- [ ] **Step 4:** `pnpm test:db`, `node scripts/check-db-types.ts` y `pnpm test:e2e:local -- --trace off`. Expected: verde.
- [ ] **Step 5:** Revisión visual de `/admin/asistente` y del panel de Ctrl + K a 1440 px (captura con `deviceScaleFactor: 1`).
- [ ] **Step 6:** Actualizar `docs/STATUS.md` con lo comprobado y sus resultados.
- [ ] **Step 7:** `git push -u origin claude/festive-volta-nphbp0`.
- [ ] **Step 8:** Informe al usuario en español:
  - qué se hizo y las comprobaciones con su resultado;
  - pedir permiso para aplicar `20261205120000_assistant_commands` en `atelier-dev` con el conector;
  - recordarle que, al fusionar, puede borrar `ANTHROPIC_API_KEY` de Vercel;
  - preguntar si quiere PR.

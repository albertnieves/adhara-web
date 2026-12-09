# Consola: hitos y camino a la apertura — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hitos con progreso, criterios y comprobaciones automáticas en la consola (`/admin/control`), con «Camino a la apertura» arriba del Resumen, Tareas e Hitos usables en el móvil y las tareas reales cargadas.

**Architecture:** Tabla `internal.control_milestones` y tres columnas en `internal.control_tasks`, accesibles solo con funciones `admin_control_*` (como el resto del control). Lógica pura en `src/modules/control/domain/` (progreso, semáforo, comprobaciones), lecturas y acciones en `server/`, pantallas en `src/app/admin/control/`. La consola solo **lee** pagos y envíos.

**Tech Stack:** Next.js 16 (App Router, Server Components), TypeScript estricto, Supabase/Postgres 17 con pgTAP, zod 4, Tailwind 4, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-09-consola-hitos-apertura-design.md`

## Global Constraints

- Sin `any`; `domain/` puro; `server/` con `import 'server-only'`; los componentes de cliente solo importan `@/modules/control` (index).
- Tablas nuevas en `internal`; acceso solo por funciones `security definer` con `private.require_business_control()` y auditoría en `public.audit_log`; `anon` y `authenticated` sin privilegios sobre las tablas.
- Nunca se expone el valor de una variable de entorno: solo estados (`ok`/`pending`/`unknown`) y el entorno `test`/`live`.
- Panel solo en español; tokens y componentes de `@/components/ui`; controles ≥ 44 px; axe sin infracciones.
- Sin librerías nuevas. Nada se aplica en `atelier-dev` sin permiso explícito del usuario (Tarea 8).
- Fecha objetivo de «Abrir la venta online»: `2026-12-16`. Peso máximo mínimo: 5000 g. Pedido sin pagar «viejo»: más de 24 h.

## Review Focus

1. **Sin hito destacado o con un hito sin tareas** → el Resumen muestra una línea con «Crear un hito» y no se rompe; un hito sin tareas sale al 0 % con «Sin tareas» (Tarea 2, prueba `milestoneProgress` vacía; Tarea 5, prueba e2e).
2. **Una lectura de comprobaciones falla** (RPC o env) → el criterio sale como «sin dato», nunca como verde, y el Resumen sigue (Tarea 2, `criterionState` con `unknown`; Tarea 3, `loadOpeningChecks` captura el error).
3. **Fuera de Production** (local o Preview) → `payment_live` da `unknown` («Solo se comprueba en Production»), no «pendiente» (Tarea 3, prueba unitaria de `paymentCheck`).
4. **Borrar un hito con tareas criterio** → las tareas quedan sin hito y sin criterio, no se borran (Tarea 1, pgTAP).
5. **Destacar un segundo hito** → el anterior deja de estarlo en la misma operación; nunca hay dos (Tarea 1, pgTAP).

---

### Task 1: Migración, pgTAP y tipos

**Files:**

- Create: `supabase/migrations/20261209120000_control_milestones.sql`
- Create: `supabase/tests/database/29_control_milestones.test.sql`
- Modify: `src/lib/supabase/database.types.ts` (regenerado)
- Modify: `src/modules/control/domain/migrations.ts` (añadir `['20261209120000', 'control_milestones']`)

**Interfaces:**

- Produces (SQL):
  - Tabla `internal.control_milestones(id, title text 1–120, description text ≤1000 null, target_on date null, position integer not null default 0, featured boolean not null default false, archived boolean not null default false, created_by uuid, created_at, updated_at)`; índice único parcial `control_milestones_one_featured on (featured) where featured`; trigger `private.set_updated_at`.
  - `internal.control_tasks`: `milestone_id uuid references internal.control_milestones(id) on delete set null`, `criterion boolean not null default false`, `check_key text check (check_key in ('payment_live','weights','max_weight','shipping_on','test_orders','backups','migrations'))`, constraint `criterion_needs_milestone check (not criterion or milestone_id is not null)`.
  - Trigger `before update of milestone_id` (o en el `on delete`): cuando `milestone_id` pasa a null, `criterion := false`. (Necesario porque `on delete set null` violaría el check.)
  - `public.admin_control_milestones() returns table (id, title, description, target_on, position, featured, archived, created_at, updated_at)` ordenada por `position, created_at`.
  - `public.admin_control_save_milestone(p_id uuid, p_title text, p_description text default null, p_target_on date default null, p_position integer default 0, p_featured boolean default false, p_archived boolean default false) returns uuid`; si `p_featured`, pone `featured = false` en los demás antes de guardar.
  - `public.admin_control_delete_milestone(p_id uuid) returns void`.
  - `drop` + `create` de `public.admin_control_tasks()` (añade `milestone_id uuid, criterion boolean, check_key text`) y de `public.admin_control_save_task(p_id, p_title, p_area, p_status, p_priority, p_owner, p_due_on date default null, p_notes text default null, p_milestone_id uuid default null, p_criterion boolean default false, p_check_key text default null) returns uuid`; mismos `grant`/`revoke` que en `20261010120000`.
  - `public.admin_control_opening_facts() returns table (published_variants integer, weighted_variants integer, max_weight_g integer, peninsula_active boolean, peninsula_services integer, stale_unpaid_orders integer)`: formatos de productos `published`; `shipping_settings.max_weight_g`; `shipping_rates` zona `peninsula` `active`; `shipping_services` activos con `'peninsula' = any(zones)`; `orders` en `pending_payment` con `created_at < now() - interval '24 hours'`.
  - `create or replace function private.control_export_tables()` copiando la lista de `20261205120000` y añadiendo `'internal.control_milestones'` **antes** de `'internal.control_tasks'`.
  - Comprobar el nombre exacto de la columna «activo» de `shipping_services` en `20261025120000_shipping_carriers.sql` antes de escribir la función.

- [ ] **Step 1: Escribir `29_control_milestones.test.sql`** con el arranque de `09_business_control.test.sql` (usuarios, `control_owners`, `pg_temp.act_as`). Pruebas:
  - `throws_ok` `forbidden` para las cinco funciones nuevas o recreadas como `store_admin` con `aal2` y como el `system_admin` que no es titular.
  - `anon` y `authenticated` sin `select` en `internal.control_milestones` (`table_privs_are` o `throws_ok` 42501).
  - Guardar el hito A destacado y luego el B destacado → `select count(*) … where featured` = 1 y es B.
  - Tarea con `p_milestone_id` = A y `p_criterion` = true; borrar A → la tarea existe, `milestone_id is null`, `criterion = false`.
  - `admin_control_save_task` con `p_check_key := 'nope'` → `throws_ok` 23514; con `p_criterion := true` sin hito → `throws_ok` 23514.
  - `admin_control_opening_facts()` con 2 formatos publicados (1 con peso), `max_weight_g` 1000 y 1 pedido `pending_payment` de hace 2 días → `(2, 1, 1000, …, 1)`.
  - `private.control_export_tables()` contiene `control_milestones` con `sort_order` menor que el de `control_tasks`.
- [ ] **Step 2: Arrancar Supabase local y comprobar que falla:** `pnpm exec supabase start && pnpm test:db` → FAIL en `29_control_milestones`.
- [ ] **Step 3: Escribir la migración** con las interfaces de arriba.
- [ ] **Step 4: Aplicar y probar:** `pnpm exec supabase db reset` (local) y `pnpm test:db` → todos los archivos PASS; `pnpm exec supabase db lint` sin errores.
- [ ] **Step 5: Regenerar tipos y la lista de migraciones:** `pnpm exec supabase gen types typescript --local > src/lib/supabase/database.types.ts` (o el script del repo) y añadir la versión a `REPO_MIGRATIONS`; `node scripts/check-db-types.ts` → OK; `pnpm vitest run tests/unit` → la prueba de la lista de migraciones pasa.
- [ ] **Step 6: Commit** `Consola: tabla de hitos, criterios y datos de la apertura (migración)`.

### Task 2: Dominio — hitos, progreso y semáforo

**Files:**

- Create: `src/modules/control/domain/milestones.ts`
- Create: `src/modules/control/domain/opening-checks.ts`
- Modify: `src/modules/control/domain/work.ts` (`ControlTask` + `milestoneId: string | null; criterion: boolean; checkKey: CheckKey | null`)
- Modify: `src/modules/control/domain/labels.ts` (`CHECK_KEYS`, `CHECK_LABELS`)
- Modify: `src/modules/control/index.ts` (exportar lo nuevo)
- Test: `tests/unit/control-milestones.test.ts`

**Interfaces:**

- Produces:
  - `CHECK_KEYS = ['payment_live','weights','max_weight','shipping_on','test_orders','backups','migrations'] as const`; `type CheckKey`; `CHECK_LABELS: Record<CheckKey,string>` («Pago en real», «Formatos con peso», «Peso máximo con envío», «Envío a la península», «Pedidos sin pagar», «Copia diaria», «Migraciones aplicadas»).
  - `type ControlMilestone = { id; title; description: string|null; targetOn: IsoDate|null; position: number; featured: boolean; archived: boolean; createdAt: string }`.
  - `type CheckResult = { key: CheckKey; state: 'ok'|'pending'|'unknown'; detail: string }`.
  - `type OpeningFacts = { publishedVariants: number; weightedVariants: number; maxWeightG: number|null; peninsulaActive: boolean; peninsulaServices: number; staleUnpaidOrders: number }`.
  - `factChecks(facts: OpeningFacts | null): CheckResult[]` → `weights`, `max_weight` (≥ 5000 g), `shipping_on`, `test_orders`; con `null`, las cuatro `unknown` «No se pudo leer».
  - `type CriterionState = 'done'|'mismatch'|'auto_done'|'in_progress'|'blocked'|'overdue'|'pending'|'unknown'`.
  - `criterionState(task: ControlTask, check: CheckResult | undefined, today: IsoDate): CriterionState` — reglas de §6.2 del spec; `unknown` solo cuando la tarea está hecha y la comprobación es `unknown` (se muestra gris «sin dato», no verde).
  - `type MilestoneProgress = { total: number; done: number; mismatches: number; basis: 'criteria'|'tasks' }`.
  - `milestoneProgress(milestone: ControlMilestone, tasks: readonly ControlTask[], checks: ReadonlyMap<CheckKey, CheckResult>, today: IsoDate): MilestoneProgress` — si el hito tiene criterios, cuenta solo esos y `done` = estados `done`; si no, todas sus tareas y `done` = hechas.
  - `daysToTarget(targetOn: IsoDate|null, today: IsoDate): number|null` (negativo si pasó).
  - `sortMilestones(ms: readonly ControlMilestone[]): ControlMilestone[]` — destacado primero, luego `position`, archivados al final.

- [ ] **Step 1: Pruebas** en `tests/unit/control-milestones.test.ts`:
  - `factChecks({publishedVariants:50, weightedVariants:0, maxWeightG:1000, peninsulaActive:true, peninsulaServices:1, staleUnpaidOrders:4})` → `weights` pending «0 de 50 formatos con peso», `max_weight` pending «Peso máximo con envío: 1 kg», `shipping_on` ok, `test_orders` pending «4 pedidos sin pagar de más de 24 h»; `maxWeightG: 5000` → ok; `factChecks(null)` → 4 × `unknown`.
  - `criterionState`: hecha + `pending` → `mismatch`; abierta + `ok` → `auto_done`; hecha + `ok` → `done`; hecha sin check → `done`; hecha + `unknown` → `unknown`; bloqueada → `blocked`; abierta con `dueOn` < hoy → `overdue`; `in_progress` → `in_progress`.
  - `milestoneProgress` con 3 criterios (1 done, 1 mismatch, 1 pending) y 2 tareas no criterio hechas → `{ total: 3, done: 1, mismatches: 1, basis: 'criteria' }`; sin criterios y 2 de 4 hechas → `{ total: 4, done: 2, basis: 'tasks' }`; sin tareas → `{ total: 0, done: 0 }`.
  - `daysToTarget('2026-12-16','2026-12-09')` = 7; `('2026-11-30','2026-12-09')` = -9; `null` → null.
- [ ] **Step 2:** `pnpm vitest run tests/unit/control-milestones.test.ts` → FAIL (módulos inexistentes).
- [ ] **Step 3:** Implementar las funciones y los tipos de arriba; ampliar `ControlTask` y ajustar los usos existentes que construyen tareas en pruebas (`tests/unit/control.test.ts`).
- [ ] **Step 4:** `pnpm vitest run tests/unit` → PASS; `pnpm exec tsc --noEmit` → sin errores.
- [ ] **Step 5: Commit** `Consola: progreso de hitos y semáforo de criterios`.

### Task 3: Servidor — lecturas, comprobaciones y acciones

**Files:**

- Modify: `src/modules/control/server/admin.ts` (`listTasks` con los campos nuevos; `listMilestones`)
- Create: `src/modules/control/server/opening.ts`
- Modify: `src/modules/control/server/actions.ts` (`saveTask` ampliado; `saveMilestone`, `deleteMilestone`)
- Modify: `src/modules/control/server.ts`
- Test: `tests/unit/control-opening.test.ts`

**Interfaces:**

- Consumes: tipos de la Tarea 2; `redsysConfig`, `checkoutTestMode` de `@/modules/payments/server`; `BACKUP_STALE_HOURS`, `hoursSince`, `migrationDiff`, `REPO_MIGRATIONS`; `listBackups`, `getSystemStatus` existentes.
- Produces:
  - `listMilestones(supabase): Promise<ControlMilestone[]>`.
  - `paymentCheck(env: Record<string, string|undefined>): CheckResult` (pura, exportada para la prueba; vive en `opening.ts` pero no toca la red): `VERCEL_ENV !== 'production'` → `unknown` «Solo se comprueba en Production»; `redsysConfig(env)` nulo → `pending` «Pago sin configurar»; entorno `test` → `pending` «Pago en pruebas (entorno test)»; `live` sin `WEB_CHECKOUT_TEST` → `ok` «Pago real activo».
  - `loadOpeningChecks(supabase, now: Date): Promise<Map<CheckKey, CheckResult>>` — `Promise.allSettled` de `admin_control_opening_facts`, `listBackups(supabase, 30)` y `getSystemStatus(supabase)`; cada fallo da `unknown` en sus claves y se registra con `console.error('[consola] comprobaciones', …)`.
  - `saveMilestone(_: ActionState, formData: FormData): Promise<ActionState>` — campos `id, title, description, targetOn, position, featured, archived` (checkbox `on`); alta → `redirect('/admin/control/hitos')`.
  - `deleteMilestone(_: ActionState, formData: FormData): Promise<ActionState>` — `id`; `redirect('/admin/control/hitos')`.
  - `saveTask` lee además `milestoneId` (uuid o vacío), `criterion` (checkbox) y `checkKey` (`CHECK_KEYS` o vacío); si `criterion` sin hito → `fail('Un criterio tiene que pertenecer a un hito.')`.

- [ ] **Step 1: Pruebas** de `paymentCheck` con los cuatro casos de arriba (env de prueba con `REDSYS_MERCHANT_CODE='999008881'`, `REDSYS_TERMINAL='1'`, una clave base64 válida de 32 bytes, `REDSYS_ENVIRONMENT`, `VERCEL_ENV`, `WEB_CHECKOUT_TEST`), y que ningún `detail` contiene el valor de la clave.
- [ ] **Step 2:** `pnpm vitest run tests/unit/control-opening.test.ts` → FAIL.
- [ ] **Step 3:** Implementar; validar con zod como el resto de `actions.ts`; `refresh()` también revalida `/admin/control/hitos`.
- [ ] **Step 4:** `pnpm vitest run tests/unit && pnpm exec tsc --noEmit` → PASS.
- [ ] **Step 5: Commit** `Consola: comprobaciones de la apertura y acciones de hitos`.

### Task 4: Pantallas de hitos y tareas

**Files:**

- Create: `src/app/admin/control/hitos/page.tsx`, `hitos/nuevo/page.tsx`, `hitos/[id]/page.tsx`
- Create: `src/modules/control/ui/ProgressBar.tsx`, `src/modules/control/ui/CriterionDot.tsx`, `src/modules/control/ui/MilestoneCard.tsx`
- Modify: `src/modules/control/ui/ControlForms.tsx` (`MilestoneForm`; `TaskForm` con hito, criterio y comprobación)
- Modify: `src/modules/control/ui/ConsoleNav.tsx` (`{ href: '/admin/control/hitos', label: 'Hitos', group: 'Proyecto' }` antes de Tareas)
- Modify: `src/app/admin/control/tareas/page.tsx`, `tareas/nueva/page.tsx`, `tareas/[id]/page.tsx`
- Modify: `src/modules/control/ui/index.ts`

**Interfaces:**

- Consumes: Tareas 2–3.
- Produces:
  - `ProgressBar({ done, total, label }: { done: number; total: number; label: string })` — `role="progressbar"` con `aria-valuenow/max` y `aria-label`; texto «5 de 12».
  - `CriterionDot({ state }: { state: CriterionState })` — punto de color + texto visible para lectores («No cuadra», «Hecho», «Hecho solo», «En curso», «Bloqueada», «Vencida», «Pendiente», «Sin dato»); verde `success`, rojo `danger`, ámbar `warning`, gris `fg-muted`.
  - `MilestoneCard({ milestone, progress, today, href })`.
  - Lista de hitos: `?ver=archivados` muestra los archivados; por defecto, solo los abiertos.
  - Tareas: `?hito=<id>|ninguno`; agrupadas por hito (orden de `sortMilestones`, «Sin hito» al final) cuando existe algún hito; cada fila muestra el hito y la marca «Criterio».
  - Ficha del hito: tareas agrupadas por estado, con `TaskDoneToggle`, y en los criterios su `CriterionDot` y el `detail` de la comprobación.
  - En la ficha de la tarea con `checkKey`: el `detail` actual de la comprobación y, si `auto_done`, el botón «Marcar como hecha».

- [ ] **Step 1:** Ampliar `tests/integration/control.spec.ts` con un test «control: hitos y criterios»: crear el hito «Hito e2e» destacado con fecha, crear una tarea criterio con comprobación «Formatos con peso» en ese hito, marcarla como hecha → en `/admin/control/hitos/<id>` sale «No cuadra» (la base de la CI tiene formatos sin peso); borrar el hito → la tarea sigue en `/admin/control/tareas?hito=ninguno`.
- [ ] **Step 2:** `pnpm build:local && pnpm test:e2e:local -- control.spec.ts --trace off` → FAIL.
- [ ] **Step 3:** Implementar pantallas y componentes.
- [ ] **Step 4:** Repetir el Step 2 → PASS; `pnpm check` → PASS.
- [ ] **Step 5: Commit** `Consola: pantallas de hitos y tareas por hito`.

### Task 5: Resumen con «Camino a…» primero

**Files:**

- Modify: `src/app/admin/control/page.tsx`
- Create: `src/modules/control/ui/OpeningPath.tsx`

**Interfaces:**

- Consumes: `listMilestones`, `loadOpeningChecks`, `milestoneProgress`, `criterionState`, `daysToTarget`, `ProgressBar`, `CriterionDot`, `MilestoneCard`.
- Produces: `OpeningPath({ milestone, tasks, checks, today }: { milestone: ControlMilestone | null; … })` — sin hito destacado: «Ningún hito destacado · Crear un hito →».

- [ ] **Step 1:** En `control.spec.ts`, ampliar el test de la Tarea 4: en `/admin/control` la primera sección es «Camino a «Hito e2e»», muestra «faltan N días» y la alerta «1 criterio no cuadra con los datos»; con la base de la CI sin ventas, la sección de negocio es la línea «Aún sin ventas registradas».
- [ ] **Step 2:** Ejecutar → FAIL.
- [ ] **Step 3:** Orden: `OpeningPath` → Alertas (+ «N criterios no cuadran», `danger`, enlace al hito) → Proyecto (cifras + hitos abiertos no archivados con `MilestoneCard` + Lo urgente + Próximas entregas) → Negocio (si `rows.every(r => r.soldUnits === 0)`: una línea con enlace a `/admin/control/negocio`; si no, como hoy). «Lo urgente» incluye los criterios `mismatch`.
- [ ] **Step 4:** Ejecutar → PASS; `pnpm check` → PASS.
- [ ] **Step 5: Commit** `Consola: el Resumen empieza por el camino a la apertura`.

### Task 6: Consola en el móvil (Resumen de proyecto, Hitos y Tareas)

**Files:**

- Modify: `src/app/admin/control/layout.tsx`
- Create: `src/modules/control/ui/ConsoleShell.tsx` (cliente, `usePathname`)
- Modify: `src/modules/control/ui/ConsoleNav.tsx` (exportar `MOBILE_SECTIONS`)
- Modify: `src/app/admin/control/page.tsx` (secciones de negocio con `hidden xl:block`, y en el móvil la línea «Ventas y beneficio, en ordenador»)
- Modify: `tests/integration/layout-audit.spec.ts`

**Interfaces:**

- Produces: `MOBILE_ROUTES = ['/admin/control', '/admin/control/hitos', '/admin/control/tareas'] as const` y `isMobileRoute(pathname: string): boolean` (exacta para `/admin/control`, prefijo para las otras) en `domain/labels.ts` o un `domain/mobile.ts` (puro, con prueba unitaria). `ConsoleShell` muestra por debajo de `xl`: barra superior (Consola, menú Resumen/Hitos/Tareas, salir) y el contenido si `isMobileRoute`, o el aviso «Solo en ordenador» con enlaces a las tres pantallas si no. En `xl` y más, el diseño de hoy sin cambios.

- [ ] **Step 1:** Prueba unitaria de `isMobileRoute` (`/admin/control` sí, `/admin/control/costes` no, `/admin/control/tareas/abc` sí, `/admin/control/hitos/nuevo` sí). En `layout-audit.spec.ts`, auditar `/admin/control`, `/admin/control/hitos` y `/admin/control/tareas` también a 390 y 768 px, y una pantalla de ordenador a 390 px que muestre el aviso. En `control.spec.ts`, a 390 px: marcar una tarea como hecha desde `/admin/control/tareas`.
- [ ] **Step 2:** Ejecutar → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `pnpm check` y `pnpm test:e2e:local -- control.spec.ts layout-audit.spec.ts --trace off` → PASS. Capturas a 390, 768, 1280 y 1440 px revisadas a ojo (deviceScaleFactor 1).
- [ ] **Step 5: Commit** `Consola: hitos y tareas en el móvil`.

### Task 7: Carga de datos y documentación

**Files:**

- Create: `supabase/data/20261209_control_hitos_tareas.sql`
- Delete: `supabase/data/20261010_control_inicial.sql`
- Modify: `docs/DECISIONS.md` (§203), `docs/STATUS.md`, `docs/ADMIN_OPERATIONS.md`, `docs/DATABASE.md`; regenerar el índice de ayuda del ayudante si su script lo pide (`src/modules/assistant/domain/help-index.generated.ts`).

**Interfaces:**

- La carga: idempotente por título (`where not exists`); hitos «Abrir la venta online» (`featured`, `target_on '2026-12-16'`, posición 1), «Después de abrir» (2) y «Producción y mantenimiento» (3); tareas con `milestone_id` por subconsulta de título.
- Tareas de «Abrir la venta online» (criterios = «Criterios para anunciar la venta» de `PLAN_APERTURA.md`): pase a producción de BBVA [Cliente, alta, criterio, `payment_live`]; pedido de prueba completo en Production (V2) [Cliente, alta, criterio]; poner la clave real, `live` y quitar `WEB_CHECKOUT_TEST` [Yo, alta, criterio, `payment_live`]; cancelar los pedidos de prueba 1002–1006 [Cliente, criterio, `test_orders`]; pesar los formatos (S1) [Cliente, alta, criterio, `weights`]; medir la caja y subir el peso máximo a 5 kg (S2) [Cliente, criterio, `max_weight`]; confirmación escrita de Correos para UN1266 (V3) [Cliente, alta, criterio]; comprobar el checkout con un perfume pesado (S3) [Yo, criterio, `shipping_on`]; asesoría: textos, factura o ticket y arbitraje (V4) [Cliente, alta, criterio]; Firewall de Vercel (S4) [Yo, criterio]; limpieza de secretos (S5) [Yo, alta, criterio]; proteger `main` (S6) [Yo]; compra real pequeña y devolución [Cliente, criterio]; decidir `SEO_INDEXING` [Cliente].
- «Después de abrir»: costes de compra y márgenes; fotos propias o con derechos para el feed; IDs de analítica tras la asesoría; Baleares cuando Correos confirme el barco; contrato propio con Correos y primera factura; envío gratis temporal (`claude/epic-fermat-o5afnx`); formulario de contacto y cuentas de cliente; contenido de los 4 lotes de la factura 2937; PVP y foto de los borradores; quitar `ANTHROPIC_API_KEY` de Vercel.
- «Producción y mantenimiento»: proyecto `atelier-prod` con copias; dominio en la configuración de Auth de Supabase; base aislada `atelier-test` (`codex/entorno-pruebas-aislado`); proveedores reales (Compras → Proveedores); decisiones de las fases R y S.
- Cada tarea lleva en `notes` su procedencia («PLAN_APERTURA 27/11, S1»; «STATUS 07/12»…). **Antes de escribirla, comprobar en `STATUS.md` y `PLAN_APERTURA.md` que no consta como hecha**; lo que conste como hecho no se carga.
- Entregas: una por sección de `STATUS.md` con PR fusionada (de la #9 a la #72), `status 'accepted'` si consta fusionada, `delivered_on` = fecha de la sección y `reference` = URL de la PR; importes y facturación vacíos. Comprobar números y fechas con `gh api repos/albertnieves/adhara-web/pulls?state=closed&per_page=100&page=N`.

- [ ] **Step 1:** Escribir el archivo y aplicarlo en local: `psql "$(pnpm exec supabase status -o env | …DB_URL)" -f supabase/data/20261209_control_hitos_tareas.sql` dos veces → la segunda no inserta nada (contar filas antes y después).
- [ ] **Step 2:** Revisar en local `/admin/control` con esos datos (captura a 1440 y 390 px).
- [ ] **Step 3:** Documentación (DECISIONS §203: hitos, criterios, comprobaciones, móvil parcial, carga del 09/12 y retirada de la del 10/10).
- [ ] **Step 4:** `pnpm check`, `pnpm format:check`, `pnpm scan:secrets` → PASS.
- [ ] **Step 5: Commit** `Consola: carga de hitos, tareas y entregas, y documentación (§203)` y push.

### Task 8: Aplicar en `atelier-dev` (solo con permiso)

- [ ] **Step 1:** Pedir permiso al usuario para (a) la migración `20261209120000_control_milestones` y (b) la carga `20261209_control_hitos_tareas.sql` en `atelier-dev`.
- [ ] **Step 2:** Con permiso: aplicar la migración en un bloque todo o nada que se pare si la última versión no es `20261205120000` (como en §141) y registrarla con la misma versión; después, la carga.
- [ ] **Step 3:** Comprobar en solo lectura: la tabla con RLS sin acceso de `anon`/`authenticated`, `control_export_tables` con la tabla nueva, los recuentos de hitos/tareas/entregas, y que los avisos de seguridad de Supabase no la mencionan.
- [ ] **Step 4:** Anotar en `STATUS.md` lo aplicado y comprobado; commit y push.

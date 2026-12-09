# Consola: hitos y camino a la apertura — diseño

Fecha: 09/12/2026 · Rama: `claude/kind-goodall-0rwjkx` · Estado: aprobado por el usuario el 09/12/2026.

## 1. Intención y porqué

El usuario quiere **seguir el proyecto desde la consola** (`/admin/control`, «el CRM») en lugar de desde `STATUS.md` y `PLAN_APERTURA.md`: ver de un vistazo qué falta, qué bloquea la apertura y cómo avanza, también desde el móvil. Pide que sea **más visual y más útil**, y que se carguen las tareas pendientes reales.

Hoy la parte de proyecto es una lista plana de tareas y otra de entregas, **las dos vacías en `atelier-dev`** (la carga del 10/10 nunca se aplicó y está desfasada). El Resumen empieza por el negocio aunque aún no hay ventas. La apertura se planificó para el 30/11 y, comprobado el 09/12 en la base, sigue pendiente: 0 de 50 formatos con peso, peso máximo 1 kg y el pedido de prueba 1006 sin pagar.

## 2. Decidido con el usuario (09/12)

- **Hitos con barra de progreso y «Camino a la apertura»** arriba del Resumen. No entran «Esperando a terceros», bitácora por tarea ni tablero por estado.
- **Cobros:** se mantienen importes, facturación y balance de las entregas.
- **Móvil:** Tareas, Hitos y la parte de proyecto del Resumen se ven y se usan en el móvil; el resto de la consola sigue siendo de ordenador.
- **Resumen:** primero el proyecto, después el negocio; los bloques de negocio salen en una línea mientras estén a cero.
- **Enfoque B:** hitos editables + criterios marcados en las tareas + **comprobaciones automáticas** con los datos reales donde se puedan medir.

## 3. Objetivos, no objetivos y antiobjetivos

**Objetivos**

- Saber en cinco segundos cuánto falta para abrir y qué lo bloquea.
- Agrupar las tareas por hitos con su progreso, fecha objetivo y días que quedan.
- Que el semáforo de la apertura **no pueda mentir**: si una tarea medible está marcada como hecha pero los datos dicen otra cosa, se ve.
- Marcar tareas como hechas desde el móvil.
- Dejar cargadas las tareas pendientes reales y el historial de entregas.

**No objetivos**

- Bitácora, terceros, tablero, dependencias entre tareas, subtareas (descartados por el usuario).
- Sincronizar con GitHub (las entregas se cargan una vez; después se editan a mano).
- Notificaciones o correos.
- Llevar al móvil Negocio, Productos, Costes, Copias, Estado o Calidad.

**Antiobjetivos**

- Que el semáforo diga «listo para abrir» sin que lo esté.
- Que salga en la consola el valor de un secreto (solo «configurado o no» y el entorno `test`/`live`, que no es secreto).
- Cargar tareas inventadas: cada tarea cargada cita su procedencia (documento y fecha).
- Tocar el checkout, los pagos o los envíos: la consola solo los **lee**.

## 4. Restricciones

- `AGENTS.md`/`CLAUDE.md`: TypeScript estricto sin `any`; lógica en `src/modules/control/` (`domain/` puro, `server/` con `server-only`); Server Components por defecto; panel solo en español.
- Seguridad: las tablas nuevas van en `internal`; se accede solo con funciones `admin_control_*` que exigen `business.control` (MFA) como las demás; pgTAP de autorización.
- Base: migración nueva en `supabase/migrations/`, probada en local (pgTAP, `check-db-types`, `db lint`) y aplicada en `atelier-dev` **solo con permiso del usuario**, con la misma versión (DECISIONS §141). Carga de datos en `supabase/data/`, idempotente, también con permiso.
- Diseño: tokens y componentes del sistema de diseño (`DESIGN_SYSTEM.md`), tono oscuro de la consola, controles de 44 px, axe sin infracciones.
- Sin librerías nuevas.

## 5. Enfoques considerados

| Enfoque                                         | A favor                                    | En contra                               |
| ----------------------------------------------- | ------------------------------------------ | --------------------------------------- |
| A. Hitos editables, semáforo manual             | Simple, sirve para cualquier hito          | El semáforo solo sabe lo que se le dice |
| **B. A + comprobaciones automáticas (elegido)** | El semáforo contrasta con los datos reales | Más código; lee datos de pagos y envíos |
| C. Hitos fijos en el código                     | Lo más rápido, sin migración               | No se pueden crear hitos desde el panel |

## 6. Diseño

### 6.1 Datos (migración `20261209120000_control_milestones.sql`)

**`internal.control_milestones`**

| Campo                                    | Tipo                | Notas                                                                                        |
| ---------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------- |
| `id`                                     | uuid pk             |                                                                                              |
| `title`                                  | text 1–120          |                                                                                              |
| `description`                            | text ≤ 1000, null   |                                                                                              |
| `target_on`                              | date, null          | Fecha objetivo                                                                               |
| `position`                               | integer             | Orden en la lista                                                                            |
| `featured`                               | boolean, default no | El hito del semáforo del Resumen. **Como mucho uno** (índice único parcial `where featured`) |
| `archived`                               | boolean, default no | Hitos cerrados: fuera de la lista por defecto                                                |
| `created_by`, `created_at`, `updated_at` |                     | Como las otras tablas del control                                                            |

**`internal.control_tasks`**, tres columnas nuevas:

- `milestone_id uuid null references internal.control_milestones on delete set null`.
- `criterion boolean not null default false`: la tarea es criterio para cerrar su hito. Solo tiene sentido con hito (check `not criterion or milestone_id is not null`).
- `check_key text null`, con check sobre la lista de comprobaciones de §6.2.

**Funciones** (todas `security definer`, `private.require_business_control()`, auditoría en `public.audit_log` como las existentes):

- `admin_control_milestones()` — lista.
- `admin_control_save_milestone(p_id, p_title, p_description, p_target_on, p_position, p_featured, p_archived)` — al marcar uno como destacado, quita la marca del anterior en la misma transacción.
- `admin_control_delete_milestone(p_id)` — sus tareas quedan sin hito y sin `criterion`.
- `admin_control_tasks()` y `admin_control_save_task(...)` — se recrean (cambia la firma y el tipo devuelto) con `milestone_id`, `criterion` y `check_key`. `admin_control_set_task_status` no cambia.
- `admin_control_opening_facts()` — solo lectura; devuelve una fila con los datos de las comprobaciones que están en la base: formatos publicados y con peso, peso máximo con envío, zona peninsular activa y servicios de envío activos en ella, pedidos web en «esperando pago». Sin datos personales.

pgTAP (nuevo `supabase/tests/database/NN_control_milestones.test.sql`): sin `business.control` todas dan `forbidden`; `anon` y `authenticated` sin acceso a las tablas; un solo destacado; borrar un hito deja las tareas sin hito ni criterio; `check_key` desconocido falla; `criterion` sin hito falla; las facts cuentan bien con datos de prueba.

### 6.2 Comprobaciones automáticas (`domain/opening-checks.ts`, puro, y `server/opening.ts`)

Cada comprobación da `ok`, `pendiente` o `sin_dato` (la lectura falló) y una frase con el dato:

| Clave          | Cómo se mide                                                                                                                                                                                                                | Ejemplo de frase                     |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| `payment_live` | `redsysConfig()` no nulo, entorno `live` y sin `WEB_CHECKOUT_TEST` (solo en el servidor; se expone el estado). Mide el despliegue que se está viendo: fuera de Production da `sin_dato` («Solo se comprueba en Production») | «Pago en pruebas (entorno test)»     |
| `weights`      | formatos publicados con peso / formatos publicados                                                                                                                                                                          | «0 de 50 formatos con peso»          |
| `max_weight`   | peso máximo con envío ≥ 5 kg, como pide el plan del 27/11 (S2)                                                                                                                                                              | «Peso máximo con envío: 1 kg»        |
| `shipping_on`  | zona península activa y al menos un servicio activo para ella                                                                                                                                                               | «Correos · Paq Estándar activo»      |
| `test_orders`  | 0 pedidos en «esperando pago» con más de 24 h (los de prueba se cancelan antes de abrir)                                                                                                                                    | «4 pedidos sin pagar de más de 24 h» |
| `backups`      | última copia diaria correcta en < `BACKUP_STALE_HOURS`                                                                                                                                                                      | Reutiliza lo del Resumen             |
| `migrations`   | 0 migraciones del código sin aplicar                                                                                                                                                                                        | Reutiliza `migrationDiff`            |

Lo que no se puede medir (confirmación escrita de Correos, asesoría, Firewall, GitHub) se queda manual.

**Estado de cada criterio en el semáforo**:

- **Verde**: tarea hecha y (sin comprobación o comprobación `ok`).
- **Rojo «no cuadra»**: tarea hecha y comprobación `pendiente` → «Marcada como hecha, pero: 0 de 50 formatos con peso».
- **Verde «hecho solo»**: comprobación `ok` con la tarea aún abierta → se ofrece «Marcar como hecha».
- **Ámbar**: en curso. **Rojo**: bloqueada o vencida. **Gris**: pendiente.

Progreso del hito = criterios en verde / criterios. Si un hito no tiene criterios, cuenta todas sus tareas.

### 6.3 Pantallas

**Resumen (`/admin/control`)**, en este orden:

1. **Camino a {hito destacado}**: barra de progreso, «7 de 12 criterios», fecha objetivo y «faltan N días» o «pasada hace N días», y la lista de criterios con su punto de color, responsable, dato vivo y enlace a la tarea. Sin hito destacado: una línea que invita a crear uno.
2. **Alertas** (las de hoy, más «N criterios no cuadran con los datos»).
3. **Proyecto**: las cuatro cifras de ahora, los hitos abiertos con su barra, «Lo urgente» y «Próximas entregas».
4. **Negocio**: igual que ahora; si en los 12 meses no hay ventas, una sola línea «Aún sin ventas registradas · Ventas y beneficio →».

```
CAMINO A «ABRIR LA VENTA ONLINE»            objetivo 15/12 · faltan 6 días
[██████████░░░░░░░░░░░░░░]  5 de 12 criterios
● Pase a producción de BBVA        Cliente   Pago en pruebas (entorno test)
● Pesar los formatos               Cliente   0 de 50 formatos con peso
▲ Pesar los formatos — marcada como hecha, pero 0 de 50 con peso   (no cuadra)
● Confirmación escrita de Correos  Cliente   manual
● Next.js 16.4.5 en producción     Yo        hecho
```

**Hitos (`/admin/control/hitos`, nuevo, en el menú bajo «Proyecto»)**: tarjetas con título, fecha, barra, recuento por estado y el destacado arriba; filtro «Archivados». `nuevo` y `[id]` para crear y editar (con «Destacar en el Resumen» y «Archivar»). La ficha del hito lista sus tareas agrupadas por estado, con el botón de marcar hecha.

**Tareas**: filtro por hito además de los de ahora; en la lista, el hito y la marca de criterio; con «agrupar por hito» como vista por defecto cuando hay hitos. El formulario añade **Hito**, **Criterio para cerrar el hito** y **Comprobación automática** (selector con las claves de §6.2 y «Ninguna»).

**Móvil (< 1280 px)**: la consola deja de mostrar solo el aviso. Una barra superior con «Consola», el menú reducido (Resumen, Hitos, Tareas) y salir. En el Resumen se ven «Camino a…», Alertas y Proyecto; Negocio, en una línea con «en ordenador». Hitos y Tareas se ven enteros; las demás pantallas siguen con el aviso «Solo en ordenador», ahora con enlaces a lo que sí se ve. Controles de 44 px, sin desbordes a 390 px.

**Quitar**: `supabase/data/20261010_control_inicial.sql` (nunca se aplicó y está desfasada); la sustituye la carga de §6.4.

### 6.4 Carga de datos (`supabase/data/20261209_control_hitos_tareas.sql`)

Idempotente (por título), sin importes, con la procedencia en las notas («PLAN_APERTURA 27/11, V1», «STATUS 07/12»…). Se aplica en `atelier-dev` solo con permiso.

- **Hitos**: «Abrir la venta online» (destacado), «Después de abrir» y «Producción y mantenimiento».
- **Tareas** (unas 25), del plan del 27/11 y de `STATUS.md`, **quitando lo que ya consta como hecho** (Next.js 16.4.5, zonas del texto legal, MFA de las dos cuentas, dominio, plan Pro…), con su comprobación automática donde la haya. Los criterios de «Abrir la venta online» son los de «Criterios para anunciar la venta» de `PLAN_APERTURA.md`.
- **Entregas**: las PR fusionadas desde la #9, agrupadas como en `STATUS.md` (una entrega por sección con PR), con `delivered_on` y la URL de la PR como referencia; importes y facturación vacíos, los completa el usuario.

### 6.5 Documentación

`DECISIONS.md` §203; `STATUS.md` (nueva sección y «Pendiente del usuario» remite a la consola como fuente de los pendientes); `ADMIN_OPERATIONS.md` (hitos, criterios, comprobaciones y móvil); `DATABASE.md` (tabla y columnas nuevas); el índice de ayuda del ayudante se regenera si su guía cambia.

### 6.6 Verificación

`pnpm check`; pgTAP completo; `check-db-types`; `db lint`; `pnpm test:e2e:local` con `control.spec.ts` ampliado (crear hito, destacarlo, tarea criterio con comprobación, semáforo «no cuadra», marcar hecha en el móvil a 390 px) y `layout-audit` de las pantallas nuevas a 390, 768, 1280 y 1440 px; capturas revisadas.

## 7. Lo que queda a quien lo construya

- Nombres internos, reparto en componentes y la forma exacta de las tarjetas, dentro del sistema de diseño.
- Cómo se resuelve el menú móvil (componente de cliente con `usePathname` o por página), siempre que las pantallas de ordenador no cambien.
- Agrupación exacta de las entregas a partir de `STATUS.md`.

## 8. Respuestas del usuario (09/12)

- Fecha objetivo de «Abrir la venta online»: **16/12/2026** («en 1 semana»).
- Responsable de las tareas del «Titular»: «yo o cliente». Criterio aplicado (decisión de Claude, editable en la consola): **Cliente** para lo del negocio (BBVA, Correos, asesoría, pesar formatos, medir la caja); **Yo** para lo técnico (Vercel, Firewall, secretos, GitHub, código).

## 9. Ampliación tras investigar los mejores CRM y gestores (09/12, a petición del usuario)

El usuario pide «profesional y ultra mejorado», integrar lo mejor de los CRM y tenerlo como app en el móvil. Decisiones de Claude (el usuario delegó el cómo):

| Idea de referencia                                      | De dónde                 | Cómo entra aquí                                                                                                                                                                                                                                                                                                             |
| ------------------------------------------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Salud del proyecto: «En marcha / En riesgo / Retrasado» | Linear (project updates) | **Automática** por hito: retrasado si pasó la fecha sin completar; en riesgo si un criterio está bloqueado o «no cuadra», o si el trabajo que falta supera al tiempo que queda; si no, en marcha. Sale en la tarjeta del hito y en «Camino a…».                                                                             |
| Gráfico _burn-up_ con previsión de fin                  | Jira / Linear            | En la ficha del hito destacado: alcance (tareas creadas) frente a hechas por día, y fecha prevista por extrapolación lineal del ritmo de los últimos 14 días.                                                                                                                                                               |
| «Mis tareas» / «Today»                                  | Asana, HubSpot           | Pantalla **Hoy** (`/admin/control/hoy`): vencidas, para hoy, esta semana, estancadas y criterios que no cuadran. Es la portada en el móvil.                                                                                                                                                                                 |
| Tratos «podridos» (_rotting_)                           | Pipedrive                | Tareas **estancadas**: abiertas en curso o bloqueadas sin cambios en 7 días; etiqueta «Sin movimiento hace N días».                                                                                                                                                                                                         |
| Línea de actividad                                      | HubSpot                  | **Actividad reciente** del control a partir de `audit_log` (alta, cambio de estado, borrado de tareas e hitos), en el Resumen y en la ficha del hito.                                                                                                                                                                       |
| Alta rápida                                             | Linear                   | Campo «Añadir tarea» arriba de Hoy, Tareas y la ficha del hito (título + hito; el resto por defecto).                                                                                                                                                                                                                       |
| App en el móvil                                         | —                        | **App instalable (PWA)** de la consola: manifiesto con `scope` y `start_url` en `/admin/control/hoy`, pantalla completa, icono y tema oscuro; aviso de cómo instalarla en iPhone. Datos en vivo con la misma sesión, MFA y permisos (un artefacto aparte copiaría datos privados fuera de la base y se quedaría desfasado). |

Descartado: hill charts de Basecamp (piden mover a mano cada tarea; poco valor con una sola persona) y notificaciones (fuera de alcance).

Cambios de datos por la ampliación: `admin_control_tasks()` devuelve también `updated_at`; nueva `admin_control_activity(p_limit integer default 30)` (solo lectura de `audit_log` con `entity in ('control_task','control_milestone')`, exige `business.control`). Las acciones de hitos registran `control.milestone_created/updated/deleted`.

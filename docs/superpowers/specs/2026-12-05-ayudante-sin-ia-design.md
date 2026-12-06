# Ayudante del panel sin IA de pago — diseño

Fecha: 05/12/2026 · Rama: `claude/festive-volta-nphbp0` · Estado: pendiente de aprobación del usuario.

## 1. Intención y porqué

El titular quiere un **ayudante interno que conozca todo el sistema**: que responda preguntas del inventario, explique cómo funciona el panel y **ejecute órdenes** escritas en lenguaje normal («han entrado 50 de Mandarin Sky», «retira 2 de Khamrah, rotos», «rebaja un 15 % los perfumes de otoño»), para hacer lo del panel de forma más cómoda.

El motivo de quitar Claude es **el coste**: no quiere pagar por cada consulta. Por eso el ayudante entiende las órdenes con **lógica propia en TypeScript**, dentro de la web, sin servicios externos de IA.

## 2. Objetivos, no objetivos y antiobjetivos

**Objetivos**

- Coste cero por consulta: ni Claude ni otra IA de pago o gratuita externa.
- Entender las frases habituales del equipo en español, con tolerancia a erratas y a cómo se escriben los nombres de los perfumes.
- Ejecutar acciones reales con los mismos permisos, MFA, validaciones y funciones SQL que el panel.
- Antes de cambiar nada, enseñar exactamente qué hará y esperar confirmación.
- Responder dudas del panel con la guía (`docs/ADMIN_OPERATIONS.md`) y enlazar a la pantalla.

**No objetivos (primera versión)**

- Devolver dinero, borrar productos, costes y márgenes como respuesta, equipo y permisos, publicar textos.
- Conversación con memoria libre («¿y el de 50?» sin contexto). Solo se resuelven las aclaraciones que el propio ayudante pregunta (botones).
- Catalán o inglés: el panel está solo en español.
- Promociones automáticas por temporada (se eligió precio tachado; ver §5).

**Antiobjetivos (sería un fracaso aunque funcione)**

- Que ejecute algo distinto de lo que se pidió: si duda entre dos perfumes o dos formatos, **pregunta**; nunca elige por su cuenta.
- Que cambie algo sin confirmación, o que un doble clic registre la entrada dos veces.
- Que se salte permisos, MFA o reglas (Ómnibus, motivo obligatorio, stock negativo) que el panel aplica.
- Que invente cifras o responda «de memoria»: toda cifra sale de una lectura real.
- Que muestre costes o márgenes a quien no tiene `pricing.view_cost`.

## 3. Restricciones

- Reglas de `AGENTS.md`/`CLAUDE.md`: TypeScript estricto sin `any`, lógica en `src/modules/assistant/` (`domain/` puro, `server/` con `server-only`), Server Components por defecto, sin clave privilegiada en el ayudante, dinero en céntimos y porcentajes en puntos básicos.
- **Sin librerías nuevas**: el intérprete, la búsqueda aproximada y el buscador de la guía se escriben a mano (no se instalan librerías por anticipación).
- Se rompe a propósito la regla «el asistente solo lee» (DECISIONS §15 y §79): se deja escrita la nueva decisión en `docs/DECISIONS.md` (§201) y se sustituye la prueba que lo impedía por otra que garantiza que **interpretar y previsualizar nunca escriben** y que **solo la confirmación escribe**, y siempre con la sesión de quien confirma.
- Precio tachado sujeto a Ómnibus: el precio anterior no puede superar el más bajo de los últimos 30 días (`reviewPriceChange`, `omnibus_reference_exceeded`). Los cambios ≥ 20 % piden confirmación expresa (`large_change`, política actual).
- Rebajas masivas con el máximo actual de 300 formatos por cambio (`MAX_BULK_ROWS`).
- El dictado por voz usa el reconocimiento del navegador (Chrome): gratis, pero el audio lo procesa el servicio de Google. Se avisa la primera vez que se pulsa el micrófono.
- No se ejecuta `supabase db reset` contra `atelier-dev`. La migración nueva se aplica en remoto con el conector y la misma versión que en `supabase/migrations/`, y solo con el visto bueno del usuario.

## 4. Enfoques considerados

| Enfoque                          | Qué es                                                                                             | Pros                                                                  | Contras                                                                                                            | Decisión                   |
| -------------------------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | -------------------------- |
| **A. Intérprete propio**         | Reglas y vocabulario en TypeScript + búsqueda aproximada en el catálogo real + buscador de la guía | Coste 0, instantáneo, predecible, probado con Vitest, sin datos fuera | Solo entiende lo previsto; cada acción nueva se programa                                                           | **Elegido por el usuario** |
| B. IA libre alojada por nosotros | Modelo abierto en servidor propio con GPU o en el navegador (WebGPU)                               | Entiende frases libres                                                | Vercel no lo ejecuta: coste fijo mensual de GPU, o descarga de 1–2 GB y lentitud/imprecisión en el PC de la tienda | Descartado                 |
| C. Planes gratuitos de otras IA  | Gemini, Groq… en su capa gratuita                                                                  | Sin coste por consulta hoy                                            | Datos de la tienda fuera, límites que cambian, pueden empezar a cobrar                                             | Descartado                 |

## 5. Lo decidido por el usuario

1. Enfoque A, sin IA de pago (ni el chat ni el resumen del informe diario).
2. «Rebaja un 15 % a X» = **precio tachado**: el PVP baja y el precio anterior queda en `compare_at_price_cents`. Se ve en la web, el Mostrador y el feed de Google. «Quita la rebaja de X» la deshace.
3. Primera versión con todas estas capacidades y extras:

**Consultas**

- Stock de un perfume, casa o formato; agotados y bajo mínimo.
- Movimientos («¿qué entró ayer?»), ventas en unidades por periodo y más vendidos.
- Reposición propuesta e informe del día.
- Pedidos web: estado de un pedido por número y pendientes de enviar.
- Dudas del panel («¿cómo se hace una devolución?») con la guía y enlace a la pantalla.

**Acciones (todas con confirmación)**

- Entrada de stock («han entrado 50 de Mandarin Sky»).
- Retirar unidades con motivo: rotura/merma (`DAMAGE_LOSS`), tester (`TESTER_ALLOCATION`), otro (`MANUAL_ADJUSTMENT` negativo). Si no dice el motivo, lo pregunta con botones.
- Recuento («de X hay 8»), como Inventario → Recuento.
- Rebaja de un % con precio tachado para un grupo (temporada, casa, familia olfativa o lista de perfumes) y quitarla.
- Cambiar el aviso de stock bajo de un formato.

**Extras**

1. Deshacer la última acción.
2. Historial de órdenes (quién, qué dijo, qué se ejecutó).
3. Varias líneas en una orden («entran 50 de Mandarin Sky, 20 de Khamrah y 12 de Asad»).
4. Dictado por voz (Chrome).
5. Sugerencias mientras se escribe y órdenes de ejemplo.
6. Atajo Ctrl + K (⌘ + K en Mac) para abrirlo desde cualquier pantalla del panel.

## 6. Diseño

### 6.1 Flujo

```
texto ──► interpretar (puro) ──► Orden estructurada
                                   │
             ┌─────────────────────┼──────────────────────┐
         consulta              acción                 no entendida / ambigua
             │                    │                         │
     leer y responder    previsualizar (lee, no escribe)   sugerencias o botones
                                  │                         de aclaración
                         tarjeta con lo que hará
                                  │ Confirmar
                         ejecutar (escribe, con sesión,
                         permiso, MFA e idempotencia)
                                  │
                         resultado + «Deshacer» + historial
```

### 6.2 Intérprete (`domain/`, puro y probado)

- **Normalización**: minúsculas, sin tildes, signos fuera, números en palabra a cifra («cincuenta» → 50, «una docena» → 12, 0–1000), «%», «por ciento» y «por cien».
- **Intenciones**: tabla de patrones por intención (verbos y expresiones: «han entrado / llegan / recibido / entran», «retira / quita / rotos / merma / para tester», «hay / cuento / recuento», «rebaja / descuento / pon al -15 %», «quita la rebaja», «aviso / mínimo / avisa cuando queden», «cuánto queda / stock de», «qué entró / movimientos», «qué se vendió / más vendidos», «qué pido / reposición», «informe», «pedido 1043 / pendientes de enviar», «cómo / dónde / para qué»). Puntuación por coincidencias. Si dos intenciones empatan, se pregunta.
- **Entidades**: cantidad, porcentaje, motivo, fechas («hoy», «ayer», «esta semana», «últimos N días», «en noviembre», fechas `dd/mm`), formato (`100 ml`, «el de 100»), número de pedido y **selector de grupo** (temporada: primavera/verano/otoño/invierno → `seasons` de `product_scent_profiles`; familia: nombres de `SCENT_FAMILY_NAMES` y sus adjetivos, como «amaderados»; casa; lista separada por comas o «y»; «todos»).
- **Varias líneas**: una orden de entrada, retirada o recuento se parte por comas, «y» o saltos de línea en líneas `{cantidad, perfume, formato?}`.
- **Resultado**: unión discriminada `Command` = `query.*` | `action.*` | `clarify` (con opciones) | `unknown` (con hasta 3 sugerencias de órdenes de ejemplo parecidas).

### 6.3 Búsqueda de perfumes (`domain/` + lectura en `server/`)

- Directorio ligero leído con la sesión: producto, casa, formatos (etiqueta, ml, SKU), estado y alias normalizados. Sin precios de coste.
- Coincidencia por tokens + distancia de edición (Damerau-Levenshtein acotada) + trigramas, con prioridad a nombre exacto, luego a «casa + nombre» y luego a SKU. Escrito a mano, sin librerías.
- Reglas: **un único perfume** con puntuación clara → se usa; **varios** → botones para elegir; **varios formatos** y la frase no dice cuál → botones de formato (si el perfume tiene un solo formato activo, se usa sin preguntar). Nunca se elige solo ante la duda.

### 6.4 Consultas

Reutilizan las lecturas que ya usan las herramientas actuales (`tools.ts`): `listStock`, `listMovements`, `getStockWatch`, `collectDailyReport`, `getInventoryPeriod`, más `listWebOrders`/`getWebOrder` para pedidos. Cada consulta comprueba su permiso (`inventory.view`, `reports.view`, `orders.view`, `catalog.edit`). Si falta el permiso, se dice. La respuesta es **texto y tablas generados con plantillas** a partir de los datos, con enlaces a la pantalla. Los pedidos se muestran con número, estado, fecha, unidades y enlace, sin datos personales.

### 6.5 Ayuda del panel

- Un script (`scripts/build-assistant-help.ts`) parte `docs/ADMIN_OPERATIONS.md` por apartados y genera `src/modules/assistant/domain/help-index.generated.ts` (título, texto, palabras clave). Una prueba unitaria falla si el índice no coincide con la guía, para que nunca se quede desfasado.
- Búsqueda por puntuación de términos con sinónimos («devolver» ≈ «reembolso» ≈ «devolución»). La respuesta muestra el apartado (recortado a lo relevante) y un mapa de apartado → ruta del panel.
- El apartado «Asistente e informe diario» de la guía se reescribe para describir el ayudante nuevo.

### 6.6 Acciones: previsualizar y confirmar

- **Previsualizar** (no escribe): resuelve los perfumes y los formatos, lee los niveles o precios actuales y valida con el dominio existente (`applyMovement`, `reviewPriceChange`, `planBulkPriceChange`). Devuelve una tarjeta: líneas con «antes → después», avisos y bloqueos por línea.
- **Stock**: la confirmación vuelve a enviar la orden estructurada (no el texto) con un `requestId` por línea, generado al previsualizar. El servidor revalida con zod, comprueba `MOVEMENT_PERMISSIONS[tipo]` y llama a `admin_inventory_once` (idempotente: un doble clic no duplica). El recuento usa `kind: 'stocktake'` y el aviso, `admin_set_reorder_point`.
- **Rebaja**: la previsualización crea revisiones con `admin_review_price` (precio = PVP × (1 − %), `compare_at` = PVP actual). La confirmación aplica con `admin_apply_price_review`, que solo admite la revisión exacta y caducable que se enseñó. Se excluyen y se listan aparte los formatos ya rebajados, sin precio, sin historial o que Ómnibus bloquea. Si alguna línea pide confirmación (`large_change`, `below_cost`/`below_min_margin` solo con `pricing.view_cost`), la tarjeta muestra la casilla correspondiente.
- **Quitar rebaja**: para los formatos del grupo con `compare_at`, revisión con precio = `compare_at` y `compare_at` = null.
- Tras ejecutar, se revalidan las mismas rutas que las acciones del panel (`/admin` y la tienda).
- **Deshacer** la última acción ejecutada por esa persona, durante 30 minutos:
  - entrada → `MANUAL_ADJUSTMENT` negativo con motivo «Deshacer: …»;
  - retirada → `MANUAL_ADJUSTMENT` positivo;
  - recuento → ajuste con la diferencia contraria;
  - aviso → valor anterior;
  - rebaja o quitar rebaja → revisiones con los precios anteriores.

  Pasa por la misma previsualización y confirmación. Si el precio cambió después, no se deshace y se avisa.

### 6.7 Historial y registro

Migración nueva `public.assistant_commands`: `id`, `user_id`, `text` (≤ 500), `intent`, `payload jsonb` (orden estructurada y resultado, sin costes), `status` (`answered`, `previewed`, `executed`, `failed`, `not_understood`), `undoes_id` (referencia opcional) y `created_at`. Solo se inserta, con RLS: cada persona inserta y ve lo suyo con MFA, y `staff.manage` lo ve todo. Lleva pruebas pgTAP de autorización. Deshacer crea una fila nueva con `undoes_id`. El panel muestra el historial propio en `/admin/asistente`.

`assistant_usage` se conserva como histórico de la etapa con Claude y deja de recibir filas. La consola del titular (`/admin/control/asistente`) pasa a mostrar la actividad del ayudante: órdenes por día y tipo, acciones ejecutadas y deshechas, y **frases no entendidas** (para ampliar el vocabulario). Se quita el coste y los tokens, salvo como histórico.

### 6.8 Informe diario sin Claude

El resumen se redacta con plantillas a partir del mismo `DailyReport`, con las mismas reglas que tenía el prompt:

- primero lo urgente, con cifras y pantalla;
- una línea de actividad al final;
- máximo unas 140 palabras.

`summary_model` pasa a ser `'plantilla'`. La tarea programada y el botón «Guardar informe» siguen igual, y el botón «Guardar con resumen» deja de tener tope.

### 6.9 Interfaz

- `/admin/asistente`: el chat actual se sustituye por el del ayudante, con tarjetas de previsualización, botones de aclaración, «Confirmar», «Cancelar» y «Deshacer», el historial propio y órdenes de ejemplo según los permisos.
- **Ctrl + K / ⌘ + K** abre un panel lateral con el mismo ayudante en cualquier pantalla del panel (layout de `(panel)`).
- **Sugerencias al escribir**: plantillas de órdenes filtradas por lo escrito y autocompletado de nombres de perfume con el directorio (cargado una vez por sesión del panel).
- **Micrófono**: `SpeechRecognition` en `es-ES` si el navegador lo tiene. Escribe en la caja y no envía solo, para que se pueda corregir. Aviso de privacidad la primera vez.

### 6.10 Retirada de Claude

Se quitan:

- `@anthropic-ai/sdk` de `package.json` y del lockfile;
- `server/claude.ts`, `server/summary.ts`, `domain/prompts.ts` y los prompts;
- `ANTHROPIC_API_KEY` y `ASSISTANT_DAILY_LIMIT` de `.env.example`, del estado de variables de la consola (`env-status.ts`) y de la documentación;
- `assistant-pricing` (coste por tokens).

Se actualizan:

- `docs/ADMIN_OPERATIONS.md`, `docs/STATUS.md`, `docs/SECURITY.md` (la clave deja de existir);
- `CLAUDE.md`/`AGENTS.md`, si mencionan la dependencia;
- `docs/DECISIONS.md` §201.

El usuario podrá borrar `ANTHROPIC_API_KEY` de Vercel cuando se fusione.

### 6.11 Seguridad

- Endpoints del ayudante: `requirePermission('agent.use')` y, después, el permiso de cada consulta o acción. MFA como el resto del panel. Comprobación de origen como la ruta actual. Solo sesión de la persona, nunca clave privilegiada.
- El texto del usuario es dato: no se evalúa ni se interpola en SQL. Los nombres se comparan en memoria.
- Prueba estática que sustituye a la de «solo lee»: interpretar, consultar y previsualizar no llaman a funciones de escritura salvo `admin_review_price` (que solo crea una revisión sin efecto); solo el módulo de ejecución llama a `admin_inventory_once`, `admin_set_reorder_point` y `admin_apply_price_review`, y nadie usa `createJobClient`.

### 6.12 Pruebas

- **Unitarias (Vitest)**: tabla amplia de frases → `Command` (incluidas erratas, números en palabra, varias líneas, ambigüedades y frases no entendidas); búsqueda de perfumes; plan de rebaja y exclusiones; plantillas del informe; índice de la guía sincronizado; prueba estática de escritura.
- **pgTAP**: `assistant_commands` (inserta solo lo propio, sin MFA no ve nada, `staff.manage` ve todo, nadie actualiza ni borra).
- **E2E local**: entrada de stock con confirmación y deshacer; rebaja de un grupo con previsualización; aclaración por formato; Ctrl + K abre el ayudante; sin permiso se niega.
- `pnpm check`, `pnpm test:e2e`, `pnpm test:db`, `node scripts/check-db-types.ts` y `pnpm test:e2e:local`, como pide el protocolo.

## 7. Decisiones mías (el usuario puede corregirlas)

- **Formatos ya rebajados**: se excluyen de una rebaja nueva y se listan aparte, igual que el cambio masivo de precios (`excluded: 'on_sale'`). No se acumulan rebajas.
- **Redondeo de la rebaja**: por defecto, al céntimo exacto. Si la orden dice «acabado en ,95» o «redondeando a euros» (,00), se usan las terminaciones que ya tiene el cambio masivo (`PriceEnding`: `ends_95`, `ends_00`).
- **Alcance de la rebaja**: por defecto, solo perfumes **publicados** y formatos activos. Con «incluidos borradores», también los borradores.
- **Perfumes sin temporada**: no entran en una rebaja por temporada, y la tarjeta dice cuántos publicados se han quedado fuera por no tener perfil.
- **Deshacer**: solo la última acción propia y durante 30 minutos.
- Sin tope diario de órdenes, porque ya no hay coste. El historial permite ver el uso.

## 8. Lo que queda para quien construya

- Estructura interna de los patrones e intenciones, pesos y umbrales de la búsqueda aproximada (calibrados con las pruebas y el catálogo real).
- Si las ejecuciones reutilizan las acciones de servidor existentes extrayendo funciones compartidas, o llaman directamente a las mismas RPC con las mismas validaciones. Lo que no puede cambiar es que pasen por las mismas funciones SQL.
- Formato exacto de la respuesta de los endpoints (JSON o NDJSON) y nombres de archivos.
- Texto exacto de las plantillas, siguiendo `docs/DESIGN_SYSTEM.md` y el tono del panel.

## 9. Entrega

- Todo en `claude/festive-volta-nphbp0`, en pasos revisables, con PR solo si el usuario la pide.
- Pedir permiso al usuario antes de aplicar la migración en `atelier-dev`. Sin ella, el ayudante funciona sin historial ni deshacer: se muestra el aviso «historial no disponible».
- Informe final en español con las comprobaciones y sus resultados.

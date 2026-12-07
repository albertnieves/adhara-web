# Cosmética integrada — plan de implementación

> **Para agentes:** SUB-SKILL: superpowers:executing-plans (elegido: ejecución en la misma sesión, a petición del usuario «empieza con el código»). Pasos con casillas (`- [ ]`).

**Objetivo:** vender cosmética coreana y japonesa en una sección propia de la tienda, con la misma cesta, en el tono «porcelana».

**Arquitectura:** `products.kind` (`perfume` | `cosmetic`) con dos tablas propias (`product_cosmetic_details`, `product_cosmetic_translations`); las lecturas actuales filtran `perfume` por defecto y las nuevas leen `cosmetic`. Formatos, PVP, inventario, cesta, pedidos y envíos no cambian. Tonos nuevos `porcelain` y `celadon` en el sistema de diseño.

**Stack:** Next.js 16 (App Router, webpack), Supabase (Postgres 17, RLS, pgTAP), next-intl 4, Tailwind 4, zod 4, Vitest 5, Playwright 1.63.

**Diseño:** `docs/superpowers/specs/2026-12-07-cosmetica-integrada-design.md`

## Restricciones globales

- TypeScript estricto, sin `any`; `domain/` puro, `server/` con `server-only`; el cliente solo importa `index.ts`.
- Sin librerías nuevas. Sin datos de producto inventados: el único cosmético de ejemplo es el centinela de `tests/fixtures/test-db.sql` («(prueba)»).
- Tabla nueva de `public` ⇒ RLS + pgTAP + lista de la copia diaria (`private.control_export_tables`).
- Mensajes `es`, `ca` y `en` con las mismas claves; panel solo en español.
- Componentes solo con tokens semánticos; tonos nuevos en `globals.css` y `tokens.ts`, con la matriz AA.
- No se toca `src/modules/legal/content/` ni `LEGAL_UPDATED_AT` (decisión del usuario, §5.6 del diseño).
- La migración no se aplica en `atelier-dev` sin permiso del usuario; la PR no se fusiona antes.
- Valores del tono `porcelain`: surface `#f5f7f8`, raised `#ffffff`, sunken `#d3e3dd`, stage `#dfebe6`, fg `#12161b`, fg-muted `#4c5862`, border `#cfdcd7`, border-strong `#667480`, accent `#648d84`, accent-fg y focus `#355a52`, action `#2e4f48`. Tono `celadon`: surface `#2e4f48`, raised `#375a52`, sunken `#26433d`, fg `#f5f7f8`, fg-muted `#c9dbd5`, border `#46665f`, border-strong `#9fb9b2`, accent `#a9c8c0`, accent-fg y focus `#b8d3cc`, danger `#f6c1bb`, success `#b9e3c4`, warning `#f0d08f`, action `#f5f7f8`. (El acento de la maqueta, `#7fa59d`, no llegaba a 3:1 como estado activo: se oscurece a `#648d84`.)

## Foco de revisión

1. Un cosmético nunca aparece en colección, casas, catálogo/recorrido olfativo, carrusel ni feed como perfume, y `/es/perfume/<slug-de-cosmético>` da 404 (y al revés). → Tareas 3 y 10.
2. Sin cosmética publicada, `/es/cosmetica` da 404 y ni menú, ni pie, ni portada, ni mapa del sitio la enlazan. → Tareas 6 y 10.
3. La cesta con un perfume y un cosmético cotiza, enlaza cada línea a su ficha y crea el pedido. → Tareas 3 y 10.
4. Publicar un cosmético sin INCI, responsable, procedencia o textos en español falla con un mensaje claro en el panel. → Tareas 1 y 9.
5. Un cosmético no puede tener concentración, público ni escena 3D, ni un perfume datos de cosmética. → Tarea 1.

---

### Tarea 1: Migración, RLS, regla de publicación y pgTAP

**Archivos:**

- Crear: `supabase/migrations/20261207120000_cosmetics.sql`
- Crear: `supabase/tests/database/29_cosmetics.test.sql`
- Modificar: `src/lib/supabase/database.types.ts` (regenerado)

**Produce:** `products.kind`; `product_cosmetic_details(product_id, category, routine_step, origin_country, skin_types, pao_months, inci, responsible_person, updated_at)`; `product_cosmetic_translations(product_id, locale, texture, purpose, usage, warnings, updated_at)`; excepción `publish_requires_cosmetic_details`.

- [ ] **Paso 1:** escribir `29_cosmetics.test.sql` (patrón de `08_scent_newsletter.test.sql`): `kind` por defecto `perfume`; `check` rechaza `kind='cosmetic'` con concentración; disparador rechaza detalles en un perfume; categoría, paso (1–5), origen (`KR`, `JP`), tipos de piel y `pao_months` (1–60) validados; `kind` no cambia tras crear (`kind_is_immutable`); publicar un cosmético sin detalles, sin `product_sources` o sin textos `es` falla con `publish_requires_cosmetic_details`, y con todo, publica; anon lee detalles y textos solo de publicados; personal lee borradores; `viewer` no escribe; `store_admin` con aal2 escribe; ambas tablas en `private.control_export_tables()`.
- [ ] **Paso 2:** `pnpm exec supabase test db` → falla (tablas inexistentes).
- [ ] **Paso 3:** escribir la migración: columna, `check`, índice `(kind, status, position)`, disparador de inmutabilidad, tablas con `set_updated_at` y `audit_catalog_change`, RLS y grants como `product_scent_profiles`/`product_translations` (escritura de detalles con `catalog.edit`; de textos con `catalog.edit` o `content.edit`), `enforce_product_publication()` reescrita con la rama de cosmética, `control_export_tables()` con las dos tablas tras `public.product_scent_profiles`.
- [ ] **Paso 4:** `pnpm exec supabase migration up` y `pnpm exec supabase test db` → todo pasa.
- [ ] **Paso 5:** `pnpm exec supabase gen types --local --schema public | pnpm exec prettier --stdin-filepath src/lib/supabase/database.types.ts > src/lib/supabase/database.types.ts`; `node scripts/check-db-types.ts` → «sincronizados».
- [ ] **Paso 6:** commit.

### Tarea 2: Dominio de la cosmética

**Archivos:**

- Modificar: `src/modules/catalog/domain/product.ts`, `src/modules/catalog/index.ts`
- Crear: `src/modules/catalog/domain/cosmetic.ts`, `tests/unit/cosmetic-domain.test.ts`

**Produce:**

- `PRODUCT_KINDS = ['perfume', 'cosmetic'] as const`, `ProductKind`, `isProductKind()`; `StorefrontProduct.kind: ProductKind`.
- `productHref(p: { kind: ProductKind; slug: string })` → `{ pathname: '/perfume/[slug]' | '/cosmetica/[slug]', params: { slug } }`.
- En `cosmetic.ts`: `COSMETIC_CATEGORIES`, `ROUTINE_STEPS = [1,2,3,4,5]`, `ORIGIN_COUNTRIES = ['KR','JP']`, `SKIN_TYPES`; tipo `CosmeticDetails` y `StorefrontCosmetic = StorefrontProduct & { cosmetic: CosmeticDetails; texts: CosmeticTexts | null }`; `filterCosmetics(list, { origin, category, step, skinType, query })` (sin tipo de piel declarado = vale para todas); `routineCompanions(product, all, soldOut, limit = 4)` (otros pasos, distinto producto, disponibles primero, orden por paso).

- [ ] **Paso 1:** pruebas: `productHref` de cada tipo; `filterCosmetics` con cada filtro y combinados; `routineCompanions` excluye el mismo producto y el mismo paso, pone agotados al final y corta en 4.
- [ ] **Paso 2:** `pnpm vitest run tests/unit/cosmetic-domain.test.ts` → falla.
- [ ] **Paso 3:** implementar.
- [ ] **Paso 4:** pasa; `pnpm typecheck` marca los usos de `StorefrontProduct` sin `kind` (se arreglan en la Tarea 3).
- [ ] **Paso 5:** commit junto con la Tarea 3.

### Tarea 3: Lecturas por tipo, cesta y enlaces

**Archivos:**

- Modificar: `src/modules/catalog/server/storefront.ts`, `src/modules/catalog/server.ts`, `src/modules/checkout/server/quote.ts` (+ su tipo de línea), `src/app/[locale]/cesta/page.tsx`, `src/modules/storefront/ui/{ProductCard,CollectionDeck,HeroCarousel,ScentJourney}.tsx`, `src/app/[locale]/buscar/page.tsx` y el dominio de búsqueda, `src/app/sitemap.ts`, `src/app/feeds/productos.xml/route.ts`, `src/modules/catalog/domain/{merchant-feed,structured-data}.ts`, páginas de casas.

**Produce:**

- `listStorefrontProducts(locale)` y `getStorefrontProduct(slug, locale)` solo `kind = 'perfume'`.
- `listStorefrontCosmetics(locale): Promise<StorefrontCosmetic[]>`, `getStorefrontCosmetic(slug, locale): Promise<StorefrontCosmetic | null>`, `hasPublishedCosmetics(): Promise<boolean>` (cliente público, sin Draft Mode), `listPublishedProducts(locale)` de los dos tipos con `kind`.
- Línea de la cotización con `product.kind`.

- [ ] **Paso 1:** prueba unitaria del feed: un `StorefrontProduct` con `kind: 'cosmetic'` lleva el enlace `/es/cosmetica/<slug>` y sin `product_type` de perfume; prueba de `toProduct` (si se exporta) o del mapa del sitio con productos de los dos tipos.
- [ ] **Paso 2:** falla → implementar → pasa.
- [ ] **Paso 3:** todos los `pathname: '/perfume/[slug]'` construidos desde un producto pasan a `productHref(product)`.
- [ ] **Paso 4:** `pnpm typecheck` y `pnpm test:unit` → pasan. Commit.

### Tarea 4: Tonos `porcelain` y `celadon` y el semántico `action`

**Archivos:** `src/app/globals.css`, `src/modules/design/domain/tokens.ts`, `tests/unit/design-tokens.test.ts`, `src/components/ui/Button.tsx`, `src/modules/storefront/ui/FilterChip.tsx`, `src/app/admin/(panel)/diseno/` (muestras, si enumeran tonos).

**Produce:** `ToneId` con `'porcelain' | 'celadon'`; `--color-action` en todos los tonos (en los existentes = su `fg`); `bg-action` en el botón principal y el filtro activo.

- [ ] **Paso 1:** ampliar la prueba: `TONE_COLORS.porcelain` (bloque propio sobre el tema claro) y `celadon` (oscuros + propio); `backgroundsFor('porcelain')` incluye `stage`; par fijo `fg-inverse` sobre `action` ≥ 4,5 en todos; cada tono define `action`.
- [ ] **Paso 2:** falla → valores de las restricciones globales → pasa.
- [ ] **Paso 3:** `Button` primary `bg-action text-fg-inverse hover:bg-action/85`; `FilterChip` activo `bg-action`. Commit.

### Tarea 5: Rutas y mensajes

**Archivos:** `src/modules/i18n/routing.ts`, `messages/{es,ca,en}.json`.

- [ ] **Paso 1:** rutas `'/cosmetica'` (`es` `/cosmetica`, `ca` `/cosmetica`, `en` `/cosmetics`) y `'/cosmetica/[slug]'`.
- [ ] **Paso 2:** namespace `cosmetics` (títulos, filtros, categorías, pasos, tipos de piel, orígenes, apartados de la ficha, banda de portada, menú) en los tres idiomas; `pnpm vitest run` (prueba de claves iguales) → pasa. Commit con las Tareas 6–8.

### Tarea 6: Sección `/cosmetica`, cabecera y pie

**Archivos:**

- Crear: `src/app/[locale]/cosmetica/page.tsx`, `src/modules/storefront/ui/CosmeticsBrowser.tsx`, `src/modules/storefront/ui/RoutineSteps.tsx`
- Modificar: `src/modules/storefront/ui/ProductCard.tsx` (insignia de origen y línea «categoría · formato» con `kind === 'cosmetic'`), `Header.tsx`, `Footer.tsx`, `src/app/[locale]/layout.tsx` (pasa `showCosmetics`), `src/modules/storefront/index.ts`.

- [ ] **Paso 1:** página: `requireLocale`; `listStorefrontCosmetics`; sin productos → `notFound()`; `<main data-tone="porcelain" className="bg-surface">` con cabecera editorial + `CollectionDeck`, `CosmeticsBrowser` (filtros origen/categoría con `FilterChip`, buscador, tipo de piel, orden, `RoutineSteps`, rejilla de `ProductCard`), banda `data-tone="celadon"` y promesas; agotados al final como en `/catalogo`.
- [ ] **Paso 2:** cabecera y pie con «Cosmética» solo si `showCosmetics`; «La experiencia» a `2xl:inline`; punto `bg-accent` mientras `COSMETICS_IS_NEW = true`.
- [ ] **Paso 3:** `pnpm typecheck` y `pnpm lint` → pasan.

### Tarea 7: Ficha `/cosmetica/[slug]`

**Archivos:** crear `src/app/[locale]/cosmetica/[slug]/page.tsx`, `src/modules/storefront/ui/CosmeticFacts.tsx`.

- [ ] **Paso 1:** `getStorefrontCosmetic` → 404 si no; metadatos y JSON-LD `Product` como la ficha de perfume; `ProductStage` sin escena en la vitrina; `PurchasePanel` igual; datos (textura, cuándo, meses tras abrir), tipos de piel, `<details>` «Para qué sirve», «Cómo se usa», «Ingredientes (INCI)», «Información legal» (responsable, origen, advertencias); «Completa la rutina» con `routineCompanions`.
- [ ] **Paso 2:** `pnpm typecheck` → pasa.

### Tarea 8: Banda de la portada

**Archivos:** `src/app/[locale]/page.tsx`.

- [ ] **Paso 1:** entre «La experiencia» y el Club, si hay cosmética publicada: `<section data-tone="porcelain">` con texto, `Button href="/cosmetica"` y tres `ProductCard` (destacados primero, sin agotados).
- [ ] **Paso 2:** `pnpm typecheck`, `pnpm lint` → pasan. Commit Tareas 5–8.

### Tarea 9: Panel

**Archivos:**

- Modificar: `src/modules/catalog/server/actions.ts` (`kind` al crear; `saveCosmeticDetails`, `saveCosmeticTranslation`; `describeDbError` con `publish_requires_cosmetic_details` y `kind_is_immutable`), `src/modules/catalog/server/admin.ts` (`getAdminProduct` con detalles y textos), `src/modules/catalog/ui/ProductForm.tsx` (campos de perfume solo con `kind === 'perfume'`), `src/app/admin/(panel)/catalogo/{page,nuevo/page,[id]/page}.tsx` (filtro «Tipo», elección al crear, secciones nuevas, enlaces por tipo), `src/app/admin/control/productos/[id]/page.tsx` (enlace), mensajes de error del panel.
- Crear: `src/modules/catalog/ui/CosmeticDetailsEditor.tsx`, `src/modules/catalog/ui/CosmeticTextsEditor.tsx`.

- [ ] **Paso 1:** prueba unitaria de los esquemas zod de `saveCosmeticDetails` (domain): categoría y origen obligatorios, INCI y responsable no vacíos, tipos de piel del vocabulario, `pao_months` 1–60 o vacío.
- [ ] **Paso 2:** falla → implementar → pasa.
- [ ] **Paso 3:** `pnpm typecheck`, `pnpm lint`. Commit.

### Tarea 10: Datos de prueba y E2E

**Archivos:** `tests/fixtures/test-db.sql` (marca y cosmético centinela publicados con detalles, textos es/ca/en, formato con PVP, procedencia), crear `tests/e2e/cosmetics.spec.ts`, ampliar `tests/integration/layout-audit.spec.ts` y la de accesibilidad si recorre rutas.

- [ ] **Paso 1:** `cosmetics.spec.ts`: sin base (CI pública sin Supabase) `/es/cosmetica` 404; con base: sección en es/ca/en, filtro por origen, ficha con INCI y responsable, `/es/perfume/cosmetico-centinela` 404, la colección no lo muestra, el menú enlaza «Cosmética».
- [ ] **Paso 2:** con la base local: `pnpm build:local` y `pnpm test:e2e:local` (o el comando de `e2e.yml`) → pasan; recorrido mixto de cesta en `checkout.spec.ts` si la venta está encendida en la CI.
- [ ] **Paso 3:** commit.

### Tarea 11: Documentación y verificación final

**Archivos:** `docs/DECISIONS.md` (§202), `docs/STATUS.md`, `docs/DATABASE.md`, `docs/DESIGN_SYSTEM.md`, `docs/I18N.md`, `docs/ADMIN_OPERATIONS.md`, `docs/PRODUCT_RESEARCH.md`, la tabla de valores del tono en el diseño (acento `#648d84`).

- [ ] **Paso 1:** documentos.
- [ ] **Paso 2:** `pnpm check`, `pnpm format:check`, `pnpm scan:secrets`, `pnpm exec supabase test db`, `node scripts/check-db-types.ts`, `pnpm test:e2e`, `pnpm test:e2e:local` → resultados al informe.
- [ ] **Paso 3:** capturas a 1440 y 390 px de la sección y la ficha con el centinela (revisión visual, no se suben).
- [ ] **Paso 4:** commit y push a `cosmetica-integrada`.

# Cosmética coreana y japonesa en la tienda — diseño

Fecha: 07/12/2026 · Rama: `cosmetica-integrada` · Estado: pendiente de aprobación del usuario (preguntas del revisor contestadas el 07/12).

## 1. Intención y porqué

L’Atelier du Désert va a vender **cosmética coreana y japonesa** además de perfumería árabe. El titular quiere una **sección más de la misma tienda** donde publicar y vender esos productos, con **la misma cesta** que los perfumes, pero con un **enfoque visual distinto**: colores fríos, casi blancos, frente al beige de desierto y el dorado de la perfumería.

Primero se ha diseñado cómo se ve (maqueta revisada en la conversación del 07/12) y después se escribe el código. Los productos todavía no existen en la base: la sección se prepara para cuando lleguen.

## 2. Objetivos, no objetivos y antiobjetivos

**Objetivos**

- Publicar y vender cosmética desde el panel con el mismo flujo que un perfume: borrador, formatos, PVP, inventario, fotos, textos en es/ca/en y publicación.
- Una sección pública propia (`/es/cosmetica`, `/ca/cosmetica`, `/en/cosmetics`) y una ficha propia (`/…/cosmetica/[slug]`), en el tono nuevo **«porcelana»**.
- La misma cesta, el mismo pago, los mismos pedidos, envíos, descuentos, inventario e informes, sin tocar su lógica.
- La ficha da la información que pide la venta a distancia de cosméticos (Reglamento (CE) 1223/2009): lista de ingredientes INCI, persona responsable en la UE, advertencias, meses tras la apertura y país de origen.
- Las tarjetas son **las mismas** que las de la colección (`ProductCard` y `CardStage`).

**No objetivos (esta entrega)**

- Cargar productos reales: llegan cuando el titular los tenga, con su procedencia. No se crea ningún producto de ejemplo en `atelier-dev`.
- Escenas 3D, perfil olfativo, catálogo y recorrido olfativo para la cosmética.
- Reglas de transporte por producto (aerosoles o productos con alcohol): el envío sigue como hoy, por peso.
- Marca o dominio propios para la cosmética, o una cesta separada.
- Reseñas, comparador de rutinas o recomendador por tipo de piel.

**Antiobjetivos (fracaso aunque funcione)**

- Inventar ingredientes, efectos, tipos de piel, precios o fotos. Si falta un dato obligatorio, el producto **no se puede publicar**.
- Que un perfume aparezca en la sección de cosmética, o una crema en la colección, las casas, el catálogo olfativo o el feed como perfume.
- Romper la cesta, el pago o los pedidos de los perfumes.
- Exponer en público datos internos (proveedor, procedencia, costes).
- Colores que no cumplan AA o componentes con colores sueltos en lugar de tokens.

## 3. Restricciones

- Reglas de `AGENTS.md`/`CLAUDE.md`: TypeScript estricto sin `any`; lógica en `src/modules/<dominio>/` (`domain/` puro, `server/` con `server-only`); Server Components por defecto; sin clave privilegiada; dinero en céntimos.
- Toda tabla nueva de `public` con **RLS y pruebas pgTAP**; `requireStaff`/`requirePermission` en cada página y acción del panel.
- **Sin librerías nuevas.**
- Idiomas: rutas traducidas con next-intl y mensajes de `ca` y `en` con las mismas claves que `es`; el panel, solo en español.
- Sistema de diseño (`docs/DESIGN_SYSTEM.md`): solo tokens semánticos en los componentes; un tono nuevo entra en `globals.css` y en `src/modules/design/domain/tokens.ts`, y la matriz de contraste lo recorre (`tests/unit/design-tokens.test.ts`).
- Datos de producto: nada inventado; procedencia obligatoria (`source_ref` y fuente de los datos de cosmética, como en el perfil olfativo).
- Migraciones: se escriben en `supabase/migrations/` y se prueban en local. **Solo se aplican en `atelier-dev` con el visto bueno del usuario**, con el conector y la misma versión. Nunca `supabase db reset` contra `atelier-dev`.
- **Legal:** L’Atelier es **distribuidor** (compra en España; §5.7). Las obligaciones de información de la venta online de cosméticos (Reglamento 1223/2009: INCI, persona responsable, advertencias, período tras la apertura) las confirma el asesor. El diseño guarda esos campos, copiados del envase, y bloquea la publicación sin ellos. El CPNP no se guarda.

## 4. Enfoques considerados

| Enfoque                                                                         | Qué es                                                                                            | Pros                                                                                                                              | Contras                                                                                                                                 | Decisión                                                         |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| **A. Mismo catálogo, `products.kind` + tablas de datos de cosmética**           | Un tipo en `products` (`perfume` o `cosmetic`) y tablas propias para los datos y textos de la cosmética | Formatos, PVP, inventario, cesta, pago, pedidos, envíos, descuentos, informes y panel se reutilizan; los pedidos ya guardan marca, nombre, formato y tamaño | Hay que filtrar por tipo en cada lectura que hoy da por hecho «todo es perfume» y enlazar a la ficha que toque                           | **Elegido** (el usuario delegó el cómo y aprobó la sección integrada) |
| B. Catálogo paralelo (`cosmetics`, `cosmetic_variants`…)                        | Tablas y flujo propios                                                                            | Aislamiento total                                                                                                                 | Duplicar cesta, pedidos, inventario, revisión de precios y panel; más riesgo sobre el pago                                              | Descartado                                                       |
| C. Mismo catálogo con los datos de cosmética en un campo JSON                   | `products.cosmetic jsonb`                                                                         | Menos tablas                                                                                                                      | Sin restricciones ni pruebas de RLS por campo; la información legal obligatoria quedaría sin garantía en la base                        | Descartado                                                       |

## 5. Lo decidido por el usuario

1. **Una sección más con la misma cesta** (no una submarca ni otra tienda).
2. **Primero el diseño, luego el código.**
3. **Las tarjetas, iguales** que las de la colección.
4. **Tono «porcelana», propuesta A** (07/12): fondo de página porcelana casi blanco, **vitrina de las tarjetas en celadón claro** para que se distingan del fondo, y **más celadón**: celadón profundo en botones, filtro activo y banda editorial; celadón medio en la banda de la rutina, el enlace del menú y la línea al pasar el cursor. Se descartó la alternativa B (fondo celadón y tarjetas blancas).
5. **Rama `cosmetica-integrada`** (el usuario escribió «cosemtica-integrada»; se corrigió la errata y se le dijo).
6. **Textos legales, aparte (07/12, opción b):** esta entrega no toca `src/modules/legal/content/` ni `LEGAL_UPDATED_AT`. Se cambian en una PR propia cuando se vaya a publicar el primer cosmético, con el texto revisado por el asesor.
7. **Sin CPNP en la web (07/12):** L’Atelier **no importa**; compra la cosmética a un comercio en España, así que es **distribuidor**. La notificación en el CPNP y la persona responsable son del fabricante o del importador; la ficha copia del envase la persona responsable, el INCI y las advertencias. No se guarda ningún número del CPNP.

## 6. Diseño

### 6.1 Datos (una migración nueva)

**`public.products`**

- Nueva columna `kind text not null default 'perfume' check (kind in ('perfume', 'cosmetic'))`. Los 537 perfumes quedan como `perfume` sin tocar sus datos.
- Restricción: si `kind = 'cosmetic'`, `concentration`, `audience` y `unboxing_scene` son nulos.
- Índice `(kind, status, position)`.

**`public.product_cosmetic_details`** (1:1 con el producto, solo para `kind = 'cosmetic'`, comprobado con disparador)

| Columna                    | Tipo y reglas                                                                                                                                 |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `product_id`               | PK, FK a `products` con `on delete cascade`                                                                                                    |
| `category`                 | `cleanser`, `toner`, `essence_serum`, `cream`, `sunscreen`, `mask`, `lip`, `eye`, `other`                                                      |
| `routine_step`             | 1–5 (limpiar, tonificar, tratar, hidratar, proteger) o nulo (labios, ojos, otros)                                                              |
| `origin_country`           | ISO 3166-1 alfa-2; de momento `KR` o `JP`                                                                                                      |
| `skin_types`               | `text[]` subconjunto de `normal`, `dry`, `oily`, `combination`, `sensitive`, `dull`; vacío = todas                                             |
| `pao_months`               | entero 1–60 o nulo (sin símbolo de período tras la apertura)                                                                                   |
| `inci`                     | texto, la lista completa tal como figura en el envase (no se traduce: el INCI es internacional)                                                |
| `responsible_person`       | texto: nombre y dirección postal de la persona responsable en la UE, como figuran en el envase                                                 |
| `updated_at`               | con `private.set_updated_at()`                                                                                                                 |

**`public.product_cosmetic_translations`** (`product_id`, `locale` es/ca/en): `texture`, `purpose` (para qué sirve), `usage` (cómo se usa), `warnings` (advertencias del envase). Las advertencias se copian del envase, no se redactan.

**Procedencia** (decisión del constructor, de las del proyecto): va en `public.product_sources.source_ref`, que solo lee el personal con MFA (§158), y no en las tablas públicas: la fuente de los datos de cosmética puede nombrar al distribuidor. Para publicar un cosmético es obligatoria.

**RLS** (mismo patrón que `product_scent_profiles` y `product_translations`): `anon` y `authenticated` leen solo si el producto está publicado; el personal lee todo; escriben `catalog.edit` (detalles) y `catalog.edit` o `content.edit` (textos). `grant select … to anon`; `revoke truncate`. Las dos tablas entran en la copia diaria si su lista es explícita.

**Publicación:** `private.enforce_product_publication()` añade, para `kind = 'cosmetic'`, `publish_requires_cosmetic_details`: no se publica sin detalles con `category`, `origin_country`, `inci` y `responsible_person`, sin `product_sources` y sin `purpose`, `usage` y `warnings` en español. Los mensajes del panel explican qué falta.

**Marcas:** se comparten (`public.brands`). La página «Casas» y la galería de casas solo cuentan marcas con perfumes publicados (se filtra en la lectura; la política de RLS no cambia).

**Formatos:** sin columnas nuevas. Mililitros en `size_ml`; gramos (bálsamos, cremas sólidas) en `label` («20 g»). Los pedidos ya guardan `size_ml` y `variant_label`.

Tipos: se regeneran (`database.types` y `node scripts/check-db-types.ts`).

### 6.2 Dominio y lecturas

- `src/modules/catalog/domain/product.ts`: `PRODUCT_KINDS`, `ProductKind`; `StorefrontProduct.kind`; `productPath(product)` devuelve `/perfume/[slug]` o `/cosmetica/[slug]`.
- `src/modules/catalog/domain/cosmetic.ts` (nuevo, puro): categorías, pasos de rutina, orígenes y tipos de piel con sus validaciones, la línea de detalle de la tarjeta («Esencia · 100 ml»), el filtro por origen, categoría, paso y tipo de piel, y «Completa la rutina» (otros pasos, primero los publicados con existencias).
- `src/modules/catalog/server/storefront.ts`: `listStorefrontProducts(locale, { kind })` con `kind` por defecto `perfume`, para que ninguna página actual cambie sin querer; `listStorefrontCosmetics(locale)` y `getStorefrontCosmetic(slug, locale)` con detalles y textos. El buscador (`/buscar`) lee los dos tipos.
- **Filtran `kind = 'perfume'`:** colección, portada (destacados, carrusel 3D, «La experiencia»), casas, catálogo y recorrido olfativo, feed de productos como perfume y datos estructurados de perfume.
- **Enlazan por tipo** (`productPath`): `ProductCard`, `CollectionDeck`, `HeroCarousel`, `ScentJourney`, cesta, mapa del sitio, feed, buscador, vista previa del panel y ficha de la consola.

### 6.3 Rutas e idiomas

- `routing.ts`: `'/cosmetica': { es: '/cosmetica', ca: '/cosmetica', en: '/cosmetics' }` y `'/cosmetica/[slug]': { es: '/cosmetica/[slug]', ca: '/cosmetica/[slug]', en: '/cosmetics/[slug]' }`.
- Mensajes nuevos (namespace `cosmetics`) en es/ca/en: títulos, filtros, categorías, pasos, tipos de piel, orígenes, apartados de la ficha y textos de la banda de la portada. Las frases de la maqueta son una propuesta; el titular las revisa en la PR.
- Metadatos y `alternatesMetadata` como en la colección; la ficha usa los datos estructurados `Product` sin campos de perfume.
- **Visibilidad:** con **0 cosméticos publicados**, la sección y la ficha responden 404, y ni el menú, ni la portada, ni el mapa del sitio la muestran. Aparece sola con el primer producto publicado. La vista previa del personal (Draft Mode) la enseña con borradores.

### 6.4 Tono «porcelana» (sistema de diseño)

Nuevo `data-tone="porcelain"` en `globals.css` y `tokens.ts`, con nombres de paleta nuevos solo para definir los semánticos:

| Token de paleta    | Valor     | Semántico que define                                    |
| ------------------ | --------- | ------------------------------------------------------- |
| `porcelain`        | `#f5f7f8` | `surface` (fondo de la página)                          |
| `porcelain-white`  | `#ffffff` | `surface-raised` (insignias, campos)                    |
| `celadon-band`     | `#d3e3dd` | `surface-sunken` (banda de la rutina)                   |
| `celadon-stage`    | `#dfebe6` | escenario del tono: vitrina de las tarjetas y fotos     |
| `ink-cool`         | `#12161b` | `fg`                                                    |
| `slate`            | `#4c5862` | `fg-muted` (6,8:1 sobre porcelana; 5,5:1 sobre la banda) |
| `line-cool`        | `#cfdcd7` | `border`                                                |
| `line-cool-strong` | `#667480` | `border-strong` (4,5:1 sobre porcelana)                 |
| `celadon`          | `#7fa59d` | `accent` (líneas, estrella, punto; solo adorno)         |
| `celadon-ink`      | `#355a52` | `accent-fg` y `focus` (7,1:1)                           |
| `celadon-deep`     | `#2e4f48` | nuevo semántico `action` (8,4:1 con texto porcelana)    |

- **Escenario por tono:** hoy `bg-stage` es un color fijo de marca. Pasa a un semántico (`--color-stage` redefinido por el tono), para que `CardStage` y `ProductImage` den la vitrina celadón en la cosmética sin otra versión del componente. En el tono claro y los oscuros vale lo mismo que hoy.
- **`action`:** semántico nuevo para el fondo de los botones primarios y del filtro activo. En los demás tonos vale lo que ya usan (`fg`), así `Button` y `FilterChip` no cambian de aspecto fuera de la cosmética.
- **Banda editorial en celadón profundo:** un sexto tono oscuro, `celadon` (`surface` `#2e4f48`, texto porcelana, acento `#a9c8c0`, 5,0:1), como `oud`, `indigo` y `forest`.
- La matriz de contraste recorre los dos tonos nuevos; se documenta en `DESIGN_SYSTEM.md` §2.1–2.3.

### 6.5 Tienda

**Cabecera:** nuevo enlace «Cosmética» (es/ca/en) entre «Catálogo olfativo» y «La experiencia», con un punto celadón (`accent`) mientras sea novedad (constante en código; se quita a mano). Con cuatro enlaces no cabe a 1440 px: «La experiencia» pasa de `xl:inline` a `2xl:inline` (sigue en el menú móvil y en el pie). El pie añade «Cosmética» en «Tienda». Todo, solo si hay cosmética publicada.

**Sección `/cosmetica`** (`data-tone="porcelain"` en el `<main>`):

1. Cabecera editorial: «Cosmética · Corea y Japón», titular en dos líneas con la segunda en cursiva celadón y texto breve; a la derecha, `CollectionDeck` con los productos.
2. Filtros (`FilterChip`): origen (Todo · Corea · Japón, solo los orígenes con productos) y categoría (solo las que tienen productos); buscador por nombre o marca; desplegable de tipo de piel; contador y orden (destacados, precio, nombre), como en `CatalogBrowser`.
3. Banda «Tu rutina, paso a paso» (cinco pasos) en `surface-sunken`: cada paso es un filtro y el activo va en `surface`. En el móvil, una fila compacta de cinco.
4. Rejilla con **`ProductCard`** (4 columnas; 2 compactas en el móvil): insignia de origen («Corea», «Japón») donde va «Vista 3D», línea de detalle «categoría · formato» y agotados al final con «Agotado», como en la colección (§195).
5. Banda editorial en tono `celadon` con foto en vitrina, y tres promesas (ingredientes completos, origen y procedencia, la misma cesta). Los textos no prometen nada que los datos no garanticen.

**Ficha `/cosmetica/[slug]`:** galería (las mismas fotos que la tarjeta, sin 3D) en la vitrina celadón; enlace de vuelta; marca y país; nombre; línea en cursiva «categoría · paso N de la rutina»; precio con IVA; formatos; botón de la cesta (`PurchasePanel`, el de siempre, en `action`); disponibilidad; cuadro de tres datos (textura, cuándo se usa, meses tras abrir); tipos de piel; apartados plegables «Para qué sirve», «Cómo se usa», «Ingredientes (INCI)» e «Información legal» (persona responsable, país de origen y advertencias); «Completa la rutina» con hasta cuatro `ProductCard` de otros pasos.

**Portada:** banda «El ritual de la piel» en tono `porcelain` entre «La experiencia» y el Club: texto, botón «Descubrir la cosmética» y tres `ProductCard` (destacados primero, sin agotados). Solo con cosmética publicada.

**Buscador:** resultados de los dos tipos, cada uno con su enlace. **Cesta y pedido:** enlace a la ficha que toque; sin otros cambios.

### 6.6 Panel

- **Catálogo:** filtro «Tipo» (Perfumes · Cosmética · Todos) en la lista; «Nuevo producto» pregunta el tipo. El tipo no se cambia después de crear (evita datos de perfume en una crema).
- **Ficha del panel** (`/admin/catalogo/[id]`): con `kind = 'cosmetic'`, el formulario oculta concentración, público y escena 3D y muestra «Datos de cosmética» (categoría, paso, origen, tipos de piel, meses tras abrir, INCI, persona responsable) y la procedencia en el campo de siempre (`product_sources`), y «Textos de cosmética» por idioma (textura, para qué sirve, cómo se usa, advertencias). Lista de comprobación de publicación con lo que falta. La vista previa abre la ruta correcta.
- Formatos, PVP, revisión de precios (Ómnibus), inventario, etiquetas, mostrador, reposición, descuentos e informes: sin cambios; listan la cosmética como un producto más.
- Permisos de siempre: `catalog.edit`, `catalog.publish`, `content.edit`, `media.edit`, `pricing.edit_retail` con MFA.

### 6.7 Feed, mapa del sitio y textos legales

- **Mapa del sitio:** la sección y las fichas de cosmética publicadas, con sus alternativas por idioma.
- **Feed de Google** (`/feeds/productos.xml`): la cosmética entra con su enlace y su categoría de Google (cuidado de la piel) y sin campos de perfume.
- **Textos legales:** fuera de esta entrega (§5.6). Queda anotado en `STATUS.md` como paso previo a publicar el primer cosmético: «Qué vendemos», la cesta, los anuncios y las devoluciones dicen «perfumes», y la condición de lo precintado ya vale para los dos.

### 6.8 Pruebas

- **Unitarias (Vitest):** `cosmetic.ts` (validaciones, filtros, línea de detalle, «Completa la rutina»), `productPath`, la lectura con `kind` por defecto `perfume`, tokens y contraste de los dos tonos nuevos, mensajes es/ca/en con las mismas claves.
- **pgTAP:** columna `kind` y restricción de campos de perfume; RLS de las dos tablas nuevas (anon y usuario solo publicados; personal todo; escritura por permiso); la regla `publish_requires_cosmetic_details`; que el disparador impida detalles de cosmética en un perfume.
- **E2E:** `/es/cosmetica` responde 404 sin cosmética publicada; con la base de la CI (un cosmético centinela en el seed de pruebas, nunca en `atelier-dev`): sección, filtros, ficha, añadir a la cesta y pedido mixto perfume + cosmética; que la colección y las casas no la muestran; `layout-audit` a 390, 768, 1280 y 1440 px; accesibilidad (axe) en la sección y la ficha.
- **Comprobaciones:** `pnpm check`, `pnpm test:e2e`, `pnpm test:db`, `node scripts/check-db-types.ts`, `pnpm test:e2e:local`.

### 6.9 Documentación

`docs/DECISIONS.md` §202 (cosmética integrada: `products.kind`, tablas propias, tono «porcelana» y escenario semántico), `STATUS.md`, `DATABASE.md` (migración, tablas, RLS, función), `DESIGN_SYSTEM.md` (tonos `porcelain` y `celadon`, `stage` semántico, `action`), `I18N.md` (rutas nuevas), `ADMIN_OPERATIONS.md` (cómo dar de alta un cosmético) y `PRODUCT_RESEARCH.md` (procedencia de los datos de cosmética).

## 7. Lo que queda al constructor

- Nombres finales de funciones, componentes y claves de mensajes, siguiendo los existentes.
- Cómo se reparte `CatalogBrowser` (generalizar o un `CosmeticsBrowser` hermano que reutilice `FilterChip`, el buscador y el orden).
- El cosmético centinela del seed de la CI y sus fotos (genéricas, marcadas como de prueba).
- La categoría exacta de Google para el feed.
- El orden de las tareas en el plan, con la migración y sus pruebas pgTAP primero.

## 8. Riesgos y límites

- **Legal:** como distribuidor, antes de vender hay que confirmar con el asesor la información de la ficha y que el etiquetado esté en castellano, y cambiar los textos legales (§5.6). El código lo hace posible; no lo resuelve.
- **Orden de publicación (decisión del constructor, por §162–163):** casi todas las lecturas de la tienda filtran por `kind`, así que el código no funciona sin la migración. La PR **no se fusiona** hasta que la migración esté aplicada en `atelier-dev` con el permiso del usuario (la columna nueva tiene valor por defecto y no rompe el código actual de `main`). No se añaden alternativas sin la columna ni un interruptor.
- **Fotos:** las de la maqueta eran de referencia (COSRX, Anua, Beauty of Joseon, Laneige, SKIN1004, Hada Labo Tokyo) y no entran en el repositorio. Las reales, con su origen y sus derechos, se suben desde el panel.
- **Envío:** la cosmética viaja con las mismas reglas que hoy; si se venden aerosoles o productos con mucho alcohol, harán falta reglas por producto (fuera de esta entrega).

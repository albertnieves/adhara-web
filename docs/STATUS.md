# Estado real — 24/12/2026

## Panel: fotos, fluidez y solapes (24/12)

Rama `claude/blissful-lamport-hp2wou`, sobre `main` con la portada (PR 77), la cosmética (PR 78) y la página 404 (PR 80) ya dentro. Decisiones §212 y §213. Sin migraciones, variables ni librerías nuevas; contra `atelier-dev`, solo lecturas.

- **Fotos** junto al nombre en Inventario, Catálogo (también en el móvil), Mostrador, Movimientos, Reposición, Pedidos, Cambiar precios, buscadores de perfumes e Inicio. Contenido enseña los «Perfumes de la portada».
- **Fluidez:** Catálogo e Inventario van de 50 en 50; Catálogo pasa de 3,2 MB a 0,2 MB de página con los 560 productos. Aviso de carga en menú, filtros y páginas.
- **Solapes corregidos:** el panel lateral se vaciaba al cerrarse, los avisos quedaban detrás de lo abierto, la página se movía por debajo, la tabla de Inventario cortaba sus botones entre 768 y 1279 px, y en el móvil una casilla de Lotes de descuento pisaba su ayuda. La cabecera del panel queda fija en móvil y tableta.
- **Búsqueda** por palabras sueltas, en cualquier orden y sin tildes, en Catálogo e Inventario.
- **Manual** regenerado (3,9 MB; el límite son 4).
- **Comprobado en local** (Node 22): lint, tipos, formato, secretos, 1513 unitarias y build; pgTAP, 1223; tienda pública, 377 correctas y 81 omitidas; panel con sesión, 81 de 81. **Sin comprobar:** un teléfono real y la velocidad ya desplegado.
- **Para publicar:** fusionar la rama. No necesita nada en la base.
- **PR abiertas:** la 74 y la 39 tienen conflictos con `main` desde antes, y esta rama no añade archivos a la lista.

## Página 404 y página de fallo (24/12)

Rama `claude/wonderful-gauss-8pv6xl`, sin publicar. Decisión §211.

- **404:** la página de la tienda sale ya con cualquier dirección que no exista, en es/ca/en, con buscador y salidas. Antes solo salía con un producto inexistente.
- **Fallo interno:** página propia con «Volver a intentarlo» y «Volver al inicio». Antes salía la genérica de Next.
- **Sin cambios** en la base de datos ni en variables.
- **Comprobado en local:** lint, tipos, formato, secretos, 1492 unitarias y build; tienda pública, 399 correctas en la pasada completa y dos fallos por perfumes ficticios de más en la base local, que pasan con la base limpia; diseño y axe en la 404 (es y ca); el fallo interno y su reintento, con páginas de prueba temporales; sin bucle de precargas. **Sin repetir:** la batería del panel (la pasa la CI) y Lighthouse; el código de cada página crece unos 2 KB.

## Cosmética coreana y japonesa (23/12)

Publicada el 24/12 (PR 78), igual que la portada nueva (PR 77). Decisiones §209 y §210. La sección está hecha y no tiene productos todavía: pone «Próximamente… ven a descubrirlos a nuestra tienda», con cómo llegar, hasta que se publique el primero.

- **Tienda:** `/es/cosmetica` (`/ca/cosmetica`, `/en/cosmetics`) con un vídeo realista de entrada (una gota de sérum cae del cuentagotas sobre la piel), los cinco pasos de la rutina como filtro, tarjetas y ficha propias en tono celadón; banda en la portada, enlace en el menú y el pie, buscador, sitemap y feed.
- **Datos del envase:** ingredientes, persona responsable en la UE, modo de empleo y advertencias en la ficha. Sin ellos no se publica, y el panel dice lo que falta.
- **Panel:** «Nueva cosmética», campos propios, filtro del catálogo y guía nueva en el manual (70 páginas, 3,9 MB; el límite son 4).
- **Migración `20261223192300_cosmetics.sql`: aplicada en `atelier-dev` el 23/12**, a petición del usuario. Comprobado después: los 560 productos siguen siendo perfumes, 151 publicados, y la tienda en vivo, que aún no tiene este código, responde igual. Sin avisos nuevos del asesor de seguridad.
- **Vídeo de entrada (§210):** aprobado por el usuario. Calculado con `scripts/serum-film`; cuentagotas genérico, sin marca. 241 imágenes a 1440 × 810, 8 segundos; 1,0 MB en ordenador y 0,6 MB en móvil. En el móvil va encima del título: debajo, las barras del navegador tapaban la caída.
- **Los dos vídeos de entrada** (este y el de la portada) esperan en la primera visita a que se conteste el aviso de cookies: en el móvil, el de la portada se reproducía detrás.
- **Comprobado en local, ya con la PR 77 dentro:** lint, tipos, formato, secretos, 1488 unitarias en 94 archivos y build; pgTAP, 1223; tienda pública entera, 377 correctas y 81 omitidas; panel con sesión, 77 (76 en la pasada completa; la de la cosmética, tras corregir la propia prueba, aparte); auditoría de diseño y axe sin infracciones en 49 pantallas; Lighthouse, las 12 medidas dentro de presupuesto (cosmética: 85 en móvil y 91 en ordenador; portada: 91 y 100). Capturas a 320, 390 y 1440 px revisadas. **Sin comprobar:** la fluidez de los vídeos en un teléfono real.
- **Visto de paso, sin tocar:** a 320 px de ancho, «CESTA» se corta en la cabecera de toda la tienda (ya pasaba). `atelier-dev` tiene aplicada `20261209120000_control_milestones`, de la PR 74, que sigue abierta.
- **Para el titular:** los productos, con los datos de su envase y sus fotos; las condiciones de venta, que hoy hablan solo de perfumes (LEGAL.md); y ver los dos vídeos en un teléfono real.

## Portada nueva: del alambique al frasco (22/12)

Rama `claude/beautiful-cori-f45mt5`. A petición del usuario: quitar el carrusel 3D, cambiar «La experiencia» y rediseñar lo que ve la gente, empezando por una animación realista del perfume. Decisiones §206 a §208.

- **Portada:** vídeo mudo (gota, llenado y frasco de Khamrah al amanecer) que en ordenador avanza con un scroll corto y en móvil se reproduce solo, con botón de pausa; termina en el perfume, con su precio y el enlace a la ficha. Se cambia de protagonista con [scripts/film/README.md](../scripts/film/README.md).
- **«La experiencia»:** qué se huele de un perfume a cada hora, con las notas de su ficha y un control de tiempo.
- **También:** selección de seis perfumes, entrada por familias olfativas, tienda física con «Cómo llegar», cabecera que cambia de tono con el cielo y recreaciones a toda la vitrina en las rejillas.
- **Retirado:** carrusel 3D (`HeroCarousel`, `modules/unboxing/carousel`), sus textos y pruebas. La vista 3D de la ficha sigue igual.
- **Sin cambios** en datos, migraciones ni variables. Contra `atelier-dev`, solo lecturas.
- **Comprobado en local** (Node 22, build contra `atelier-dev`, solo lecturas), con los vídeos definitivos y `main` incorporado: tipos, lint, build y 1460 unitarias, correctos. Tienda pública: 129 E2E correctas y un fallo, el filtro de `catalog-motion`, que necesita la marca de prueba de la CI. Lighthouse de la portada, dentro de presupuesto: móvil LCP 2,4 s, TBT 545 ms, CLS 0, 780 KB; escritorio LCP 0,3 s, 837 KB más 4,2 MB de vídeo, que se piden con la página ya cargada; accesibilidad 100 en los dos. Sin ejecutar: pgTAP, E2E del panel (sin Docker aquí) y las que envían formularios (la base es la real).
- **Para el titular:** ver la portada en un móvil real (fluidez). Khamrah, confirmado como protagonista (22/12).

## Fotos reales de los que faltaban (22/12)

Rama `claude/fotos-que-faltan`. Decisión §205. 34 fotos de 21 perfumes; seis recreaciones de IA retiradas; 15 borradores listos para publicar.

- **Pendiente:** fusionar, desplegar y aplicar entonces `supabase/data/20261222_fotos_pendientes.sql` (fotos y publicación, todo o nada).
- **Para el titular:** foto propia del Pack Club de Nuit Travel Blanco.

## Manual del panel en PDF y ayudante que enseña a usarlo (22/12)

Rama `claude/gifted-lovelace-pvpf21`. A petición del usuario: la clienta no sabe usar el panel. Decisión §204.

- **Manual:** [docs/manual/manual-del-panel.pdf](manual/manual-del-panel.pdf), 67 páginas, 58 tareas en 11 capítulos con capturas numeradas, avisos con su solución, permisos por rol y glosario. Se abre desde el menú del panel. Se regenera con `pnpm manual` (Supabase local y `pnpm build:local`). Precios, pedidos y clientes de las imágenes son de ejemplo.
- **Ayudante:** responde a cada tarea del manual con los pasos, el perfume del que se habla con un botón a su apartado (o una lista con foto para elegirlo) y la página del PDF. Botón «Pedir ayuda» en todas las pantallas.
- **Corregido:** subir una foto como «Principal» fallaba si el perfume ya tenía una. Prueba unitaria; la subida real no se puede probar en local (el almacén local usa `http` y la tabla exige `https`).
- **Sin migraciones** ni cambios en datos o variables.
- **Comprobado en local** (Node 24.16.0, Supabase local): lint, tipos, 1455 unitarias en 91 archivos y build, correctos; `format:check`, `scan:secrets` y `check-db-types`, correctos; pgTAP, 1196 pruebas con la base limpia (ejecutadas con `psql`: la imagen de `pg_prove` no se pudo descargar); tienda pública (`test:e2e`), 320 correctas y 80 omitidas; panel con sesión (`test:e2e:local`), 73 correctas y 3 omitidas. Sin ejecutar: Lighthouse y axe, que los repite la CI.
- **Siguiente:** PR, CI y desplegar. Tras el despliegue, probar en el panel real a cambiar la foto principal de un perfume.

## Precios, fotos y publicación de las existencias (09/12)

Rama `claude/beautiful-hypatia-5hpfdo`. A petición del titular: PVP redondos con el margen que indicó y sin pasar del precio de mercado en España, foto para los que no tienen y publicar los perfumes que hay en la tienda. Decisión §203.

- **Aplicado en `atelier-dev` (09/12):** pasos 1 y 2 de `supabase/data/20261209_publicacion_existencias.sql` en un bloque todo o nada con control. 79 PVP en 78 borradores (79 cambios en `internal.price_change_log`), referencia de mercado en `product_sources` y 130 fotos oficiales provisionales (71 principales). Comprobado después: los 79 precios coinciden con el archivo y los 78 tienen foto principal. Siguen en borrador: no se ve nada en la tienda.
- **Fotos:** 130 WebP en `public/media/brand-official/2026-12-09/` (≈5 MB), de la web de la marca o del distribuidor oficial, con su origen. Ninguna generada.
- **Pendiente:** fusionar y desplegar (las fotos solo existen en producción tras el despliegue) y entonces aplicar el paso 3 (publicar los 78).
- **Correos:** confirmación escrita de que admite perfumes con alcohol (titular, 09/12). Sigue faltando el peso de los formatos para enviar a domicilio.
- **Para el titular:** marca y volumen de los borradores fuera de esta tanda («Marca por identificar», «Formato por confirmar», packs, Al Haramain Amber Oud) y el volumen de Mehwish (¿80 o 100 ml?).
- **Sin código:** imágenes, datos y documentos.

## Existencias de apertura desde los albaranes (07/12)

Rama `claude/ecstatic-lamport-tjcutl`. A petición del titular: identificar los perfumes y su precio de compra unitario en las fotos de los albaranes, registrarlos y borrar lo anterior (de prueba). Decisión §202.

- **Aplicado en `atelier-dev` (07/12, con permiso del titular):** `supabase/data/20261207_existencias_albaranes.sql` y los costes aparte (no se suben). 501 unidades en 167 formatos, todos con coste sin IVA; 23 perfumes nuevos en borrador. Comprobado después: suma 501, 167 costes, ningún formato con unidades sin coste, sin reservas, 47 de 50 publicados con unidades (a cero: Asad, Yara y Club de Nuit Intense Man LE) y la tabla `internal._inv_20261113` borrada.
- **Decidido con el titular:** factura 2937 y presupuestos 05577–05582 son compras aparte; se borran solo existencias y costes; el albarán es sin IVA.
- **Sin cargar:** los 4 lotes de la factura 2937 (2.129,16 €, contenido desconocido) y la pág. 2 del albarán 610220016.
- **Sin código:** solo datos y documentos; no hacen falta `pnpm check` ni E2E.
- **Decidido después (07/12):** Asad, Yara y CDN Intense LE siguen publicados (como «Agotado»); la pág. 2 del albarán no existe para el titular, así que esas líneas no se cargarán; los PVP de los borradores se fijan más adelante.
- **Siguiente (titular):** contenido de los lotes, si se conoce; PVP y foto de los borradores que se quieran vender; recuento físico si algo no cuadra.

## Ayudante del panel sin IA de pago (05–06/12)

Rama `claude/festive-volta-nphbp0`. A petición del usuario: el asistente deja de usar Claude (coste por consulta) y pasa a ser un ayudante con reglas y plantillas que entiende órdenes en español y las ejecuta tras confirmarlas. Decisión §201; diseño y plan en `docs/superpowers/`.

- **Órdenes:** entradas («han entrado 50 de Mandarin Sky»), retiradas con motivo, recuentos, avisos de reposición, rebajas a precio tachado («rebaja un 15 % los de otoño») y quitar la rebaja, deshacer la última acción propia (30 minutos), varias líneas a la vez. Todo con vista previa: no escribe nada hasta «Confirmar», con los permisos de quien escribe; los precios pasan por la revisión de siempre (Ómnibus, coste y cambios grandes).
- **Consultas:** stock, movimientos, ventas, reposición, informe del día, pedidos y pendientes, pendientes del catálogo y ayuda del panel (busca en la guía).
- **Interfaz:** caja en `/admin/asistente` y en cualquier pantalla con Ctrl+K (⌘+K), sugerencias al escribir, dictado de Chrome/Edge (avisa de que el audio va a Google), historial «Tus últimas órdenes». La consola (Sistema → Ayudante) cuenta mensajes, acciones, deshechas y frases no entendidas para enseñarle más.
- **Informe diario:** resumen con plantilla (sin Claude ni límite diario).
- **Retirado:** `@anthropic-ai/sdk`, el chat con Claude y las variables `ANTHROPIC_API_KEY` y `ASSISTANT_DAILY_LIMIT`.
- **Migración aplicada en `atelier-dev` (06/12, con permiso del usuario):** `20261205120000_assistant_commands`, en un solo bloque todo o nada como en §141 (se paraba si la última versión no era `20261102180000` o si la tabla ya existía) y registrada con la versión y el texto del archivo (md5 igual). Comprobado después: RLS con sus dos políticas, solo inserción (disparador), sin acceso de `anon` ni `update` de `authenticated`, entra en la copia diaria (65 tablas, la lista previa coincidía con el repositorio) y los avisos de seguridad de Supabase no la mencionan. Pendiente tras integrar: quitar `ANTHROPIC_API_KEY` de Vercel.
- **Comprobado en local** (Node 22, Supabase local con Docker, con la base y las variables de la CI): `pnpm check` correcto (941 unitarias en 88 archivos y build); `format:check` solo avisa de `.superpowers/` (carpeta ignorada); `scan:secrets` correcto; pgTAP 1196 pruebas en 29 archivos, correcto; `check-db-types` correcto; tienda pública (`test:e2e`) 332 correctas y 68 omitidas; panel con sesión (`test:e2e:local`) 73/73, con las 6 del ayudante. Revisión visual a 1440 px de la página y de Ctrl+K: las respuestas pasan a fichas por fila para caber en el panel. Contra la base remota, `catalog-motion` sigue fallando porque busca el perfume de prueba de la base de la CI (ya conocido).
- **Siguiente:** PR #71 con la CI en verde y fusionar.

## Revisión de lo que falta para abrir el lunes 30/11 (27/11)

Rama `claude/stoic-euler-lvbkqt`. A petición del usuario: revisar a fondo qué queda antes de abrir la tienda y preparar un plan para cerrarlo antes del lunes. Solo documentación; sin cambios de código, datos ni variables. Plan día a día en [PLAN_APERTURA.md](PLAN_APERTURA.md#plan-de-cierre-para-abrir-el-lunes-3011-revisión-del-2711).

- **Comprobado en solo lectura** (`atelier-dev`, Vercel y la web en producción): Production sana (PR #69, sin errores en 7 días), copias, informes y correos funcionando, MFA de las dos cuentas activas.
- **Bloquea cobrar:** la clave real de BBVA (pase a producción). El pedido de prueba 1006 del 21/11 nunca recibió el aviso del banco: la prueba de punta a punta en Production sigue sin hacerse.
- **Bloquea enviar:** 0 de 50 formatos con peso, caja guardada de 30 × 30 × 30 cm, peso máximo y tramos de 1 kg, y sin confirmación escrita de Correos para UN1266.
- **Nuevo:** el texto legal dice que se envía a Baleares, que está apagada; `pnpm audit --prod` da 7 avisos moderados de Next.js 16.4.4 (2 el 21/11), corregidos en 16.4.5. Las dos cosas son de código (V5–V6 del plan).
- **Siguen:** secretos de la integración de Supabase en Production y variables de Preview de las pruebas (una con la clave privilegiada); Firewall sin verificar (el conector no tiene acceso); web sin indexar; feed vacío (fotos provisionales); costes del 13/11 sin cargar.
- **Hecho el mismo día (§200), a petición del usuario:** Next.js y `eslint-config-next` 16.4.5 (`pnpm audit --prod` sin avisos) y «Enviamos a…» con las zonas que tienen «Ofrecer el envío» (con los datos reales, «Enviamos a la España peninsular.»). `LEGAL_UPDATED_AT` no cambia.
- **Comprobado en local** (Node 24.16.0): `pnpm check` correcto (lint, tipos, 854 unitarias en 81 archivos, 3 nuevas, y build); `format:check` correcto; `legal.spec.ts` 24/24. Batería pública completa (`pnpm test:e2e`, con la clave pública de `atelier-dev` en solo lectura y sin la base de la CI): 274 correctas, 110 omitidas y 4 fallos que no son del cambio: `catalog-motion` (busca el perfume de prueba de la base de la CI, ya conocido) y `layout-audit` de la portada en es, ca y en, porque los botones del carrusel miden 20×44 y 16×44 px a 390 px, por debajo de los 24 px. **Ya pasa en producción** (medido en `latelierdudesert.com`); en la CI no salta porque su base no enseña el carrusel con esos datos. **Arreglado el 28/11 en la misma rama** (§200): flechas y pausa de 32 px en el móvil y 44 desde `sm`, rayas que ceden hasta 24 px; `pnpm check` correcto y `layout-audit` y `home-carousel` 48/48 (36 omitidas) con los datos reales. Sin pgTAP ni `test:e2e:local` (no hay Docker; sin SQL nuevo); los repite la CI.
- **Siguiente:** titular, hoy: BBVA, pedido de prueba, Correos y asesoría. Código: PR de esta rama con la CI en verde y fusionar.

## Correos en la península y venta en pruebas publicada (21/11)

Rama `claude/purchase-branch-mail-carrier-evkiry`, sobre la PR #67. A petición del titular: revisar la rama de compra, activar Correos para poner el pago y que el banco conceda el TPV definitivo, dejar claro qué falta para vender con normalidad y fusionar lo que aporte. Decisión §196; lista completa de lo que falta en [PLAN_APERTURA.md](PLAN_APERTURA.md#correos-y-lo-que-falta-para-vender-con-normalidad-2111).

- **PR #67 fusionada (21/11):** Production se desplegó con la venta en pruebas (las variables estaban puestas desde el 13/11). Comprobado en `latelierdudesert.com`: «Envíos y devoluciones» publica los gastos de envío de la península.
- **Sin «Tienda en pruebas» en la tienda (§196):** a petición del titular tras el correo de BBVA, que pide todas las fichas con imagen y que la web no diga que la venta no está operativa. El aviso queda solo en el panel. Comprobado en producción: las 50 fichas publicadas tienen imagen (seis, con la recreación de la #66).
- **Correos (aplicado en `atelier-dev`):** `supabase/data/20261121_correos_peninsula.sql`. Servicio `correos:standard` de Sendcloud encendido como «Correos · Paq Estándar», solo en la península (2 días, 7,50 € hasta 1 kg con el recargo de 2 € que ya tenía, gratis desde 60 €), y «Ofrecer el envío» en la península. Baleares sigue apagada. Comprobado con `private.shipping_options`.
- **Textos legales:** plazo «de 2 a 4 días laborables» y transportista Correos en es, ca y en; `LEGAL_UPDATED_AT` al 21/11.
- **Portada:** el texto de la tienda ya no dice «La compra online llegará muy pronto» (`supabase/data/20261121_portada_compra_online.sql`, guardado y publicado como desde el panel, revisión 1 en los tres idiomas).
- **Comprobado en la base, solo lectura:** `PRUEBATPV` desactivado; la cuenta de administración sin MFA está dada de baja; 0 de 50 formatos publicados con peso; peso máximo con envío, 1 kg; 0 costes de compra registrados.
- **Bloquea el envío a domicilio:** sin el peso de los formatos el checkout solo ofrece la recogida en la tienda. Los pesa el titular (Envíos → Pesos de los formatos).
- **Bloquea enviar de verdad:** la página de Correos pone los perfumes inflamables entre lo que no circula por su red. Hace falta su confirmación por escrito para Paq Estándar por carretera (y para Baleares, por barco). En la venta en pruebas no sale ningún paquete.
- **Descripción de buscadores (§197):** se integra la rama `claude/nifty-clarke-o2pl14` del 09/11. Cada ficha sin frase propia compone su descripción con sus datos («Asad de Lattafa (Eau de Parfum · 100 ml) en L’Atelier du Désert…», es/ca/en) y la colección tiene una propia.
- **3D bajo demanda y Lighthouse (§198–199):** se integra la PR #64 (con la #61): la ficha abre con las fotos y el 3D llega al pulsar «Abrir la caja en 3D»; el carrusel de la portada solo descarga three.js con tarjeta gráfica y con la página ya cargada; Lighthouse mide la tienda en la CI. Sus decisiones §190–191 pasan a §198–199 (en `main` esos números ya eran otros).
- **Ramas que no se fusionan ahora:** `claude/epic-fermat-o5afnx` (envío gratis temporal, 05/11) cambia `web_order_create` con una migración que hay que aplicar antes en `atelier-dev`: mejor después del pase a producción, para no tocar el pago mientras lo revisa el banco. `codex/entorno-pruebas-aislado` necesita crear la base `atelier-test`. La #39 (presentación y reparto de cuentas con el socio) y `claude/kind-dijkstra-u1e7yb` (propuesta de vídeo, con librerías instaladas por anticipación) quedan para el titular.
- **Siguiente (titular):** pesar los formatos, probar un pedido con la tarjeta de pruebas y cancelarlo, avisar al banco y pedir el pase a producción. Con la clave real: `live`, quitar `WEB_CHECKOUT_TEST` y redesplegar.

## Inventario real, fondo de desierto, galería de casas y venta en pruebas (13/11)

Rama `claude/inventory-visual-improvements-co80yn`. A petición del usuario: cargar el inventario real y poner a cero el de prueba, un fondo más beige, otro carrusel de casas, poder encender la venta con el Redsys de pruebas (el banco no concede el TPV definitivo sin verla abierta), propuestas, pruebas de seguridad y roadmap al día. Decisiones §192–194. Sin migraciones; una variable nueva opcional (`WEB_CHECKOUT_TEST`).

- **Inventario (aplicado en `atelier-dev` el 13/11, §194):** `supabase/data/20261113_inventario_real.sql`. De 920 unidades de prueba a las **332 de la hoja**, en 137 formatos (140 movimientos de recuento). 44 de los 50 publicados tienen unidades (42, una sola); **6 quedan a cero y siguen publicados** (Asad, Yara, Club de Nuit Intense Man LE, Vulcan Sable, Pharaoh Ramesses II y Game of Spades Blind Bid). 12 borradores reciben su formato y entran **79 perfumes nuevos en borrador** de 7 casas nuevas, sin PVP ni foto. El catálogo pasa a 537 perfumes (50 publicados). Comprobado: la huella de los datos cargados coincide con la hoja y la suma final es 332.
- **Pendiente en la base:** registrar los 99 costes netos de los presupuestos (2.428,55 €) y borrar la tabla de trabajo `internal._inv_20261113`. La herramienta pidió confirmación al titular por el borrado y caducó sin respuesta: no se registró ningún coste. La tabla no está expuesta (esquema `internal`).
- **Fondo beige (§192):** `ivory`, `paper`, `sand` y `stage` pasan a tonos de arena medidos en las fotos; textos, bordes, dorado y estados se oscurecen para conservar AA. La matriz de contraste pasa entera.
- **Galería de casas (§192):** nichos en arco con un frasco de cada casa, numeración romana y flechas; sustituye a la cinta de nombres. Con los datos reales: 9 casas, sin desbordes a 1440 y 390 px.
- **Suscripción (§192):** solo en la portada, la colección, las casas y el catálogo olfativo; el pie enlaza a `/#club`. Comprobado en local que la ficha ya no la lleva.
- **Venta en pruebas (§193):** `WEB_CHECKOUT_TEST=1` deja usar `REDSYS_ENVIRONMENT=test` en Production, con el aviso «Tienda en pruebas» en la cesta, el pago y el pedido, y otro en la lista de pedidos del panel. **Variables puestas en Production el 13/11** por el conector de Vercel, a petición del titular (`WEB_CHECKOUT`, `WEB_CHECKOUT_TEST`, `REDSYS_MERCHANT_CODE`, `REDSYS_TERMINAL`, `REDSYS_ENVIRONMENT=test` y `REDSYS_SECRET_KEY` con la clave pública de pruebas de Redsys). **Se enciende al fusionar la PR #67**, que despliega Production; hasta entonces la web no cambia, y un redespliegue de `main` sin fusionar fallaría el build (pasos en [PLAN_APERTURA.md](PLAN_APERTURA.md#venta-en-pruebas-para-el-banco-1311)).
- **Seguridad:** pruebas desde fuera sin hallazgos graves ([SECURITY_REVIEW_2026-11.md](SECURITY_REVIEW_2026-11.md#pruebas-desde-fuera-1311)): RLS, panel, tareas programadas, firmas y almacenamiento responden como deben; `pnpm audit --prod` y `scan:secrets` limpios; asesor de Supabase sin tipos de aviso nuevos.
- **Documentos nuevos:** [PROPUESTAS_2026-11-13.md](PROPUESTAS_2026-11-13.md) (mejoras, código a añadir, modificar o eliminar y seguridad, con códigos para autorizar) y [METODO_DE_TRABAJO.md](METODO_DE_TRABAJO.md) (cómo trabajan los agentes, enlazado desde AGENTS.md y CLAUDE.md).
- **Comprobado en local** (Node 22.23.4: el entorno no tenía la 24 de `.nvmrc`; la CI usa la suya): `pnpm check` correcto (lint, tipos, 842 unitarias en 79 archivos y build) y `format:check`. Capturas de la portada y una ficha a 1440 y 390 px con la tienda construida y los datos reales en solo lectura (clave pública). E2E de la tienda pública sin base (`pnpm test:e2e`): 246 correctas, 135 omitidas y **7 fallos, todos de `catalog-motion.spec.ts`**, que buscan los filtros, el resumen y las tarjetas del perfume centinela de la base de la CI; aquí no hay Docker ni esa base, así que queda por confirmar en la CI que son solo eso. **Sin ejecutar:** pgTAP y `test:e2e:local` (no hay migraciones; la CI repite todo).
- **CI de la PR #67 y agotados (15/11, §195):** en la CI, `quality` y `database` pasaron y los E2E públicos también (330 correctas: los 7 fallos locales eran por no tener la base de pruebas). Falló una comprobación de contraste en el catálogo del panel a ancho de tableta (el contador de los filtros, al 60 % de opacidad sobre el beige): corregido al 75 %. Además, con la venta encendida lo agotado ya no abre la portada (destacados, carrusel 3D y «La experiencia») y en la colección va al final con «Agotado». Comprobado en local con los datos reales en solo lectura: destacados y carrusel sin agotados; los 6 agotados, al final de los 50, con su etiqueta. `pnpm check` correcto (846 unitarias en 80 archivos, 4 nuevas).
- **Límites:** el aviso de la venta en pruebas se ha probado con unitarias, no con un pago real de pruebas en Production; el beige no se ha visto en un móvil real; la hoja está entera «Pendiente verificar».
- **Siguiente (titular):** confirmar la carga de costes; cambiar los destacados agotados; fusionar y poner las variables de la venta en pruebas; avisar al banco.

## Seis escenas 3D más para la ficha (11/11)

Rama `claude/fervent-goodall-7ytiqa`. A petición del usuario: seguir con los modelos 3D de la ficha. Decisión §191. Sin migraciones ni variables.

- **Escenas nuevas** (caja que se abre, frasco que sube y gira): Asad Bourbon, Asad Elixir, Yara Elixir y Yara Moi sobre el molde de Asad/Yara; Club de Nuit Intense y Club de Nuit Iconic sobre el del LE. Ya son 10.
- **Frente del frasco con la foto oficial** (la misma que la galería, provisional), no con un draft de IA: el texto es el real. Medidas estimadas en las fotos, como en los pilotos.
- **Cajas:** frontal oficial en Asad Elixir, Yara Elixir, Yara Moi (también lateral) y Club de Nuit Intense. Asad Bourbon e Iconic, en color liso: no hay foto de su caja de 100/105 ml.
- **Activadas en `atelier-dev` (11/11)** con `supabase/data/20261111_escenas_3d.sql`, a petición del usuario: 6 filas, solo `unboxing_scene` de perfumes que no tenían escena. Se ven al desplegar este código (el desplegado ignora los slugs que no conoce). El carrusel de la portada pasa a Asad, Yara, Club de Nuit Intense Man LE, Khamrah, Yara Moi y Asad Bourbon (los seis primeros con escena en el orden de la colección).
- **Comprobado en local** (Node 24.16.0): `pnpm check` correcto (lint, tipos, 835 unitarias, 4 nuevas, y build); `format:check` y `scan:secrets` correctos. Capturas de las seis escenas con WebGL por software en una página local temporal (no subida): caja cerrada, frasco girando y final de frente, revisadas a ojo contra las fotos oficiales. Sin E2E: no cambian rutas ni navegación, y en la base de la CI no hay perfumes con escena.
- **Límites:** medidas, fondos de caja y colores de las caras que no se ven siguen estimados; fluidez sin medir en un móvil real (aquí no hay GPU).
- **Siguiente:** fusionar y revisar las seis escenas en un móvil real; para el resto del catálogo (Odyssey, Bharara, Reef…) hacen falta moldes nuevos.

## Carrusel 3D sin descargas de más y la #61 integrada (10/11, en `main` el 21/11)

Rama `claude/awesome-brahmagupta-xqykyz`. A petición del usuario, tras la revisión de la #63: fusionar la #63 (hecho el 10/11) e integrar la #61 encima, con los arreglos de la revisión. Decisiones §198 (la de la #61, antes numerada §187 y §190) y §199. Sin migraciones ni variables. **En `main` desde el 21/11** (PR #64).

- **Integrada la #61:** la ficha abre con las fotos y el 3D llega al pulsar «Abrir la caja en 3D»; la entrada de la tienda es CSS y no espera a React; Lighthouse en la CI con presupuestos. La #61 queda cubierta por esta rama.
- **Portada:** el carrusel solo descarga three.js con tarjeta gráfica y cuando la página ya ha cargado; hasta entonces, y sin tarjeta gráfica, se ve la foto del perfume del frente (antes, el escenario vacío, y los móviles sin tarjeta gráfica bajaban la escena para nada). Los titulares de la portada, la colección y el catálogo olfativo, y los textos del carrusel, entran con CSS.
- **Colección:** el abanico ya no precarga fotos en el móvil, donde no sale.
- **Lighthouse:** mide la portada con el carrusel (como sin tarjeta gráfica) y una medida nueva, «Portada con 3D», solo de peso: hasta 650 KB de JavaScript y 1,8 MB en total. La textura de prueba de Asad pesa 710 KB (PNG): las definitivas (B4) deberían ser más ligeras.
- **Comprobado en local** (Node 24.16.0, sin Docker, así que sin Supabase local): lint, tipos, 834 unitarias (1 nueva) y build correctos; `format:check` correcto. **No ejecutado aquí:** E2E, panel con sesión, pgTAP y Lighthouse, que necesitan el Supabase local; los repite la CI de la PR.
- **Siguiente:** ver la portada en un móvil y un ordenador reales; que el titular autorice lo que quiera de [ROADMAP_DISENO.md](ROADMAP_DISENO.md) (D1 ya está hecho).

## Colección y catálogo olfativo con movimiento y 3D (10/11)

Misma rama que el carrusel, `claude/blissful-ramanujan-t2e9bs`. A petición del usuario: mejorar el diseño de la colección y del catálogo olfativo con más movimiento y 3D, y un roadmap de mejoras para autorizar. Decisión §189. Sin migraciones, variables ni cambios en el panel.

- **Tarjetas-vitrina** en toda la tienda (colección, catálogo olfativo, portada, casas, búsqueda): la foto se inclina hacia el cursor con un reflejo y sombra; al bajar, cada tarjeta se levanta en perspectiva y la foto deriva dentro de su vitrina. Los perfumes con escena llevan «Vista 3D».
- **Colección:** titular animado, «N fragancias de M casas» y, desde 1280 px, un abanico 3D con una fragancia de cada casa que se hojea con el cursor o el teclado.
- **Catálogo olfativo:** la pirámide de notas es una figura 3D de tres discos; la luz baja de la salida al fondo y se queda en el piso que se señala.
- **Filtros** con una pastilla que se desliza entre opciones; el recuento se actualiza con un fundido.
- **Sin WebGL** en estas páginas (transformaciones 3D del navegador): no carga three.js ni depende de la tarjeta gráfica. Con «reducir movimiento», todo quieto.
- **Roadmap para autorizar:** [ROADMAP_DISENO.md](ROADMAP_DISENO.md), con 18 propuestas en cuatro bloques. Nada de esa lista está hecho.
- **Comprobado en local** (Node 24.16.0, Supabase local con Docker y la configuración de `e2e.yml`): `pnpm check` correcto (lint, tipos, 831 unitarias, 12 nuevas, y build); `format:check` y `scan:secrets` correctos; tienda pública como en la CI (solo el perfume de prueba) 330 correctas y 68 omitidas; con el catálogo real copiado a la base local (50 perfumes, solo datos públicos), 32 correctas y 10 omitidas en `catalog-motion`, `home-carousel`, navegación móvil y la auditoría de maquetación y axe de la portada, la colección y el catálogo olfativo a 390, 768, 1280 y 1440 px. En la primera vuelta completa falló una prueba de accesibilidad del aviso de entrada (medía el contraste a mitad del fundido); pasa 20 de 20 repetida y ahora mide el estado final. El panel no cambia y no se ha vuelto a pasar su batería (la CI la repite). Capturas a 390, 768, 1280 y 1440 px revisadas, y la compilación de producción sin errores en la consola.
- **Límites:** la entrada y la deriva con el scroll usan `animation-timeline`, que hoy tienen Chrome, Edge y Safari recientes; en Firefox las tarjetas se ven quietas. La inclinación es solo con ratón. No se ha medido el rendimiento (propuesta D1 del roadmap). Las Preview de Vercel siguen sin catálogo.
- **Siguiente:** que el titular autorice lo que quiera de [ROADMAP_DISENO.md](ROADMAP_DISENO.md).

## Portada con carrusel 3D (09/11)

Rama `claude/blissful-ramanujan-t2e9bs`. A petición del usuario: una primera pantalla más premium y visual, con un carrusel 3D que gire entre los cuatro perfumes, en una rama independiente. Decisión §188 (amplía ADR-007). Sin migraciones ni variables; en el panel, solo la ayuda de la imagen de portada.

- **Portada:** escenario de noche a pantalla completa con los frascos de los perfumes con escena 3D (hoy Asad, Yara, Club de Nuit Intense Man Limited Edition y Khamrah) en una peana giratoria con filo dorado; foco cálido sobre el del frente, los demás en penumbra, cielo de estrellas, polvo dorado y un halo del color de cada perfume. Debajo, casa, nombre, formato, precio y «Ver el perfume». Titular, texto y «Descubrir la colección» siguen siendo los del panel (el titular, a tamaño `h1`).
- **Controles:** anterior y siguiente, una raya por perfume que se llena mientras gira, pausa y reanudar, flechas del teclado, arrastrar con el dedo o el ratón y tocar los lados o el centro. Gira solo cada 6,5 s; se para con el cursor encima, con el foco del teclado, fuera de pantalla y, con «reducir movimiento», no gira solo.
- **Sin GPU** (WebGL por software), sin WebGL o si la escena falla: la foto del perfume del frente con los mismos controles. Sin perfumes con escena, la portada de antes.
- **Comprobado en local** (Node 24.16.0, Supabase local con Docker, datos de la CI más los cuatro pilotos con sus PVP y fotos de `supabase/data/`, solo en la base local, y la configuración de `e2e.yml`): `pnpm check` correcto (lint, tipos, 819 unitarias, 14 nuevas, y build); `format:check` y `scan:secrets` correctos; tienda pública con los cuatro pilotos 335 correctas y 51 omitidas (12 nuevas en `home-carousel.spec.ts`, y la auditoría de maquetación y axe de la portada en es, ca y en a 390, 768, 1280 y 1440 px con el carrusel en fotos, como en un navegador sin GPU); sin pilotos, como en la CI, 323 correctas y 63 omitidas (las 12 del carrusel se omiten); panel con sesión 7/7 en lo que toca el cambio (referencia de diseño con los iconos nuevos, edición de la portada y auditoría de todas sus pantallas). Escena forzada con `?3d` en la compilación de producción: sin errores en la consola ni bloqueos de la CSP. Capturas de los cuatro perfumes a 390 y 1440 px revisadas (la escena con SwiftShader, sin GPU, a un fotograma por segundo: la fluidez real se ve en un navegador con GPU).
- **Para verlo:** las Preview de Vercel compilan sin la base (28/10), así que allí sale la portada fija; el carrusel se ve con los datos reales al fusionar, o en local. **Siguiente:** que el titular lo revise en un móvil y un ordenador reales; con más escenas 3D (roadmap, punto 7), entran solas.

## Revisión de seguridad (03/11)

Rama `claude/seguridad-endurecimiento`. A petición del usuario: proteger las consultas, el XSS y cualquier mejora para que no entren intrusos ni se lleven datos. Decisión §187; informe en [SECURITY_REVIEW_2026-11.md](SECURITY_REVIEW_2026-11.md). Sin migraciones ni variables nuevas: se puede desplegar sin tocar `atelier-dev`.

- **Dependencias:** Next.js 16.4.4 (la 16.3.8 tenía dos fallos críticos de ejecución remota de código y una denegación de servicio) y zod 4.6.7; en las pruebas, Vitest 5.0.5 y Vite 8.3.5. `pnpm audit --prod` sin avisos.
- **Sesión:** las cookies de Supabase pasan a `httpOnly`; un script inyectado no puede llevarse la sesión de nadie, tampoco del personal.
- **Accesos:** freno por visitante al entrar en el panel, el segundo factor, la recuperación de contraseña, la cuenta de cliente y el Club.
- **CSP:** scripts solo de la tienda y de Google, Meta y TikTok, sin `eval`; formularios solo a la tienda, al banco y al acceso con Google; más cabeceras (`Cross-Origin-Opener-Policy`, `Permissions-Policy` ampliada).
- **Enlaces de los correos de Auth:** abrirlos enseña «Confirma para continuar» y la sesión se abre con el botón (sin inicio de sesión forzado ni enlaces gastados por los antivirus del correo).
- **Subidas del panel:** solo imágenes JPG, PNG, WebP o AVIF de verdad (se miran sus primeros bytes).
- **Comprobado en local** (Node 24.22.1, Supabase local con Docker, datos de la CI y configuración de `e2e.yml`): `pnpm check` correcto (lint, tipos, 805 unitarias, 10 nuevas, y build); `format:check`, `scan:secrets` y `pnpm audit --prod` correctos; tienda pública 321 correctas y 51 omitidas, más las 2 nuevas de `/auth/confirm` tras corregir su cabecera (`admin-auth` y `setup`, 78/78); panel con sesión 63/65 en la vuelta completa: las 2 de invitación y recuperación del personal esperaban entrar al abrir el enlace, actualizadas para pulsar el botón, y `admin` y `account` pasan después (20/20). A mano, con el freno encendido: 10 intentos de acceso al panel y el 11.º «Demasiados intentos»; la cookie de la sesión es `httpOnly` y no aparece en `document.cookie`. Sin migraciones, pgTAP no se ha vuelto a pasar (la CI lo repite). Asesor de seguridad de `atelier-dev` leído el 03/11: sin tipos de aviso nuevos.
- **Pendiente del titular:** límites del Firewall de Vercel antes de abrir la venta, proteger `main` en GitHub, MFA del administrador de la tienda y `atelier-prod` (lista en el informe).

## 3D bajo demanda y rendimiento (03/11, en `main` el 21/11)

Rama `claude/adoring-bardeen-3gdo0v` (PR #61), integrada el 10/11 en `claude/awesome-brahmagupta-xqykyz` (PR #64) y con ella en `main` el 21/11. Roadmap, punto 7 («3D selectivo y rendimiento»), a petición del usuario («sigue con lo pendiente del roadmap»); lo anterior depende del titular, del banco o de la asesoría. Respuesta del usuario el 03/11: foto primero y botón para el 3D, en el móvil y en el escritorio. Decisión §190 (se escribió como §187, número que ya tenía la revisión de seguridad). Sin migraciones ni variables.

- **Ficha:** abre siempre con las fotos. Con escena y WebGL, «Abrir la caja en 3D» trae three.js y la escena en ese momento; «Ver las fotos» vuelve. Con movimiento reducido abre en el final; sin WebGL, solo fotos. La escena ya no se repinta cuando está quieta. La ficha con escena pasa de 574 a 293 KB de JavaScript y de 1,9 MB a 620 KB, y su rendimiento en escritorio de 53 a 100.
- **Entrada sin esperar a React:** la de la portada y la de `Reveal` son CSS (mismo aspecto). En el móvil, con la red y la CPU frenadas de verdad, el LCP de la portada baja de 8,1 a 2,1–2,5 s y el del recorrido olfativo de 6,3 a 2,2 s. Sin JavaScript, el contenido ya se ve.
- **Panel:** «Aperturas de la animación 3D» (Control → Atención) cuenta ahora cuántas veces se abre; las cifras de antes del 03/11 no son comparables.
- **CI:** `e2e.yml` termina con Lighthouse (`scripts/lighthouse.ts` y `tests/fixtures/lighthouse.sql`) en portada, colección, ficha con 3D, búsqueda y recorrido, móvil y escritorio, con presupuestos de peso, CLS, accesibilidad, LCP y TBT; resumen en la ejecución e informes en el artefacto `auditoria-visual`. Nueva dependencia de desarrollo: `lighthouse` 13.5.0 (exacta). Límite del trabajo, de 25 a 35 minutos.
- **Comprobado en local** (Node 24.16.0, Supabase local con Docker reiniciado con todas las migraciones, datos de la CI y configuración de `e2e.yml`): lint, tipos, 797 unitarias (2 nuevas) y build correctos; `format:check` y `scan:secrets` correctos; tienda pública 321 correctas y 51 omitidas; panel con sesión 67/67, con `scene-3d.spec.ts` (sin three.js al cargar, la escena al pulsar, el foco entre los dos botones, movimiento reducido y `?nowebgl`); axe sin infracciones en 109 pantallas; Lighthouse dentro de presupuesto en las 10 medidas tras las baterías (móvil: LCP 2,1–2,7 s, rendimiento 72–85; escritorio: LCP 0,2–1,5 s, rendimiento 95–100). Capturas de la ficha con el botón y con la escena y de la portada a 390 y 1440 px revisadas (la revisión encontró el titular sin espacios entre palabras con la entrada en CSS; corregido y medido igual que antes); modo desarrollo sin avisos de hidratación, también al navegar. pgTAP no se ha vuelto a pasar: no hay SQL nuevo.
- **Falta:** más perfumes en 3D (medidas reales del kit de tienda, titular), el pipeline GLB con el primer modelo y, en el móvil, bajar el JavaScript que se hidrata para pasar de 72–85 a 90. La búsqueda con `?q=` sigue pintando los resultados en el navegador.

## Promociones automáticas (02/11)

Rama `claude/vigilant-shannon-n14a9g`. Roadmap, punto 4: lo siguiente del roadmap, a petición del usuario, con sus respuestas del 02/11 (descuento desde un importe, solo el mejor con un código y los códigos personales sin cambios). Decisión §186; guía en [ADMIN_OPERATIONS](ADMIN_OPERATIONS.md#promociones-automáticas).

- **Promoción:** descuento sin código desde un importe de artículos (porcentaje del 1 al 90 % o de 1 € a 1.000 €), con fechas, de todas las casas o de una y, si se quiere, sin contar los rebajados. El importe mínimo es obligatorio (sin él sería una rebaja, que va con el precio tachado y Ómnibus).
- **Tienda:** la cesta dice «Ya la tienes: X menos» o «Te faltan X para conseguirla»; «Finalizar compra» la aplica y, con un código, explica cuál va. **No se suman:** va el que más descuenta y, si empatan, la promoción (el código queda sin gastar). Si la promoción termina mientras se compra, el pedido no se crea con un descuento menor que el enseñado: la página avisa y recalcula. Página del pedido, «Mis pedidos» y correo con la línea «Promoción»; condiciones de venta con un párrafo nuevo en es, ca y en (`LEGAL_UPDATED_AT` no cambia hasta la apertura).
- **Panel:** Web → «Descuentos y promociones» (antes «Códigos de descuento»): promociones, códigos y lotes en una página; alta y ficha de cada promoción con «Así la verá el cliente», pedidos vivos y cobrados y lo descontado; la ficha del pedido dice qué promoción llevó. Alta y cambios en la auditoría.
- **Base:** migración `20261102180000_promotions.sql`: tabla `promotions` con RLS, `orders.promotion_id` y `promotion_name` (un código o una promoción, nunca los dos), `web_promotions_quote` (pública, sin el nombre interno), `web_order_create` con la mejor promoción y `p_expected_discount_cents`, `admin_save_promotion`, `admin_list_promotions` y la copia diaria. **Aplicada en `atelier-dev` el 02/11, antes de fusionar**, a petición del usuario: versión registrada con el md5 del archivo, funciones, columnas, restricciones, índices, política, disparador y permisos iguales a la base ensayada, datos sin cambios y asesor de seguridad sin tipos de aviso nuevos (§186).
- **Comprobado en local** (Node 24.16.0, Supabase local con Docker reiniciado con todas las migraciones, datos de la CI y configuración de `e2e.yml`): pgTAP 1182/1182 en 28 archivos (59 nuevas en `27_promotions`; `18_customer_accounts` con la firma nueva); tipos generados iguales; `db lint` sin errores; concurrencia correcta; `pnpm check` correcto (lint, tipos, 795 unitarias, 11 nuevas, y build); `format:check` y `scan:secrets` correctos; tienda pública 321 correctas y 51 omitidas; panel con sesión 65/65, con `promotions.spec.ts` (la cesta dice cuánto falta y cuándo ya se tiene; el resumen la aplica y gana a un código del 5 %, que no se gasta; el banco cobra 89,82 €; apagada mientras se compra, avisa, recalcula y cobra 49,90 €; el equipo la crea con su casa y la apaga) y la auditoría de diseño y axe de la lista, el alta y la ficha a 390, 768, 1280 y 1440 px. Capturas de la cesta, «Finalizar compra» (es, ca y en) y el panel a 390 y 1440 px revisadas.
- **Siguiente:** si se quieren, las otras promociones propuestas (rebaja temporal por casa, regalo o envío gratis temporal). La PR #59 (imágenes generadas) no toca estos archivos.

## Integración de imágenes generadas (02/11)

PR #59, rama `codex/imagenes-perfumes-stock`, decisión §190. Se conectan 57 recreaciones a los productos existentes en la tienda y se conservan las fotografías originales. Desde el 11/11, también Miss Sakura (a petición del usuario; era el único publicado sin ninguna foto). Con ello los 50 perfumes publicados tienen imagen. Las recreaciones quedan fuera del feed, JSON-LD y tarjetas sociales. Detalles, procedencia y verificaciones en [GENERATED_PRODUCT_IMAGES](GENERATED_PRODUCT_IMAGES.md).

## Códigos únicos por suscriptor (02/11)

Rama `claude/codigos-unicos` (PR #58). Roadmap, punto 4: lo siguiente del roadmap, a petición del usuario. Decisión §185; guía en [ADMIN_OPERATIONS](ADMIN_OPERATIONS.md#códigos-de-descuento).

- **Lotes de códigos únicos** en Web → Códigos de descuento: un código distinto y de un solo uso (`CLUB-7KQ4MZ9X`) para cada suscriptor activo del Club o un número fijo sin destinatario, con las condiciones de un código normal. Ficha del lote con usos, cobrados, «Descargar CSV» (email y código, para importarlo en Sender) y «Apagar el lote».
- **La tienda no cambia:** cada código es un código más con un solo uso; «Aplicar» y el pedido lo comprueban como siempre.
- **Datos personales:** a quién va cada código, solo con los permisos de promociones y de clientes; se borra con el suscriptor y entra en «Descargar sus datos» de la ficha del cliente. Auditoría sin emails.
- **Base:** migración `20261102150000_discount_batches.sql`, **aplicada en `atelier-dev` el 02/11, antes de fusionar la PR #58**, a petición del usuario: versión registrada con el md5 del archivo, funciones, columnas, restricciones, índices, políticas, disparadores y permisos iguales a la base ensayada, datos sin cambios y asesor de seguridad sin tipos de aviso nuevos (§185).
- **Comprobado en local** (Node 24.16.0, Supabase local con Docker reiniciado con todas las migraciones, datos de la CI y configuración de `e2e.yml`): pgTAP 1123/1123 en 27 archivos (42 nuevas en `26_discount_batches`); tipos generados iguales; `db lint` sin errores; lint, tipos, 784 unitarias (5 nuevas) y build correctos; `format:check` y `scan:secrets` correctos; panel con sesión 62/62, con `discount-batches.spec.ts` (crear el lote del Club, CSV, un código aplicado en «Finalizar compra», apagado rechazado, encendido y el encargado sin acceso) y la auditoría de diseño y axe del alta y la ficha del lote a 390, 768, 1280 y 1440 px. Capturas revisadas. La tienda pública no cambia y no se ha vuelto a pasar en local (la CI la repite).

## Ficha de cliente (A7, 02/11)

Rama `claude/fichas-clientes` (PR #57), sobre la de la revisión (§183). Roadmap, punto 4: el código que quedaba de «Clientes y mensajes», sin depender del titular. Decisión §184; guía en [ADMIN_OPERATIONS](ADMIN_OPERATIONS.md#clientes).

- **Web → Clientes** (`customers.view` con MFA): una ficha por email con quien compra en la web, escribe, se une al Club o tiene cuenta (el spam no). Lista con pedidos, cobrado menos devuelto, mensajes abiertos, Club, cuenta y última actividad; búsqueda por nombre o email que no va en la URL.
- **Ficha:** contacto sin repetir y su origen, Club (fecha y texto del consentimiento, baja), cuenta, pedidos y consultas con enlace; «Ficha del cliente» desde cada pedido y consulta. La URL lleva una clave opaca (sha256 del email), nunca el email.
- **«Descargar sus datos»** (`customers.manage`): JSON para el derecho de acceso con campos elegidos uno a uno (sin ids internos ni referencias del banco), notas internas marcadas para revisarlas, y auditoría sin el email.
- **Base:** migración `20261102120000_customer_records.sql` con tres funciones y sus ayudas privadas, sin tablas nuevas ni cambios de datos. **Aplicada en `atelier-dev` el 02/11, antes de fusionar la PR #57**, a petición del usuario y con el conector de Supabase: versión registrada con el md5 del archivo, las seis funciones iguales a la base ensayada y el asesor de seguridad sin tipos de aviso nuevos (§184).
- **Comprobado en local** (Node 24.16.0, Supabase local con Docker reiniciado con todas las migraciones, datos de la CI y configuración de `e2e.yml`): pgTAP 1081/1081 en 26 archivos (39 nuevas en `25_customer_records`); tipos generados iguales; `db lint` sin errores; lint, tipos, 779 unitarias (8 nuevas) y build correctos; `format:check` y `scan:secrets` correctos; tienda pública 321 correctas y 51 omitidas; panel con sesión 59/60 en la vuelta completa: axe marcó el enlace nuevo dentro de la lista de datos del pedido, corregido, y la auditoría de diseño y axe del panel (con la lista y una ficha a 390, 768, 1280 y 1440 px), `customers`, `admin-orders` y `messages` pasan después (10/10). Capturas de la lista y la ficha a 390 y 1440 px revisadas. Concurrencia no ejecutada: las funciones solo leen (y la exportación añade una fila de auditoría).

## Revisión de las PR #54 y #55 (02/11)

PR #56, fusionada el 02/11 justo después de la #54 y la #55 (que cierran también la #52), a petición del usuario; las tres en producción el mismo día. A petición del usuario: revisar el código y avanzar. Decisión §183. Sin migraciones ni variables.

- **El feed de Google y Meta saldría vacío:** las 75 fotos de los perfumes publicados son oficiales y provisionales (consulta de solo lectura en `atelier-dev`) y el panel solo quitaba esa marca a las fotos propias. Ahora la ficha del panel tiene «Derechos confirmados» y «Volver a provisional» en las imágenes oficiales y del catálogo (`media.edit`); un borrador generado no se puede confirmar. Confirmarlo es del titular, con permiso por escrito de la marca ([ADMIN_OPERATIONS](ADMIN_OPERATIONS.md#catálogo-y-operaciones), [MEDICION_Y_PUBLICIDAD](MEDICION_Y_PUBLICIDAD.md)).
- **Feed:** las fotos de los 4 pilotos (`/media/pilot/…`) salen con la URL completa; si falla la lectura de disponibilidad responde 503 en vez de publicar todo agotado durante una hora.
- **Anuncios:** `view_item` usa el formato de `?formato=` (el del anuncio o el feed), no siempre el primero.
- **Revisado sin cambios:** consentimiento, búsqueda y reglas del recorrido.
- **Comprobado en local** (Node 24.16.0, Supabase local con Docker y los datos de la CI, configuración de `e2e.yml`): lint, tipos, 771 unitarias (1 nueva) y build correctos; `format:check` y `scan:secrets` correctos; panel con sesión 58/58, con las 2 nuevas (`media-rights`: confirmar los derechos lleva la foto al feed con la URL completa y volver a provisional la saca; `tracking`: `view_item` del formato de `?formato=`); tienda pública 320 correctas y 51 omitidas, con 1 fallo local por la caché de Next (un perfume de prueba archivado por SQL tras pasar antes la batería del panel), que pasa al limpiarla (`cost-leak` y `feed`, 58 correctas). La CI lo repite en orden limpio.

## Búsqueda global, filtros en el móvil y recorrido olfativo (29/10)

Rama `claude/busqueda-global` (PR #55, fusionada el 02/11), sobre la de analítica y publicidad. Puntos 5 y 6 del roadmap, dentro del encargo del usuario de terminar lo pendiente que no dependa de él. Decisiones §181–182. Sin migraciones ni cambios en el panel.

- **Búsqueda** en `/es/buscar`, `/ca/cercar` y `/en/search`: perfumes por nombre, casa, familia o nota (las notas en los tres idiomas), con las casas y familias que coinciden, la búsqueda en la URL y propuestas cuando no hay nada. Icono en la cabecera desde 1024 px; caja de búsqueda en el menú del móvil y la tableta. No se indexa.
- **Recorrido olfativo** en `/es/recorrido-olfativo`, `/ca/recorregut-olfactiu` y `/en/scent-journey`: familias, estación y momento, y notas que gustan o se evitan; propuestas al momento con su porqué y la fuente de cada perfil, con reglas fijas y sin IA. Solo perfumes con ficha olfativa. Enlazado desde el catálogo olfativo, la búsqueda y el pie; en el sitemap.
- **Filtros en el móvil:** las casas de la colección en un desplegable; el catálogo olfativo acepta `?familia=`.
- **Cabecera de la tableta** (visto el 17/10): hasta 1024 px es la del móvil (menú, logotipo, cuenta y cesta) y «La experiencia» se ve desde 1280 px; medida sin solapes en es y ca a 768, 1024 y 1280 px. El menú enlaza también las casas y se desplaza en pantallas bajas.
- **Comprobado en local** (Node 24.16.0, Supabase local con Docker y los datos de la CI, con la configuración de `e2e.yml`): `pnpm check` correcto (lint, tipos, 770 unitarias en 72 archivos, 12 nuevas, y build); `format:check` y `scan:secrets` correctos; tienda pública 319 correctas y 51 omitidas, y panel con sesión 56/56. Los 2 fallos de esa vuelta eran del perfume de prueba, cuya fuente cambia a propósito la batería del panel (en la CI va después); la prueba ya no depende de ese valor. Tras los últimos retoques, 78 correctas en recorrido, búsqueda, navegación móvil, catálogo olfativo, consentimiento y auditoría de diseño y axe (con las seis vistas nuevas a 390, 768, 1280 y 1440 px), y el recorrido 24/24 repetido cuatro veces.

## Analítica, publicidad y feed de productos (29/10)

Rama `claude/cookies-analitica-publicidad` (PR #54, fusionada el 02/11). A petición del usuario: cookies de analítica y de publicidad para monetizar el tráfico y terminar lo pendiente que no dependa de él. Decisiones §179–180; guía para encenderlo en [MEDICION_Y_PUBLICIDAD.md](MEDICION_Y_PUBLICIDAD.md); textos legales en [LEGAL.md](LEGAL.md), punto 6. Sin migraciones ni cambios en el panel.

- **Apagado hasta poner los IDs** de Google Analytics, Google Ads, píxel de Meta o de TikTok (variables `NEXT_PUBLIC_*`, solo en Production). Sin ellos la web sigue como hoy: el aviso de entrada de siempre, solo cookies técnicas y ninguna llamada a terceros. Cambios de texto sin IDs: la sección «Tu consentimiento» de la política de cookies (antes «Por qué no te pedimos consentimiento», mismo contenido) y «No vendemos tus datos» en la privacidad.
- **Con los IDs:** el aviso de entrada pide el consentimiento con «Rechazar» y «Aceptar todas» iguales y «Configurar» por tipo; nada de terceros se carga antes de aceptar; «Configurar cookies» al pie para cambiar o retirar (borra sus cookies); la política de cookies y la de privacidad nombran solo los proveedores configurados (en «Ver tienda con borradores» se ven recuadrados los que faltan); eventos de ficha, cesta, pago, compra (una sola vez por pedido) y alta en el Club, sin datos personales. Las Preview nunca miden.
- **Feed de productos** en `/feeds/productos.xml` para Google Merchant Center (fichas gratuitas y Shopping) y el catálogo de Meta, solo con la venta encendida; sin GTIN inventados ni fotos generadas o provisionales.
- **Venta en la portada:** la pregunta «¿Puedo comprar online?» respondía «Todavía no» aunque se encendiera la venta; ahora cambia sola con `WEB_CHECKOUT`. El texto de la portada «La compra online llegará muy pronto» es del panel: queda en la lista del día de la apertura (PLAN_APERTURA).
- **PR #52 incorporada** (roadmap al 27/10, decisión §178): conflictos solo de documentos, resueltos conservando las dos partes; se anota lo ya resuelto el 28/10 (Preview sin la base real y primeras ejecuciones de Availability, correctas el 28 y el 29/10).
- **Comprobado en local** (Node 24.16.0, Supabase local con Docker y los datos de la CI, `WEB_CHECKOUT=1`, TPV simulado e IDs de prueba como en `e2e.yml`): `pnpm check` correcto (lint, tipos, 758 unitarias en 70 archivos, 33 nuevas, y build); tienda pública 296 correctas y 40 omitidas; panel con sesión 56/56, con `tracking.spec.ts` (de la ficha a la compra pagada con el banco simulado: cada proveedor recibe lo suyo, la compra cuenta una vez y nada de quien compra; con todo rechazado, ninguna llamada); tras los últimos cambios, 126 correctas en consentimiento, textos legales, preguntas frecuentes, feed, costes, SEO y arranque. **Modo de hoy en producción** (sin IDs ni venta): 277 correctas y 53 omitidas; las 2 que fallaron eran el perfume de prueba con el perfil que la batería del panel cambia a propósito (en la CI va después) y pasan al restaurarlo. Capturas del aviso y la configuración a 390 y 1440 px en es, ca y en, sin desbordes.
- **Para encenderlo (usuario):** crear las cuentas, hacer los ajustes de la guía (retención y sin compartir datos en Analytics, sin conversiones mejoradas en Ads, sin coincidencia avanzada automática en Meta y TikTok), revisión de la asesoría y los IDs en Production; con la venta, dar de alta el feed en Merchant Center y en Meta.

## PR #48 y #49 fusionadas y roadmap al día (27/10)

A petición del usuario: cerrar y fusionar las dos PR abiertas (de Codex) y poner al día el roadmap. Rama `claude/amazing-darwin-okp4d9` (PR #52), incorporada el 29/10 a la de analítica y publicidad; decisión §178.

- **#48 (entornos y operación) y #49 (cabeceras SEO):** estaban encadenadas sobre la #47, ya fusionada el 26/10. Se actualizaron con `main` mediante merge, sin reescribir su historia (conflictos solo en DECISIONS, STATUS y ROADMAP), se cambió su base a `main` y se fusionaron por orden con la CI en verde (`quality`, `database` y `e2e`).
- **Comprobado en local** (Node 22, sin Docker): `pnpm check` correcto en las dos ramas ya combinadas (lint, tipos, 709 y 712 unitarias y build); `format:check` y `scan:secrets` correctos. La comprobación de destino, con las variables reales de Vercel: Production pasa (también con `REDSYS_ENVIRONMENT=live`) y Preview se rechaza porque hereda la base real; una Preview sin las variables públicas de Supabase pasa.
- **Consecuencia en Vercel:** `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` están en Production, Preview y Development (comprobado el 27/10, solo nombres y destinos), así que **todas las Previews fallan el build** hasta quitarles el destino Preview ([OPERATIONS.md](OPERATIONS.md), «Completar el aislamiento remoto», paso 2). Production no cambia. No se ha tocado ninguna variable desde aquí. _Resuelto el 28/10: las dos variables quedan solo en Production y Development (sección «Vercel: Preview sin la base real»)._
- **Availability:** el workflow diario (`monitor.yml`, 06:17 UTC) queda en `main`. _Primeras ejecuciones programadas correctas el 28 y el 29/10._
- **Roadmap** ([ROADMAP.md](ROADMAP.md)): la apertura de la venta pasa a ser el objetivo activo, con lo que falta por bloque y quién lo hace; después entornos, catálogo y SEO, clientes, búsqueda, Scent Journey y 3D, y al final el estado de las 17 fases del plan original.
- **Siguiente:** la apertura (PLAN_APERTURA) y el contrato propio con Correos con los precios de su propuesta, pendiente de recibir el documento.

## Cierre técnico SEO (PR #49, fusionada el 27/10)

Rama `codex/seo-indexacion-controlada` (PR #49). El sitemap, JSON-LD y metadatos ya existían; esta rama corrige la cabecera global de noindex que los contradecía al encender SEO. Ahora la cabecera usa la misma decisión que `SEO_INDEXING`; mantiene cerrados panel, API, Auth, cuenta, cesta, checkout y pedidos en los tres idiomas. No se ha activado la indexación ni publicado Production. Criterios y activación del titular en [SEO_RELEASE.md](SEO_RELEASE.md). El aislamiento remoto y la restauración de la #48 continúan pendientes.

Validación local del cierre SEO con Node 24.16.0 y pnpm 11.19.0: `pnpm check` correcto (690 unitarias y build), 6 E2E HTTP con SEO apagado y 2 E2E HTTP con apertura encendida en compilación local sin claves remotas. La segunda compilación se ensayó directamente con Next y las tres variables SEO de prueba; no es un despliegue ni una conexión a Production. Las cabeceras de 15 rutas operativas se comprueban en ambos modos. La suite completa con navegador sigue pendiente de CI por la descarga fallida de Chromium en este host.

## Entornos y operación (PR #48, fusionada el 27/10)

Rama `codex/entornos-operacion` (PR #48), actualizada con `main` el 27/10, con la #47, la #50 y la #51 ya fusionadas. Pasos operativos en [OPERATIONS.md](OPERATIONS.md), banco y negocio en [PLAN_APERTURA.md](PLAN_APERTURA.md), orden de mejoras en [ROADMAP.md](ROADMAP.md).

| Área                | Hecho o comprobado                                                                                  | Pendiente para cerrar                                                                         |
| ------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Código de apertura  | #47 fusionada el 26/10; migración aplicada                                                          | —                                                                                             |
| Aislamiento         | `pnpm build` rechaza Preview con base real; ejemplo local desconectado                              | Cambiar destinos de variables, retirar pruebas antiguas y verificar una base ficticia aislada |
| Disponibilidad      | Liveness conservada y readiness de lectura con plazo; script externo y workflow diario en esta rama | — (ejecuciones programadas correctas el 28 y el 29/10)                                        |
| Revisiones de Codex | Dos automatizaciones diarias activas desde el 26/10, ventanas de mañana Europe/Madrid               | Comprobar sus primeras ejecuciones; no modifican producción                                   |
| Datos remotos       | Único proyecto `atelier-dev`, saludable; 35 migraciones hasta `20261024120000`; copia correcta hoy  | Restauración de prueba en entorno aislado                                                     |
| Venta               | Correo de prueba enviado; sin correos pendientes en la consulta de hoy                              | Bizum, TPV live, envíos, accesos, firewall y legal según PLAN_APERTURA                        |

No se han movido datos, cambiado variables remotas ni creado recursos de pago. Con las variables compartidas actuales, la nueva Preview se bloqueará de forma intencionada. La protección no retira el acceso de despliegues antiguos. **Siguiente tarea concreta:** completar el aislamiento remoto descrito en OPERATIONS y ensayar restauración; después cerrar la apertura y la activación SEO. El sitemap y JSON-LD ya existen; la cabecera global incondicional se corrige con la #49.

Validación de esta rama con Node 24.16.0 y pnpm 11.19.0: `pnpm check` correcto (lint, tipos, 687 unitarias y build), formato y escaneo de secretos correctos. 16 E2E HTTP correctas (salud, idioma, seguridad, robots/sitemap); suite completa intentada y detenida por falta de Chromium tras fallar su descarga (33 correctas antes de detenerse). Bloqueo de `pnpm build` contra la base real comprobado. Sin SQL nuevo: pgTAP, tipos de base y recorridos autenticados quedan en la CI; no se han ejecutado aquí.

## Vercel: Preview sin la base real (28/10)

Todas las Preview fallaban desde la #48 en `pnpm ops:environment` («Preview no puede conectarse a la base real de la tienda»), porque las dos variables públicas de Supabase estaban también en Preview. Producción, bien (todos los despliegues de `main`, «Ready»). A petición del usuario, esas dos variables quedan solo en Production y Development: las Preview compilan desconectadas, sin catálogo ni panel. Pendiente del usuario: borrar en Vercel las variables sobrantes de dos ramas de pruebas del TPV ([OPERATIONS.md](OPERATIONS.md#completar-el-aislamiento-remoto), paso 2). Para Preview completas hace falta una base de pruebas aparte (paso 3).

## Panel: sección Envíos ordenada (28/10)

Rama `claude/tender-noether-ivuayb` (PR #53, fusionada el 28/10). A petición del usuario: panel más fácil de usar y todo lo de envíos en su sección, legible y ordenado. Decidido con él: primero solo Envíos y mover los ajustes y los pesos dentro. Decisión §177; guía en [ADMIN_OPERATIONS.md](ADMIN_OPERATIONS.md#envíos-y-transportistas). Solo panel: sin migraciones, permisos ni cambios en la tienda.

- **Una sección con pestañas:** Seguimiento, Transportistas y tarifas, Remitente y zonas y Pesos de los formatos, cada una con su permiso. Las direcciones antiguas (Configuración → Envíos, Catálogo → Pesos de envío) redirigen.
- **Seguimiento:** contadores por etapa que filtran; «Por hacer» al entrar (incidencias, lo que el transportista no ha escaneado a tiempo, pedidos sin etiqueta y etiquetas por entregar); cada fila dice qué hacer y marca lo que lleva 2 días o más; buscador por pedido o seguimiento mientras se escribe y filtro por transportista; lo que hay que entregar, en una tarjeta por transportista con la recogida de todos. Los paquetes dejados en un punto sin escanear ya salen (antes no aparecían en ninguna sección).
- **Ficha del pedido:** el tablero abre el bloque «Envío» directamente y este enlaza de vuelta.
- **Comprobado en local** (Node 24.16.0, Supabase local con Docker y los datos de prueba de la CI, `WEB_CHECKOUT=1`, TPV y Sendcloud simulados): `pnpm check` correcto (lint, tipos, 728 unitarias, 16 nuevas del tablero, y build); `format:check` y `scan:secrets` correctos; panel con sesión 14/14 en `shipping`, `checkout`, `admin-orders` y `layout-audit` (el pedido sale en la tarjeta de su transportista con la recogida y el enlace a `#envio`, pasa a «Esperando» con su día, el dejado en un punto aparece, el administrador de la tienda solo ve Seguimiento y Pesos y las direcciones antiguas le dan 404); auditoría de diseño y axe de las cuatro pestañas a 390, 768, 1280 y 1440 px sin hallazgos. Capturas revisadas con datos de ejemplo en la base local (incidencia, pedido pagado hace 3 días, etiqueta por entregar). Sin cambios de base de datos; pgTAP 1042/1042, tipos, `db lint` y concurrencia correctos tras arreglar `24_shipping`, que usaba fechas fijas de avisos (27–29/10) y caducó el 28/10 a las 12:00 UTC en todas las ramas: ahora son horas relativas a la de la etiqueta.

## Envíos multitransportista (25–26/10)

`claude/envios-multitransportista` (PR #50, fusionada el 26/10 justo después de la #47). A petición del usuario: plataforma multitransportista mientras llegan los contratos, envío pagado según el peso y el transportista elegido, costes reales en el panel y recogida en la tienda o punto de entrega. Plan en [PLAN_ENVIOS.md](PLAN_ENVIOS.md); decisiones §171–176; guía en [ADMIN_OPERATIONS.md](ADMIN_OPERATIONS.md#envíos-y-transportistas).

- **Checkout (es/ca/en):** con el código postal salen los transportistas activos que llevan ese peso, con precio y plazo; el cliente elige. Peso = formatos (pesados en Catálogo → Pesos de envío) + embalaje; precio = coste real del tramo sin IVA + IVA del envío + recargo. Sin peso de algún formato, solo recogida. La base lo calcula al enseñarlo y al crear el pedido.
- **Panel:** Configuración → Envíos (remitente, embalaje, zonas, servicios y «Actualizar tarifas desde Sendcloud» con el coste real por tramo, que entra en `internal`); servicios manuales para contratos propios; ficha del pedido con «Ver tarifas reales», «Crear etiqueta» (PDF A6 o A4), recogida en la tienda (por la plataforma o por teléfono) o punto de entrega cercano, cancelación y seguimiento; Web → Envíos con lo pendiente, las recogidas, lo que va de camino y las incidencias.
- **Seguimiento:** aviso firmado de Sendcloud en `/api/envios/sendcloud` → «Enviado» al primer escaneo (con el correo y el enlace) y «Completado» al entregar. El cliente ve transportista y enlace en la página del pedido, en «Mis pedidos» y en el correo.
- **Base:** migración `20261025120000_shipping_carriers.sql`, **aplicada en `atelier-dev` el 26/10** antes de fusionar, a petición del usuario, desde el SQL Editor (el conector caducó dos veces con la confirmación del `drop`, sin aplicar nada) y comprobada (§176): versión con el md5 del archivo, objetos y permisos iguales a la base ensayada, datos sin cambios y asesor de seguridad sin tipos de aviso nuevos.
- **Sin cuenta real de Sendcloud:** todo probado contra una API simulada hecha con sus especificaciones OpenAPI v3.
- **Claves de Sendcloud en Production (26/10):** el panel ve la integración, pero la primera sincronización devolvió «rechazó las claves». La puerta de la API v3 contesta los errores de autenticación como `{error: {message}}`, que el panel no leía, así que solo enseñaba un texto genérico. Tras regenerar las claves, la sincronización funcionó. Desde la rama `claude/envios-servicios`, el panel muestra el código HTTP y el motivo de Sendcloud (401: claves; 403: permiso o plan) y lo deja en los registros de Vercel, sin claves ni datos del pedido; cada servicio se enciende o se apaga con un botón en su fila (antes, solo desde su ficha), y «Abrir el portal de Sendcloud» lleva a su web para los envíos hechos a mano.
- **Comprobado en local** (Supabase local con Docker, base reiniciada como en la CI, `WEB_CHECKOUT=1` y TPV y Sendcloud simulados): pgTAP 1042/1042 en 25 archivos (81 nuevas en `24_shipping`; las de checkout, pagos, correos, cuenta y descuentos adaptadas al precio por peso); tipos generados iguales; `db lint` sin errores; concurrencia correcta 3 veces con bases nuevas, con dos carreras nuevas (dos etiquetas a la vez para un pedido: entra una; el mismo «entregado» dos veces: el stock sale una vez); `pnpm check` correcto (lint, tipos, 678 unitarias, 19 nuevas, y build); `format:check` y `scan:secrets` correctos; tienda pública 278 correctas y 38 omitidas; panel con sesión 54/54, con `shipping.spec.ts` (sincronizar, activar, pesar, elegir SEUR o Correos por su precio, pagar, tarifas reales, etiqueta en PDF, recogida, aviso firmado → «Enviado» y «Completado», aviso sin firma rechazado y punto de entrega) y la auditoría de diseño de Configuración → Envíos, Web → Envíos y Pesos de envío. La auditoría encontró y se corrigió una fecha imposible (13.º mes) que se convertía en otra.
- **Para encenderlo (usuario):** pesar los formatos, remitente y embalaje, un servicio (manual o de Sendcloud con `SENDCLOUD_PUBLIC_KEY` y `SENDCLOUD_SECRET_KEY`), confirmar con cada transportista que acepta perfumes (UN1266) y «Ofrecer el envío» (PLAN_ENVIOS, «Para encenderlo»).

## Cierre de la apertura (24/10)

`claude/cierre-apertura`, sobre `claude/vigilant-mendel-p4mv93` (la de Bizum, §167, que entra con ella). A petición del usuario: dejar lista la apertura y hacer el código pendiente. Decisión §168; lista de lo que queda en [PLAN_APERTURA.md](PLAN_APERTURA.md).

- **Devoluciones** (revisión de seguridad): una petición repetida ya no se manda dos veces al banco; una devolución sin respuesta clara, o enviada hace más de 10 minutos sin respuesta guardada, se reenvía o se resuelve en la ficha con «Consta hecha en el portal» / «No consta en el portal»; y con una devolución abierta el pedido no cambia de estado. Migración `20261024120000_refund_safeguards.sql`, **aplicada en `atelier-dev` el 24/10** antes de fusionar, a petición del usuario y comprobada (§168).
- **Correo de confirmación** sin el nombre del comprador en el saludo.
- **Formulario de contacto:** freno por cliente (5 cada 10 minutos), lo que faltaba en código para encenderlo.
- **Textos legales:** los gastos de envío y el envío gratis salen de las tarifas activas del panel; aparecen al encender «Ofrecer el envío». (Con la rama de envíos, «según el peso y el transportista», §172.)
- **Comprobado en producción (solo lectura, 24/10):** en Production están `CRON_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM` y `SUPABASE_SECRET_KEY`; faltan `REDSYS_*` reales (llegan con el pase) y `WEB_CHECKOUT`. Supabase con las 34 migraciones del repositorio hasta `20261023120000` y sin avisos nuevos (ya no marca las contraseñas filtradas). Pedidos 1001–1003 de la prueba con BBVA (cancelado y dos sin pagar con la reserva liberada); ningún código de descuento. Tarifas guardadas sin ofrecer; email y teléfono de la tienda puestos. Una administradora de la tienda con MFA; la otra cuenta (del 30/09) no ha entrado nunca. Firewall de Vercel sin configuración.
- **Comprobado en local sin Docker** (Postgres 16 con la emulación de §146 y pgTAP 1.3.2): pgTAP 961/961 en 24 archivos (34 nuevas); concurrencia correcta 3 veces con el caso nuevo; tipos generados iguales; `pnpm check` correcto (lint, tipos, 659 unitarias y build); `format:check` y `scan:secrets` correctos. `db lint` y E2E, en la CI de la PR.
- **Firewall de Vercel:** aprobadas dos reglas de 60 peticiones por minuto y por IP (acciones de la tienda fuera de `/admin` y aviso del banco), pero la API de Vercel responde que el proyecto no tiene configuración de Firewall: hay que crearlas en el panel de Vercel (PLAN_APERTURA, paso 2).
- **Bizum probado el 25/10 en la Preview de BBVA** (pedidos 1004 y 1005, 3,29 € con el código `PRUEBATPV`): rechazo con aviso del banco, pago aceptado y confirmado solo en 14 s, devolución 0900 y unidad de vuelta al stock. La prueba del TPV está completa (PLAN_APERTURA, paso 1).
- **Siguiente:** desactivar `PRUEBATPV`, comprobar las operaciones en el portal de pruebas, «Pasar a producción», fusionar la PR #47 y, con el correo del pase, las `REDSYS_*` reales (PLAN_APERTURA).

## Datos de pruebas del TPV de BBVA y Bizum (23/10)

`claude/vigilant-mendel-p4mv93`, sobre `main` a346fb1. BBVA mandó los datos del entorno de pruebas: comercio `370787319`, terminal `001`, portal de pruebas y la clave genérica de pruebas de Redsys. Pide probar tarjeta y Bizum y después pulsar «Pasar a producción»; la clave real llega con ese pase. Decisión §167; pasos en [PLAN_APERTURA.md](PLAN_APERTURA.md).

- **Bizum sin código nuevo:** la página del banco ofrece los métodos activados en el terminal, y la notificación y la devolución de Bizum son las mismas que las de la tarjeta. Se confirma en la prueba.
- **Textos:** «pagar con tarjeta o Bizum» al ir al banco (es/ca/en); medios de pago en las condiciones (tarjeta bancaria y Bizum) y su párrafo de pago; privacidad y aviso de devolución del panel con Bizum. `LEGAL_UPDATED_AT` no cambia todavía.
- **Comprobado en local** (con Node 22: el contenedor no tiene la 24): `pnpm check` correcto (lint, tipos, 647 unitarias y build); `format:check` y `scan:secrets` correctos. Sin migraciones ni cambios de rutas; las E2E, en la CI de la PR.
- **Prueba con el banco (23/10, Preview de esta rama):** tarjeta correcta de principio a fin (pago tras un reintento, pedido pagado solo, correo de confirmación enviado por Resend, devolución 0900 y pedido cancelado); denegada y «Liberar la reserva», correctos. Bizum aparece en la página del banco pero con 32,90 € se denegó: falta repetirlo por debajo de 5 €. Detalle en PLAN_APERTURA, paso 1.
- **Configuración comprobada el 23/10:** correo de pedidos funcionando en Production; protección de contraseñas filtradas activada; email y teléfono de la tienda puestos; tarifas de envío guardadas pero sin ofrecer; las dos personas con rol de administración de la tienda, sin verificación en dos pasos.
- **Siguiente:** Bizum por debajo de 5 €; comprobar las operaciones en el portal de pruebas; limpiar las variables de la prueba; «Pasar a producción»; fusionar esta rama antes de abrir.

## «Liberar la reserva» y lista para abrir la venta (PR #45, 23/10)

`claude/cancelar-pedido-sin-pagar`, con `main` d87c1c4 (PR #44) fusionado. El banco ya ha dado el TPV virtual y la venta online se quiere abrir la semana del 26/10. Lista de lo que falta, con lo comprobado hoy, en [PLAN_APERTURA.md](PLAN_APERTURA.md); decisiones §164–165.

- **Liberar la reserva** (Web → Pedidos web, ficha de un pedido que espera el pago, con `orders.fulfill`): devuelve las unidades al stock antes de que caduque la reserva. El pedido queda «Sin pagar», como con la caducidad, y un cobro que llegue después entra en incidencias. Migración `20261023120000_order_release_reservation.sql`, aplicada en `atelier-dev` el 23/10 antes de fusionar (§164).
- **Bloqueos para abrir, comprobados hoy:** en Production faltan el correo y el TPV; sin tarifas de envío, email ni teléfono de la tienda; la administradora de la tienda sin MFA. La prueba de Redsys del 17/10 no se llegó a hacer. Resueltos por la tarde: `CRON_SECRET` en Production (la caducidad de reservas, los correos y la copia diaria ya corren) y Supabase en el plan Pro, con copias diarias; falta la protección de contraseñas filtradas.
- **Proyectos renombrados el 23/10** (§166): `atelier-web` en Vercel (antes `altier-web`) y `atelier-dev` en Supabase (antes `adhara-dev`). La URL, la referencia y las claves de Supabase, y el dominio, no cambian.
- **Decidido:** envío y recogida desde el primer día; reservas como están (10 unidades y 30 minutos). Firewall, devoluciones y el nombre del correo, para después de abrir.
- **Comprobado en local** (Supabase local con Docker, base reiniciada como en la CI, `WEB_CHECKOUT=1` y el TPV simulado): pgTAP 927/927 en 23 archivos (25 nuevas en `22_order_release`); tipos generados iguales; `db lint` sin errores; concurrencia correcta 5 veces seguidas, con el caso nuevo de liberar y cobrar a la vez; `pnpm check` correcto (647 unitarias y build); `format:check` y `scan:secrets` correctos; panel con sesión 51/51. La tienda pública, en la CI de la PR.
- **Siguiente:** con los datos de pruebas del banco, una prueba de pago, reintento y devolución en una Preview (PLAN_APERTURA, paso 1).

## Migraciones de la cuenta de cliente y de la revisión de seguridad aplicadas (21/10)

A petición del usuario: `20261016120000_customer_accounts` y `20261017120000_security_review` están aplicadas en `atelier-dev` desde el 21/10, con las versiones del repositorio (DECISIONS §163). Producción ya estaba en `main` con la PR #43, así que desde ese día la ficha del perfume en el panel vuelve a cargar.

- **Cómo:** un bloque todo o nada que comprueba el estado de la base y el md5 de cada archivo antes de ejecutar; lo ejecutó el usuario en el SQL Editor porque el conector caduca con el `drop` (§141).
- **Ensayado en local** sin Docker (Postgres 16 con la emulación de Supabase y los datos de `supabase/data`): segunda ejecución rechazada, procedencias idénticas, base igual a la creada desde el repositorio y pgTAP 813/813.
- **Comprobado en `atelier-dev`:** versiones con el md5 de sus archivos, las 458 procedencias con la misma huella que antes, ningún permiso sin MFA, objetos iguales a la base local y asesor de seguridad sin tipos de aviso nuevos.

## Bandeja de mensajes con clientes (A6.1, PR #42, fusionada el 21/10)

`claude/bandeja-mensajes` (PR #42), con `main` c58d31d fusionado el 21/10. A petición del usuario, siguiente fase del roadmap (H3). Plan en [PLAN_BANDEJA_MENSAJES.md](PLAN_BANDEJA_MENSAJES.md); decisiones §153–157; guía en [ADMIN_OPERATIONS.md](ADMIN_OPERATIONS.md#mensajes).

- **Formulario de contacto** en `/es/contacto`, `/ca/contacte` y `/en/contact` (tema, nombre, email, nº de pedido opcional, asunto y mensaje), **apagado tras `CONTACT_FORM`**: sin él, 404 y sin enlace en el pie. La base aplica 3 consultas por email y hora y 30 en total cada 10 minutos; el pedido solo se enlaza si el email es el suyo.
- **Panel → Web → Mensajes:** vistas por responder, esperando al cliente, asignadas a mí, resueltas, spam y todas, con «Fuera de plazo» a las 24 horas; ficha con el hilo, respuesta con plantillas, nota interna, estado, asignación, pedido enlazado y borrado (spam o supresión). Plantillas por idioma. Indicador en el inicio.
- **Correo:** la respuesta sale por Resend (al momento y con la tarea de correos) con «Responder a» `consulta-<clave>@<subdominio>`; la contestación del cliente vuelve a su conversación por el webhook firmado de Resend Inbound (`/api/correo/entrante`), solo como texto y sin el hilo citado.
- **Base:** migración `20261021120000_customer_messages.sql` (antes `20261016120000`, versión que ocupó la cuenta de cliente; §157) con RLS (el contacto, solo con `customers.view`), funciones del servidor solo para `service_role` y del panel con `messages.reply` y MFA, auditoría sin textos ni emails y copia diaria (con `product_sources`). **Aplicada en `atelier-dev` el 21/10** desde el SQL Editor, detrás de `20261017120000_security_review` (§157): registrada con el md5 de su archivo; 140 objetos (funciones, políticas, columnas, restricciones, índices y disparadores) iguales a la base ensayada; permisos efectivos de `anon`, `authenticated` y `service_role` iguales; datos intactos y asesor de seguridad sin tipos de aviso nuevos.
- **Comprobado tras fusionar `main` (21/10, sin Docker):** pgTAP 902/902 en 22 archivos en el Postgres 16 con la emulación de §146 (`21_customer_messages` lee ahora con MFA y comprueba que sin ella no se ve nada, §159); tipos generados con `@supabase/postgres-meta` 0.100.0 iguales a la base (el mismo generador reproduce exactamente los de `main`); concurrencia correcta 3 veces seguidas con bases nuevas; `pnpm check` correcto (lint, tipos, 643 unitarias y build); `format:check` y `scan:secrets` correctos. E2E y `db lint`, en la CI de la PR.
- **Comprobado en local antes de la fusión** (Supabase local con Docker, base reiniciada como en la CI, `WEB_CHECKOUT=1`, `CONTACT_FORM=1` y el TPV simulado): pgTAP 767/767 en 19 archivos (87 nuevas en `20_customer_messages`, ahora `21_`); tipos generados iguales, `db lint` sin errores y concurrencia correcta 5 veces seguidas (límite por email exacto con 8 envíos a la vez, formulario repetido y doble respuesta); `pnpm check` correcto (613 unitarias, 34 nuevas: paridad SQL/TS, firma Svix con el vector de su documentación, lectura del correo, recorte de citas, correo de respuesta y formulario); `format:check` y `scan:secrets` correctos; tienda pública 254 correctas y 30 omitidas (formulario en es/ca/en, webhook sin configurar y auditoría de diseño y axe del formulario); panel con sesión 39/39: el recorrido completo (formulario → panel → plantilla → respuesta → cola → contestación firmada del cliente → nota → resuelta → borrado), el encargado sin datos del cliente y la auditoría de diseño y axe de la lista, la ficha y las plantillas. La revisión de las capturas encontró y corrigió un asunto largo sin espacios que desbordaba la ficha y la tabla.
- **Para encenderlo:** en Resend, dominio de envío, subdominio de recepción (MX en Vercel) y webhook `email.received`; en Vercel, `INBOUND_EMAIL_DOMAIN` y `RESEND_WEBHOOK_SECRET` (y `RESEND_API_KEY` y `EMAIL_FROM`); revisión de la asesoría; `CONTACT_FORM=1`. Antes, un freno por cliente en la acción del formulario como el del checkout (§160): una regla del Firewall por ruta no basta con las Server Actions, y hoy solo frenan los límites de la base (por email y el total, que un script con emails distintos puede agotar).

## Revisión de seguridad antes de cobrar (PR #43, fusionada el 17/10)

`claude/kind-bardeen-hkgu3e`, sobre `main` 93f45f3. A petición del usuario, mientras llegan los datos del TPV. Informe en [SECURITY_REVIEW_2026-10.md](SECURITY_REVIEW_2026-10.md); decisiones §158–162.

- **Arreglado:** la procedencia de los perfumes (nombraba al proveedor) deja la tabla pública y pasa a `product_sources`, solo para el personal; MFA en todos los permisos del personal, también los de lectura; freno por cliente al crear pedidos, aplicar códigos y volver a pagar, y caducidad de reservas hasta vaciar la cola; el entorno de pruebas del TPV no se acepta en producción; rol del personal solo para cuentas confirmadas; la contraseña del personal comprueba el segundo factor en la acción; HSTS y CSP mínima; Next.js 16.3.8 y `source-map-js` 1.2.2 (`pnpm audit --prod` sin avisos).
- **Base:** migración `20261017120000_security_review.sql`, detrás de `20261016120000_customer_accounts.sql` (PR #37); las dos aplicadas en `atelier-dev` el 21/10 (§163).
- **Pendiente antes de vender:** probar el TPV en una Preview, límite del Firewall para los `POST` con `Next-Action`, decisiones sobre las reservas (unidades por pedido, últimas unidades de la tienda, duración), cancelar a mano un pedido sin pagar y los detalles de las devoluciones; antes de la cuenta de cliente, comprobar «Confirm email» y el inicio de sesión forzado en `/auth/confirm` (lista completa en el informe).

## Páginas de casa (PR #40, fusionada el 17/10)

Primera parte de «Marcas y colecciones» (H4); decisión §148.

- **`/es/casas`, `/ca/cases` y `/en/houses`:** índice con las casas que tienen algún perfume publicado, su número de perfumes y, desde 768 px, hasta tres fotos de muestra.
- **Página de cada casa** (`/es/casas/lattafa`…) con sus perfumes en el orden de la colección; 404 si la casa no existe o no tiene publicados. En la vista previa del personal salen también los borradores.
- **Enlaces:** antetítulo de la ficha, «Ver todo de…» junto a «También de…», «Ver todas las casas» en la portada y «Casas» en el pie.
- **Sitemap:** el índice y una entrada por casa con publicados, en los tres idiomas; sigue vacío mientras la indexación esté apagada.
- **Sin migraciones ni textos inventados:** las casas solo tienen nombre; una descripción por casa, con fuente, sería una columna nueva y su editor en el panel.
- **Fuera:** colecciones editoriales (esperan la revisión de los tonos D3) y búsqueda global. La cabecera y el menú móvil no cambian (la PR #37 también los toca).
- **Comprobado en local** (Supabase local con Docker, base nueva con el perfume centinela, como `e2e.yml`, y `WEB_CHECKOUT=1` con el TPV simulado): `pnpm check` correcto (580 unitarias y build); `format:check` y `scan:secrets` correctos; tienda pública 261 correctas y 29 omitidas, con `houses.spec.ts` (pie, tres idiomas, 404, ficha → casa → índice y casa centinela), la auditoría de diseño y axe del índice en los tres idiomas, del 404 y de la casa del perfume publicado, y sin costes ni centinela en `/es/casas` ni en la casa centinela; panel con sesión 37/37. Con casas ficticias añadidas solo a esa base local (una de nombre largo con cuatro perfumes y fotos), auditoría y axe sin fallos a 390, 768, 1280 y 1440 px. Sin migraciones; nada aplicado en `atelier-dev`.
- **Visto de paso, sin tocar:** con el checkout encendido, a 768 px el logotipo de la cabecera queda pegado al selector de idioma (la cabecera no cambia en esta rama; la auditoría no lo marca).

## Códigos de descuento para las campañas de Sender (PR #41, fusionada el 17/10)

A petición del usuario; decisiones §149–152 y guía en [ADMIN_OPERATIONS.md](ADMIN_OPERATIONS.md#códigos-de-descuento).

- **Panel → Web → Códigos de descuento** (`promotions.manage` con MFA): alta y cambio de códigos de campaña en porcentaje (1–90 %) o en euros, con compra mínima, fechas, usos máximos, un uso por email y «no aplicar a rebajados»; lista con usos, pedidos cobrados y lo descontado; auditoría de cada cambio.
- **Tienda:** campo «Código de descuento» en el resumen de «Finalizar compra» (Intro aplica, no compra). La base calcula el descuento sobre los artículos (nunca el envío); el envío gratis se calcula ya descontado; el banco cobra el total con descuento. Página del pedido, correo de confirmación y ficha del panel con la línea del descuento.
- **Base:** migración `20261015120000_discount_codes.sql` (tabla con RLS, columnas en `orders`, `web_order_create` con `p_discount_code`, `web_order_discount_quote` solo para el servidor y copia diaria). **Aplicada en `atelier-dev` el 16/10** desde el editor SQL (el conector no admite el `drop`, §141) y comprobada: versión registrada con el mismo md5 que el archivo, 79 objetos (funciones con permisos, columnas, restricciones, índices, política, disparador) iguales a una base local hecha desde el repositorio y asesor de seguridad sin avisos nuevos; ningún dato tocado. Coordinación con la PR #37 en §152.
- **Textos legales (borrador):** párrafo de códigos en las condiciones de venta (es/ca/en) y `LEGAL_UPDATED_AT` al 15/10; queda la revisión de la asesoría (Ómnibus y devolución proporcional).
- **Comprobado en local** (Supabase local con Docker, base reiniciada, `WEB_CHECKOUT=1` y TPV simulado): pgTAP 729/729 en 19 archivos (49 nuevas en `19_discount_codes`), tipos generados iguales, `db lint` sin errores y concurrencia correcta (un código de un uso con 10 pedidos a la vez y un uso por email con 6); `pnpm check` correcto (591 unitarias, 12 nuevas, y build); `format:check` y `scan:secrets` correctos; tienda pública 243 correctas y 25 omitidas; panel con sesión 40/40, con `discounts.spec.ts` (código con Intro, pago por el total con descuento, rechazos y alta y cambio en el panel) y la auditoría de diseño y axe de las pantallas nuevas.
- **Fuera:** enlaces que apliquen el código solos, códigos únicos por suscriptor y promociones automáticas.

## En esta rama: preparación SEO y revisión de precios

`codex/production-seo-pricing`, sobre `main` 7b9c5c6. Sitemap multilingüe de contenido publicado con lectura anónima, indexación condicionada a producción y aprobación explícita, JSON-LD Product y metadatos sociales en fichas. Cesta y checkout conservan noindex. El panel añade «Solo redondear» reutilizando las revisiones de PVP, permisos y avisos de margen.

Consulta de solo lectura: 50 formatos publicados, 33 con céntimos. Informe de redondeo y referencias EUR en [PRODUCTION_SEO_PRICING.md](PRODUCTION_SEO_PRICING.md) y su CSV. Las referencias de distribuidores no se presentan como tarifa oficial del fabricante. No se han modificado PVP remotos, activado indexación ni desplegado producción. No cierra F3, F15 ni F17 completas.

Validación: `pnpm check` correcto (579 unitarias y build), formato correcto. La evidencia de navegador y límites de la entrega se registran en el informe enlazado.

## Cuenta de cliente (F14, PR #37, fusionada el 17/10; apagada)

A petición del usuario: que los clientes puedan crear una cuenta (email y contraseña o Google; Apple más adelante) para ver sus pedidos. Plan en [PLAN_CUENTA_CLIENTE.md](PLAN_CUENTA_CLIENTE.md); decisiones §142–146.

- **Apagada** tras `CUSTOMER_ACCOUNTS`: sin el interruptor, `/cuenta…` y `/auth/callback` responden 404 y nada cambia en la tienda. Comprar sin cuenta sigue igual.
- **Encaja con los códigos de descuento (16/10, §152):** la rama incorpora la PR #41 y se fusiona después de ella. La migración pasa a `20261016120000`, `web_order_create` admite el código y la cuenta a la vez y «Mis pedidos» enseña el descuento. Comprobado en local con Docker (base reiniciada, `WEB_CHECKOUT=1`, `CUSTOMER_ACCOUNTS=1` y TPV simulado): pgTAP 783/783 en 20 archivos (4 nuevas en `18`), tipos generados iguales, `db lint` y concurrencia correctos; `pnpm check` correcto (603 unitarias y build); tienda pública 247 correctas y 29 omitidas; con sesión 48/48, con la compra de una cuenta con código y la línea del descuento en su pedido.
- **Base de datos** (`20261016120000_customer_accounts.sql`, aplicada en `atelier-dev` el 21/10, §163): ficha `customer_accounts`, `orders.customer_id` y funciones `customer_*`. Los pedidos de la cuenta son los hechos con la sesión y los de invitado con el mismo email verificado.
- **Tienda (es/ca/en):** entrar, crear la cuenta con confirmación del email, Google, recuperar la contraseña, «Mis pedidos» con la ficha de cada uno, «Mis datos» (teléfono y dirección de envío) y borrar la cuenta. El checkout rellena los datos y deja el pedido en la cuenta; sin sesión, invita a entrar y vuelve. «Cuenta» en la cabecera (en el móvil, en el menú).
- **Seguridad:** pgTAP `18` comprueba que una cuenta de cliente no ve nada del panel ni más que un visitante; el personal no borra su cuenta ni cambia la contraseña sin MFA desde la tienda.
- **Textos legales (borrador):** privacidad y cookies con la cuenta y Google.
- **Comprobado en local sin Docker** (§146): lint, tipos, format, unitarias (585 en 53 archivos), build y prueba de humo con capturas; pgTAP en Postgres 16 con emulación de Supabase: `18` 50/50 y el resto sin regresiones (en la CI, 730/730 en 19 archivos); tipos generados con postgres-meta contra la base emulada. **Pendiente de la CI de la PR:** `db lint`, concurrencia, E2E de la cuenta (`account.spec.ts`) y auditoría de diseño de sus páginas.
- **Para encenderla** (usuario): correo de Auth con Resend, alta pública y plantillas en Supabase, cliente OAuth de Google, captcha, revisión legal y `CUSTOMER_ACCOUNTS=1` (lista en el plan; la migración ya está aplicada).

## Pedidos web (PR #31, fusionada; 10–12/10/2026)

Plan en [PLAN_PEDIDOS_WEB.md](PLAN_PEDIDOS_WEB.md); decisiones §131–140.

- **P01 (10/10):** reglas de dominio y pruebas para decidir la confirmación de una notificación de tarjeta ya verificada (referencia, céntimos y moneda, duplicados y pagos que requieren revisión).
- **P02 (11/10):** migración `20261011230000_web_orders.sql` con pedidos, líneas, contacto (solo con `customers.view`), intentos de pago, notificaciones, cronología y reserva de stock con caducidad. Solo el servidor crea pedidos y registra cobros; el panel cambia el estado con `admin_transition_order`.
- **Comprobado en local** (Supabase local reiniciado): pgTAP 571/571 en 14 archivos (79 nuevas); concurrencia real (última unidad, notificación duplicada, cobro contra caducidad); tipos generados iguales; `db lint` sin errores.
- **P05 (12/10):** Web → Pedidos web en el panel: lista con vistas (por preparar, incidencias, esperando pago…), filtros por entrega y fechas, ficha con artículos, cliente (solo con `customers.view`), pagos, incidencias y cronología, y los pasos preparar → listo para recoger → entregado (o enviado) con confirmación. Indicador en el inicio. Guía en [ADMIN_OPERATIONS.md](ADMIN_OPERATIONS.md#pedidos-web).
- **P03 (12/10, apagado):** cesta y «Finalizar compra» en es/ca/en con recogida en la tienda o envío a la península y Baleares; tarifas en Panel → Configuración → Tarifas de envío; caducidad de reservas cada 5 minutos. Detrás del interruptor `WEB_CHECKOUT`: sin él, la tienda sigue sin vender y las páginas nuevas responden 404.
- **Comprobado en local (P03, base reiniciada):** pgTAP 607/607 en 15 archivos (36 nuevas); tipos generados iguales, `db lint` y concurrencia correctos; 522 unitarias; `e2e.yml` con `WEB_CHECKOUT=1`: tienda pública 238 correctas y 24 omitidas, más las 2 del texto de envíos, que pasan tras ajustar la prueba a las zonas ya decididas; panel con sesión 29/29 (nuevo `checkout.spec.ts`: recogida, envío por zonas, rutas ca/en y tarifas del panel).
- **P04 (12/10):** pago con Redsys por redirección sin librerías (firma con los vectores del manual): ida al banco, notificación firmada que es lo único que marca un pedido como pagado, vuelta a `/es/pedido` (estado sin datos personales, «confirmando el pago» y «Volver a intentar el pago»). Variables `REDSYS_*` solo de servidor; sin ellas el checkout se queda como en P03.
- **P06 (12/10):** correos de los pedidos (cola en la base; confirmación con las condiciones adjuntas, avisos de recogida y de envío) con Resend por su API, sin SDK; esperan en la cola sin `RESEND_API_KEY` y `EMAIL_FROM`. Devoluciones desde la ficha (cancelar y devolver, todo, una parte o un cobro de más) que solo da por hechas la respuesta firmada del banco.
- **P07 (12/10):** E2E con banco simulado (pago aceptado, denegado y reintento, firma falsa, importe alterado, duplicados, otro comercio, última unidad, pago tardío y devoluciones).
- **Comprobado en local (P04–P07, base reiniciada):** pgTAP 680/680 en 18 archivos; tipos generados iguales, `db lint` y concurrencia correctos; 573 unitarias en 52 archivos; `e2e.yml` con `WEB_CHECKOUT=1` y el TPV simulado: tienda pública 241 correctas y 25 omitidas, panel con sesión 36/36 (pagos, devoluciones y correos incluidos); auditoría visual de la página del pedido y de la ficha con devoluciones.
- **Pendiente:** probar un pago y una devolución en el entorno de pruebas de Redsys (necesita los datos de pruebas del banco; desde aquí no se llega a ese entorno) y un correo real al configurar Resend. **Las diez migraciones del 10 al 12/10 (las cinco de la consola y las cinco de pedidos) están aplicadas en `atelier-dev` desde el 12/10**, con las mismas versiones que en el repositorio (DECISIONS §141).
- **Bloqueado a propósito:** el envío a una zona sin tarifa activa en el panel (no hay precio por defecto); la venta entera, hasta encender `WEB_CHECKOUT` con el TPV configurado.
- **Plan Pro de Vercel** contratado por el usuario el 11/10 (§134).

**Tienda visual (es/ca/en) y panel de administración operativos sobre `atelier-dev`, desplegados en Vercel y públicos desde el 10/10 en `latelierdudesert.com`, sin Vercel Authentication y todavía con `noindex` (DECISIONS §118). `main` incluye las fases R y S (PR #9), la entrega de acceso y edición de Codex (PR #10) y el panel con el asistente (PR #11); sus 17 migraciones están aplicadas en `atelier-dev` (comprobado el 02/10). La tienda muestra 50 perfumes publicados con PVP. La Fase 1 está cerrada (PR #12): sus 19 criterios están cumplidos o con una excepción escrita ([informe](phases/FASE_1_REPORT.md)). La Fase 2 (sistema de diseño) está terminada a falta de la revisión visual del usuario ([informe](phases/FASE_2_REPORT.md)): 12 de 13 criterios cumplidos. Siguiente: checkout con pago con tarjeta, que espera los datos del TPV virtual (ver «Pendiente del usuario»).**

## Consola del titular (11/10, rama `claude/serene-dirac-rsrqcx`)

A petición del usuario: el control pasa a ser una consola solo para su cuenta y solo para ordenador, con las métricas de cada perfume, visitas, copias de seguridad y utilidades del sistema. Decisiones §127–130; guía en [ADMIN_OPERATIONS.md](ADMIN_OPERATIONS.md#consola-del-titular-control-del-negocio-y-del-proyecto). Las migraciones `20261010120000` y `20261011090000`–`20261011090300` están aplicadas en `atelier-dev` desde el 12/10, con autorización del usuario (DECISIONS §141).

- **Solo el titular:** `business.control` con MFA y estar en `internal.control_owners` (entra el administrador del sistema activo al aplicar la migración). Cualquier otra cuenta recibe 404.
- **Consola oscura solo para ordenador** (desde 1280 px; por debajo, un aviso en la misma URL), con menú lateral fijo, tablas compactas y cifras monoespaciadas.
- **Resumen** con alertas (roturas, cobertura, tareas y entregas vencidas, copia atrasada, migraciones, variables y calidad), lo que sube y baja y lo más visto.
- **Productos** (tabla ordenable y filtrable de 26 semanas) y **ficha de cada perfume** (12/26/52 semanas o diario): ritmo con los días con existencias, tendencia, patrón de demanda, previsión a 28 días, cobertura, ABC/XYZ, margen, descuento, roturas y cambios de PVP y coste.
- **Atención:** visitas anónimas y agregadas a la ficha, la ficha olfativa y la escena 3D, conversión y «Mucho interés, pocas ventas». Los carritos abandonados llegarán con el checkout.
- **Copias:** copia diaria al bucket privado `system-backups` (30 días), descarga al momento, registro con SHA-256, copias de la plataforma con token opcional y restauración solo en local (`scripts/restore-backup.ts`, simulacro hecho).
- **Estado del sistema, uso y coste del asistente y calidad de datos.**
- **Comprobado en local** (Supabase local reiniciado, en el orden de la CI): pgTAP 492/492 en 13 archivos (163 nuevas); tipos generados iguales; `db lint` sin errores; concurrencia correcta; unitarias 440/440 en 45 archivos (con las de `main` fusionado); `pnpm check` correcto; `format:check` y `scan:secrets` correctos; E2E de la tienda con el coste centinela 231 pasan y 21 omitidas, con el aviso legal de `main` (antes, la prueba del cuerpo no JSON se corrigió, §130); recorridos autenticados 22/22, con la consola completa del titular (productos y ficha, atención, descarga de copia, estado, calidad y asistente), el 404 para otro `system_admin` y la auditoría de diseño de las 15 pantallas de la consola a 1280–1440 px y el aviso por debajo. Revisión visual con capturas a 1440 px: se corrigieron una tabla que invadía otra columna en Estado, la tabla de productos que no cabía y las roturas contadas antes del primer movimiento.

## Control del negocio y del proyecto (10/10, rama `claude/serene-dirac-rsrqcx`)

A petición del usuario: un panel aparte para gestionar el cliente y el negocio. Decisiones §122–126; guía en [ADMIN_OPERATIONS.md](ADMIN_OPERATIONS.md#control-del-negocio-y-del-proyecto). La migración `20261010120000_business_control.sql` está aplicada en `atelier-dev` desde el 12/10 (DECISIONS §141).

- **`/admin/control`**, sección aparte con su propio menú, solo para el administrador del sistema con MFA (permiso nuevo `business.control`; el administrador de la tienda recibe 404). Enlazada como «Control del negocio» en el pie del menú del panel.
  - **Resumen:** ventas sin IVA, margen, costes y beneficio del mes y su evolución en 12 meses; tareas abiertas, vencidas y del cliente; pendiente de cobrar y balance del proyecto; lo urgente y las próximas entregas.
  - **Ventas y beneficio:** cuenta de resultados mes a mes (6, 12 o 24 meses) con compras recibidas y lo más vendido.
  - **Costes:** fijos y puntuales del negocio o del proyecto, mensuales, anuales o puntuales, con lo pagado cada mes.
  - **Tareas** y **Entregas** al cliente, con importe y estado de facturación.
- **El mostrador guarda el precio cobrado** por línea (PVP por defecto, descuento si se escribe otro, nunca por encima del PVP) y muestra el total. Las ventas anteriores se estiman con el PVP vigente.
- **Carga inicial opcional** `supabase/data/20261010_control_inicial.sql`: 15 tareas de «Pendiente del usuario» y 8 entregas (6 fusionadas con su PR, la de esta rama y el checkout), sin importes ni costes.
- **Comprobado en local** (Supabase local reiniciado, en el orden de la CI): pgTAP 329/329 en 10 archivos (36 nuevas); tipos generados iguales; `db lint` sin errores; concurrencia correcta (también el mostrador); unitarias 330/330 (24 nuevas); `pnpm check` correcto; E2E de la tienda 171 pasan y 15 omitidas (una ejecución anterior tuvo un fallo intermitente en el catálogo olfativo, ajeno a este cambio, que pasa al repetirla); recorridos autenticados 19/19, con los del control (venta con descuento en el mostrador, costes, tareas, entregas y 404 para el administrador de la tienda) y la auditoría de diseño y axe de 33 pantallas del panel, las 8 del control incluidas.

## Móvil: cuadrícula, menú y galería (10/10, rama `claude/pensive-goldberg-aqgb5z`)

A petición del usuario. Decisiones §119–121; roadmap de las siguientes entregas en [ROADMAP.md](ROADMAP.md).

- **Cuadrícula de dos columnas** en la colección y el catálogo olfativo, con selector «Cuadrícula / Vista amplia» junto al recuento (solo por debajo de 640 px; por defecto, cuadrícula). A 390 px la colección pasa de 34.262 a 12.280 px de alto y el catálogo olfativo de 36.475 a 14.279. Destacados de la portada y relacionados, también en dos columnas.
- **Menú móvil arreglado:** dentro de la cabecera quedaba encerrado en 88 px por el desenfoque de fondo y no dejaba navegar. Ahora ocupa la pantalla, lleva a Inicio, Colección y Catálogo olfativo y se cierra con Esc.
- **Galería de la ficha:** los indicadores de foto pasan de 40 × 1 px a 44 px de alto.
- **Comprobado en local** (build de producción contra los datos públicos de `atelier-dev`, solo lectura): lint, tipos, formato, escaneo de secretos y unitarias 322/322; E2E nuevas `mobile-navigation` 3/3 (y 1 omitida en escritorio); auditoría de maquetación y axe, FAQ, textos legales, vista previa y arranque: 78 pasan. La auditoría de la ficha agota sus 2 minutos con «Asad» (escena 3D con WebGL por software en el contenedor) y pasa con más tiempo; en CI el perfume centinela no tiene 3D. «Yara Moi» (dos fotos) pasa la auditoría y axe a las 4 anchuras tras el arreglo de la galería. Sin migraciones.

## Textos legales en borrador (09/10, rama `claude/affectionate-mccarthy-ec5p5j`)

A petición del usuario, para revisarlos con el cliente. Decisión §113; guía de revisión en [LEGAL.md](LEGAL.md).

- **Aviso legal, condiciones de venta, privacidad, cookies y envíos y devoluciones** en es, ca y en, con rutas traducidas (`/es/aviso-legal`, `/ca/privacitat`, `/en/shipping-and-returns`…), índice por secciones y enlaces entre ellos. Discretos, como en una tienda en funcionamiento (§114): enlaces pequeños en la barra inferior del pie, sin avisos de borrador ni detalles internos; el aviso de la suscripción enlaza la privacidad.
- **Aviso de entrada** (§115): pop-up que hay que aceptar antes de navegar, con enlaces a los textos; se recuerda un año (cookie técnica `atelier_aviso`) y no tapa las páginas legales.
- **Datos pendientes:** titular, NIF, domicilio social, registro, dominio, envíos, pagos y arbitraje (`src/modules/legal/domain/entity.ts`; correo y teléfono, desde Panel → Configuración). Hasta que el cliente los dé, sus líneas no se publican; en la vista previa del personal («Ver tienda con borradores») se ven como «Pendiente: …» para revisarlas.
- **Comprobado en local:** unitarias 320/320 (14 nuevas: marcadores, ocultación de pendientes, paridad de idiomas, enlaces, rutas y sin detalles internos); lint, formato, tipos y build; E2E del pie, índice y ocultación de pendientes en escritorio y móvil, y auditoría de maquetación y axe sin fallos en 5 páginas legales a 4 anchuras. Sin migraciones.

## Catálogo olfativo, suscripción a promociones y tienda sin etiquetas provisionales (09/10, rama `claude/adoring-mayer-jvv46o`)

A petición del usuario, para acercar la web a producción. Decisiones §108–111. Las dos migraciones y la carga de perfiles (`supabase/data/20261009_perfiles_olfativos.sql`) están aplicadas en `atelier-dev` (comprobado el 10/10: 47 perfiles olfativos y la tabla de suscriptores). En remoto constan como `20261009161818` y `20261009164152`, no con las versiones del repositorio (`20261009150000`, `20261009150100`).

- **Catálogo olfativo sin compra** (`/es/catalogo-olfativo`, `/ca/cataleg-olfactiu`, `/en/scent-catalogue` y ficha por perfume): pirámide de salida, corazón y fondo, familias, rueda de estaciones, día y noche, huella olfativa y perfumes afines; filtros por familia, estación y momento y búsqueda por nota. Sin precio ni compra. Enlazado en la cabecera y el pie.
- **Research de notas:** 47 de los 50 perfumes publicados, cada uno con su fuente (distribuidor oficial en España o web de la marca); estación y momento solo cuando la fuente los indica. Sin perfil: Pharaoh Ramesses II, Game of Spades Blind Bid y Yara Aceite Concentrado (sin fuente). Vocabulario de 123 notas en es, ca y en. Editable en Panel → Catálogo → ficha → «Perfil olfativo».
- **Suscripción «Club L’Atelier»** antes del pie en todas las páginas: email y consentimiento expreso; lista propia en la base (`newsletter_subscribers`, sin acceso público) y envío a Sender si se configura `SENDER_API_TOKEN`. Panel → Suscriptores: lista, CSV, baja, borrado y «Enviar pendientes a Sender».
- **Sin etiquetas provisionales** en la tienda: fuera «Imagen provisional», «Vista 3D provisional» y «Web en desarrollo».
- **Comprobado en local** (Supabase local con los 50 perfumes publicados copiados de `atelier-dev`, sin costes): pgTAP 293/293 en 9 archivos (30 nuevas); tipos generados iguales; unitarias 306/306; E2E de la tienda 135 pasan y 41 omitidas (las de móvil de la auditoría); recorridos autenticados 17/17, con la auditoría de las 25 pantallas del panel; axe sin infracciones en las rutas nuevas; sin desbordamiento a 390 y 1440 px.

## Fase 2: cierre técnico (04/10), a falta de la revisión visual

Plan del sistema de diseño en [phases/FASE_2_PLAN.md](phases/FASE_2_PLAN.md), aprobado (PR #13) con las decisiones D1–D6 recomendadas (DECISIONS §92).

**DS-01 hecha (red de seguridad):**

- auditoría de diseño en E2E sobre 35 pantallas a 4 anchuras, sin incidencias;
- línea base de axe: 2 reglas incumplidas, contraste en 32 pantallas y un indicador de carga sin rol;
- capturas y axe como artefacto de cada ejecución de `e2e.yml`.

**DS-02 hecha (tokens):**

- paleta y tokens semánticos con tonos oscuros;
- pruebas de contraste AA en los cinco tonos;
- guardas de colores y tipografía;
- **axe sin infracciones en las 35 pantallas**, frente a 304 elementos con contraste insuficiente.

**DS-03 hecha (página de referencia):**

- `/admin/diseno`, para todo el personal con sesión, enlazada desde el pie del menú del panel;
- todos los tokens con el valor que aplica el navegador y el contraste calculado en los cinco tonos (todas las combinaciones cumplen);
- una prueba exige que la página y `globals.css` tengan los mismos tokens.

**DS-04 hecha (tipografía):**

- componentes `Heading`, `Text` y `Eyebrow` en `src/components/ui`, la primera pieza de la biblioteca común;
- escala cerrada: sin tamaños ni espaciados arbitrarios y ningún texto por debajo de 11 px, comprobado por prueba unitaria y por la auditoría E2E.

**DS-05 hecha (iconos y marca):**

- `Icon` con el juego propio de 12 iconos de trazo fino, y la estrella como viñeta, separador y cargador;
- reglas del logotipo (tamaño mínimo, margen y fondos) en `/admin/diseno`, con el mínimo garantizado por el componente.

**DS-06 hecha (acciones):**

- `Button`, `TextLink` y `SubmitButton` con todos sus estados, comprobados con teclado;
- los botones de envío del panel ya usan el del sistema.

**DS-07 hecha (formularios):**

- `Field`, `Fieldset`, `Input`, `Textarea`, `Select`, `Checkbox`, `Radio` y `SearchField` con foco, error, deshabilitado y solo lectura, comprobados con teclado y axe;
- el buscador del panel ya usa el del sistema.

**DS-08 hecha (superposiciones y avisos):**

- `Dialog`, `Sheet`, `useConfirm` y `Toast` con foco atrapado, Esc y foco devuelto, comprobados con teclado;
- el menú móvil, los paneles de inventario y los avisos del panel ya usan los del sistema.

**DS-09 hecha (datos y comercio):**

- `Badge`, `Tag`, `Price`, `Card`, `Table`, `EmptyState` y `Skeleton`, con `Price` probado en es, ca y en con y sin rebaja;
- los estados de publicación del panel ya usan `Badge`.

**DS-10 hecha (tienda):**

- toda la tienda usa la biblioteca y los colores semánticos, sin clases sueltas;
- auditoría de maquetación y axe sin fallos en las rutas públicas de los tres idiomas.

**DS-11 hecha (panel):**

- todo el panel usa la biblioteca (`Input`, `Select`, `Checkbox`, `Field`, `SubmitButton`, `buttonClass`, `Card`, `Table`, `Eyebrow`, `Skeleton`) y los colores semánticos;
- sin `.btn`, `.panel-btn`, `.input`, `.panel-card`, `.field` ni `.eyebrow`, y sin colores de paleta: lo vigila una prueba unitaria;
- controles del panel de 44 px, comprobado por la auditoría con sesión, y axe sin infracciones en las 24 pantallas del panel y en la tienda, ahora como prueba que falla.

**DS-12 hecha (cierre):** guía [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md), informe [phases/FASE_2_REPORT.md](phases/FASE_2_REPORT.md) y decisiones §106–107. **Falta tu revisión visual en la Preview** (criterio 13): `/admin/diseno`, los tonos de colección (D3) y las capturas del artefacto `auditoria-visual`. Se aprueba por escrito en la PR de cierre.

- **Objetivos:**
  - tokens en dos capas;
  - contraste AA garantizado por una prueba;
  - una biblioteca de primitivas para la tienda y el panel;
  - página de referencia `/admin/diseno`;
  - accesibilidad comprobada con axe y teclado;
  - migración sin regresiones;
  - revisión visual del usuario.
- **Criterios:** 13 criterios de cierre.
- **Decisiones D1–D6:** cada una lleva recomendación; si no se dice nada, se sigue la recomendación.
- **Tareas:** DS-00 a DS-12, cada una una PR.
- **Problemas ya medidos:**
  - texto en niebla sobre marfil, 2,3:1;
  - dorado sobre marfil, 3,1:1;
  - bordes de campos, 1,3:1;
  - dos sistemas de botones;
  - tamaños y espaciados de letra arbitrarios.

## Cierre de la Fase 1 (02/10, PR #12, fusionada)

A petición del usuario. Criterio por criterio, con evidencia, en [phases/FASE_1_REPORT.md](phases/FASE_1_REPORT.md); excepciones en DECISIONS §83–90.

- **CI en tres workflows**, en verde en la PR: `ci.yml` (secretos, formato, lint, tipos, unitarias y build), `db.yml` (`db reset`, pgTAP, tipos, `db lint` y concurrencia) y `e2e.yml` (Supabase local con un coste centinela, tienda a 390×844 y 1440×900 y recorridos autenticados).
- **Garantías nuevas probadas:**
  - pgTAP `07`: RLS en todas las tablas públicas, `anon` sin funciones `admin_*` ni escritura, PVP sin permiso, publicación y UPDATE/DELETE en las tablas de solo inserción;
  - un coste centinela (987654) que no aparece en ninguna respuesta pública;
  - una sesión sin ficha de personal recibe 404.
- **Documentación de la fase:** `CLAUDE.md`, [ARCHITECTURE](ARCHITECTURE.md), [DATABASE](DATABASE.md), [SECURITY](SECURITY.md), [I18N](I18N.md), [PRICING](PRICING.md), [PRODUCT_RESEARCH](PRODUCT_RESEARCH.md) (borrador) y [ROADMAP](ROADMAP.md). Registro de ADR en DECISIONS, con ADR-010 (tres idiomas con prefijo) sustituyendo a ADR-008.
- **Excepciones escritas:**
  - `db reset` no se ejecuta en `atelier-dev` (datos reales); se comprueba la paridad de migraciones, 17/17;
  - partes del esquema del plan se difieren a su fase (taxonomía, research, `media_assets`, `tax_rates`, `locales`);
  - el owner se creó por preasignación y no con `bootstrap-owner`;
  - el criterio 18 queda superado por decisión del usuario.
- **Siguiente fase:** Fase 2 (Design System), en preparación, con la preparación de la Fase 3 (importar el CSV del catálogo).

## Panel más cómodo y asistente de inventario (01–02/10, PR #11, fusionada)

A petición del usuario, antes de cerrar la Fase 1. Decisiones §74–82; guía en [ADMIN_OPERATIONS.md](ADMIN_OPERATIONS.md).

- **Solapes corregidos.** Con poca altura de ventana el menú lateral saltaba a una segunda columna y se pintaba sobre el contenido; ahora tiene desplazamiento propio y secciones agrupadas. En tablet vertical y móvil, menú en panel deslizante.
- **Más cómodo e interactivo.** Movimiento, recuento y aviso de stock en un panel lateral (antes se abrían dentro de la fila y quedaban cortados), avisos con el resultado, búsqueda al escribir en catálogo e inventario, tablas en fichas en el móvil, barra de secciones en la ficha de perfume y botones de 44 px.
- **Informe diario.** Actividad del día, agotados y stock bajo según el vigilante, pedidos abiertos y vencidos y tareas del catálogo, con enlace a su pantalla y filtradas por rol. En unidades, sin costes ni proveedores. Se ve en directo en Panel → Asistente y en el inicio; cada mañana una tarea programada guarda el del día anterior con un resumen redactado por Claude.
- **Asistente (primera versión).** Chat en el panel que responde con datos reales (stock, movimientos, reposición, ventas en unidades y pendientes del catálogo) con herramientas de solo lectura y los permisos de quien pregunta. No cambia stock, precios ni pedidos.
- **Migración aplicada** en `atelier-dev` el 02/10 (`20261002044249_assistant_daily_reports`, con autorización del usuario; asesor de seguridad sin avisos nuevos). **Falta configurar** en Vercel (solo servidor) `ANTHROPIC_API_KEY`, `CRON_SECRET` y `SUPABASE_SECRET_KEY`. Sin la clave de Claude, el informe funciona sin resumen y el chat aparece como «no activado».

## Entrega complementaria de administración (01/10, PR #10)

Edición de portada y configuración, invitación y recuperación, MFA en escrituras SQL, revisiones de precios, control de versiones e idempotencia de stock. Dirección confirmada: Carrer de Pompeu Fabra 1. Evidencia en [DELIVERY_REPORT.md](DELIVERY_REPORT.md); guía en [ADMIN_OPERATIONS.md](ADMIN_OPERATIONS.md). Fusionada en `main` y con sus migraciones en `atelier-dev`. Activación de MFA por los titulares y correo real siguen pendientes.

## Qué funciona

### Tienda

- Home con hero animado (cielo, estrella del emblema con parallax, titular por palabras), destacados, sección «La experiencia», casas en bucle y la tienda de Castelldefels.
- Colección con búsqueda sin tildes, filtros por casa y público, orden (destacados, precio, nombre) y rejilla animada.
- Ficha de perfume con la **escena 3D de unboxing** del piloto para Asad, Yara, Khamrah y Club de Nuit Intense Man LE (caja que se abre, frasco que sube y gira, giro libre al final); galería de imágenes para el resto; formato, PVP con IVA, disponibilidad (disponible / últimas unidades / agotado, nunca unidades) y compra online marcada como próxima.
- Con `prefers-reduced-motion` las animaciones se sustituyen por el estado final; sin WebGL se muestra la imagen.
- **Vista previa con borradores** para el personal: desde el panel («Ver tienda con borradores» en Catálogo, en la ficha de cada perfume o en el menú lateral) se ve la tienda completa con los borradores y un aviso fijo con «Salir». El público y la caché no cambian.
- Textos en es/ca/en con prueba de claves completas. Sin desbordamiento horizontal a 360, 390, 768 y 1024 px.
- Identidad **definitiva** desde el 30/09: nombre **L’Atelier du Désert** y logotipo del usuario, vectorizado del original (`docs/brand/logo-original.png` → `public/brand/logo.svg`). Emblema y nombre en una línea en la cabecera y el panel; composición completa con «Haute Parfumerie Orientale» en el pie y el acceso; icono de pestaña y de iOS con el emblema. La estrella decorativa es la del emblema.

### Panel (`/admin`, solo personal con verificación en dos pasos)

- Inicio con indicadores (publicados, borradores, sin PVP completo, stock bajo; con permiso de costes, formatos sin coste y valor del stock a coste) y últimos movimientos.
- Catálogo: listado con filtros, alta (marca nueva o existente), edición, formatos, **PVP con revisión Ómnibus** y confirmación de cambios grandes, **coste neto interno y margen** por formato (solo con permiso de costes y MFA; margen en vivo al escribir el PVP y aviso si queda por debajo del coste), imágenes con procedencia (bucket `product-media`, hasta 4 MB), textos es/ca/en, publicar / retirar / archivar / borrar borradores y **vista previa** de la ficha (también de borradores, con la escena 3D).
- **Etiquetas de precio** para la tienda: hoja A4 de 3 × 7 (63,5 × 38,1 mm), una por formato activo con PVP, filtrables por marca o perfume; en rebaja muestran el precio anterior validado con Ómnibus. Se imprimen desde el navegador, con o sin líneas de corte.
- **Importar catálogo** (CSV pegado o subido, también el de Excel en Windows-1252): revisión fila a fila antes de aplicar (marcas, perfumes y formatos nuevos o existentes, PVP a fijar, **costes a registrar**, conflictos y errores con su línea). Todo lo nuevo se crea en borrador con su procedencia; de lo existente solo se completan campos vacíos y un PVP distinto nunca se sobrescribe. La columna «coste» (neto o con IVA del 21 %, que se pasa a neto) se registra en el historial interno de costes solo con permiso de costes.
- **Cambiar precios** en bloque (por marca o todo el catálogo, borradores y publicados o solo publicados): porcentaje o importe fijo con redondeo a ,95, a euro entero o exacto; revisión por formato con las mismas reglas que un cambio individual (cambio grande, por debajo del coste), confirmación por fila y solo se aplica si el PVP no ha cambiado entretanto. Los formatos en rebaja se cambian desde su ficha.
- Inventario de la tienda de Castelldefels: recepción, venta en tienda, devoluciones, ajustes con motivo, mermas, probadores, traslados, recuento y punto de pedido según el permiso de cada rol; historial de movimientos de solo lectura con filtros (perfume, tipo, fechas) y **exportación CSV** para Excel.
- **Stock en la ficha de cada perfume**: niveles por formato, las mismas acciones de inventario y sus últimos movimientos, con enlace al historial filtrado.
- Equipo: listar personal y dar o retirar acceso por email a cuentas ya creadas en Supabase Auth.
- Pantallas de acceso, alta y verificación de MFA y contraseña con el nuevo diseño.

### Fase R: tienda física y reposición (PR #9, fusionada)

Plan en [PLAN_TIENDA_REPOSICION.md](PLAN_TIENDA_REPOSICION.md). Validado con Supabase local; su migración ya está en `atelier-dev`.

- **Mostrador** (tablet): buscar por nombre, marca, SKU o EAN (un lector de códigos teclea el código y Enter), varias líneas con −/+, venta o devolución todo o nada con el nº de ticket del TPV. No emite tickets ni guarda importes (DECISIONS §59). Una línea sin stock bloquea el botón; un doble toque registra una sola venta. Últimas operaciones de la tienda debajo.
- **Reposición**: el vigilante revisa el stock al abrir la página (agotados, por debajo del punto de pedido, cobertura que no llega a la próxima entrega, inmovilizado y niveles que no cuadran con sus movimientos), explica cada hallazgo con sus datos y propone cantidades solo cuando hay datos. Quien gestiona compras crea borradores de pedido por proveedor desde las propuestas. Parámetros visibles y editables por el administrador del sistema.
- **Compras**: pedidos a proveedor (borrador → pedido → recibido en parte → recibido, o cancelado / cerrado con faltas), líneas con coste neto (solo con permiso de costes), recepción parcial con albarán que suma stock y, opcionalmente, actualiza el coste vigente, historial de recepciones e impresión del pedido. Revisión optimista: un cambio sobre una versión antigua no se aplica.
- **Proveedores**: ficha (contacto, plazo habitual), condiciones por formato (referencia, múltiplo de compra, plazo, preferente) y asignación de todos los formatos de una marca de una vez.

### Fase S: informes y control (PR #9, fusionada)

Plan en [PLAN_INFORMES.md](PLAN_INFORMES.md). Validado con Supabase local; su migración (solo funciones de lectura) ya está en `atelier-dev`.

- **Existencias y cierre mensual**: iniciales, entradas, ventas, mermas, ajustes y finales de cada mes, por marca y con valor a coste (con permiso de costes). CSV para la gestoría con una fila por formato y el total.
- **Rotación e inmovilizado**: más vendidos (rotación y días de cobertura) y lo que no se ha vendido en 30, 90, 180 o 365 días, con su valor a coste.
- **Márgenes**: margen teórico por marca, formatos por debajo del mínimo y formatos con PVP sin coste.
- **Compras por proveedor**: pedidos, unidades y valor recibidos, y plazo real frente al declarado.
- **Auditoría** (administrador del sistema): quién hizo qué y cuándo, con filtros.

### Base de datos (`atelier-dev`, Frankfurt)

Diecisiete migraciones en `supabase/migrations/` (detalle en supabase/README.md): personal y permisos (PR #5), catálogo, inventario, gestión del personal, borrado de niveles con su formato, roles preasignados, costes y registro de costes por lotes; las de la entrega de Codex y las fases R y S, y la del asistente. Las 17 están aplicadas en `atelier-dev` (la del asistente, el 02/10, como `20261002044249`). Desde el 12/10 son 29, todas aplicadas: las dos de la web pública (en remoto como `20261009161818` y `20261009164152`), las cinco de la consola y las cinco de pedidos, estas diez con la versión del repositorio (DECISIONS §141). RLS en todas las tablas públicas; costes fuera de la API (`internal`), solo accesibles con permiso de costes y MFA; historial de PVP, de costes, movimientos y auditoría de solo inserción.

Datos cargados: los 4 perfumes del piloto como **borradores sin PVP** (`supabase/data/20260929_pilot_products.sql`), con marca, concentración y formato solo cuando constan en la caja o la ficha oficial (Khamrah sin formato), e imágenes oficiales de marca marcadas como provisionales. Ubicación: Tienda de Castelldefels. Cuentas del personal creadas por el usuario el 30/09 y con su rol aplicado automáticamente (administrador del sistema y administrador de la tienda). El administrador del sistema tiene la verificación en dos pasos activa desde el 01/10; el de la tienda aún no (lectura del 02/10).

Catálogo real: el PDF «CATALOGO 2026» (56 páginas, 429 etiquetas) está convertido en un CSV fuera del repositorio (contiene costes del proveedor): 424 perfumes de 25 marcas con su coste (versión 2, contrastada con las webs oficiales de las marcas). Por decisión del usuario, los precios del PDF son **coste interno** y las marcas que el catálogo no indica (pp. 2–26) se deducen de la foto y se marcan «por revisar» en la procedencia; 6 quedan como «Marca por identificar» (DECISIONS §54).

Perfumes del catálogo cargados el 30/09 (`supabase/data/20260930_catalogo_2026.sql`): 23 marcas nuevas y 420 perfumes nuevos, todos en **borrador**, sin formato, PVP ni coste, con la página del catálogo y el origen de la marca en `source_ref`. Con los 4 del piloto suman 25 marcas y 424 perfumes. Los formatos y los costes se añaden al importar el CSV desde el panel.

Fotos del catálogo: **subidas** al bucket `product-media` (647 imágenes WebP, 33,7 MB) y enlazadas en `product_media`. Los 420 perfumes nuevos tienen foto principal:

Publicados el 30/09, a petición del usuario:

- **Piloto** (`supabase/data/20260930_piloto_publicado.sql`): Asad, Yara, Khamrah (formato de 100 ml confirmado por el usuario) y Club de Nuit Intense Man LE, con su escena 3D. PVP de Yara: 29,99 €, de la tienda del distribuidor oficial en España (orientfragance.com). Los otros tres no se venden allí; por decisión del usuario, su PVP es el de la web oficial de la marca en EE. UU. pasado a euros con el cambio del BCE del 30/09: Asad 39,62 €, Khamrah 44,02 € y Club de Nuit Intense Man LE 66,05 €.
- **Compra a Orient Fragance** (`supabase/data/20260930_compra_orient_fragance.sql`). Parte de la lista de compra del 30/09: 50 líneas, 20 uds cada una.
  - 12 perfumes ya estaban en el catálogo y 34 son nuevos, de 5 marcas nuevas: Assaf, Laverne, Bharara, Jo Milano y Reef.
  - Cada perfume tiene un único formato con el PVP de orientfragance.com.
  - Los Yara de 20 ml son «aceite concentrado» y van como perfumes aparte, igual que en la tienda oficial.
  - La línea «Odyssey Revolution» es la Ultra Edition que ya estaba en el catálogo, según la foto de la tienda oficial.
  - Stock: recepción de 20 uds por formato en la Tienda de Castelldefels (46 recepciones, 920 uds), registrada como carga sin actor con la referencia `compra-orient-fragance-2026-09-30`.
  - Publicados: los 46. La tienda oficial no vende tres de ellos: Yara Aceite Concentrado (Yara Rosa 20 ml), Pharaoh Ramesses II (solo vende el I) y Game of Spades Blind Bid. Su PVP es de 49,50 €, fijado por el usuario.
  - Los 4 lotes de la lista (Esencial, Premium, Otoño Invierno y Mixt & Gourmand) no se cargaron: falta saber qué contienen.
  - Fotos: 47 fotos oficiales de marca para 28 de estos perfumes, comprobadas contra la foto de la tienda oficial, subidas al bucket y enlazadas como provisionales (701 imágenes en total, ninguna sin archivo ni archivo sin fila). La subida se hizo con la cuenta temporal de pruebas, por autorización expresa del usuario, y la cuenta se retiró después: sin rol, bloqueada, sin sesiones ni MFA y con contraseña aleatoria. Seis perfumes publicados no tienen foto oficial que coincida y muestran la imagen de reserva: Voux Turquoise, Yara Moi y Yara Tous aceite, Miss Sakura, Game of Spades Queen y Reef 33 White.

- 288 con fotos oficiales de la marca (515 imágenes), comprobadas una a una contra la foto del PDF;
- 132 con un recorte del propio catálogo, sin texto ni precios, para marcas sin web oficial accesible.

Todas son provisionales (`provisional = true`) y guardan su procedencia: `origin` y la página de origen en `source`. La subida se hizo con la cuenta temporal de prueba, por autorización expresa del usuario, que después se volvió a retirar (DECISIONS §55). Verificado: 654 filas en `product_media` (7 del piloto), ningún perfume sin foto principal ni con dos, ninguna fila sin archivo ni archivo sin fila, URL públicas con respuesta 200 y servidas por el optimizador de imágenes de Next.

### Despliegue

Vercel `atelier-web` (antes `altier-web` y, al principio, `adhara-web`; equipo L’Atelier, `latelierdudesert`, plan Pro desde el 11/10; único proyecto activo, `soapbrxnd` pausado, DECISIONS §112), funciones en París (cdg1), sin Vercel Authentication desde el 10/10: Production y Preview son públicas y el panel depende solo de su login con MFA (DECISIONS §118). Dominio **latelierdudesert.com** (comprado en Vercel el 10/10, DNS en Vercel, renovación automática, caduca el 10/10/2027) asignado a Production; `www` redirige al dominio sin `www` (DECISIONS §117). Variables públicas de Supabase (`atelier-dev`) configuradas para Preview, Production y Development. Production está en `06aacb1` (PR #11, READY); la PR #12 tiene su Preview en READY.

## Validación ejecutada (29/09–02/10/2026)

| Comprobación                                          | Resultado                                                                                                                                                                                                                                                                                                                                                              |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lint, typecheck, formato                              | Correctos                                                                                                                                                                                                                                                                                                                                                              |
| Vitest                                                | 147 tests correctos (20 archivos): paridad SQL/TS, aislamiento de costes, vista previa, importación (con costes), cambio masivo de PVP, `buildAlternates`, escaneo de secretos, CSV, filtros de movimientos y paginación                                                                                                                                               |
| Escaneo de secretos                                   | `pnpm scan:secrets`: sin secretos en los archivos versionados (también en CI)                                                                                                                                                                                                                                                                                          |
| Build de producción (Webpack)                         | Correcto                                                                                                                                                                                                                                                                                                                                                               |
| Playwright (repo)                                     | 74/74 escritorio y móvil con el Chromium del contenedor, incluidos `cost-leak.spec.ts`, `preview.spec.ts`, cabeceras de seguridad y canonical/hreflang                                                                                                                                                                                                                 |
| pgTAP en `atelier-dev`                                | `02_catalog_inventory` 33/33 y `03_costs` 33/33 (con el registro de costes por lotes), en transacción revertida (`tap_remote.py`)                                                                                                                                                                                                                                      |
| CI GitHub Actions (Quality)                           | Verde en todos los commits del PR #6                                                                                                                                                                                                                                                                                                                                   |
| Previews de Vercel                                    | READY en todos los commits del PR #6                                                                                                                                                                                                                                                                                                                                   |
| Recorrido completo del panel con navegador (ver nota) | Acceso, alta de MFA, catálogo, PVP, Ómnibus, publicar, tienda, imágenes, inventario, equipo                                                                                                                                                                                                                                                                            |
| Revisión visual con datos del piloto                  | Home, colección y fichas con escena 3D en escritorio y móvil                                                                                                                                                                                                                                                                                                           |
| Revisión visual de coste y margen                     | Página local temporal con datos ficticios (sin escribir en la base), 1280 y 390 px                                                                                                                                                                                                                                                                                     |
| Etiquetas de precio                                   | Página local temporal con datos ficticios: pantalla, móvil y PDF A4 (21 por hoja, 3 × 7)                                                                                                                                                                                                                                                                               |
| Vista previa de la tienda                             | Con sesión real de personal (cuenta temporal): el público no ve borradores y la vista previa sí (7), con la escena 3D; «Salir» vuelve al estado público y la caché pública no se contamina. Cookie falsa: sin efecto                                                                                                                                                   |
| Importador                                            | Con la cuenta temporal (rol de tienda, MFA): CSV ficticio con alias de columnas, errores y fila repetida; 1 marca, 2 perfumes, 3 formatos y 2 PVP en borrador; segunda pasada sin cambios y con el conflicto de PVP sin aplicar; móvil sin desbordamiento. Datos de prueba borrados                                                                                    |
| Páginas del panel con sesión real (solo lectura)      | Inicio, catálogo, inventario, etiquetas, importar, ficha con «Stock en tienda», historial filtrado por perfume, tipo y fechas, y exportación CSV (BOM, «;»): todas 200 y sin errores                                                                                                                                                                                   |
| CSV del catálogo real                                 | Leído y planificado con el código del importador: 0 errores. Contra el catálogo cargado (mismas marcas, slugs y nombres que en `atelier-dev`, comprobado por checksum): 0 marcas y 0 perfumes nuevos y 424 costes; tras la publicación del 30/09, 16 perfumes ya tienen su único formato, así que quedan 408 formatos nuevos (comprobado en la base)                   |
| Cambio masivo de PVP                                  | Con la cuenta temporal y datos ficticios («Marca QA Precios»): −30 % exacto; 2 de 4 formatos aplicables (excluidos el de rebaja y el sin PVP); botón bloqueado hasta confirmar; solo se aplicó la fila confirmada y quedó en el historial. La prueba encontró y corrigió un bucle de renders. Datos borrados                                                           |
| Fase R: pgTAP en Supabase local                       | `04_purchasing_counter` 54/54 y las tres anteriores: 142/142 (CLI 2.119.0, Postgres 17)                                                                                                                                                                                                                                                                                |
| Fase R: concurrencia                                  | 24 sesiones paralelas: una sola venta de la última unidad, una sola venta por clave de petición, nunca más recibido que lo pedido, nivel igual a la suma de movimientos (`supabase/tests/concurrency/`)                                                                                                                                                                |
| Fase R: recorrido real del panel                      | Supabase local con los datos de `supabase/data/` y cuentas ficticias con MFA: proveedor, asignación por marca, venta y devolución en mostrador, propuesta → borrador → pedido → recepción parcial y total, parámetros; encargado sin Compras ni Mostrador ni nombres de proveedor; 1024, 768 y 390 px sin desbordamiento                                               |
| Fase S: pgTAP en Supabase local                       | `05_reports` 22/22; las cinco pruebas, 164/164                                                                                                                                                                                                                                                                                                                         |
| Fase S: recorrido real de informes                    | Con los datos de la fase R: existencias de hoy = suma de niveles, CSV con BOM, fila TOTAL y euros con coma, rotación, márgenes, plazo real del proveedor, auditoría filtrada; store_admin sin auditoría, encargado sin informes; 1024, 768 y 390 px                                                                                                                    |
| Panel y asistente: comprobaciones                     | `pnpm check` (lint, tipos, 212 unitarias con 13 nuevas, build), formato y escaneo de secretos                                                                                                                                                                                                                                                                          |
| Panel y asistente: E2E                                | 108/108 en escritorio y móvil (6 nuevas: asistente y consulta sin sesión, tarea programada sin secreto)                                                                                                                                                                                                                                                                |
| Panel y asistente: pgTAP y tipos                      | Supabase local desde una base vacía (17 migraciones): `06_assistant` 24/24 y las siete pruebas 235/235; tipos generados sin diferencias; concurrencia correcta                                                                                                                                                                                                         |
| Panel y asistente: recorridos autenticados            | 8/8 (3 nuevos): barra lateral dentro de su columna a 1280×640, menú móvil que navega y se cierra, movimiento en panel lateral con aviso y Esc, informe según el rol (el encargado no ve tareas del catálogo ni puede guardar) y chat «no activado» sin clave                                                                                                           |
| Panel y asistente: auditoría visual                   | Las 23 pantallas del panel a 390, 768 y 1280 px con los datos de `supabase/data` en local: sin solapes de cajas, texto desbordado ni scroll horizontal (quedan falsos positivos revisados: texto que salta de línea, etiqueta «Principal» sobre la foto y URL truncada)                                                                                                |
| Asistente con API simulada                            | Imitación local de la API de mensajes, sin coste: la tarea programada da 401 sin secreto o con uno erróneo y 200 con el correcto, y guarda el informe y el resumen; el chat del encargado usa `buscar_stock` con su sesión y recibe la respuesta en streaming; el uso queda registrado. Petición con `claude-opus-5-5`, `effort: medium`, respaldo en servidor y caché |
| Cierre de la Fase 1: CI                               | `ci.yml`, `db.yml` y `e2e.yml` en verde en la PR #12 (`a15fdda`)                                                                                                                                                                                                                                                                                                       |
| Cierre de la Fase 1: pgTAP                            | 263/263 en 8 archivos desde una base vacía (`07_phase1_guarantees` 28/28); tipos sin diferencias; `db lint` sin errores salvo 3 falsos positivos conocidos; concurrencia correcta                                                                                                                                                                                      |
| Cierre de la Fase 1: E2E                              | Tienda pública contra Supabase local con el coste centinela: 134/134 (26 nuevas); recorridos autenticados 9/9 (sesión sin ficha → 404, nuevo)                                                                                                                                                                                                                          |
| Cierre de la Fase 1: `atelier-dev` (solo lectura)     | 17/17 migraciones iguales al repositorio; `internal` y `private` responden `PGRST106` con la clave publicable; `anon` no ejecuta `admin_variant_costs` (42501) ni ve borradores; administrador del sistema con TOTP verificado                                                                                                                                         |

Nota sobre el recorrido del panel: se hizo con una **cuenta temporal** (`prueba-e2e@adhara.invalid`, rol system_admin) y un perfume de prueba que se publicó, se vio en la tienda en es y ca, se retiró y se borró. La cuenta no se puede borrar de Auth porque la auditoría es de solo inserción (DECISIONS §39): quedó **sin rol, bloqueada y sin sesiones**. Quedan como rastro 8 entradas de auditoría y 2 filas del historial de PVP del formato de prueba borrado; no hubo movimientos de stock. La prueba encontró y corrigió un fallo real (un recuento que cuadra impedía borrar un borrador).

El 30/09 la misma cuenta se reactivó temporalmente (rol de tienda) para validar el importador y la vista previa con sesión real, con datos ficticios («Marca QA Importación») que después se borraron; la cuenta volvió a quedar sin rol, bloqueada, sin sesiones ni MFA y con contraseña aleatoria. Se reactivó una vez más, solo para leer, y comprobar las páginas del panel con sesión real (sin movimientos ni cambios). Después se usó para probar el cambio masivo de PVP con datos ficticios, también borrados. Por último, con autorización expresa del usuario, se reactivó (rol de tienda, con `media.edit`) solo para subir las 647 fotos del catálogo; al terminar volvió a quedar sin rol, bloqueada, sin sesiones ni MFA y con contraseña aleatoria. Esa cuenta figura como propietaria de los archivos en Storage, lo que no da acceso a nada: la lectura es pública y la escritura exige `media.edit`. Rastro total de las pruebas: 25 entradas de auditoría (sobre todo altas de MFA) y 10 filas del historial de PVP de formatos ya borrados (tablas de solo inserción); ningún movimiento de stock.

La revisión visual con perfumes se hizo en local con un Supabase simulado que devolvía los 4 perfumes del piloto como publicados y **sin precio**; no se modificó la base de datos.

## Pendiente del usuario

- **Control del negocio y consola (10–11/10):** sus migraciones ya están aplicadas (12/10) y tu cuenta es la única de la lista de titulares; si se quiere, cargar `20261010_control_inicial.sql`; configurar en Vercel, solo servidor, `CRON_SECRET` y `SUPABASE_SECRET_KEY` (si no lo están ya) para la copia diaria y, opcional, `SUPABASE_BACKUPS_TOKEN` (token personal de Supabase limitado a «Backups: Read»), sin pegar nada en el chat; descargar de vez en cuando una copia y guardarla fuera; que la asesoría confirme si la política de privacidad debe mencionar la medición anónima de visitas (DECISIONS §129); después, dar de alta los costes reales y completar importes y facturación de las entregas en `/admin/control`.

0. **Catálogo olfativo y suscripción (09/10):** crear en Sender un token de API (y un grupo «Web») y ponerlos en Vercel, solo servidor, como `SENDER_API_TOKEN` y `SENDER_GROUP_ID`; activar en Sender la doble confirmación o un correo de bienvenida; y que la asesoría revise el texto de privacidad de la suscripción junto con los textos legales (punto 8).

1. Configurar la verificación en dos pasos del administrador de la tienda (la pide el primer acceso; la del administrador del sistema ya está activa) y proteger `main` en GitHub: PR obligatoria y `CI`, `Database` y `E2E` en verde.
2. Importar el CSV del catálogo desde Panel → Catálogo → Importar, indicando si los precios del PDF llevan IVA. Los perfumes ya existen y 16 ya tienen su único formato, así que la revisión debe mostrar 0 perfumes nuevos, 408 formatos y 424 costes. Revisar después las marcas «por revisar», los 6 perfumes sin marca y las fotos (Panel → Catálogo, o la vista previa de la tienda).
3. ~~Abrir la web a Agustín~~: hecho el 10/10, la web es pública (DECISIONS §118). Queda decidir cuándo quitar el `noindex` para que la indexen los buscadores.
4. Ayudante: configurar en Vercel, solo servidor y para Production y Preview, `CRON_SECRET` (valor aleatorio largo) y `SUPABASE_SECRET_KEY`. Ya no hace falta `ANTHROPIC_API_KEY` (DECISIONS §201): quitarla de Vercel. No pegar ninguna clave en el chat. Falta aplicar la migración `20261205120000_assistant_commands` (historial y deshacer).
5. Dar de alta los proveedores reales (Compras → Proveedores) para que Reposición proponga cantidades.
6. **Pago con tarjeta (Visa) en la web.** TPV virtual concedido por el banco el 23/10, con tarjeta y Bizum; datos del entorno de pruebas recibidos el mismo día (§167). Los pasos para probarlo, pedir el pase a producción y abrir están en [PLAN_APERTURA.md](PLAN_APERTURA.md). El datáfono de la tienda no sirve para cobrar online: hace falta un **TPV virtual** de comercio electrónico del banco (en España casi todos usan Redsys). Pedir al banco y guardar, sin pegarlo en el chat:
   - número de comercio (FUC, 9 dígitos) y número de terminal;
   - clave de firma SHA-256 de pruebas y la real (se ponen como variables de servidor en Vercel);
   - integración **por redirección** (la tarjeta se teclea en la página del banco, nunca en la nuestra), con EMV 3DS, moneda EUR, Visa y Mastercard, notificación online por HTTP y devoluciones activadas; Bizum, Apple Pay o Google Pay si se quieren;
   - acceso al portal de Redsys (Canales) para ver operaciones y devolver.
     La web ya está preparada (P04, §137): con esos datos se configuran en Vercel `REDSYS_MERCHANT_CODE`, `REDSYS_TERMINAL`, `REDSYS_SECRET_KEY` y `REDSYS_ENVIRONMENT` (`test` primero; `live` después de un pago y una devolución de prueba). Recogida y envíos ya decididos (§136); quedan quién emite las facturas y si un pago que llega sin stock se devuelve siempre (hoy: revisión manual). Alternativa si el banco tarda: Stripe (cuenta verificada con el IBAN del negocio; habría que escribir su adaptador).
7. **Correo transaccional** para confirmaciones de pedido y avisos (recomendado Resend), con acceso al DNS del dominio para SPF y DKIM y el remitente (p. ej. `pedidos@…`). La web ya está preparada (P06, §138): se configuran `RESEND_API_KEY` y `EMAIL_FROM` en Vercel; hasta entonces los correos esperan en la cola. Para la bandeja de mensajes (§155), además: en Resend, un subdominio de recepción (p. ej. `respuestas.latelierdudesert.com`, con su registro MX en el DNS de Vercel) y un webhook `email.received` hacia `/api/correo/entrante`; en Vercel, `INBOUND_EMAIL_DOMAIN` y `RESEND_WEBHOOK_SECRET`. Después, decidir el plazo de respuesta (hoy 24 h) y encender el formulario (`CONTACT_FORM=1`) tras la revisión de la asesoría.
8. **Datos legales para vender online** (LSSI y consumo): los cinco textos están en la web (§113–115) y los datos del titular ya están puestos (§116: autónoma, NIE, domicilio de la tienda, email y dominio). Faltan el teléfono (Panel → Configuración, donde conviene poner también el email), los datos de envíos, pagos y arbitraje para la compra online, confirmar las decisiones supuestas de [LEGAL.md](LEGAL.md) y la revisión de la asesoría.
9. **Producción:** dominio `latelierdudesert.com` comprado el 10/10 (DNS en Vercel); añadirlo a la configuración de Auth de Supabase cuando se use para entrar al panel (DECISIONS §117); plan Pro de Vercel contratado el 11/10 (DECISIONS §134); proyecto `atelier-prod` en Supabase (plan con copias diarias); derechos de las fotos oficiales o fotos propias; y la MFA del administrador de la tienda.
10. Decisiones de la fase R: proveedores, plazos y múltiplos; si hay TPV; parámetros del vigilante; si el coste del pedido debe pasar a ser el vigente al recibir (PLAN_TIENDA_REPOSICION.md).
11. Decisiones de la fase S: criterio de valoración que pide la gestoría para el cierre de existencias y margen mínimo (PLAN_INFORMES.md).
12. **Revisión visual de la Fase 2** (criterio 13) en la Preview de la PR de cierre: `/admin/diseno` (incluidos los tonos de colección, D3), la tienda y el panel; y decidir si los filtros de la colección (36 px) deben pasar a 44 px. Aprobarla por escrito en la PR cierra la fase.

## Pendiente técnico

- ~~Activar en Supabase Auth la protección de contraseñas filtradas~~: activada el 23/10 (el asesor de seguridad ya no la marca).

- Tras la importación: fijar PVP (con el cambio masivo o por ficha), revisar marcas y nombres marcados y publicar.
- Compra a Orient Fragance: contenido y precio de los 4 lotes; fotos propias de los seis perfumes sin foto oficial.
- Configuración de Auth en Supabase (Site URL y Redirect URLs con la URL del despliegue; plantillas con `token_hash`) para invitaciones y recuperación por email.
- Fase 1: cerrada con la PR #12, con excepciones escritas (DECISIONS §83–90). Queda diferido a su fase: taxonomía, research y claims, `media_assets`, `tax_rates`, `locales`, `atelier-prod` y el despliegue automático de migraciones.
- Panel: precio del PDF como referencia (A2); compras y proveedores (A3). Confirmar con la asesoría qué debe llevar la etiqueta de estante (precio por unidad de medida, etc.).
- Fotos propias y derechos de las imágenes oficiales antes de abrir al público.
- Escenas 3D para el resto del catálogo (hoy solo las 4 del piloto); medidas reales del kit de tienda.
- Clientes (A7) y WhatsApp y borradores del asistente para los mensajes (A6.2–A6.3); la bandeja básica (A6.1) está en la rama `claude/bandeja-mensajes`.

## Historial

- 28/09: arranque técnico verificado (lint, typecheck, build, 12 E2E; detalle en el historial de Git de este archivo).
- 29/09: despliegue en Vercel verificado; producción privada y en París. Sesión del PR #5: reglas de dominio del panel (A0), `atelier-dev`, personal, permisos, auditoría y acceso con MFA (A1), 22/22 pgTAP y 22 E2E.
- 29–30/09: esta sesión (PR #6): sistema visual, tienda animada con 3D, catálogo, precios, inventario y equipo en el panel.
- 30/09–01/10: fase R (rama `claude/wonderful-babbage-4ojhui`): mostrador, compras a proveedor y reposición, en paralelo al bloque E01–E07 de Codex.
- 01/10: fase S en la misma rama: informes (existencias y cierre mensual, rotación, márgenes, compras por proveedor) y visor de auditoría. Fusionadas las PR #9 y #10.
- 01–02/10: panel sin solapes y más cómodo, informe diario programado y asistente de inventario (PR #11, fusionada; migración aplicada en `atelier-dev`).
- 02/10: cierre de la Fase 1 (PR #12, fusionada): CI en tres workflows, garantías probadas, documentación e informe.
- 02/10: plan de la Fase 2 (sistema de diseño) con objetivos, criterios y tareas.
- 02/10: Fase 2, DS-01 a DS-03: red de seguridad (PR #14), tokens y contraste AA (PR #15) y página de referencia `/admin/diseno`.
- 02/10: Fase 2, DS-04: tipografía con `Heading`, `Text` y `Eyebrow` y escala cerrada.
- 02/10: Fase 2, DS-05: iconos propios, motivos de la estrella y reglas del logotipo.
- 03/10: Fase 2, DS-06: botones, enlaces y envío de formularios con estados y teclado.
- 03/10: Fase 2, DS-07: campos de formulario con etiqueta, ayuda y error accesibles.
- 03/10: preguntas frecuentes plegadas al final de la portada, enlazadas desde el pie (sin reseñas inventadas).
- 03/10: Fase 2, DS-08: diálogos, paneles laterales, confirmaciones y avisos accesibles.
- 03/10: Fase 2, DS-09: estados, etiquetas, precio, tarjetas, tablas, vacíos y carga.
- 03/10: Fase 2, DS-10: la tienda pasa a la biblioteca y a los colores semánticos.
- 04/10: Fase 2, DS-11 y DS-12: el panel pasa a la biblioteca, axe y objetivos de 44 px bloquean, guía e informe de la fase; falta la revisión visual del usuario.
- 09/10: catálogo olfativo sin compra con research de notas, suscripción a promociones con Sender y tienda sin etiquetas provisionales.
- 10/10: dominio `latelierdudesert.com` comprado en Vercel y asignado a `atelier-web`; fuera Vercel Authentication, la web pasa a ser pública (con `noindex`).
- 10/10: móvil en cuadrícula de dos columnas con selector de vista, menú móvil arreglado y roadmap de las siguientes entregas (hitos H0–H5).

Ver docs/DEVELOPMENT.md para continuar y docs/DECISIONS.md para las decisiones.

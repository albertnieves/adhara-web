-- Hitos, tareas y entregas de la consola (/admin/control), 09/12/2026.
-- DECISIONS §203. Sustituye a 20261010_control_inicial.sql, que nunca se
-- aplicó y había quedado vieja.
--
-- Procedencia: docs/PLAN_APERTURA.md (plan del 27/11: V1–V4, S1–S6, lunes y
-- «Criterios para anunciar la venta»), docs/STATUS.md (07/12) y las PR
-- fusionadas de github.com/albertnieves/adhara-web (consultadas el 09/12).
-- Lo que STATUS da por hecho no se carga: Next.js 16.4.5 y zonas del texto
-- legal (#70), costes de compra (albaranes del 07/12, §202), migración del
-- ayudante (06/12) y MFA de las dos cuentas (27/11).
--
-- Responsables, propuesta editable del 09/12: «client» para lo que depende del
-- negocio (banco, Correos, asesoría, pesar y medir), «me» para lo técnico.
-- Entregas sin importe ni facturación: no constan; se completan en el panel.
-- Idempotente: cada hito, tarea o entrega se inserta solo si no hay otra con
-- el mismo título. Sin fechas límite inventadas: la fecha está en el hito.

begin;

insert into internal.control_milestones (title, description, target_on, position, featured)
select v.title, v.description, v.target_on::date, v.position, v.featured
from (values
  ('Abrir la venta online',
   'Cobrar de verdad, enviar a la península y anunciar la venta: se cierra cuando se cumplen los criterios del plan de apertura del 27/11.',
   '2026-12-16', 1, true),
  ('Después de abrir',
   'Lo que no bloquea la apertura: márgenes, fotos con derechos, analítica, Baleares, contrato con Correos y funciones apagadas.',
   null, 2, false),
  ('Producción y mantenimiento',
   'Base de producción con copias, entorno de pruebas aislado y decisiones de las fases R y S.',
   null, 3, false)
) as v(title, description, target_on, position, featured)
where not exists (
  select 1 from internal.control_milestones m where m.title = v.title
)
-- Si ya hubiera uno destacado, este no se destaca (índice de destacado único).
and (not v.featured or not exists (
  select 1 from internal.control_milestones m where m.featured
));

insert into internal.control_tasks
  (title, area, status, priority, owner, notes, milestone_id, criterion, check_key)
select v.title, v.area, 'pending', v.priority, v.owner, v.notes,
  (select m.id from internal.control_milestones m where m.title = v.milestone),
  v.criterion, v.check_key
from (values
  -- Abrir la venta online: criterios del plan del 27/11.
  ('Pedir a BBVA el pase a producción del TPV', 'business', 'high', 'client',
   'PLAN_APERTURA 27/11, V1: portal de pruebas → «Pasar a producción» o ticket «Paso a producción» (912 983 609). Bloquea cobrar.',
   'Abrir la venta online', true, 'payment_live'),
  ('Pedido de prueba completo en Production', 'business', 'high', 'client',
   'PLAN_APERTURA 27/11, V2: tarjeta 4548 8100 0000 0003; que pase solo a «Pagado», llegue el correo y «Cancelar y devolver el dinero» dé 0900. El 1006 nunca recibió el aviso del banco.',
   'Abrir la venta online', true, null),
  ('Poner la clave real, live y quitar WEB_CHECKOUT_TEST', 'project', 'high', 'me',
   'PLAN_APERTURA 27/11, lunes 1: en Vercel, Production, REDSYS_SECRET_KEY real («Sensitive»), REDSYS_ENVIRONMENT=live, quitar WEB_CHECKOUT_TEST y redesplegar. Nunca por chat.',
   'Abrir la venta online', true, 'payment_live'),
  ('Cancelar los pedidos de prueba', 'business', 'normal', 'client',
   'PLAN_APERTURA 27/11, lunes 2: 1002, 1003, 1004, 1006 y los de V2, desde Panel → Pedidos web.',
   'Abrir la venta online', true, 'test_orders'),
  ('Pesar los formatos', 'business', 'high', 'client',
   'PLAN_APERTURA 27/11, S1: Envíos → Pesos de los formatos, un frasco con su caja de cada tamaño y «Rellenar los vacíos por tamaño». Sin pesos solo hay recogida.',
   'Abrir la venta online', true, 'weights'),
  ('Medir la caja y subir el peso máximo a 5 kg', 'business', 'normal', 'client',
   'PLAN_APERTURA 27/11, S2: medidas reales de la caja (no 30 × 30 × 30), embalaje de 200 g, «Peso máximo con envío» a 5 kg y «Actualizar tarifas desde Sendcloud».',
   'Abrir la venta online', true, 'max_weight'),
  ('Confirmación escrita de Correos para perfumes (UN1266)', 'business', 'high', 'client',
   'PLAN_APERTURA 27/11, V3: que admite perfumes con alcohol (clase 3, cantidades limitadas) en Paq Estándar por carretera. Sin ella no sale ningún paquete.',
   'Abrir la venta online', true, null),
  ('Comprobar el checkout con un perfume pesado', 'project', 'normal', 'me',
   'PLAN_APERTURA 27/11, S3: código postal de la península → «Correos · Paq Estándar» con su precio; Baleares → solo recogida; dos frascos de 100 ml siguen con envío.',
   'Abrir la venta online', true, 'shipping_on'),
  ('Asesoría: textos legales, factura o ticket y arbitraje', 'business', 'high', 'client',
   'PLAN_APERTURA 27/11, V4: condiciones, envíos, privacidad y el adjunto del correo; si cada pedido necesita factura o ticket y si conviene la Junta Arbitral de Consum de Catalunya.',
   'Abrir la venta online', true, null),
  ('Firewall de Vercel con sus dos reglas', 'project', 'normal', 'me',
   'PLAN_APERTURA 27/11, S4: las dos reglas de 60 peticiones por minuto y publicarlas. El conector no puede leerlo: comprobar a mano.',
   'Abrir la venta online', true, null),
  ('Retirar los secretos de más de Vercel y Supabase', 'project', 'high', 'me',
   'PLAN_APERTURA 27/11, S5: variables de la integración de Supabase en Production, las de Preview de dos ramas de prueba y revocar la clave secreta de la prueba de octubre. Con permiso del titular.',
   'Abrir la venta online', true, null),
  ('Proteger main en GitHub', 'project', 'normal', 'me',
   'PLAN_APERTURA 27/11, S6: PR obligatoria y CI, Database y E2E en verde.',
   'Abrir la venta online', false, null),
  ('Compra real pequeña con su devolución', 'business', 'high', 'client',
   'PLAN_APERTURA 27/11, lunes 3: con una tarjeta propia (y Bizum si se puede), correo recibido y devolución desde el panel.',
   'Abrir la venta online', true, null),
  ('Decidir cuándo abrir la web a los buscadores', 'business', 'normal', 'client',
   'PLAN_APERTURA 27/11, pregunta 3: SEO_INDEXING=1 el día de abrir o tras la asesoría. Hoy robots.txt con Disallow y noindex.',
   'Abrir la venta online', false, null),

  -- Después de abrir.
  ('Fotos propias o con derechos para el feed', 'business', 'normal', 'client',
   'PLAN_APERTURA 27/11, «Para después de abrir»: el feed de Google y Meta sale vacío con las fotos oficiales provisionales.',
   'Después de abrir', false, null),
  ('IDs de analítica y publicidad tras la asesoría', 'project', 'normal', 'me',
   'PLAN_APERTURA 27/11, «Para después de abrir».',
   'Después de abrir', false, null),
  ('Baleares cuando Correos confirme el barco', 'business', 'normal', 'client',
   'PLAN_APERTURA 27/11, «Para después de abrir»: hoy apagada; el texto legal ya solo dice la península (#70).',
   'Después de abrir', false, null),
  ('Contrato propio con Correos y primera factura', 'business', 'normal', 'client',
   'PLAN_APERTURA 27/11, «Para después de abrir»: con la primera factura, el IVA del envío.',
   'Después de abrir', false, null),
  ('Envío gratis temporal', 'project', 'normal', 'me',
   'PLAN_APERTURA 27/11 y STATUS 21/11: rama claude/epic-fermat-o5afnx; cambia web_order_create, después del pase a producción.',
   'Después de abrir', false, null),
  ('Formulario de contacto y cuentas de cliente', 'project', 'low', 'me',
   'PLAN_APERTURA 27/11, «Para después de abrir»: hoy apagados (CONTACT_FORM y CUSTOMER_ACCOUNTS).',
   'Después de abrir', false, null),
  ('Contenido y precio de los 4 lotes de la factura 2937', 'business', 'normal', 'client',
   'STATUS 07/12: 2.129,16 €, contenido desconocido; sin cargar.',
   'Después de abrir', false, null),
  ('PVP y foto de los perfumes en borrador', 'business', 'normal', 'client',
   'STATUS 07/12: 23 perfumes nuevos en borrador; los PVP se fijan más adelante.',
   'Después de abrir', false, null),
  ('Quitar ANTHROPIC_API_KEY de Vercel', 'project', 'low', 'me',
   'STATUS 05–06/12 (§201): el ayudante ya no la usa.',
   'Después de abrir', false, null),

  -- Producción y mantenimiento.
  ('Proyecto atelier-prod en Supabase con copias', 'project', 'normal', 'me',
   'STATUS, «Pendiente del usuario» 9: plan con copias diarias.',
   'Producción y mantenimiento', false, null),
  ('Dominio en la configuración de Auth de Supabase', 'project', 'normal', 'me',
   'STATUS, «Pendiente del usuario» 9 (DECISIONS §117): cuando se use para entrar al panel.',
   'Producción y mantenimiento', false, null),
  ('Base de pruebas aislada atelier-test', 'project', 'normal', 'me',
   'STATUS 21/11: rama codex/entorno-pruebas-aislado, necesita crear la base.',
   'Producción y mantenimiento', false, null),
  ('Dar de alta los proveedores reales', 'business', 'normal', 'client',
   'STATUS, «Pendiente del usuario» 5: Compras → Proveedores, para que Reposición proponga cantidades.',
   'Producción y mantenimiento', false, null),
  ('Decisiones de las fases R y S', 'business', 'low', 'client',
   'STATUS, «Pendiente del usuario» 10–11: proveedores, plazos y múltiplos, vigilante; valoración de existencias y margen mínimo para la gestoría.',
   'Producción y mantenimiento', false, null)
) as v(title, area, priority, owner, notes, milestone, criterion, check_key)
where not exists (select 1 from internal.control_tasks t where t.title = v.title);

insert into internal.control_deliveries (title, status, delivered_on, reference, description)
select v.title, 'accepted', v.delivered_on::date,
  'https://github.com/albertnieves/adhara-web/pull/' || v.pr, v.description
from (values
  ('Fases R y S: mostrador, compras, reposición e informes', 9, '2026-10-01', null),
  ('Acceso seguro, edición de tienda y operaciones sin duplicados', 10, '2026-10-01', null),
  ('Panel más cómodo, informe diario y asistente de inventario', 11, '2026-10-02', null),
  ('Cierre de la Fase 1', 12, '2026-10-02', 'CI en tres workflows, garantías probadas y documentación.'),
  ('Fase 2: sistema de diseño', 27, '2026-10-05', 'DS-01 a DS-12, PR #13 a #27.'),
  ('Catálogo olfativo, suscripción con Sender y tienda sin etiquetas provisionales', 29, '2026-10-09', null),
  ('Textos legales y aviso de entrada', 30, '2026-10-10', null),
  ('Dominio latelierdudesert.com y web pública', 33, '2026-10-10', null),
  ('Móvil en dos columnas y menú móvil', 34, '2026-10-10', null),
  ('Consola del titular', 35, '2026-10-11', 'Control del negocio, métricas por perfume, visitas, copias y estado del sistema.'),
  ('Pedidos web: checkout, pago con Redsys, correos y devoluciones', 31, '2026-10-12', 'P01–P07.'),
  ('Inicio del panel: «Stock a coste» con importes largos', 36, '2026-10-12', null),
  ('SEO de producción y redondeo revisable de PVP', 38, '2026-10-14', null),
  ('Cuenta de cliente (apagada)', 37, '2026-10-17', 'F14: email y contraseña o Google.'),
  ('Páginas de casa en es, ca y en', 40, '2026-10-17', null),
  ('Códigos de descuento para Sender', 41, '2026-10-17', null),
  ('Revisión de seguridad antes de cobrar', 43, '2026-10-17', null),
  ('Bandeja de mensajes con clientes', 42, '2026-10-21', 'A6.1: formulario de contacto, panel y correo con Resend.'),
  ('Liberar la reserva y lista para abrir la venta', 45, '2026-10-23', '§164–165.'),
  ('Cierre de la apertura: devoluciones, correo, contacto y envíos legales', 47, '2026-10-26', '§167–168.'),
  ('Envíos multitransportista', 50, '2026-10-26', 'Precio por peso y transportista, etiquetas, recogidas y seguimiento (§171–176).'),
  ('Envíos: servicios desde la lista y portal de Sendcloud', 51, '2026-10-26', null),
  ('Entornos y operación', 48, '2026-10-27', 'Previews sin datos reales y vigilancia de disponibilidad.'),
  ('SEO: apertura autorizada y noindex en rutas operativas', 49, '2026-10-27', null),
  ('Envíos en una sección con pestañas', 53, '2026-10-28', '§177.'),
  ('Analítica y publicidad con consentimiento y feed de productos', 54, '2026-11-02', '§179–180.'),
  ('Búsqueda global, filtros en el móvil y recorrido olfativo', 55, '2026-11-02', '§181–182.'),
  ('Revisión de #54 y #55', 56, '2026-11-02', '§183.'),
  ('Ficha de cliente', 57, '2026-11-02', 'A7, §184.'),
  ('Códigos únicos por suscriptor', 58, '2026-11-02', '§185.'),
  ('Promociones automáticas', 60, '2026-11-02', '§186.'),
  ('Seguridad: dependencias, sesión, frenos de acceso y CSP', 62, '2026-11-05', '§187.'),
  ('Portada con carrusel 3D y catálogos con movimiento', 63, '2026-11-10', '§188–189.'),
  ('Imágenes generadas en la tienda', 66, '2026-11-11', 'Con la #59; Miss Sakura publicada.'),
  ('Escenas 3D para seis perfumes más', 65, '2026-11-12', '§191.'),
  ('Inventario real, fondo beige, galería de casas y venta en pruebas', 67, '2026-11-21', null),
  ('Correos en la península y tienda sin aviso de pruebas', 68, '2026-11-21', '§196.'),
  ('3D bajo demanda, Lighthouse y descripción de buscadores', 69, '2026-11-21', 'Con la #61 y la #64, §197–199.'),
  ('Next.js 16.4.5, zonas de envío según las activas y plan de apertura', 70, '2026-12-05', '§200.'),
  ('Ayudante del panel sin IA de pago', 71, '2026-12-06', '§201.'),
  ('Existencias de apertura desde los albaranes', 72, '2026-12-07', '§202.')
) as v(title, pr, delivered_on, description)
where not exists (select 1 from internal.control_deliveries d where d.title = v.title);

commit;

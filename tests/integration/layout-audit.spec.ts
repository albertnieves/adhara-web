import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { createHash, randomUUID } from 'node:crypto';
import {
  AUDIT_WIDTHS,
  DESKTOP_WIDTHS,
  auditRoute,
  axeBaseline,
  formatFindings,
} from '../support/layout-audit';
import { admin, login, makeControlOwner, psql, user } from './support';

/*
 * Red de seguridad del sistema de diseño (DS-01) en el panel: todas sus
 * pantallas con sesión de administrador del sistema y MFA, a 390, 768, 1280
 * y 1440 px. Desde DS-11 exige además controles de 44 px de alto
 * (criterio 8) y ninguna infracción de axe (criterio 6). La consola del
 * titular (/admin/control) se audita a 1280 y 1440 px; Hoy, Resumen, Hitos
 * y Tareas, también a 390 y 768 (se usan en el móvil), y el aviso que
 * sustituye al resto por debajo de 1280, a 390 y 768.
 */

const ROUTES = [
  '/admin',
  '/admin/mostrador',
  '/admin/catalogo',
  '/admin/catalogo/nuevo',
  '/admin/catalogo/etiquetas',
  '/admin/catalogo/importar',
  '/admin/catalogo/precios',
  '/admin/inventario',
  '/admin/movimientos',
  '/admin/reposicion',
  '/admin/compras',
  '/admin/compras/proveedores',
  '/admin/pedidos',
  '/admin/envios',
  '/admin/envios/transportistas',
  '/admin/envios/ajustes',
  '/admin/envios/pesos',
  '/admin/mensajes',
  '/admin/mensajes/plantillas',
  '/admin/clientes',
  '/admin/informes',
  '/admin/informes/inventario',
  '/admin/informes/rotacion',
  '/admin/informes/margenes',
  '/admin/informes/compras',
  '/admin/informes/auditoria',
  '/admin/contenido',
  '/admin/suscriptores',
  '/admin/descuentos',
  '/admin/descuentos/nuevo',
  '/admin/descuentos/lotes/nuevo',
  '/admin/descuentos/promociones/nueva',
  '/admin/configuracion',
  '/admin/equipo',
  '/admin/asistente',
  '/admin/diseno',
];

const CONSOLE_ROUTES = [
  '/admin/control',
  '/admin/control/negocio',
  '/admin/control/productos',
  '/admin/control/atencion',
  '/admin/control/costes',
  '/admin/control/costes/nuevo',
  '/admin/control/hoy',
  '/admin/control/hitos',
  '/admin/control/hitos/nuevo',
  '/admin/control/tareas',
  '/admin/control/tareas/nueva',
  '/admin/control/entregas',
  '/admin/control/entregas/nueva',
  '/admin/control/sistema',
  '/admin/control/copias',
  '/admin/control/asistente',
  '/admin/control/calidad',
];

/** Un producto cualquiera para auditar las fichas (rutas dinámicas). */
async function anyProductId() {
  const { data: product } = await admin
    .from('products')
    .select('id')
    .limit(1)
    .maybeSingle();
  return product ? String(product.id) : undefined;
}

/**
 * Un pedido web ya cobrado, si hay (los crea admin-orders.spec.ts, que corre
 * antes): su ficha enseña pagos, devoluciones y correos.
 */
async function anyOrderId() {
  const { data: order } = await admin
    .from('orders')
    .select('id')
    .neq('status', 'pending_payment')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return order ? String(order.id) : undefined;
}

/** Un código de descuento, si hay (los crea discounts.spec.ts, que corre antes). */
async function anyDiscountCodeId() {
  // Uno de campaña: los de un lote no tienen ficha propia (§185).
  const { data: code } = await admin
    .from('discount_codes')
    .select('id')
    .is('batch_id', null)
    .limit(1)
    .maybeSingle();
  return code ? String(code.id) : undefined;
}

async function anyDiscountBatchId() {
  const { data: batch } = await admin
    .from('discount_batches')
    .select('id')
    .limit(1)
    .maybeSingle();
  return batch ? String(batch.id) : undefined;
}

async function anyPromotionId() {
  const { data: promotion } = await admin
    .from('promotions')
    .select('id')
    .limit(1)
    .maybeSingle();
  return promotion ? String(promotion.id) : undefined;
}

/**
 * Una conversación con asunto, nombre y mensaje largos (sin espacios donde
 * más desbordan) y una plantilla, para auditar la ficha y la lista de la
 * bandeja (A6.1). Se borran al terminar.
 */
async function auditConversation() {
  const long = 'Perfumeríaárabeconunnombremuylargoquenocabe'.repeat(3);
  const email = `auditoria-${randomUUID().slice(0, 8)}@test.invalid`;
  const submitted = await admin.rpc('web_contact_submit', {
    p_request_id: randomUUID(),
    p_locale: 'en',
    p_topic: 'order',
    p_full_name: 'Cliente de la auditoría con un nombre bastante largo',
    p_email: email,
    p_subject: `Consulta de la auditoría ${long}`,
    p_body: `Mensaje de la auditoría.\n\n${long}\n\nCon varias líneas.`,
  });
  if (submitted.error) throw submitted.error;
  const number = (submitted.data as { number: number }).number;
  const { data: row, error } = await admin
    .from('conversations')
    .select('id')
    .eq('number', number)
    .single();
  if (error) throw error;
  const { data: template, error: templateError } = await admin
    .from('message_templates')
    .insert({
      title: `Auditoría ${randomUUID().slice(0, 8)}`,
      locale: 'en',
      body: `Template body ${long}`,
    })
    .select('id')
    .single();
  if (templateError) throw templateError;
  return {
    id: String(row.id),
    templateId: String(template.id),
    // Su ficha de cliente (A7, §184): la clave es el sha256 del email.
    customerKey: createHash('sha256').update(email).digest('hex'),
    cleanup: async () => {
      await admin.from('conversations').delete().eq('id', row.id);
      await admin.from('message_templates').delete().eq('id', template.id);
    },
  };
}

/**
 * Audita rutas a unas anchuras y devuelve los informes y lo que dice axe.
 * `after` comprueba algo más en la última anchura de cada ruta.
 */
async function auditAll(
  page: Page,
  routes: string[],
  widths: readonly number[],
  { suffix = '', after }: { suffix?: string; after?: () => Promise<void> } = {},
) {
  const reports: string[] = [];
  const violations: string[] = [];
  for (const path of routes) {
    const name = `panel${path.replace(/^\/admin/, '').replace(/\//g, '-') || '-inicio'}${suffix}`;
    await test.step(path, async () => {
      const results = await auditRoute(page, path, name, widths, 200, {
        minTarget: 44,
      });
      const report = formatFindings(name, results);
      if (report) reports.push(report);
      const axe = await axeBaseline(page, path, name);
      violations.push(
        ...axe.violations.map(
          (v) => `${path}: ${v.id} (${v.impact}, ${v.nodes}) ${v.help}`,
        ),
      );
      await after?.();
    });
  }
  return { reports, violations };
}

test('panel: diseño sin solapes ni desbordes en todas sus pantallas', async ({
  page,
}) => {
  test.setTimeout(15 * 60_000);
  // Titular: el pie del menú enseña también el acceso a la consola.
  const email = await user('system_admin');
  makeControlOwner(email);
  await login(page, email);

  const [product, order, discount, batch, promotion, conversation] =
    await Promise.all([
      anyProductId(),
      anyOrderId(),
      anyDiscountCodeId(),
      anyDiscountBatchId(),
      anyPromotionId(),
      auditConversation(),
    ]);
  const routes = [
    ...ROUTES,
    ...(product ? [`/admin/catalogo/${product}`] : []),
    ...(order ? [`/admin/pedidos/${order}`] : []),
    ...(discount ? [`/admin/descuentos/${discount}`] : []),
    ...(batch ? [`/admin/descuentos/lotes/${batch}`] : []),
    ...(promotion ? [`/admin/descuentos/promociones/${promotion}`] : []),
    `/admin/mensajes/${conversation.id}`,
    `/admin/mensajes/plantillas/${conversation.templateId}`,
    `/admin/clientes/${conversation.customerKey}`,
  ];
  const { reports, violations } = await auditAll(page, routes, AUDIT_WIDTHS);
  await conversation.cleanup();
  expect(reports.join('\n'), reports.join('\n')).toBe('');
  expect(violations, violations.join('\n')).toEqual([]);
});

/** Formato con el coste centinela de la base de pruebas (9.876,54 € sin IVA). */
const SENTINEL_VARIANT = '00000000-0000-4000-8000-00000000ce03';

test('inicio: «Stock a coste» cabe en su tarjeta con importes de seis cifras', async ({
  page,
}) => {
  test.setTimeout(5 * 60_000);
  await login(page, await user('system_admin'));
  const { data: store, error } = await admin
    .from('stock_locations')
    .select('id')
    .eq('active', true)
    .eq('kind', 'store')
    .order('created_at')
    .limit(1)
    .single();
  if (error) throw error;
  const { data: before } = await admin
    .from('inventory_levels')
    .select('on_hand, reserved')
    .eq('variant_id', SENTINEL_VARIANT)
    .eq('location_id', store.id)
    .maybeSingle();
  const vars = { variant: SENTINEL_VARIANT, location: String(store.id) };
  // 12 unidades libres del centinela: más de 118.000 € a coste. Directo en la
  // base local, sin movimientos, y se deja como estaba al terminar.
  psql(
    `insert into public.inventory_levels (variant_id, location_id, on_hand)
       values (:'variant', :'location', 12)
     on conflict (variant_id, location_id)
       do update set on_hand = 12 + public.inventory_levels.reserved;`,
    vars,
  );
  try {
    const { reports, violations } = await auditAll(
      page,
      ['/admin'],
      AUDIT_WIDTHS,
      {
        suffix: '-stock-a-coste',
        after: async () => {
          await expect(page.getByText(/^\d{3}\.\d{3},\d{2}\s€$/)).toBeVisible();
        },
      },
    );
    expect(reports.join('\n'), reports.join('\n')).toBe('');
    expect(violations, violations.join('\n')).toEqual([]);
  } finally {
    psql(
      before
        ? `update public.inventory_levels
             set on_hand = :'on_hand', reserved = :'reserved'
           where variant_id = :'variant' and location_id = :'location';`
        : `delete from public.inventory_levels
           where variant_id = :'variant' and location_id = :'location';`,
      before
        ? {
            ...vars,
            on_hand: String(before.on_hand),
            reserved: String(before.reserved),
          }
        : vars,
    );
  }
});

test('consola: escritorio sin solapes ni desbordes y aviso por debajo de 1280 px', async ({
  page,
}) => {
  test.setTimeout(15 * 60_000);
  const email = await user('system_admin');
  makeControlOwner(email);
  await login(page, email);

  const product = await anyProductId();
  const routes = [
    ...CONSOLE_ROUTES,
    ...(product ? [`/admin/control/productos/${product}`] : []),
  ];
  const nav = page.getByRole('navigation', { name: 'Secciones de la consola' });
  const notice = page.getByText(
    'La consola se usa en ordenador, a partir de 1280 px de ancho.',
  );
  const desktop = await auditAll(page, routes, DESKTOP_WIDTHS, {
    after: async () => {
      // A 1440 px (la última anchura): menú a la vista y sin el aviso.
      await expect(nav).toBeVisible();
      await expect(notice).toBeHidden();
    },
  });

  // Por debajo de 1280 px, Hoy, Resumen, Hitos y Tareas se usan con pestañas
  // abajo; el resto (200, sin redirigir) da el aviso con el enlace al panel.
  const reports = [...desktop.reports];
  const violations = [...desktop.violations];
  const tabs = page.getByRole('navigation', { name: 'Consola en el móvil' });
  const mobile = await auditAll(
    page,
    [
      '/admin/control/hoy',
      '/admin/control',
      '/admin/control/hitos',
      '/admin/control/tareas',
    ],
    [390, 768],
    {
      suffix: '-movil',
      after: async () => {
        await expect(tabs).toBeVisible();
        await expect(nav).toBeHidden();
        await expect(notice).toBeHidden();
      },
    },
  );
  reports.push(...mobile.reports);
  violations.push(...mobile.violations);

  for (const width of [390, 768]) {
    const small = await auditAll(page, ['/admin/control/costes'], [width], {
      suffix: `-aviso-${width}`,
      after: async () => {
        await expect(notice).toBeVisible();
        const back = page.getByRole('link', { name: 'Panel de la tienda' });
        await expect(back).toBeVisible();
        await expect(back).toHaveAttribute('href', '/admin');
        const box = await back.boundingBox();
        expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
        await expect(nav).toBeHidden();
        await expect(tabs).toHaveCount(0);
      },
    });
    reports.push(...small.reports);
    violations.push(...small.violations);
  }
  expect(reports.join('\n'), reports.join('\n')).toBe('');
  expect(violations, violations.join('\n')).toEqual([]);
});

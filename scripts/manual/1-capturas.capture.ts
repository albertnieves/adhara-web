import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { admin, login, user } from '../../tests/integration/support';
import { OUTPUT } from './paths';
import type { Shot } from './paths';
import type { Demo } from './seed';
import { seed } from './seed';

/*
 * Capturas del manual: recorre el panel con la sesión de una administradora
 * de la tienda ficticia. Rellena los formularios pero no los envía, así que
 * se puede repetir. El número de cada marca es el del paso de su guía.
 */

const STAFF_NAME = 'Laura (ejemplo)';
const WIDTH = 1280;
/** Muy alta: todo cabe sin desplazar y nada fijo tapa la captura. */
const HEIGHT = 4200;

type Mark = readonly [step: number, target: Locator];

mkdirSync(OUTPUT, { recursive: true });
const shots: Shot[] = [];
/** Lo que no se encontró: se sigue y se enseña todo junto al final. */
const missing: string[] = [];

async function demo(): Promise<Demo> {
  const file = `${OUTPUT}/demo.json`;
  if (existsSync(file)) {
    const saved = JSON.parse(readFileSync(file, 'utf8')) as Demo;
    const { data } = await admin
      .from('products')
      .select('id')
      .eq('id', saved.productId)
      .maybeSingle();
    if (data) return saved;
  }
  const created = await seed();
  writeFileSync(file, JSON.stringify(created));
  return created;
}

async function settled(page: Page) {
  await page.waitForLoadState('networkidle');
  await page.evaluate(async () => {
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
    await document.fonts.ready;
    await Promise.all(
      document.getAnimations().map((a) => a.finished.catch(() => undefined)),
    );
    await Promise.all(
      [...document.images].map((img) => img.decode().catch(() => undefined)),
    );
  });
}

/**
 * Captura lo que ocupan `areas` juntas, con un margen, y anota dónde queda
 * cada control que se marca.
 */
async function shoot(
  page: Page,
  name: string,
  areas: Locator | Locator[],
  marks: Mark[] = [],
  {
    pad = 16,
    top = pad,
    maxHeight = Infinity,
  }: { pad?: number; top?: number; maxHeight?: number } = {},
) {
  await settled(page);
  const boxes = [];
  for (const area of [areas].flat()) {
    await expect(area, name).toBeVisible();
    const box = await area.boundingBox();
    if (box) boxes.push(box);
  }
  const x = Math.max(0, Math.min(...boxes.map((b) => b.x)) - pad);
  const y = Math.max(0, Math.min(...boxes.map((b) => b.y)) - top);
  const right = Math.min(
    WIDTH,
    Math.max(...boxes.map((b) => b.x + b.width)) + pad,
  );
  const bottom = Math.max(...boxes.map((b) => b.y + b.height)) + pad;
  const clip = {
    x,
    y,
    width: right - x,
    height: Math.min(bottom - y, maxHeight),
  };
  const found: Shot['marks'] = [];
  for (const [n, target] of marks) {
    const box = await target.boundingBox({ timeout: 1500 }).catch(() => null);
    if (!box) {
      missing.push(`${name}, paso ${n}: ${target.toString()}`);
      continue;
    }
    found.push({
      n,
      x: box.x - x,
      y: box.y - y,
      width: box.width,
      height: box.height,
    });
  }
  await page.mouse.move(0, 0);
  await page.screenshot({
    path: `${OUTPUT}/${name}.jpg`,
    type: 'jpeg',
    quality: 60,
    clip,
    animations: 'disabled',
    caret: 'hide',
  });
  shots.push({ name, width: clip.width, height: clip.height, marks: found });
}

async function open(page: Page, path: string) {
  await page.goto(`/admin${path}`);
  await expect(page.locator('main h1').first()).toBeVisible();
}

const button = (scope: Page | Locator, name: string | RegExp) =>
  scope.getByRole('button', { name, exact: typeof name === 'string' }).first();
const link = (scope: Page | Locator, name: string | RegExp) =>
  scope.getByRole('link', { name, exact: typeof name === 'string' }).first();
const field = (scope: Page | Locator, name: string | RegExp) =>
  scope.getByLabel(name, { exact: typeof name === 'string' }).first();
const section = (page: Page, title: string) =>
  page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: title, exact: true }) })
    .last();

/** Una pantalla; si falla, se anota y se sigue con la siguiente. */
async function part(run: () => Promise<void>) {
  try {
    await run();
  } catch (cause) {
    missing.push(String(cause).split('\n').slice(0, 6).join(' '));
  }
}

test.use({ actionTimeout: 4000, viewport: { width: WIDTH, height: HEIGHT } });

test('capturas', async ({ page }) => {
  const d = await demo();
  const email = await user('store_admin');
  await page.setViewportSize({ width: 1000, height: 700 });
  await page.goto('/admin/acceso');
  await field(page, 'Email').fill('laura@example.com');
  await field(page, 'Contraseña').fill('contraseña');
  await shoot(
    page,
    'acceso',
    page.locator('main'),
    [
      [2, field(page, 'Email')],
      [2, field(page, 'Contraseña')],
      [2, button(page, 'Entrar')],
    ],
    { pad: 0 },
  );
  await login(page, email);
  await admin
    .from('staff_members')
    .update({ display_name: STAFF_NAME })
    .neq('display_name', '');

  await page.setViewportSize({ width: WIDTH, height: 900 });
  await open(page, '');
  await expect(page.getByText('Últimos movimientos')).toBeAttached();
  await shoot(page, 'inicio', page.locator('body'), [], {
    pad: 0,
    maxHeight: 900,
  });
  await page.setViewportSize({ width: WIDTH, height: HEIGHT });

  const main = page.locator('main');
  const dialog = page.locator('dialog[open]');
  const ask = async (text: string) => {
    await open(page, '');
    await button(page, 'Pedir ayuda').click();
    await field(dialog, 'Orden para el ayudante').fill(text);
    await button(dialog, 'Enviar').click();
    await expect(dialog.getByText('Pensando…')).toBeHidden();
  };

  /* Catálogo */
  await part(async () => {
    await open(page, '/catalogo');
    await shoot(
      page,
      'catalogo',
      main,
      [
        [
          2,
          main.getByRole('searchbox').or(main.locator('input[name=q]')).first(),
        ],
        [3, link(main, /^Borradores/)],
        [4, link(main, '9AM')],
      ],
      { maxHeight: 900 },
    );
  });

  await part(async () => {
    await open(page, '/catalogo/nuevo?tipo=cosmetica');
    await field(main, 'Nombre').fill('Sérum de ejemplo');
    await shoot(page, 'nueva-cosmetica', main, [
      [2, field(main, 'Nombre')],
      [3, field(main, 'País de origen')],
      [3, field(main, 'Tipo de cosmética')],
      [4, field(main, 'Meses una vez abierto')],
      [4, field(main, 'Ingredientes (INCI)')],
      [4, field(main, 'Persona responsable en la UE')],
      [5, main.getByRole('group', { name: 'Tipo de piel' })],
      [6, field(main, 'Procedencia de los datos')],
      [6, button(main, 'Crear borrador')],
    ]);
  });

  await part(async () => {
    await open(page, '/catalogo/nuevo');
    await field(main, 'Nombre').fill('Secret Garden');
    await shoot(page, 'nuevo', main, [
      [2, field(main, 'Nombre')],
      [3, field(main, /^Marca/)],
      [4, field(main, /^Concentración/)],
      [5, field(main, /^Procedencia de los datos/)],
      [6, button(main, 'Crear borrador')],
    ]);
  });

  await part(async () => {
    await open(page, `/catalogo/${d.productId}`);
    await shoot(
      page,
      'fotos',
      page.locator('#imagenes'),
      [
        [2, button(page.locator('#imagenes'), 'Principal')],
        [4, button(page.locator('#imagenes'), 'Quitar')],
      ],
      { pad: 14 },
    );
    const add = page
      .locator('#imagenes form')
      .filter({ has: page.getByRole('button', { name: 'Subir imagen' }) });
    await field(add, /^Texto alternativo/).fill('Afnan 9AM, frasco y caja');
    await field(add, /^Procedencia/).selectOption({ label: 'Foto propia' });
    await field(add, /^Uso/).selectOption({ label: 'Principal' });
    await shoot(page, 'foto-nueva', add, [
      [2, field(add, /^Archivo/)],
      [3, field(add, /^Procedencia/)],
      [4, field(add, /^Fuente/)],
      [5, field(add, /^Texto alternativo/)],
      [6, field(add, /^Uso/)],
      [7, button(add, 'Subir imagen')],
    ]);

    const texts = page.locator('#textos');
    await shoot(
      page,
      'textos',
      texts,
      [
        [2, texts.getByText('English', { exact: true }).first()],
        [3, field(texts, /^Frase corta/)],
        [4, field(texts, /^Descripción/)],
        [5, button(texts, 'Guardar texto')],
      ],
      { pad: 14 },
    );

    const formats = page.locator('#formatos');
    await field(formats, /^PVP/).fill('39,90');
    await button(formats, 'Revisar PVP').click();
    await expect(button(formats, 'Aplicar PVP revisado')).toBeVisible();
    await shoot(
      page,
      'precio',
      formats,
      [
        [2, field(formats, /^PVP/)],
        [3, field(formats, /^Precio anterior/)],
        [5, button(formats, 'Aplicar PVP revisado')],
      ],
      { pad: 14, maxHeight: 640 },
    );
  });

  await part(async () => {
    await open(page, `/catalogo/${d.draftId}`);
    await shoot(
      page,
      'publicar',
      [main.locator('header, h1').first(), page.locator('#formatos')],
      [
        [3, button(main, 'Ver en la tienda con borradores')],
        [4, button(main, 'Publicar en la tienda')],
      ],
      { maxHeight: 620 },
    );
    const newFormat = page
      .locator('#formatos form')
      .filter({ has: page.getByRole('button', { name: 'Añadir formato' }) });
    await field(newFormat, /ml/).fill('50');
    await shoot(page, 'formato-nuevo', newFormat, [
      [2, field(newFormat, /ml/)],
      [3, field(newFormat, /^Etiqueta/)],
      [4, field(newFormat, /^EAN/)],
      [5, button(newFormat, 'Añadir formato')],
    ]);

    /* Precios */
  });

  await part(async () => {
    await open(page, '/catalogo/precios');
    await field(main, /^Marca/).selectOption({ label: 'Afnan' });
    await field(main, /^Porcentaje/).fill('+5');
    await button(main, 'Revisar cambios').click();
    await expect(button(main, /^Aplicar/)).toBeVisible();
    await shoot(page, 'precios', main, [
      [2, field(main, /^Marca/)],
      [3, field(main, /^Ajuste/)],
      [4, field(main, /^Porcentaje/)],
      [5, field(main, /^Redondeo/)],
      [6, button(main, 'Revisar cambios')],
      [7, main.locator('table input[type=checkbox]').first()],
      [8, button(main, /^Aplicar/)],
    ]);
  });

  await part(async () => {
    await open(page, '/catalogo/etiquetas');
    await shoot(
      page,
      'etiquetas',
      main,
      [
        [2, button(main, 'Aplicar')],
        [3, field(main, /^Hoja adhesiva/)],
        [4, button(main, /^Imprimir/)],
      ],
      { maxHeight: 800 },
    );

    /* Tienda */
  });

  await part(async () => {
    await open(page, '/mostrador');
    for (const name of ['9PM Elixir', 'Aloha']) {
      await field(main, /^Añadir perfume/).fill(name);
      await main
        .getByRole('option', { name: new RegExp(name) })
        .or(main.getByRole('button', { name: new RegExp(name) }))
        .first()
        .click();
    }
    await field(main, /ticket/).fill('T-0182');
    await shoot(
      page,
      'mostrador',
      main,
      [
        [2, field(main, /^Añadir perfume/)],
        [3, button(main, /una unidad más|Más|Añadir una|\+/i)],
        [4, field(main, /Precio/)],
        [5, field(main, /ticket/)],
        [6, button(main, /^Descontar/)],
      ],
      { maxHeight: 900 },
    );
  });

  await part(async () => {
    await open(page, '/inventario');
    await shoot(
      page,
      'inventario',
      main,
      [
        [2, main.locator('input[name=q]').first()],
        [3, main.getByText('Disponible', { exact: true }).first()],
        [4, link(main, /Bajo o agotado/)],
      ],
      { maxHeight: 760 },
    );
    await page.setViewportSize({ width: WIDTH, height: 860 });
    await button(main, 'Movimiento').click();
    await field(dialog, /^Unidades/).fill('6');
    await field(dialog, /^Referencia/).fill('Albarán 4471');
    await shoot(
      page,
      'movimiento',
      dialog,
      [
        [3, field(dialog, /^Tipo/)],
        [4, field(dialog, /^Unidades/)],
        [5, field(dialog, /^Referencia/)],
        [6, button(dialog, 'Registrar')],
      ],
      { pad: 0, maxHeight: 660 },
    );
    await page.keyboard.press('Escape');
    await button(main, 'Recuento').click();
    await field(dialog, /^Unidades contadas/).fill('5');
    await shoot(
      page,
      'recuento',
      dialog,
      [
        [3, field(dialog, /^Unidades contadas/)],
        [4, field(dialog, /^Nota/)],
        [5, button(dialog, 'Guardar recuento')],
      ],
      { pad: 0, maxHeight: 460 },
    );
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: WIDTH, height: HEIGHT });
  });

  await part(async () => {
    await open(page, '/reposicion');
    await shoot(
      page,
      'reposicion',
      main,
      [
        [2, main.getByText('Urgente', { exact: true }).first()],
        [4, button(main, 'Crear borradores de pedido')],
      ],
      { maxHeight: 900 },
    );
  });

  await part(async () => {
    await open(page, '/compras');
    await link(main, /PC-/).click();
    await expect(section(page, 'Recibir mercancía')).toBeVisible();
    await shoot(
      page,
      'compra',
      [main.locator('h1').first(), section(page, 'Líneas')],
      [[6, main.getByText('Imprimir pedido').first()]],
      { top: 44 },
    );
    const receive = section(page, 'Recibir mercancía');
    await field(receive, /^Albarán/).fill('4471');
    await shoot(
      page,
      'recepcion',
      receive,
      [
        [3, field(receive, 'Unidades que llegan')],
        [4, field(receive, /^Albarán/)],
        [5, field(receive, /^El coste del pedido/)],
        [6, button(receive, 'Registrar recepción')],
      ],
      { pad: 14 },
    );

    /* Web */
  });

  await part(async () => {
    await open(page, '/pedidos');
    await shoot(page, 'pedidos', main, [
      [1, link(main, /^Por preparar/)],
      [1, link(main, /1001/)],
    ]);
  });

  await part(async () => {
    await open(page, `/pedidos/${d.orderId}`);
    await shoot(
      page,
      'pedido',
      [main.locator('h1').first(), section(page, 'Artículos')],
      [
        [2, button(main, 'Empezar a preparar')],
        [3, button(main, 'Imprimir')],
      ],
      { top: 44 },
    );
  });

  await part(async () => {
    await open(page, `/pedidos/${d.shippingOrderId}`);
    const shipping = section(page, 'Envío');
    await field(shipping, /^Nº de seguimiento/).fill('EJ123456789ES');
    await shoot(
      page,
      'pedido-envio',
      shipping,
      [
        [2, shipping.getByText('Elegido por el cliente').first()],
        [4, field(shipping, /^Nº de seguimiento/)],
        [4, button(shipping, 'Apuntar envío')],
      ],
      { pad: 14 },
    );
  });

  await part(async () => {
    await open(page, '/envios');
    await shoot(page, 'envios', main, [
      [2, main.getByText('Por hacer', { exact: true }).first()],
      [3, link(main, /^Sin etiqueta/)],
      [4, main.getByPlaceholder(/pedido o de seguimiento/)],
    ]);

    /* Clientes */
  });

  await part(async () => {
    await open(page, `/mensajes/${d.conversationId}`);
    await field(main, /^Respuesta al cliente/).fill(
      'Hola, Marta. Esperamos recibir Loulou Love la semana que viene. Te escribimos en cuanto llegue. Gracias.',
    );
    await shoot(
      page,
      'mensaje',
      [section(page, 'Conversación'), section(page, 'Responder')],
      [
        [3, field(main, /^Plantilla/)],
        [4, field(main, /^Respuesta al cliente/)],
        [5, button(main, 'Enviar respuesta')],
      ],
      { pad: 14 },
    );
  });

  await part(async () => {
    await open(page, '/clientes');
    await shoot(page, 'clientes', main, [
      [2, field(main, /^Buscar/)],
      [3, link(main, /Marta/)],
    ]);

    /* Descuentos */
  });

  await part(async () => {
    await open(page, '/descuentos/nuevo');
    await field(main, /^Código/).fill('NAVIDAD10');
    await field(main, /^Nota interna/).fill('Campaña de Navidad en Instagram');
    await main
      .locator('input[name=percent], input[name=value]')
      .first()
      .fill('10');
    await shoot(page, 'codigo', main, [
      [2, field(main, /^Código/)],
      [3, field(main, /^Nota interna/)],
      [6, button(main, 'Crear código')],
    ]);
  });

  await part(async () => {
    await open(page, '/descuentos/promociones/nueva');
    await field(main, /^Nombre/).fill('Black Friday 2026');
    await main
      .locator('input[name=percent], input[name=value]')
      .first()
      .fill('10');
    await field(main, /^Desde/).fill('100');
    await shoot(page, 'promocion', main, [
      [2, field(main, /^Nombre/)],
      [3, field(main, /^Desde/)],
      [4, field(main, /^Casa/)],
      [6, main.getByText('Así la verá el cliente').first()],
      [7, button(main, 'Crear promoción')],
    ]);

    /* Portada e informes */
  });

  await part(async () => {
    await open(page, '/contenido');
    await shoot(
      page,
      'portada',
      main,
      [
        [2, main.getByText('ca', { exact: true }).first()],
        [4, button(main, 'Guardar borrador')],
        [6, button(main, 'Publicar revisión guardada')],
      ],
      { maxHeight: 1500 },
    );
  });

  await part(async () => {
    await open(page, '/asistente');
    await shoot(
      page,
      'informe',
      main.locator('.grid > div').first(),
      [
        [2, main.getByText('Qué hay que hacer').first()],
        [3, main.getByText('Actividad del día').first()],
        [4, link(main, 'Ayer')],
      ],
      { maxHeight: 1000 },
    );

    /* Ayudante, abierto sobre Inicio */
    await page.setViewportSize({ width: WIDTH, height: 1000 });
  });

  await part(async () => {
    await ask('Quiero cambiar la imagen de 9AM');
    await expect(link(dialog, 'Abrir sus fotos')).toBeVisible();
    await shoot(
      page,
      'ayudante-foto',
      dialog,
      [[4, link(dialog, 'Abrir sus fotos')]],
      { pad: 0 },
    );
  });

  await part(async () => {
    await ask('Quiero cambiar la imagen de un perfume');
    await expect(link(dialog, /Kiaana Angel/)).toBeVisible();
    await shoot(
      page,
      'ayudante-elegir',
      dialog,
      [[5, link(dialog, /Kiaana Angel/)]],
      { pad: 0 },
    );
  });

  await part(async () => {
    await ask('Han entrado 6 de 9AM y 4 de Aloha');
    await shoot(
      page,
      'ayudante-orden',
      dialog,
      [[3, button(dialog, 'Confirmar')]],
      { pad: 0, maxHeight: 660 },
    );
  });

  expect(missing).toEqual([]);
  writeFileSync(`${OUTPUT}/shots.json`, JSON.stringify(shots, null, 1));
});

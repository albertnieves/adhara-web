import { describe, expect, it } from 'vitest';
import { interpret } from '@/modules/assistant';
import type {
  Directory,
  DirectoryProduct,
} from '@/modules/assistant/domain/directory';
import { searchGuides } from '@/modules/assistant/domain/guides';
import { findMention } from '@/modules/assistant/domain/mention';
import { GUIDES } from '@/modules/manual';

const TODAY = '2026-12-22';

/** Preguntas como las haría la tienda, sin mirar el manual al escribirlas. */
const QUESTIONS: [string, string][] = [
  ['Quiero cambiar la imagen a este perfume', 'cambiar-foto'],
  ['la foto de este perfume no es la buena', 'cambiar-foto'],
  ['¿cómo cambio la foto principal?', 'cambiar-foto'],
  ['quiero borrar una foto', 'cambiar-foto'],
  ['quiero poner más fotos a un perfume', 'anadir-foto'],
  ['no me deja subir la imagen', 'anadir-foto'],
  ['¿cómo publico un perfume nuevo?', 'crear-perfume'],
  ['quiero añadir un perfume', 'crear-perfume'],
  ['necesito dar de alta una colonia nueva', 'crear-perfume'],
  ['añade un perfume nuevo', 'crear-perfume'],
  ['me ha llegado una marca nueva, ¿cómo la creo?', 'crear-perfume'],
  ['¿cómo añado una cosmética coreana?', 'crear-cosmetica'],
  ['quiero dar de alta un sérum', 'crear-cosmetica'],
  ['quiero cambiar el precio de un perfume', 'cambiar-precio'],
  ['cómo subo el precio', 'cambiar-precio'],
  ['baja el precio de un perfume a 30 euros', 'cambiar-precio'],
  ['el pvp está mal puesto', 'cambiar-precio'],
  ['quiero subir los precios de toda una marca', 'cambiar-precios-varios'],
  ['cómo cambio varios precios a la vez', 'cambiar-precios-varios'],
  ['quiero poner un perfume en oferta', 'rebajar'],
  ['cómo pongo el precio tachado', 'rebajar'],
  ['quiero cambiar la descripción', 'textos'],
  ['hay una falta de ortografía en el texto de un perfume', 'textos'],
  ['cómo traduzco un perfume al inglés', 'textos'],
  ['quiero cambiar las notas de salida', 'perfil-olfativo'],
  ['el nombre del perfume está mal escrito', 'cambiar-datos'],
  ['quiero que un perfume salga destacado', 'cambiar-datos'],
  ['quiero añadir el formato de 50 ml', 'anadir-formato'],
  ['cómo meto el código de barras', 'anadir-formato'],
  ['no me deja publicar', 'publicar'],
  ['por qué no sale el perfume en la web', 'publicar'],
  ['quiero quitar un perfume de la web', 'retirar'],
  ['cómo elimino un perfume', 'retirar'],
  ['ya no vendemos este perfume, ¿qué hago?', 'retirar'],
  ['tengo un excel con muchos perfumes', 'importar'],
  ['quiero imprimir las etiquetas de los precios', 'etiquetas'],
  ['cuánto gano con este perfume', 'coste'],
  ['quiero poner lo que me cuesta un perfume', 'coste'],
  ['cómo registro una venta', 'vender'],
  ['he vendido un perfume en la tienda, ¿dónde lo pongo?', 'vender'],
  ['un cliente quiere devolver un perfume en la tienda', 'devolucion-tienda'],
  ['ha llegado mercancía', 'recibir'],
  ['quiero añadir stock', 'recibir'],
  ['no me coincide el stock', 'recuento'],
  ['quiero cambiar las unidades que tengo de un perfume', 'recuento'],
  ['se me ha roto un perfume', 'rotura'],
  ['quiero abrir un tester', 'rotura'],
  ['quiero que me avise cuando queden pocas', 'aviso-stock'],
  ['me he equivocado al meter unidades', 'movimientos'],
  ['quiero hacer un pedido a un proveedor', 'pedir-proveedor'],
  ['ha llegado el pedido del proveedor', 'recibir-pedido'],
  ['quiero añadir un proveedor', 'proveedores'],
  ['cómo preparo un pedido', 'pedido-recogida'],
  ['viene un cliente a recoger un pedido', 'pedido-recogida'],
  ['cómo envío un pedido', 'pedido-envio'],
  ['dónde pongo el número de seguimiento', 'pedido-envio'],
  ['quiero imprimir la etiqueta del envío', 'pedido-envio'],
  ['un cliente dice que no le ha llegado el paquete', 'seguimiento-envios'],
  ['cómo devuelvo el dinero de un pedido', 'devolucion-web'],
  ['quiero cancelar un pedido', 'devolucion-web'],
  ['un pedido no está pagado', 'pedido-problemas'],
  ['cómo contesto a un cliente', 'responder'],
  ['quiero crear una plantilla', 'plantillas'],
  ['quiero mandar un correo a todos los suscriptores', 'suscriptores'],
  ['quiero crear un código de descuento', 'codigo-descuento'],
  ['cómo hago un cupón', 'codigo-descuento'],
  ['quiero hacer una promoción', 'promocion'],
  ['quiero cambiar el texto de la portada', 'portada'],
  ['cómo cambio el horario', 'datos-tienda'],
  ['quiero cambiar el teléfono de la tienda', 'datos-tienda'],
  ['quiero cambiar el precio del envío', 'transportistas'],
  ['quiero cambiar desde cuánto es gratis el envío', 'zonas-envio'],
  ['cómo doy acceso a una empleada', 'equipo'],
  ['he olvidado la contraseña', 'contrasena'],
  ['he cambiado de móvil y no me sale el código', 'contrasena'],
  ['qué tengo que hacer por la mañana', 'rutina'],
  ['cuáles se venden más', 'mas-vendidos'],
  ['la gestoría me pide el inventario', 'gestoria'],
  ['quién ha cambiado este precio', 'auditoria'],
  ['dónde está el manual', 'pedir-ayuda'],
];

describe('guías del ayudante', () => {
  it.each(GUIDES.flatMap((g) => g.asks.map((ask) => [ask, g.id] as const)))(
    '«%s» → %s',
    (ask, id) => {
      expect(searchGuides(ask)[0]?.guide.id).toBe(id);
    },
  );

  it.each(QUESTIONS)('«%s» → %s', (question, id) => {
    expect(searchGuides(question)[0]?.guide.id).toBe(id);
  });

  it.each(['zzzz', 'ponme un café', 'qué tiempo hace', 'cuéntame un chiste'])(
    '«%s» no es del panel',
    (question) => {
      expect(searchGuides(question)).toEqual([]);
    },
  );
});

describe('cuándo responde el manual y cuándo se hace la orden', () => {
  it.each([
    'quiero cambiar la imagen a este perfume',
    'cambia el precio de 9AM',
    'sube el precio de 9AM a 40 euros',
    'baja el precio de 9AM a 30 euros',
    'añade un perfume nuevo',
    'quita la foto de 9AM',
    'crea un código de descuento del 10 %',
    'no me deja publicar',
    'quiero cambiar el stock de 9PM',
    'ha llegado mercancía',
    'cuánto gano con 9AM',
    'por qué no se ve 9AM en la web',
  ])('«%s» → ayuda', (text) => {
    expect(interpret(text, TODAY).kind).toBe('help');
  });

  it.each([
    ['quiero añadir 5 unidades de 9AM', 'receive'],
    ['quiero rebajar un 15 % los de otoño', 'sale'],
    ['quiero quitar la rebaja de otoño', 'end_sale'],
    ['quiero saber cuánto queda de 9PM', 'stock_query'],
    ['quiero ver los pedidos pendientes de enviar', 'orders_pending'],
    ['tengo que pedir algo', 'reorder_query'],
    ['cuánto cuesta 9AM', 'product_query'],
    ['precio de 9AM', 'product_query'],
    ['abre 9AM', 'product_query'],
    ['perfumes sin precio', 'catalog_pending'],
    ['perfumes sin foto', 'catalog_pending'],
    ['cómo va el pedido 1043', 'order_query'],
    ['se ha roto un frasco de 9AM', 'remove'],
    ['rebaja un 10 % a la marca Lattafa', 'sale'],
  ])('«%s» → %s', (text, kind) => {
    expect(interpret(text, TODAY).kind).toBe(kind);
  });
});

let n = 0;
function product(
  brandName: string,
  name: string,
  extra: Partial<DirectoryProduct> = {},
): DirectoryProduct {
  const id = `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;
  return {
    productId: id,
    name,
    brandId: brandName,
    brandName,
    status: 'published',
    seasons: [],
    families: [],
    hasProfile: false,
    variants: [
      {
        variantId: id.replace(/^0/, '1'),
        label: '100 ml',
        sizeMl: 100,
        sku: null,
        active: true,
        retailCents: 3500,
        compareAtCents: null,
        updatedAt: '',
      },
    ],
    ...extra,
  };
}

const DIRECTORY: Directory = [
  product('Afnan', '9AM'),
  product('Afnan', '9PM'),
  product('Afnan', '9PM Elixir'),
  product('Lattafa', 'Khamrah'),
  product('Lattafa', 'Khamrah Qahwa'),
  product('Rayhaan', 'Aloha'),
  product('Lattafa', 'Yara Rosa'),
  product('Armaf', 'Yara Rosa'),
  product('Paris Corner', 'Perfume Nuevo'),
  product('Lattafa', 'Eclaire', { status: 'draft', variants: [] }),
];

describe('perfume nombrado en una pregunta', () => {
  it.each([
    ['cambiar la foto de 9AM', 'Afnan 9AM'],
    ['cambiar la foto de 9 am', 'Afnan 9AM'],
    ['cambiar la foto de nueve pm', 'Afnan 9PM'],
    ['cambiar la foto de 9pm elixir', 'Afnan 9PM Elixir'],
    ['cambiar la foto de khamrah', 'Lattafa Khamrah'],
    ['cambiar la foto del kamrah qahwa', 'Lattafa Khamrah Qahwa'],
    ['el precio de aloja esta mal', 'Rayhaan Aloha'],
    ['cambiar la foto de yara rosa de armaf', 'Armaf Yara Rosa'],
    ['publicar eclaire', 'Lattafa Eclaire'],
  ])('«%s» → %s', (question, label) => {
    const mention = findMention(question, DIRECTORY);
    expect(mention.kind).toBe('product');
    if (mention.kind === 'product')
      expect(`${mention.product.brandName} ${mention.product.name}`).toBe(
        label,
      );
  });

  it('dos casas con el mismo nombre: pregunta', () => {
    expect(
      findMention('cambiar la foto de yara rosa', DIRECTORY),
    ).toMatchObject({ kind: 'several', products: [{}, {}] });
  });

  it('solo la casa', () => {
    expect(findMention('cambiar una foto de Lattafa', DIRECTORY)).toMatchObject(
      {
        kind: 'brand',
        brandName: 'Lattafa',
      },
    );
  });

  it.each([
    'quiero cambiar la imagen a este perfume',
    'quiero publicar un perfume nuevo',
    'cómo se hace una devolución',
    'quiero cambiar el horario de la tienda',
  ])('«%s» no nombra ninguno', (question) => {
    expect(findMention(question, DIRECTORY).kind).toBe('none');
  });

  it('el resto de la pregunta queda para el manual', () => {
    const mention = findMention('cambiar la foto de Afnan 9PM', DIRECTORY);
    expect(mention.kind === 'product' && mention.rest).toBe(
      'cambiar la foto de',
    );
  });
});

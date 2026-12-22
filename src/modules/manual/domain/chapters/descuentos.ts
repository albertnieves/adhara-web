import type { Chapter } from '../types';

export const DESCUENTOS: Chapter = {
  id: 'descuentos',
  title: 'Descuentos y promociones de la web',
  intro:
    'Hay tres maneras de descontar en la web. Una promoción se aplica sola al llegar a un importe. Un código lo escribe el cliente al pagar. Un lote da un código distinto a cada persona. En cada pedido se aplica solo uno: el que más descuenta. Para rebajar un perfume concreto, mira «Poner un perfume de rebaja».',
  guides: [
    {
      id: 'codigo-descuento',
      title: 'Crear un código de descuento',
      summary: 'Para una campaña, un correo o las redes.',
      place: 'Descuentos y promociones → Nuevo código',
      href: '/admin/descuentos/nuevo',
      permission: 'promotions.manage',
      steps: [
        'En Descuentos y promociones, pulsa «Nuevo código».',
        'Escribe el «Código» o pulsa «Sugerir uno».',
        'En «Nota interna (opcional)», apunta para qué es.',
        'Elige «Porcentaje sobre los artículos» o «Importe fijo (€, con IVA)» y escribe cuánto.',
        'Si quieres, pon una compra mínima y las fechas. En las campañas, deja marcado «Un uso por email».',
        'Comprueba que está marcado «Activo» y pulsa «Crear código».',
      ],
      figures: [
        {
          shot: 'codigo',
          caption: 'Un código nuevo del 10 %.',
          after: 6,
        },
      ],
      tips: [
        'El texto del código no se puede cambiar después. Para retirarlo, desmarca «Activo».',
        'Al anunciarlo, escribe siempre sus condiciones: cuánto descuenta, hasta cuándo y la compra mínima.',
      ],
      asks: [
        'crear un código de descuento',
        'hacer un cupón',
        'código promocional para instagram',
        'un código no funciona',
        'desactivar un código de descuento',
        'quitar un código de descuento',
      ],
    },
    {
      id: 'promocion',
      title: 'Crear una promoción automática',
      summary:
        'Por ejemplo, −10 % en compras de más de 100 €. El cliente no escribe nada.',
      place: 'Descuentos y promociones → Nueva promoción',
      href: '/admin/descuentos/promociones/nueva',
      permission: 'promotions.manage',
      steps: [
        'En Descuentos y promociones, pulsa «Nueva promoción».',
        'Escribe un «Nombre» para el equipo: Black Friday 2026.',
        'Elige el descuento y escribe desde qué importe se aplica. Es obligatorio.',
        'Si es solo para una marca, elígela en «Casa».',
        'Pon cuándo empieza y cuándo termina.',
        'Lee «Así la verá el cliente» para comprobar que dice lo que quieres.',
        'Pulsa «Crear promoción».',
      ],
      figures: [
        {
          shot: 'promocion',
          caption: 'Una promoción nueva, con el texto que verá el cliente.',
          after: 7,
        },
      ],
      tips: ['Para pararla antes de tiempo, ábrela y desmarca «Activa».'],
      asks: [
        'crear una promoción',
        'descuento por comprar más de 100 euros',
        'oferta de black friday',
        'promoción para una marca',
        'parar una promoción',
        'descuento automático en la cesta',
      ],
    },
    {
      id: 'lote-codigos',
      title: 'Crear un lote de códigos únicos',
      summary:
        'Un código distinto y de un solo uso para cada persona. Nadie lo puede compartir.',
      place: 'Descuentos y promociones → Nuevo lote de códigos únicos',
      href: '/admin/descuentos/lotes/nuevo',
      permission: 'promotions.manage',
      steps: [
        'En Descuentos y promociones, pulsa «Nuevo lote de códigos únicos».',
        'Escribe la «Campaña» y un «Prefijo» corto, como CLUB.',
        'Elige si es uno para cada suscriptor del Club o un número de códigos para repartir.',
        'Escribe el descuento, la compra mínima y las fechas.',
        'Pulsa «Crear el lote».',
        'Pulsa «Descargar CSV» para importarlo en Sender o imprimirlo.',
      ],
      tips: [
        'El archivo lleva emails: guárdalo solo el tiempo necesario.',
        'Quien se suscriba después no tiene código. Para ellos, haz otro lote.',
      ],
      asks: [
        'un código distinto para cada cliente',
        'lote de códigos únicos',
        'códigos de un solo uso',
        'códigos para un evento o sorteo',
      ],
    },
  ],
};

import type { Chapter } from '../types';

export const PEDIDOS: Chapter = {
  id: 'pedidos',
  title: 'Pedidos de la web',
  intro:
    'Un pedido aparece en «Por preparar» cuando el banco confirma el pago; hasta entonces no hay que hacer nada. Las unidades ya están reservadas, así que nadie más las puede comprar en la web. Si arriba pone «Venta en pruebas», los pagos no son reales: no prepares ni envíes esos pedidos.',
  guides: [
    {
      id: 'pedido-recogida',
      title: 'Preparar un pedido para recoger en la tienda',
      summary:
        'Tres botones, uno por paso. Con «Listo para recoger», el cliente recibe un correo.',
      place: 'Pedidos web → el pedido',
      href: '/admin/pedidos',
      permission: 'orders.fulfill',
      steps: [
        'En Pedidos web, abre el pedido desde «Por preparar».',
        'Mira en «Artículos» qué perfumes y cuántos son, y pulsa «Empezar a preparar».',
        'Coge los frascos, comprueba el tamaño y ponlos en una bolsa con el número del pedido. «Imprimir» te da una hoja.',
        'Pulsa «Listo para recoger». El cliente recibe el aviso.',
        'Cuando venga, pídele el nombre y el número del pedido y compruébalos.',
        'Pulsa «Entregado al cliente» y confirma. Las unidades se descuentan del stock en ese momento.',
      ],
      figures: [
        {
          shot: 'pedidos',
          caption: 'Lista de pedidos por preparar.',
          after: 1,
        },
        {
          shot: 'pedido',
          caption: 'Ficha de un pedido de recogida.',
          after: 6,
        },
      ],
      tips: [
        'No lo registres en Mostrador: ya está cobrado y el panel lo descuenta solo.',
      ],
      asks: [
        'preparar un pedido',
        'pedido para recoger en tienda',
        'entregar un pedido a un cliente',
        'un cliente viene a recoger su pedido',
        'avisar al cliente de que su pedido está listo',
        'ver los pedidos de la web',
        'imprimir un pedido',
      ],
    },
    {
      id: 'pedido-envio',
      title: 'Enviar un pedido a domicilio',
      summary:
        'Preparas el paquete, haces la etiqueta y se lo das al transportista. El cliente recibe el seguimiento por correo.',
      place: 'Pedidos web → el pedido → Envío',
      href: '/admin/envios',
      permission: 'orders.fulfill',
      steps: [
        'Abre el pedido y pulsa «Empezar a preparar».',
        'Embala los perfumes y comprueba en «Envío» el peso y el transportista que eligió el cliente.',
        'Si el transportista está conectado, pulsa «Ver tarifas reales», después «Crear etiqueta» en el que eligió el cliente y «Descargar etiqueta (A6)».',
        'Si no lo está, haz la etiqueta en la web del transportista, escribe el «Nº de seguimiento» y pulsa «Apuntar envío».',
        'Pega la etiqueta y pide la recogida, o llévalo a un punto y pulsa «Lo he dejado en el punto».',
        'Si el pedido no pasa solo a «Enviado» cuando sale el paquete, pulsa «Marcar enviado».',
      ],
      figures: [
        {
          shot: 'pedido-envio',
          caption: 'El bloque «Envío» de un pedido a domicilio.',
          after: 6,
        },
      ],
      tips: [
        'No pulses «Marcar enviado» hasta que el paquete haya salido: el cliente recibe el correo en ese momento.',
        'Si te equivocas de etiqueta, usa «Cancelar la etiqueta» antes de que la recojan.',
      ],
      asks: [
        'enviar un pedido',
        'hacer la etiqueta de envío',
        'poner el número de seguimiento',
        'pedir la recogida al transportista',
        'marcar un pedido como enviado',
        'imprimir la etiqueta del paquete',
        'cancelar una etiqueta de envío',
      ],
    },
    {
      id: 'seguimiento-envios',
      title: 'Seguir los paquetes que has enviado',
      summary:
        'Una pantalla con todos los envíos y lo que hay que hacer con cada uno.',
      place: 'Envíos → Seguimiento',
      href: '/admin/envios',
      permission: 'orders.view',
      steps: [
        'En el menú, pulsa Envíos.',
        'Mira «Por hacer»: pedidos sin etiqueta, paquetes por entregar e incidencias.',
        'Pulsa un contador para ver solo esos paquetes.',
        'Para buscar uno, escribe el número del pedido o el de seguimiento.',
      ],
      figures: [
        {
          shot: 'envios',
          caption: 'Seguimiento de envíos.',
          after: 4,
        },
      ],
      asks: [
        'dónde está el paquete de un cliente',
        'seguimiento de los envíos',
        'un pedido no ha llegado',
        'un cliente pregunta por su envío',
        'incidencias de un envío',
      ],
    },
    {
      id: 'devolucion-web',
      title: 'Devolver el dinero de un pedido web',
      summary:
        'El dinero vuelve a la misma tarjeta. Lo hace el banco: hasta que no lo acepta, el pedido no cambia.',
      place: 'Pedidos web → el pedido → Devoluciones',
      href: '/admin/pedidos',
      permission: 'orders.refund',
      steps: [
        'Abre el pedido y baja hasta «Devoluciones».',
        'Si no lo has entregado, usa «Cancelar y devolver el dinero»: el pedido se anula y las unidades vuelven a la tienda.',
        'Si ya lo tiene el cliente, espera a que lo devuelva y compruébalo. Después usa «Devolver todo» o «Devolver una parte».',
        'Comprueba el importe y confirma con «Pedir la devolución».',
        'Espera la respuesta del banco. Cuando la acepta, sale la devolución en el pedido.',
      ],
      tips: [
        'Si solo devuelve un artículo de un pedido con descuento, devuelve el precio menos su parte del descuento.',
        'Al devolver el dinero de un pedido ya entregado, el frasco no vuelve solo al stock. Si está precintado, súmalo en Inventario → «Movimiento» → «Devolución».',
      ],
      problems: [
        {
          message: 'Sin respuesta del banco',
          solution:
            'No la repitas. Entra en el portal del banco (Redsys), busca el cobro por su referencia y elige «Consta hecha en el portal» o «No consta en el portal».',
        },
      ],
      asks: [
        'cómo se hace una devolución',
        'devolver el dinero a un cliente',
        'cancelar un pedido de la web',
        'reembolsar un pedido',
        'el cliente quiere devolver un pedido',
        'devolver solo una parte de un pedido',
        'anular un pedido',
      ],
    },
    {
      id: 'pedido-problemas',
      title: 'Pedidos sin pagar y cobros con incidencia',
      summary:
        'Un pedido sin pagar guarda sus unidades 30 minutos y luego las suelta solo. Una incidencia es un cobro que no cuadra.',
      place: 'Pedidos web → el pedido',
      href: '/admin/pedidos',
      permission: 'orders.refund',
      steps: [
        'Si un pedido espera el pago, no hagas nada: si no paga, las unidades vuelven solas a la tienda.',
        'Si necesitas ya esas unidades, abre el pedido y pulsa «Liberar la reserva». El cliente ya no podrá pagarlo.',
        'Si un pedido está en incidencias, mira en el portal del banco si el cobro existe y es del importe correcto.',
        'Si es correcto, pulsa «Dar por pagado» y prepáralo.',
        'Si no lo es, devuelve el dinero en «Devoluciones».',
      ],
      asks: [
        'un pedido está sin pagar',
        'liberar la reserva de un pedido',
        'incidencia de pago',
        'el cliente dice que ha pagado y no sale',
        'un cobro no cuadra',
        'dar un pedido por pagado',
      ],
    },
    {
      id: 'pesos',
      title: 'Poner el peso de los perfumes',
      summary:
        'Sin peso, un perfume no se puede enviar: en la web solo se ofrece recogerlo en la tienda.',
      place: 'Envíos → Pesos de los formatos',
      href: '/admin/envios/pesos',
      permission: 'catalog.edit',
      steps: [
        'Pesa en una báscula de cocina un frasco de cada tamaño, dentro de su caja.',
        'En Envíos, abre «Pesos de los formatos».',
        'En «Rellenar los vacíos por tamaño», escribe los gramos de cada tamaño y pulsa «Rellenar vacíos».',
        'Corrige los que tengan una caja o un frasco especial.',
        'Pulsa «Guardar pesos».',
      ],
      asks: [
        'poner el peso de un perfume',
        'un perfume no se puede enviar a domicilio',
        'solo sale recogida en tienda',
        'cuánto pesa un perfume',
      ],
    },
  ],
};

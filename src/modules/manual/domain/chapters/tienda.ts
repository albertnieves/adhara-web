import type { Chapter } from '../types';

export const TIENDA: Chapter = {
  id: 'tienda',
  title: 'La tienda: ventas y existencias',
  intro:
    'La web y el local venden las mismas unidades. Por eso el número del panel tiene que ser el de la estantería: cada venta, cada caja que llega y cada frasco roto se apunta. Nada se borra; si te equivocas, se corrige con otro apunte.',
  guides: [
    {
      id: 'vender',
      title: 'Registrar una venta del local',
      summary:
        'Cobras como siempre, en la caja o el TPV, y lo registras aquí para descontar las unidades. El panel no imprime tickets ni cobra.',
      place: 'Mostrador',
      href: '/admin/mostrador',
      permission: 'inventory.sell_in_store',
      steps: [
        'En el menú, pulsa Mostrador. Arriba tiene que estar marcado «Venta».',
        'Escanea el código de barras o escribe el nombre en «Añadir perfume» y púlsalo en la lista.',
        'Con + y − ajusta las unidades. Repite con cada perfume.',
        'Si has hecho un descuento, escribe en «Precio/ud.» lo que has cobrado por unidad.',
        'Comprueba que el «Total cobrado» es el de la caja y escribe el número del ticket.',
        'Pulsa el botón «Descontar», que dice cuántas unidades salen.',
      ],
      figures: [
        {
          shot: 'mostrador',
          caption: 'Una venta con dos perfumes, lista para registrar.',
          after: 6,
        },
      ],
      problems: [
        {
          message:
            'No hay unidades suficientes en el sistema para las líneas en rojo.',
          solution:
            'Si tienes el frasco en la mano, el número del panel está mal. Haz un recuento de ese perfume y vuelve a la venta.',
        },
        {
          message:
            'El precio cobrado no puede superar el PVP: solo se aplican descuentos.',
          solution:
            'Revisa el precio que has escrito. Si el PVP ha subido, cámbialo antes en su ficha.',
        },
      ],
      asks: [
        'registrar una venta',
        'vender un perfume en la tienda',
        'cobrar a un cliente en el mostrador',
        'descontar una venta',
        'vender con descuento en la tienda',
        'usar el lector de códigos de barras',
        'apuntar lo que he vendido',
      ],
    },
    {
      id: 'devolucion-tienda',
      title: 'Registrar una devolución en el local',
      summary:
        'Cuando un cliente devuelve en la tienda un perfume que compró en la tienda.',
      place: 'Mostrador → Devolución',
      href: '/admin/mostrador',
      permission: 'inventory.sell_in_store',
      steps: [
        'Comprueba que el perfume está precintado y pide el ticket.',
        'Devuelve el dinero en la caja o el TPV.',
        'En Mostrador, pulsa «Devolución».',
        'Añade el perfume, las unidades y el precio que se le devuelve.',
        'Pulsa el botón «Devolver … al stock». Las unidades vuelven a estar a la venta.',
      ],
      tips: [
        'Si el perfume vuelve abierto o dañado, no lo devuelvas al stock así: en Inventario → «Movimiento», elige «Devolución dañada».',
        'Si lo compró en la web, no va por aquí: mira «Devolver el dinero de un pedido web».',
      ],
      asks: [
        'devolución en la tienda',
        'un cliente devuelve un perfume en la tienda',
        'cambio de un perfume en el mostrador',
        'devolver un perfume al stock',
      ],
    },
    {
      id: 'ver-stock',
      title: 'Saber cuántas unidades quedan',
      summary:
        '«En tienda» es lo que hay en la estantería. «Reservado» es lo que ya está comprado en la web y sin entregar. «Disponible» es lo que puedes vender.',
      place: 'Inventario',
      href: '/admin/inventario',
      permission: 'inventory.view',
      product: { page: 'inventario' },
      steps: [
        'En el menú, pulsa Inventario.',
        'Escribe el nombre o la marca en el buscador.',
        'Mira la columna «Disponible»: es lo que puedes vender.',
        'Para ver solo lo que falta, pulsa «Bajo o agotado».',
      ],
      figures: [
        {
          shot: 'inventario',
          caption: 'Inventario: unidades y botones de cada formato.',
          after: 4,
        },
      ],
      tips: [
        'Más rápido: pregúntaselo al ayudante. «¿Cuánto queda de 9PM?» o «¿Qué está agotado?».',
      ],
      asks: [
        'cuántas unidades quedan',
        'ver el stock',
        'consultar el inventario',
        'qué significa reservado',
        'qué significa disponible',
        'ver los agotados',
      ],
    },
    {
      id: 'recibir',
      title: 'Registrar mercancía que llega',
      summary:
        'Para cajas que llegan sin un pedido hecho en Compras. Si lo hiciste en Compras, recíbelo allí.',
      place: 'Inventario → Movimiento',
      href: '/admin/inventario',
      permission: 'inventory.receive',
      product: { page: 'inventario' },
      steps: [
        'Cuenta las unidades y comprueba que ninguna está rota.',
        'En Inventario, busca el perfume y pulsa «Movimiento» en su fila.',
        'En «Tipo», deja «Recepción de mercancía».',
        'Escribe las «Unidades» que han llegado.',
        'En «Referencia», escribe el número del albarán.',
        'Pulsa «Registrar». Abajo sale un aviso con lo que hay ahora.',
      ],
      figures: [
        {
          shot: 'movimiento',
          caption: 'Panel para registrar un movimiento.',
          after: 6,
        },
      ],
      tips: [
        'Con el ayudante lo haces en una frase: «Han entrado 6 de 9AM, 4 de Aloha y 3 de Uhud». Te lo enseña y confirmas.',
      ],
      asks: [
        'ha llegado mercancía',
        'añadir stock a un perfume',
        'sumar unidades',
        'registrar una entrada',
        'recibir mercancía sin pedido',
        'reponer unidades en el panel',
        'añadir unidades',
      ],
    },
    {
      id: 'recuento',
      title: 'Hacer un recuento',
      summary:
        'Cuando el número del panel no coincide con lo que hay. Escribes lo que has contado y el panel calcula la diferencia.',
      place: 'Inventario → Recuento',
      href: '/admin/inventario',
      permission: 'inventory.stocktake',
      product: { page: 'inventario' },
      steps: [
        'Cuenta los frascos de ese perfume y tamaño, en la estantería y en el almacén. Incluye los apartados para pedidos web.',
        'En Inventario, busca el perfume y pulsa «Recuento» en su fila.',
        'Escribe en «Unidades contadas» lo que hay de verdad.',
        'En «Nota», apunta el motivo si lo sabes.',
        'Pulsa «Guardar recuento».',
      ],
      figures: [
        {
          shot: 'recuento',
          caption: 'Panel de recuento.',
          after: 5,
        },
      ],
      tips: [
        'Haz una marca cada semana en vez de toda la tienda de golpe: en dos meses lo has revisado todo.',
        'Con el ayudante: «De 9PM hay 4».',
      ],
      asks: [
        'hacer inventario',
        'hacer un recuento',
        'el stock no coincide',
        'corregir las unidades de un perfume',
        'el panel dice que hay más de las que tengo',
        'cambiar el stock de un perfume',
      ],
    },
    {
      id: 'rotura',
      title: 'Apuntar un frasco roto, perdido o para probador',
      summary:
        'Las unidades que salen sin venderse también se descuentan, con su motivo.',
      place: 'Inventario → Movimiento',
      href: '/admin/inventario',
      permission: 'inventory.adjust',
      product: { page: 'inventario' },
      steps: [
        'En Inventario, busca el perfume y pulsa «Movimiento» en su fila.',
        'En «Tipo», elige «Merma o rotura» si se ha roto o perdido, o «Probador» si es para que los clientes lo prueben.',
        'Escribe las «Unidades», siempre en positivo.',
        'Escribe el «Motivo (obligatorio)», si te lo pide.',
        'Pulsa «Registrar».',
      ],
      tips: [
        'Con el ayudante: «Retira 1 de Pharaoh, roto» o «Quita 1 de 9AM para tester».',
      ],
      asks: [
        'se ha roto un perfume',
        'registrar una rotura',
        'abrir un tester',
        'sacar un perfume de probador',
        'falta un perfume o lo han robado',
        'quitar unidades',
        'registrar una merma',
      ],
    },
    {
      id: 'aviso-stock',
      title: 'Avisar cuando queden pocas unidades',
      summary:
        'Pon a cada perfume un mínimo. Al llegar a él, sale en Inicio y en Reposición.',
      place: 'Inventario → Alerta',
      href: '/admin/inventario',
      permission: 'inventory.adjust',
      product: { page: 'inventario' },
      steps: [
        'En Inventario, busca el perfume y pulsa «Alerta» en su fila.',
        'Escribe el número en «Avisar cuando queden».',
        'Pulsa «Guardar».',
      ],
      tips: [
        'Para los que más se venden, un aviso de 3 o 4 da tiempo a pedir antes de quedarte sin nada.',
        'Con el ayudante: «Avisa cuando queden 3 de 9PM».',
      ],
      asks: [
        'poner un aviso de stock bajo',
        'que me avise cuando queden pocos',
        'poner un mínimo de unidades',
        'cambiar la alerta de un perfume',
      ],
    },
    {
      id: 'movimientos',
      title: 'Ver qué ha pasado con un perfume',
      summary:
        'El historial de todas las entradas y salidas, con fecha, motivo y cuántas quedaron. No se puede borrar.',
      place: 'Movimientos',
      href: '/admin/movimientos',
      permission: 'inventory.view',
      steps: [
        'En el menú, pulsa Movimientos.',
        'Filtra por «Tipo» y por fechas («Desde» y «Hasta») y pulsa «Filtrar».',
        'Lee la fila: cuánto cambió y cuántas quedaron.',
        'Para llevártelo a Excel, pulsa «Exportar CSV».',
      ],
      tips: [
        'Si te has equivocado en un apunte, no se borra: haz un recuento con el número correcto.',
        'Con el ayudante: «¿Qué entró ayer?». Y si el error lo has hecho con él hace menos de 30 minutos: «Deshaz lo último».',
      ],
      asks: [
        'ver el historial de un perfume',
        'ver los movimientos',
        'por qué ha bajado el stock',
        'me he equivocado al registrar unidades',
        'borrar un movimiento',
        'corregir un error de stock',
        'exportar los movimientos a excel',
      ],
    },
    {
      id: 'reposicion',
      title: 'Saber qué hay que pedir',
      summary:
        'El panel mira lo que queda, lo que se vende y lo que tarda cada proveedor, y propone cantidades. No compra nada solo.',
      place: 'Reposición',
      href: '/admin/reposicion',
      permission: 'inventory.view',
      steps: [
        'En el menú, pulsa Reposición.',
        'Empieza por «Urgente» y sigue por «Aviso». Cada línea dice el motivo.',
        'En «Proponer pedidos», ajusta las unidades si no estás de acuerdo.',
        'Pulsa «Crear borradores de pedido». Se crea un borrador por proveedor, que puedes revisar en Compras.',
      ],
      figures: [
        {
          shot: 'reposicion',
          caption: 'Propuestas de compra y avisos.',
          after: 4,
        },
      ],
      tips: [
        'Crear el borrador no avisa al proveedor: el pedido lo mandas tú, como siempre.',
      ],
      asks: [
        'qué tengo que pedir al proveedor',
        'reponer perfumes agotados',
        'propuestas de compra',
        'cómo funciona la reposición',
      ],
    },
    {
      id: 'pedir-proveedor',
      title: 'Hacer un pedido a un proveedor',
      summary:
        'Apunta lo que pides para saber qué está en camino y recibirlo con dos clics.',
      place: 'Compras',
      href: '/admin/compras',
      permission: 'purchasing.manage',
      steps: [
        'En el menú, pulsa Compras.',
        'En «Nuevo pedido», elige el «Proveedor» y, si la sabes, la «Llegada prevista».',
        'Pulsa «Crear borrador». Se abre el pedido.',
        'En «Añadir perfume al pedido», busca cada perfume y escribe unidades y coste sin IVA.',
        'Pulsa «Guardar líneas».',
        'Envía el pedido al proveedor por su correo o su web. «Imprimir pedido» te da una hoja para adjuntar.',
        'Cuando lo hayas enviado, pulsa «Marcar como pedido».',
      ],
      figures: [
        {
          shot: 'compra',
          caption: 'Un pedido a proveedor ya hecho, pendiente de recibir.',
          after: 7,
        },
      ],
      asks: [
        'hacer un pedido al proveedor',
        'comprar perfumes',
        'crear un pedido de compra',
        'pedir mercancía',
        'imprimir el pedido del proveedor',
      ],
    },
    {
      id: 'recibir-pedido',
      title: 'Recibir un pedido de un proveedor',
      summary:
        'Al recibirlo aquí, las unidades se suman solas al stock y queda apuntado lo que falta.',
      place: 'Compras → el pedido → Recibir mercancía',
      href: '/admin/compras',
      permission: 'purchasing.manage',
      steps: [
        'En Compras, abre el pedido que ha llegado.',
        'Ve a «Recibir mercancía». Cada línea trae lo que falta por llegar.',
        'Cuenta lo que hay en la caja y corrige «Llega ahora» si viene menos.',
        'Escribe el número en «Albarán».',
        'Deja marcada la casilla del coste si el precio de compra es el del pedido.',
        'Pulsa «Registrar recepción». Lo que falte queda pendiente para otra entrega.',
      ],
      figures: [
        {
          shot: 'recepcion',
          caption: 'Recibir la mercancía de un pedido.',
          after: 6,
        },
      ],
      tips: [
        'Si lo que falta no va a llegar, pulsa «Cerrar con faltas».',
        'No lo registres también en Inventario: se sumaría dos veces.',
      ],
      asks: [
        'recibir un pedido del proveedor',
        'ha llegado el pedido del proveedor',
        'recibir mercancía de una compra',
        'el pedido ha llegado incompleto',
        'faltan unidades en la caja',
      ],
    },
    {
      id: 'proveedores',
      title: 'Añadir un proveedor',
      summary: 'Con su contacto, cuánto tarda y qué perfumes te vende.',
      place: 'Compras → Proveedores',
      href: '/admin/compras/proveedores',
      permission: 'purchasing.manage',
      steps: [
        'En Compras, pulsa «Proveedores».',
        'En «Nuevo proveedor», escribe el nombre y el contacto.',
        'En «Plazo habitual (días)», escribe cuánto tarda en llegar un pedido.',
        'Pulsa «Crear proveedor».',
        'Abre su ficha y asígnale sus perfumes, uno a uno o con «Asignar por marca».',
      ],
      tips: [
        'Sin plazo ni perfumes asignados, Reposición no puede proponer cantidades de ese proveedor.',
      ],
      asks: [
        'añadir un proveedor',
        'cambiar los datos de un proveedor',
        'asignar perfumes a un proveedor',
        'plazo de entrega del proveedor',
      ],
    },
  ],
};

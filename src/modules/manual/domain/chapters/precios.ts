import type { Chapter } from '../types';

export const PRECIOS: Chapter = {
  id: 'precios',
  title: 'Precios, rebajas y etiquetas',
  intro:
    'El PVP siempre lleva el IVA incluido. Ningún precio cambia al escribirlo: primero se revisa y después se aplica. Así el panel avisa si te has equivocado de número o si vas a vender por debajo del coste.',
  guides: [
    {
      id: 'cambiar-precio',
      title: 'Cambiar el precio de un perfume',
      summary: 'Se hace en dos pasos: revisar y aplicar.',
      place: 'Catálogo → ficha del perfume → Formatos y PVP',
      href: '/admin/catalogo',
      permission: 'pricing.edit_retail',
      product: { page: 'ficha', section: 'formatos' },
      steps: [
        'Abre la ficha del perfume y ve a «Formatos y PVP».',
        'En la tarjeta del tamaño, escribe el precio nuevo en «PVP (IVA incl.)». Usa coma para los céntimos: 39,90.',
        'Deja vacío «Precio anterior»: es solo para rebajas.',
        'Pulsa «Revisar PVP». Si hay avisos, léelos y márcalos para confirmar que estás de acuerdo.',
        'Pulsa «Aplicar PVP revisado». La tienda enseña ya el precio nuevo.',
      ],
      figures: [
        {
          shot: 'precio',
          caption: 'Revisar y aplicar el precio de un formato.',
          after: 5,
        },
      ],
      tips: [
        'Imprime la etiqueta nueva: «Etiquetas de precio», arriba en la ficha.',
        'Los pedidos ya hechos conservan el precio que pagó el cliente.',
      ],
      problems: [
        {
          message: 'La revisión ha caducado. Vuelve a revisar.',
          solution:
            'Han pasado más de 15 minutos. Pulsa otra vez «Revisar PVP» y aplica.',
        },
        {
          message: 'Es un cambio de precio grande (20 % o más).',
          solution:
            'Es un aviso por si te has equivocado de número. Si es correcto, márcalo y aplica.',
        },
        {
          message: 'El PVP queda por debajo del coste.',
          solution:
            'Venderías perdiendo dinero. Revisa el precio y el coste antes de confirmar.',
        },
      ],
      asks: [
        'cambiar el precio de un perfume',
        'cambiar precios',
        'poner un perfume a 30 euros',
        'subir el precio',
        'bajar el precio de un perfume',
        'poner precio a un perfume',
        'el precio está mal',
        'no me deja cambiar el precio',
        'modificar el pvp',
      ],
    },
    {
      id: 'rebajar',
      title: 'Poner un perfume de rebaja',
      summary:
        'En la tienda sale el precio anterior tachado y el nuevo al lado. La ley obliga a que el tachado no supere el precio más bajo de los últimos 30 días; el panel lo comprueba.',
      place: 'Catálogo → ficha del perfume → Formatos y PVP',
      href: '/admin/catalogo',
      permission: 'pricing.edit_retail',
      product: { page: 'ficha', section: 'formatos' },
      steps: [
        'Abre la ficha del perfume y ve a «Formatos y PVP».',
        'Escribe en «PVP (IVA incl.)» el precio rebajado.',
        'Escribe en «Precio anterior» el que tenía antes.',
        'Pulsa «Revisar PVP», marca los avisos si los hay y pulsa «Aplicar PVP revisado».',
        'Para acabar la rebaja, vuelve a poner el precio de siempre en «PVP (IVA incl.)», borra «Precio anterior», revisa y aplica.',
      ],
      tips: [
        'Para rebajar varios a la vez, pídeselo al ayudante: «Rebaja un 15 % los perfumes de otoño» o «Rebaja un 10 % a todo Lattafa». Te enseña la lista antes de cambiar nada.',
        'Para acabarla: «Quita la rebaja de otoño».',
        'Un descuento por comprar más de cierto importe no es una rebaja: es una promoción (capítulo «Descuentos»).',
      ],
      problems: [
        {
          message:
            'No hay historial de 30 días: no se puede anunciar una rebaja todavía (Ómnibus).',
          solution:
            'El perfume lleva menos de 30 días con precio. Puedes bajar el PVP, pero sin precio tachado.',
        },
        {
          message:
            'El precio anterior supera el PVP más bajo de los últimos 30 días (Ómnibus).',
          solution:
            'Escribe como «Precio anterior» el más bajo que ha tenido en los últimos 30 días.',
        },
      ],
      asks: [
        'poner un perfume en rebaja',
        'rebajar un perfume',
        'hacer una oferta en un perfume',
        'poner el precio tachado',
        'quitar la rebaja de un perfume',
        'acabar las rebajas',
        'precio anterior ómnibus',
      ],
    },
    {
      id: 'cambiar-precios-varios',
      title: 'Cambiar muchos precios a la vez',
      summary:
        'Sube, baja o redondea el precio de una marca o de todo el catálogo, con una lista para revisar antes.',
      place: 'Catálogo → Cambiar precios',
      href: '/admin/catalogo/precios',
      permission: 'pricing.edit_retail',
      steps: [
        'En Catálogo, pulsa «Cambiar precios».',
        'Elige la «Marca» o deja «Todas», y en «Perfumes», si quieres solo los publicados.',
        'En «Ajuste», elige «Porcentaje», «Importe fijo» o «Solo redondear».',
        'Escribe cuánto: +5 para subir, -10 para bajar.',
        'En «Redondeo», elige si quieres que acaben en ,95 o en euros enteros.',
        'Pulsa «Revisar cambios». Sale la lista con el precio actual y el nuevo.',
        'Desmarca los que no quieras tocar y confirma los avisos.',
        'Pulsa el botón «Aplicar», que dice cuántos precios vas a cambiar.',
      ],
      figures: [
        {
          shot: 'precios',
          caption: 'Lista de cambios antes de aplicarlos.',
          after: 8,
        },
      ],
      tips: [
        'Los perfumes que están de rebaja no entran: se cambian en su ficha.',
        'Al terminar, pulsa «Imprimir etiquetas nuevas».',
      ],
      asks: [
        'subir los precios de una marca',
        'cambiar todos los precios a la vez',
        'subir un 5 % los precios',
        'bajar los precios de todo el catálogo',
        'redondear los precios',
      ],
    },
    {
      id: 'coste',
      title: 'Registrar lo que te cuesta un perfume',
      summary:
        'El coste es lo que pagas al proveedor, sin IVA. Es interno: no sale nunca en la tienda. Con él, el panel calcula tu margen.',
      place: 'Catálogo → ficha del perfume → Formatos y PVP',
      href: '/admin/catalogo',
      permission: 'pricing.edit_cost',
      product: { page: 'ficha', section: 'formatos' },
      steps: [
        'Abre la ficha del perfume y ve a «Formatos y PVP».',
        'En «Coste y margen», escribe el coste sin IVA de una unidad.',
        'En «Nota», apunta la factura o el albarán.',
        'Pulsa «Registrar coste». El margen se recalcula.',
      ],
      tips: [
        'Cada coste queda guardado con su fecha: el nuevo no borra los anteriores.',
        'Al recibir un pedido en Compras puedes actualizar el coste sin venir aquí.',
      ],
      asks: [
        'poner el coste de un perfume',
        'cuánto gano con un perfume',
        'ver el margen de un perfume',
        'registrar el precio de compra',
        'cambiar lo que me cuesta un perfume',
      ],
    },
    {
      id: 'etiquetas',
      title: 'Imprimir etiquetas de precio',
      summary:
        'Etiquetas para la estantería, en hojas adhesivas A4 de 3 × 7 (63,5 × 38,1 mm) o en papel normal para recortar.',
      place: 'Catálogo → Etiquetas',
      href: '/admin/catalogo/etiquetas',
      permission: 'catalog.edit',
      steps: [
        'En Catálogo, pulsa «Etiquetas». Para un solo perfume, abre su ficha y pulsa «Etiquetas de precio».',
        'Elige la «Marca» y qué «Perfumes» quieres, y pulsa «Aplicar».',
        'Si usas hojas adhesivas, marca «Hoja adhesiva (sin líneas de corte)».',
        'Pulsa el botón «Imprimir», que dice cuántas etiquetas salen.',
        'En la ventana de la impresora, elige A4, escala 100 % y sin encabezados.',
      ],
      figures: [
        {
          shot: 'etiquetas',
          caption: 'Etiquetas listas para imprimir.',
          after: 4,
        },
      ],
      tips: [
        'Prueba primero en papel normal y ponlo a contraluz sobre la hoja adhesiva para ver si cuadra.',
      ],
      asks: [
        'imprimir etiquetas de precio',
        'etiquetas para la estantería',
        'sacar la etiqueta de un perfume',
        'las etiquetas salen descuadradas',
      ],
    },
  ],
};

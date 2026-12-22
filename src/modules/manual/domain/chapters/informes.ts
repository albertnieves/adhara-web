import type { Chapter } from '../types';

export const INFORMES: Chapter = {
  id: 'informes',
  title: 'Informes',
  intro:
    'Son de solo lectura: puedes mirarlos sin miedo a cambiar nada. Los importes a coste no llevan IVA.',
  guides: [
    {
      id: 'informe-dia',
      title: 'Leer el informe del día',
      summary:
        'Un resumen de lo que hay que hacer, lo que se ha movido y lo que está agotado.',
      place: 'Ayudante',
      href: '/admin/asistente',
      permission: 'inventory.view',
      steps: [
        'En el menú, pulsa Ayudante. A la izquierda está el informe de hoy.',
        'Empieza por «Qué hay que hacer»: cada línea se pulsa y te lleva a su pantalla.',
        'Mira «Actividad del día» para ver las entradas y las ventas.',
        'Pulsa «Ayer» para ver el del día anterior.',
      ],
      figures: [
        {
          shot: 'informe',
          caption: 'El informe del día.',
          after: 4,
        },
      ],
      asks: [
        'ver el informe del día',
        'resumen de hoy',
        'qué está pendiente',
        'informe de ayer',
      ],
    },
    {
      id: 'mas-vendidos',
      title: 'Ver qué se vende y qué no',
      summary:
        'Los más vendidos, los que llevan tiempo parados y cuánto dinero tienes en ellos.',
      place: 'Informes → Rotación e inmovilizado',
      href: '/admin/informes/rotacion',
      permission: 'reports.view',
      steps: [
        'En Informes, abre «Rotación e inmovilizado».',
        'Elige el periodo: 30, 90, 180 o 365 días.',
        'Mira «Más vendidos» para saber qué no puede faltar.',
        'Mira «Sin ventas en el periodo» para decidir qué rebajar o no volver a pedir.',
      ],
      tips: [
        'El panel cuenta como venta lo que registras en Mostrador y los pedidos web entregados. Si no apuntas las ventas del local, este informe se equivoca.',
        'Con el ayudante: «¿Qué se vendió más esta semana?».',
      ],
      asks: [
        'los perfumes más vendidos',
        'qué perfumes no se venden',
        'ver las ventas del mes',
        'cuánto he vendido',
        'rotación del stock',
      ],
    },
    {
      id: 'gestoria',
      title: 'Sacar el inventario del mes para la gestoría',
      summary:
        'Lo que había al empezar el mes, lo que entró, lo que salió y lo que queda, con su valor.',
      place: 'Informes → Existencias y cierre mensual',
      href: '/admin/informes/inventario',
      permission: 'reports.view',
      steps: [
        'En Informes, abre «Existencias y cierre mensual».',
        'Con «Anterior» llegas al mes que te piden.',
        'Revisa que no haya nada raro: perfumes en negativo o sin coste.',
        'Pulsa «CSV para la gestoría» y manda el archivo.',
      ],
      asks: [
        'informe para la gestoría',
        'cierre del mes',
        'valor del inventario',
        'inventario a final de año',
        'cuánto dinero tengo en stock',
      ],
    },
    {
      id: 'margenes',
      title: 'Ver lo que ganas con cada marca',
      summary:
        'El margen es el precio sin IVA menos lo que te cuesta. No incluye descuentos, envíos ni comisiones.',
      place: 'Informes → Márgenes',
      href: '/admin/informes/margenes',
      permission: 'pricing.view_cost',
      steps: [
        'En Informes, abre «Márgenes».',
        'Mira «Por marca» para comparar unas con otras.',
        'Revisa «Por debajo del margen mínimo» y los formatos sin coste, si los hay.',
      ],
      asks: [
        'cuánto gano con cada marca',
        'ver los márgenes',
        'beneficio de los perfumes',
        'perfumes con poco margen',
      ],
    },
    {
      id: 'auditoria',
      title: 'Saber quién ha hecho un cambio',
      summary:
        'El registro de lo que hace cada persona. Nadie lo puede cambiar.',
      place: 'Informes → Auditoría',
      href: '/admin/informes/auditoria',
      permission: 'reports.view',
      steps: [
        'En Informes, abre «Auditoría».',
        'Filtra por «Área», por «Persona» y por fechas, y pulsa «Filtrar».',
        'Lee la fila: quién, cuándo y qué cambió.',
      ],
      asks: [
        'quién ha cambiado un precio',
        'quién ha hecho un cambio',
        'ver el registro de cambios',
        'auditoría del panel',
      ],
    },
  ],
};

import type { Permission } from '@/modules/auth';
import { ADMINISTRACION } from './chapters/administracion';
import { AYUDANTE } from './chapters/ayudante';
import { CATALOGO } from './chapters/catalogo';
import { CLIENTES } from './chapters/clientes';
import { CONTENIDO } from './chapters/contenido';
import { DESCUENTOS } from './chapters/descuentos';
import { EMPEZAR } from './chapters/empezar';
import { INFORMES } from './chapters/informes';
import { PEDIDOS } from './chapters/pedidos';
import { PRECIOS } from './chapters/precios';
import { TIENDA } from './chapters/tienda';
import type { Chapter, Guide } from './types';

/** El manual entero, en el orden del PDF. */
export const CHAPTERS: readonly Chapter[] = [
  EMPEZAR,
  CATALOGO,
  PRECIOS,
  TIENDA,
  PEDIDOS,
  CLIENTES,
  DESCUENTOS,
  CONTENIDO,
  INFORMES,
  AYUDANTE,
  ADMINISTRACION,
];

export const GUIDES: readonly Guide[] = CHAPTERS.flatMap((c) => c.guides);

export function guideById(id: string): Guide | undefined {
  return GUIDES.find((guide) => guide.id === id);
}

/** Qué puede hacer cada rol, para la tabla del PDF. */
export const ROLE_TABLE: readonly { what: string; permission: Permission }[] = [
  { what: 'Ver existencias y movimientos', permission: 'inventory.view' },
  { what: 'Ver pedidos y mensajes', permission: 'orders.view' },
  { what: 'Usar el ayudante', permission: 'agent.use' },
  { what: 'Registrar ventas y mercancía', permission: 'inventory.receive' },
  { what: 'Crear, editar y publicar perfumes', permission: 'catalog.publish' },
  { what: 'Cambiar precios y ver costes', permission: 'pricing.edit_retail' },
  { what: 'Preparar pedidos y devolver dinero', permission: 'orders.refund' },
  { what: 'Ver clientes y responder mensajes', permission: 'messages.reply' },
  { what: 'Descuentos, portada e informes', permission: 'promotions.manage' },
  {
    what: 'Horario, transportistas y ajustes',
    permission: 'settings.manage',
  },
  { what: 'Dar y quitar acceso al equipo', permission: 'staff.manage' },
];

/** Palabras del panel que no se usan en la calle. */
export const GLOSSARY: readonly { term: string; meaning: string }[] = [
  {
    term: 'Albarán',
    meaning: 'El papel que viene en la caja con lo que trae.',
  },
  {
    term: 'Borrador',
    meaning: 'Algo que está a medias y que los clientes aún no ven.',
  },
  {
    term: 'CSV',
    meaning: 'Un archivo de tabla que abre Excel.',
  },
  {
    term: 'Disponible',
    meaning: 'Lo que se puede vender: lo que hay menos lo reservado.',
  },
  {
    term: 'EAN',
    meaning: 'El número del código de barras de la caja.',
  },
  {
    term: 'Formato',
    meaning: 'Cada tamaño de un perfume: 50 ml, 100 ml…',
  },
  { term: 'Merma', meaning: 'Unidades que se rompen, caducan o se pierden.' },
  {
    term: 'Ómnibus',
    meaning:
      'La ley que obliga a que el precio tachado sea el más bajo de los últimos 30 días.',
  },
  { term: 'PVP', meaning: 'El precio que paga el cliente, con IVA.' },
  {
    term: 'Reservado',
    meaning: 'Comprado en la web y todavía sin entregar.',
  },
  { term: 'SKU', meaning: 'Tu referencia interna de un formato.' },
  { term: 'TPV', meaning: 'El datáfono, o el pago con tarjeta de la web.' },
];

import type { Chapter } from '../types';

export const ADMINISTRACION: Chapter = {
  id: 'administracion',
  title: 'Ajustes de la tienda',
  intro:
    'Solo para quien tiene el rol «Administrador del sistema». Si no ves estas secciones en tu menú, es que no te hacen falta para el trabajo diario.',
  guides: [
    {
      id: 'datos-tienda',
      title: 'Cambiar el horario, el teléfono o la dirección',
      summary: 'Lo que sale en la web. Un campo vacío no se enseña.',
      place: 'Configuración',
      href: '/admin/configuracion',
      permission: 'settings.manage',
      steps: [
        'En el menú, pulsa Configuración.',
        'Cambia lo que haga falta: «Horarios», «Teléfono», «Correo de contacto», «Dirección», Instagram o Facebook.',
        'Pulsa «Guardar borrador» y míralo en «Vista previa del borrador».',
        'Pulsa «Publicar revisión guardada».',
      ],
      asks: [
        'cambiar el horario de la tienda',
        'cambiar el teléfono',
        'cambiar la dirección de la tienda',
        'poner el instagram en la web',
        'cambiar el correo de contacto',
        'cerramos por vacaciones',
      ],
    },
    {
      id: 'transportistas',
      title: 'Encender, apagar o cambiar un transportista',
      summary: 'Lo que el cliente puede elegir al pagar, y a qué precio.',
      place: 'Envíos → Transportistas y tarifas',
      href: '/admin/envios/transportistas',
      permission: 'settings.manage',
      steps: [
        'En Envíos, abre «Transportistas y tarifas».',
        'Para que un servicio salga o no al pagar, pulsa «Encender» o «Apagar» en su fila.',
        'Para cambiar el nombre, el plazo, el recargo o las tarifas, pulsa su nombre.',
        'Para uno nuevo con contrato propio, abre «Añadir un servicio manual», al final.',
      ],
      tips: [
        'Antes de encender uno, confirma con el transportista que admite perfumes: llevan alcohol.',
      ],
      asks: [
        'cambiar el precio del envío',
        'añadir un transportista',
        'quitar un transportista',
        'cambiar las tarifas de envío',
        'activar sendcloud',
      ],
    },
    {
      id: 'zonas-envio',
      title: 'Cambiar el envío gratis, las zonas y el remitente',
      summary:
        'A dónde envías, desde qué importe es gratis y la dirección que sale en las etiquetas.',
      place: 'Envíos → Remitente y zonas',
      href: '/admin/envios/ajustes',
      permission: 'settings.manage',
      steps: [
        'En Envíos, abre «Remitente y zonas».',
        'Revisa la dirección del remitente y el peso del embalaje, y pulsa «Guardar ajustes».',
        'En cada zona, escribe el importe en «Gratis desde (€)». Vacío: nunca es gratis.',
        'Marca o desmarca «Ofrecer el envío» y pulsa «Guardar».',
      ],
      tips: ['A Canarias, Ceuta y Melilla no se envía.'],
      asks: [
        'cambiar el importe del envío gratis',
        'enviar a baleares',
        'dejar de enviar a una zona',
        'cambiar la dirección del remitente',
        'enviar a canarias',
      ],
    },
    {
      id: 'equipo',
      title: 'Dar acceso a otra persona, o quitárselo',
      summary: 'Cada persona entra con su cuenta y ve solo lo que le toca.',
      place: 'Equipo',
      href: '/admin/equipo',
      permission: 'staff.manage',
      steps: [
        'En el menú, pulsa Equipo.',
        'En «Invitar a una persona», escribe su email y su nombre.',
        'Elige el «Rol». Para llevar la tienda, «Administrador de la tienda». Para solo mirar, «Encargado».',
        'Pulsa «Enviar invitación». Le llega un correo para poner su contraseña.',
        'Cuando alguien deje de trabajar aquí, pulsa «Desactivar» en su fila ese mismo día.',
      ],
      tips: [
        'Si no le llega el correo, espera un minuto y envíaselo otra vez con los mismos datos.',
      ],
      asks: [
        'dar acceso a un empleado',
        'invitar a una persona al panel',
        'crear un usuario nuevo',
        'quitar el acceso a un trabajador',
        'cambiar los permisos o el rol de alguien',
        'nueva dependienta',
      ],
    },
  ],
};

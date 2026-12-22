import type { Chapter } from '../types';

export const CLIENTES: Chapter = {
  id: 'clientes',
  title: 'Clientes y mensajes',
  intro:
    'Los datos de los clientes son privados. Úsalos solo para atenderlos, no los copies en papeles ni los mandes por WhatsApp, y cierra la sesión si dejas el ordenador.',
  guides: [
    {
      id: 'responder',
      title: 'Responder un mensaje',
      summary:
        'Los mensajes llegan del formulario de la web y del correo. Tu respuesta sale por email.',
      place: 'Mensajes → la consulta',
      href: '/admin/mensajes',
      permission: 'messages.reply',
      steps: [
        'En el menú, pulsa Mensajes. Se abren los que están «Por responder».',
        'Abre la consulta y lee la conversación.',
        'Si tienes una respuesta preparada, elígela en «Plantilla». Rellena el texto y puedes cambiarlo.',
        'Escribe en «Respuesta al cliente», en el idioma que indica la pantalla. La firma se pone sola.',
        'Pulsa «Enviar respuesta».',
        'Si ya está resuelto, pulsa «Marcar como resuelta».',
      ],
      figures: [
        {
          shot: 'mensaje',
          caption: 'Una consulta, con la respuesta escrita.',
          after: 6,
        },
      ],
      tips: [
        '«Nota interna» es para el equipo: el cliente no la ve.',
        'Si es publicidad, pulsa «Es spam».',
      ],
      asks: [
        'responder a un cliente',
        'contestar un mensaje',
        'ver los correos de los clientes',
        'marcar un mensaje como resuelto',
        'marcar como spam',
        'dejar una nota interna',
      ],
    },
    {
      id: 'plantillas',
      title: 'Preparar respuestas para preguntas repetidas',
      summary:
        'Plazos, devoluciones, horarios: escríbelo una vez y úsalo siempre.',
      place: 'Mensajes → Plantillas',
      href: '/admin/mensajes/plantillas',
      permission: 'messages.reply',
      steps: [
        'En Mensajes, pulsa «Plantillas».',
        'En «Nueva plantilla», escribe un «Título» que reconozcas.',
        'Elige el «Idioma» y escribe el «Texto», sin firma.',
        'Pulsa «Crear plantilla». Ya sale al responder.',
      ],
      tips: ['Haz una por idioma: español, catalán e inglés.'],
      asks: [
        'crear una plantilla de respuesta',
        'respuestas automáticas a preguntas frecuentes',
        'cambiar una plantilla',
      ],
    },
    {
      id: 'ficha-cliente',
      title: 'Ver la ficha de un cliente',
      summary:
        'Sus pedidos de la web, sus mensajes y si está en el Club. Las compras del local no llevan cliente.',
      place: 'Clientes',
      href: '/admin/clientes',
      permission: 'customers.view',
      steps: [
        'En el menú, pulsa Clientes.',
        'Busca por el nombre o por parte del email.',
        'Abre su ficha para ver sus pedidos y sus mensajes.',
        'Si el cliente pide una copia de sus datos, pulsa «Descargar sus datos». Revisa el archivo antes de mandárselo: puede llevar notas internas.',
      ],
      figures: [
        {
          shot: 'clientes',
          caption: 'Lista de clientes.',
          after: 4,
        },
      ],
      tips: [
        'Si pide que borres sus datos: los mensajes se borran en su consulta y la suscripción, en Suscriptores. Los pedidos se guardan porque lo pide Hacienda.',
      ],
      asks: [
        'buscar un cliente',
        'ver los pedidos de un cliente',
        'un cliente pide sus datos',
        'borrar los datos de un cliente',
        'protección de datos rgpd',
      ],
    },
    {
      id: 'suscriptores',
      title: 'Suscriptores del Club L’Atelier',
      summary:
        'Las personas que se han apuntado en la web para recibir promociones.',
      place: 'Suscriptores',
      href: '/admin/suscriptores',
      permission: 'customers.view',
      steps: [
        'En el menú, pulsa Suscriptores.',
        'Para mandar un correo a todos, pulsa «Exportar CSV» e importa el archivo en Sender, que es el programa de envíos.',
        'Si alguien pide no recibir más correos, pulsa «Dar de baja» en su fila.',
        'Si pide que borres sus datos, pulsa «Borrar».',
      ],
      tips: [
        'No añadas a nadie a mano: tiene que apuntarse esa persona. Lo exige la ley.',
      ],
      asks: [
        'ver los suscriptores',
        'mandar un correo a los suscriptores',
        'enviar una newsletter o boletín',
        'dar de baja a un suscriptor',
        'exportar los emails del club',
        'conectar sender',
      ],
    },
  ],
};

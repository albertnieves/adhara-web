import type { Chapter } from '../types';

export const AYUDANTE: Chapter = {
  id: 'ayudante',
  title: 'El ayudante',
  intro:
    'El ayudante conoce este manual y tu catálogo. Le preguntas cómo se hace algo y te da los pasos y un enlace para hacerlo. También hace por ti lo más repetitivo, y nunca cambia nada sin que pulses «Confirmar».',
  guides: [
    {
      id: 'pedir-ayuda',
      title: 'Preguntar cómo se hace algo',
      summary:
        'Escribe como hablas. No hace falta acertar con las palabras exactas.',
      place: 'Botón «Pedir ayuda», arriba a la derecha',
      href: '/admin/asistente',
      permission: 'agent.use',
      steps: [
        'Pulsa «Pedir ayuda», arriba a la derecha, desde cualquier pantalla. También vale Ctrl + K.',
        'Escribe qué quieres hacer. Por ejemplo: Quiero cambiar la imagen de 9AM.',
        'Pulsa «Enviar». Salen los pasos y la tarjeta del perfume.',
        'Pulsa el botón de la tarjeta: se abre su ficha en el sitio exacto.',
        'Si no has dicho qué perfume es, sale un buscador con sus fotos. Pulsa el que quieras.',
        'Si vuelves a abrir la ayuda, los pasos siguen ahí.',
      ],
      figures: [
        {
          shot: 'ayudante-foto',
          caption: 'Pregunta con el nombre del perfume.',
          after: 4,
        },
        {
          shot: 'ayudante-elegir',
          caption: 'Pregunta sin decir cuál: se elige en la lista.',
          after: 5,
        },
      ],
      tips: [
        'Si estás en la ficha de un perfume, puedes decir «este perfume»: sabe cuál es.',
        'Con el botón «Dictar» puedes hablarle en vez de escribir (en Chrome y Edge).',
      ],
      asks: [
        'cómo uso el ayudante',
        'qué me puedes responder',
        'qué sabes hacer',
        'en qué me puedes ayudar',
        'dónde está el manual',
        'abrir el manual en pdf',
      ],
    },
    {
      id: 'ordenes',
      title: 'Pedirle que haga algo',
      summary:
        'Entradas, roturas, recuentos, avisos y rebajas se pueden pedir con una frase.',
      place: 'Botón «Pedir ayuda», arriba a la derecha',
      href: '/admin/asistente',
      permission: 'agent.use',
      steps: [
        'Escribe la orden con el perfume y el número. «Han entrado 6 de 9AM y 4 de Aloha».',
        'Lee la propuesta: cuántas hay y cuántas quedarán, o el precio de antes y el de después.',
        'Si está bien, pulsa «Confirmar». Si no, pulsa «Cancelar» y no cambia nada.',
        'Si te has equivocado, pulsa «Deshacer» o escribe «Deshaz lo último» antes de 30 minutos.',
      ],
      figures: [
        {
          shot: 'ayudante-orden',
          caption: 'Una entrada de mercancía, antes de confirmar.',
          after: 3,
        },
      ],
      tips: [
        'Stock: «Retira 1 de Pharaoh, roto», «De 9PM hay 4», «Avisa cuando queden 3 de 9PM».',
        'Rebajas: «Rebaja un 15 % los perfumes de otoño», «Rebaja un 10 % a todo Lattafa», «Quita la rebaja de otoño».',
        'Preguntas: «¿Cuánto cuesta 9AM?», «¿Cuánto queda de 9PM?», «¿Qué está agotado?», «¿Qué se vendió más esta semana?», «Pedidos pendientes de enviar», «¿Qué le falta al catálogo?».',
      ],
      asks: [
        'qué órdenes puedo darle al ayudante',
        'ejemplos de órdenes',
        'deshacer lo que ha hecho el ayudante',
        'hacer una rebaja con el ayudante',
      ],
    },
  ],
};

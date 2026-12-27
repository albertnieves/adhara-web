import type { Chapter } from '../types';

export const CONTENIDO: Chapter = {
  id: 'contenido',
  title: 'La portada de la web',
  intro:
    'Los textos de la portada se cambian sin ayuda de nadie. Lo que guardas queda en borrador hasta que lo publicas, y siempre puedes volver a una versión anterior.',
  guides: [
    {
      id: 'portada',
      title: 'Cambiar los textos de la portada',
      summary:
        'El título, el texto de debajo, el botón y el texto de la tienda física.',
      place: 'Contenido',
      href: '/admin/contenido',
      permission: 'content.edit',
      steps: [
        'En el menú, pulsa Contenido.',
        'Elige el idioma: es, ca o en.',
        'Cambia el texto que quieras: «Título de portada», «Texto introductorio», «Texto de la tienda física»…',
        'Pulsa «Guardar borrador». La tienda todavía no cambia.',
        'Pulsa «Vista previa del borrador» para ver cómo queda.',
        'Si te gusta, pulsa «Publicar revisión guardada».',
        'Repite con los otros idiomas.',
      ],
      figures: [
        {
          shot: 'portada',
          caption: 'Textos de la portada en español.',
          after: 6,
        },
      ],
      tips: [
        'Si te arrepientes, busca la versión en «Historial», pulsa «Restaurar como borrador» y publícala.',
        'En «Perfumes de la portada» ves, con su foto, los que salen ahora. Pulsa uno para abrir su ficha. Para elegir cuáles salen, marca «Destacado en la portada» en su apartado «Datos».',
        'La «Imagen editorial opcional» no se ve mientras la portada enseñe el vídeo del perfume.',
      ],
      asks: [
        'cambiar los textos de la portada',
        'cambiar el título de la página principal',
        'cambiar la imagen de la portada',
        'editar la página de inicio de la web',
        'volver a la versión anterior de la portada',
        'cambiar el texto de la tienda física',
      ],
    },
  ],
};

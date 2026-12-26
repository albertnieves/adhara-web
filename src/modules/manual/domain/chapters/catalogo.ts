import type { Chapter } from '../types';

export const CATALOGO: Chapter = {
  id: 'catalogo',
  title: 'Perfumes: crear, completar y publicar',
  intro:
    'Cada perfume tiene una ficha. Primero se crea como borrador, que solo ves tú; se completa con su formato, su precio, su foto y sus textos; y al final se publica. Mientras sea un borrador, los clientes no lo ven.',
  guides: [
    {
      id: 'buscar-perfume',
      title: 'Encontrar un perfume',
      summary:
        'Casi todo empieza por abrir la ficha del perfume que quieres cambiar.',
      place: 'Catálogo',
      href: '/admin/catalogo',
      permission: 'catalog.edit',
      product: { page: 'ficha', section: null },
      steps: [
        'En el menú, pulsa Catálogo.',
        'Escribe parte del nombre o de la marca en el buscador. La lista se filtra mientras escribes.',
        'Si hace falta, filtra por «Borradores», «Publicados» o «Archivados».',
        'Pulsa el nombre del perfume para abrir su ficha.',
      ],
      figures: [
        {
          shot: 'catalogo',
          caption: 'Catálogo: buscador, filtros y lista de perfumes.',
          after: 4,
        },
      ],
      tips: [
        'En la ficha, la barra de arriba salta a cada apartado: «Formatos y PVP», «Stock», «Datos», «Imágenes», «Textos» y «Perfil olfativo».',
        'La lista va de 50 en 50. Para ver más, pulsa «Siguiente» al final.',
        'Más rápido: pulsa «Pedir ayuda» y escribe el nombre del perfume.',
      ],
      asks: [
        'buscar un perfume',
        'abrir la ficha de un perfume',
        'dónde está un perfume',
        'editar un perfume',
        'cambiar un perfume',
      ],
    },
    {
      id: 'crear-perfume',
      title: 'Dar de alta un perfume nuevo',
      summary:
        'Crea la ficha en borrador. Después la completas en los pasos siguientes, en el orden que quieras.',
      place: 'Catálogo → Nuevo perfume',
      href: '/admin/catalogo/nuevo',
      permission: 'catalog.edit',
      steps: [
        'En Catálogo, pulsa «Nuevo perfume».',
        'Escribe el «Nombre» tal como sale en la caja, sin la marca.',
        'Elige la «Marca». Si no está, elige «+ Nueva marca» y escríbela.',
        'Elige la «Concentración» y para quién es («Para»), si lo pone en la caja. Si no lo sabes, deja «Sin indicar».',
        'En «Procedencia de los datos», apunta de dónde los has sacado: la caja, la web de la marca, un catálogo.',
        'Pulsa «Crear borrador». Se abre la ficha del perfume.',
      ],
      figures: [
        {
          shot: 'nuevo',
          caption: 'Formulario de un perfume nuevo.',
          after: 6,
        },
      ],
      tips: [
        'Antes de crearlo, búscalo en Catálogo, también en «Archivados»: quizá ya existe.',
        'Deja «Escena 3D de unboxing» en «Sin escena (imagen)»: solo unos pocos perfumes tienen animación.',
        'Para publicarlo hace falta al menos un formato con precio. Lo recomendable es que tenga también foto, textos y unidades.',
      ],
      next: [
        'anadir-formato',
        'cambiar-precio',
        'anadir-foto',
        'textos',
        'recibir',
        'publicar',
      ],
      asks: [
        'añadir un perfume nuevo',
        'crear un perfume',
        'dar de alta un producto',
        'publicar un perfume nuevo',
        'subir un perfume nuevo a la web',
        'meter un perfume en la tienda',
        'añadir una marca nueva',
      ],
    },
    {
      id: 'crear-cosmetica',
      title: 'Dar de alta una cosmética',
      summary:
        'La cosmética coreana y japonesa tiene su propia sección en la tienda. Se crea como un perfume, con unos datos distintos.',
      place: 'Catálogo → Nueva cosmética',
      href: '/admin/catalogo/nuevo?tipo=cosmetica',
      permission: 'catalog.edit',
      steps: [
        'En Catálogo, pulsa «Nueva cosmética».',
        'Escribe el «Nombre» tal como sale en el envase, sin la marca, y elige la «Marca».',
        'Elige el «País de origen» y el «Tipo de cosmética». El tipo decide en qué paso de la rutina sale: limpiar, preparar, tratar, hidratar o proteger.',
        'Copia del envase los «Meses una vez abierto» (el número del tarro abierto), los «Ingredientes (INCI)» y la «Persona responsable en la UE», con su dirección.',
        'Marca el «Tipo de piel» solo si lo dice la marca.',
        'En «Procedencia de los datos», apunta de dónde los has sacado y pulsa «Crear borrador».',
        'En «Textos», escribe la «Descripción» y copia del envase el «Modo de empleo» y las «Advertencias». Pulsa «Guardar texto».',
      ],
      figures: [
        {
          shot: 'nueva-cosmetica',
          caption: 'Formulario de una cosmética nueva.',
          after: 6,
        },
      ],
      tips: [
        'El formato, el precio, las fotos, los textos y las unidades se ponen igual que en un perfume. Si el tamaño va en gramos o en unidades, escríbelo en la «Etiqueta»: 50 g, 10 mascarillas.',
        'La ficha dice arriba lo que «Falta para publicar». Cuando no falta nada, el aviso desaparece.',
        'Si no hay advertencias en catalán o en inglés, la tienda enseña las de español.',
        'Antes de vender la primera, el responsable de la tienda tiene que confirmar que el producto se puede vender en la Unión Europea y que la etiqueta está en español.',
      ],
      problems: [
        {
          message:
            'A la cosmética le faltan datos obligatorios. Mira «Falta para publicar» en su ficha; una publicada tampoco puede quedarse sin ellos.',
          solution:
            'Abre la ficha, rellena lo que dice «Falta para publicar» en «Datos» y en «Textos», guarda y vuelve a publicar.',
        },
      ],
      next: ['anadir-formato', 'cambiar-precio', 'anadir-foto', 'publicar'],
      asks: [
        'añadir una cosmética',
        'crear una cosmética nueva',
        'dar de alta una crema',
        'subir un sérum coreano',
        'añadir cosmética japonesa',
      ],
    },
    {
      id: 'anadir-formato',
      title: 'Añadir un formato (tamaño)',
      summary:
        'Un formato es cada tamaño que se vende: 50 ml, 100 ml, un set. Cada uno tiene su precio y su stock.',
      place: 'Catálogo → ficha del perfume → Formatos y PVP',
      href: '/admin/catalogo',
      permission: 'catalog.edit',
      product: { page: 'ficha', section: 'formatos' },
      steps: [
        'Abre la ficha del perfume y ve a «Formatos y PVP».',
        'En «Nuevo formato», escribe los «ml» (solo el número: 100).',
        'Si es algo especial, ponle una «Etiqueta»: Set, Tester.',
        'Si los tienes, escribe el «SKU» (tu referencia) y el «EAN» (el número del código de barras de la caja).',
        'Pulsa «Añadir formato». Aparece su tarjeta, lista para ponerle precio.',
      ],
      figures: [
        {
          shot: 'formato-nuevo',
          caption: 'Añadir un formato en un borrador.',
          after: 5,
        },
      ],
      tips: [
        'Con el EAN escrito, el lector de códigos encuentra el perfume en Mostrador.',
        'Para dejar de vender un tamaño sin borrarlo, abre «Datos del formato», desmarca «Activo (se muestra y se vende)» y pulsa «Guardar formato».',
      ],
      problems: [
        {
          message: 'No se puede borrar: tiene datos asociados',
          solution:
            'Un formato con ventas o movimientos no se borra. Desactívalo, como dice el consejo de arriba.',
        },
        {
          message: 'Ya existe un registro con ese identificador',
          solution:
            'Ese SKU ya lo usa otro formato. Escribe uno distinto o déjalo vacío.',
        },
      ],
      asks: [
        'añadir un tamaño a un perfume',
        'añadir un formato de 50 ml',
        'poner el código de barras ean',
        'poner el sku o la referencia',
        'dejar de vender un formato',
        'eliminar un formato',
        'desactivar un tamaño',
      ],
    },
    {
      id: 'anadir-foto',
      title: 'Subir la foto de un perfume',
      summary:
        'La foto principal es la que sale en la tienda. Las demás van a la galería de la ficha.',
      place: 'Catálogo → ficha del perfume → Imágenes',
      href: '/admin/catalogo',
      permission: 'media.edit',
      product: { page: 'ficha', section: 'imagenes' },
      steps: [
        'Abre la ficha del perfume y ve a «Imágenes».',
        'En «Añadir imagen», pulsa «Archivo» y elige la foto. Vale JPG, PNG, WebP o AVIF, de hasta 4 MB.',
        'En «Procedencia», di de dónde sale: «Foto propia» si la has hecho tú, «Imagen oficial de la marca» o «Catálogo PDF».',
        'Si no es tuya, pega en «Fuente» la dirección de la página o el nombre del catálogo. Es obligatorio.',
        'En «Texto alternativo», describe la foto en pocas palabras: Afnan 9AM, frasco y caja.',
        'En «Uso», elige «Principal» para la foto de la tienda o «Galería» para las demás.',
        'Pulsa «Subir imagen» y espera a que aparezca.',
      ],
      figures: [
        {
          shot: 'foto-nueva',
          caption: 'Formulario para añadir una imagen.',
          after: 7,
        },
      ],
      tips: [
        'Quedan mejor las fotos cuadradas, con el frasco centrado y el fondo blanco o claro.',
        'Usa solo la foto de ese perfume y de ese tamaño. No subas fotos de otras tiendas.',
        'Si hay permiso por escrito de la marca, pulsa «Derechos confirmados» en la foto: así también puede salir en los anuncios de Google y Meta.',
      ],
      problems: [
        {
          message: 'La imagen supera los 4 MB: redúcela antes de subirla.',
          solution:
            'Mándatela por WhatsApp y descárgala, o ábrela en el ordenador y guárdala más pequeña.',
        },
        {
          message: 'Formato no admitido: usa JPG, PNG, WebP o AVIF.',
          solution:
            'Suele pasar con las fotos HEIC del iPhone. Conviértela a JPG o cambia en el iPhone Ajustes → Cámara → Formatos → El más compatible.',
        },
        {
          message: 'Indica la procedencia (URL o página del catálogo).',
          solution:
            'Rellena «Fuente» o elige «Foto propia» si la has hecho tú.',
        },
      ],
      asks: [
        'subir una foto',
        'añadir una imagen a un perfume',
        'poner foto a un perfume',
        'no puedo subir la foto',
        'la foto pesa demasiado',
        'foto del iphone heic',
        'un perfume no tiene foto',
      ],
    },
    {
      id: 'cambiar-foto',
      title: 'Cambiar la foto de un perfume',
      summary:
        'Sube la foto nueva como principal y quita la antigua si ya no la quieres. También puedes elegir como principal otra que ya esté subida.',
      place: 'Catálogo → ficha del perfume → Imágenes',
      href: '/admin/catalogo',
      permission: 'media.edit',
      product: { page: 'ficha', section: 'imagenes' },
      steps: [
        'Abre la ficha del perfume y ve a «Imágenes».',
        'Si la foto que quieres ya está ahí, pulsa «Principal» en su tarjeta y ya está.',
        'Si no está, súbela en «Añadir imagen», con «Uso» en «Principal», y pulsa «Subir imagen». La anterior pasa a la galería.',
        'Para borrar la antigua, pulsa «Quitar» en su tarjeta y acepta.',
        'Pulsa «Ver en la tienda ↗», arriba, para comprobar cómo queda.',
      ],
      figures: [
        {
          shot: 'fotos',
          caption: 'Las fotos de un perfume, con sus botones.',
          after: 4,
        },
      ],
      tips: [
        'Sube la nueva antes de quitar la antigua: así el perfume nunca se queda sin foto.',
        'Si no ves el cambio en la tienda, recarga la página con Ctrl + F5.',
      ],
      asks: [
        'cambiar la imagen a este perfume',
        'cambiar la foto de un perfume',
        'sustituir la imagen principal',
        'poner otra foto como principal',
        'quitar una foto',
        'borrar una imagen',
        'la foto está mal',
      ],
    },
    {
      id: 'textos',
      title: 'Escribir o cambiar la descripción',
      summary:
        'Cada perfume tiene una frase corta y una descripción en español, catalán e inglés.',
      place: 'Catálogo → ficha del perfume → Textos',
      href: '/admin/catalogo',
      permission: 'catalog.edit',
      product: { page: 'ficha', section: 'textos' },
      steps: [
        'Abre la ficha del perfume y ve a «Textos».',
        'Elige el idioma: «Español», «Català» o «English».',
        'Escribe la «Frase corta»: una línea que sale debajo del nombre.',
        'Escribe la «Descripción»: dos o tres frases sobre cómo huele y para qué momento es.',
        'Pulsa «Guardar texto».',
        'Repite con los otros dos idiomas. Cada uno se guarda por separado.',
      ],
      figures: [
        {
          shot: 'textos',
          caption: 'Textos del perfume, con una pestaña por idioma.',
          after: 6,
        },
      ],
      tips: [
        'Si falta un idioma, la ficha de la tienda en ese idioma sale sin texto.',
        'Escribe solo lo que sepas con seguridad, por la caja o la web de la marca. No inventes notas.',
        'Inicio → «Traducciones pendientes» te dice qué perfumes no están completos.',
      ],
      asks: [
        'cambiar la descripción de un perfume',
        'escribir los textos de un perfume',
        'traducir un perfume al catalán o al inglés',
        'poner la frase corta',
        'corregir una falta en el texto de un perfume',
      ],
    },
    {
      id: 'perfil-olfativo',
      title: 'Poner las notas y el perfil olfativo',
      summary:
        'Las notas de salida, corazón y fondo, las familias y las estaciones. Salen en el catálogo olfativo y ayudan al cliente a elegir.',
      place: 'Catálogo → ficha del perfume → Perfil olfativo',
      href: '/admin/catalogo',
      permission: 'catalog.edit',
      product: { page: 'ficha', section: 'perfil-olfativo' },
      steps: [
        'Busca las notas en la web oficial de la marca. Hace falta su dirección.',
        'Abre la ficha del perfume y ve a «Perfil olfativo».',
        'Abre «Notas disponibles» y busca cada nota: al lado de su nombre está la clave que hay que escribir. Bergamota, por ejemplo, es bergamot.',
        'Escribe las claves en «Salida», «Corazón» y «Fondo», separadas por comas.',
        'Si la marca da las notas sin separarlas, ponlas en «Notas sin pirámide».',
        'Marca las familias, las estaciones y el momento solo si la fuente los dice, pega la dirección de la página y pulsa «Guardar perfil».',
      ],
      tips: [
        'Una clave que no está en la lista no se guarda. Si falta una nota, pídela a la persona que lleva la web.',
        'Las rebajas por estación o por familia que haces con el ayudante usan estos datos.',
      ],
      asks: [
        'poner las notas olfativas',
        'cambiar las notas de salida corazón y fondo',
        'perfil olfativo de un perfume',
        'poner la familia olfativa',
        'marcar si es de verano o de invierno',
      ],
    },
    {
      id: 'cambiar-datos',
      title: 'Corregir el nombre, la marca u otros datos',
      summary:
        'El nombre, la marca, la concentración, para quién es y si sale destacado en la portada.',
      place: 'Catálogo → ficha del perfume → Datos',
      href: '/admin/catalogo',
      permission: 'catalog.edit',
      product: { page: 'ficha', section: 'datos' },
      steps: [
        'Abre la ficha del perfume y ve a «Datos».',
        'Cambia lo que haga falta: «Nombre», «Marca», «Concentración» o «Para».',
        'Para que salga antes en la colección, pon un número más bajo en «Orden en la colección».',
        'Para que salga entre los destacados, marca «Destacado en la portada».',
        'Pulsa «Guardar cambios».',
      ],
      problems: [
        {
          message:
            'Otra persona ha cambiado los datos. Recarga y vuelve a revisar.',
          solution:
            'Copia lo que hayas escrito, recarga la página y vuelve a ponerlo.',
        },
      ],
      asks: [
        'cambiar el nombre de un perfume',
        'cambiar la marca de un perfume',
        'destacar un perfume en la portada',
        'cambiar el orden de los perfumes',
        'cambiar la concentración',
        'poner si es de hombre o de mujer',
      ],
    },
    {
      id: 'publicar',
      title: 'Publicar un perfume en la tienda',
      summary:
        'Al publicarlo, los clientes lo ven al momento. Hace falta al menos un formato activo con precio.',
      place: 'Catálogo → ficha del perfume',
      href: '/admin/catalogo?estado=draft',
      permission: 'catalog.publish',
      product: { page: 'ficha', section: null },
      steps: [
        'Abre la ficha del perfume.',
        'Comprueba que tiene formato con PVP, foto principal y textos en los tres idiomas.',
        'Pulsa «Ver en la tienda con borradores» para ver cómo quedará.',
        'Si está bien, pulsa «Publicar en la tienda».',
        'Pulsa «Ver en la tienda ↗» y compruébalo como un cliente.',
      ],
      figures: [
        {
          shot: 'publicar',
          caption: 'Un borrador, con el botón para publicarlo.',
          after: 4,
        },
      ],
      tips: [
        'Se puede publicar sin unidades: en la tienda sale como agotado hasta que registres la mercancía.',
      ],
      problems: [
        {
          message:
            'Para publicar, el perfume necesita al menos un formato activo con PVP.',
          solution:
            'Ve a «Formatos y PVP», añade el formato si no está y ponle precio.',
        },
        {
          message: 'No tienes permiso para publicar o retirar perfumes.',
          solution:
            'Tu cuenta no puede publicar. Pídeselo a quien administra la tienda.',
        },
      ],
      asks: [
        'publicar un perfume',
        'poner un perfume a la venta en la web',
        'no me deja publicar',
        'un perfume no sale en la web',
        'por qué no se ve el perfume en la tienda',
        'publicar un borrador',
      ],
    },
    {
      id: 'retirar',
      title: 'Retirar, archivar o eliminar un perfume',
      summary:
        'Retirar lo esconde y lo deja en borrador. Archivar es para los que ya no vas a vender. Eliminar borra del todo y solo se puede en borradores creados por error.',
      place: 'Catálogo → ficha del perfume',
      href: '/admin/catalogo',
      permission: 'catalog.publish',
      product: { page: 'ficha', section: null },
      steps: [
        'Abre la ficha del perfume.',
        'Para esconderlo un tiempo, pulsa «Retirar de la tienda». Vuelve a ser un borrador y no pierde nada.',
        'Si ya no lo vas a vender, pulsa «Archivar». Sale de las listas, pero conserva su historial.',
        'Para recuperar uno archivado, filtra el catálogo por «Archivados», ábrelo y pulsa «Recuperar como borrador».',
        'Para borrar un borrador creado por error, baja hasta el final de su ficha y pulsa «Eliminar borrador».',
      ],
      tips: [
        'Si solo se ha acabado, no lo retires: déjalo a cero y la tienda pondrá que está agotado.',
      ],
      asks: [
        'quitar un perfume de la web',
        'retirar un perfume de la tienda',
        'borrar un perfume',
        'eliminar un producto',
        'archivar un perfume',
        'ocultar un perfume',
        'recuperar un perfume archivado',
        'ya no vendemos este perfume',
      ],
    },
    {
      id: 'importar',
      title: 'Dar de alta muchos perfumes con un archivo',
      summary:
        'Si llega un catálogo largo, puedes cargarlo de una vez con un archivo CSV (Excel lo guarda en ese formato). Todo entra en borrador.',
      place: 'Catálogo → Importar',
      href: '/admin/catalogo/importar',
      permission: 'catalog.edit',
      steps: [
        'En Catálogo, pulsa «Importar» y después «Descargar plantilla».',
        'Ábrela en Excel y rellena una fila por formato. Solo marca y nombre son obligatorios.',
        'Guárdala como CSV y elígela en «Elegir archivo CSV».',
        'Escribe el «Origen por defecto»: de qué catálogo o proveedor sale.',
        'Pulsa «Revisar». Se ve fila a fila qué se va a crear y qué ya existe.',
        'Si está bien, marca la casilla de confirmación y pulsa «Importar». Nada se publica solo.',
      ],
      tips: [
        'Un precio distinto del que ya hay no se cambia: esos se corrigen en la ficha.',
      ],
      asks: [
        'importar perfumes desde excel',
        'cargar muchos perfumes a la vez',
        'subir un catálogo en csv',
        'plantilla para importar',
      ],
    },
  ],
};

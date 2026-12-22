import type { Chapter } from '../types';

export const EMPEZAR: Chapter = {
  id: 'empezar',
  title: 'Antes de empezar',
  intro:
    'Cómo entrar, qué hay en cada parte del panel y qué mirar cada mañana. Con este capítulo ya puedes moverte por el resto.',
  guides: [
    {
      id: 'entrar',
      title: 'Entrar en el panel',
      summary:
        'El panel se abre con tu email, tu contraseña y un código de seis cifras que te da el móvil. Cada persona tiene su propia cuenta: no la compartas.',
      place: 'Dirección de la tienda + /admin',
      href: '/admin/acceso',
      permission: null,
      steps: [
        'Abre el navegador (mejor Chrome) y escribe la dirección de la tienda seguida de /admin. Guárdala en favoritos.',
        'Escribe tu «Email» y tu «Contraseña» y pulsa «Entrar».',
        'Abre la app de autenticación del móvil, mira el código de seis cifras de L’Atelier du Désert y escríbelo.',
        'Pulsa «Verificar». Llegas a Inicio.',
        'Al terminar en un ordenador compartido, pulsa «Cerrar sesión», arriba a la derecha.',
      ],
      figures: [
        {
          shot: 'acceso',
          caption: 'Pantalla de acceso: email, contraseña y «Entrar».',
          after: 2,
        },
      ],
      tips: [
        'El código cambia cada 30 segundos: si te queda poco tiempo, espera al siguiente.',
      ],
      problems: [
        {
          message: 'Email o contraseña incorrectos.',
          solution:
            'Comprueba las mayúsculas. Si no la recuerdas, usa «He olvidado mi contraseña».',
        },
        {
          message: 'El código no es válido o ha caducado.',
          solution:
            'Espera al siguiente código. Si siempre falla, activa la hora automática en los ajustes del móvil.',
        },
        {
          message:
            'Demasiados intentos. Espera unos minutos antes de volver a probar.',
          solution: 'Es una protección. Espera unos minutos y prueba otra vez.',
        },
      ],
      asks: [
        'cómo entro en el panel',
        'iniciar sesión',
        'no puedo entrar',
        'el código del móvil no funciona',
        'cerrar sesión',
      ],
    },
    {
      id: 'primera-vez',
      title: 'Entrar por primera vez y activar el código del móvil',
      summary:
        'La primera vez hay que unir tu cuenta a una app de autenticación. Solo se hace una vez por móvil.',
      place: 'Enlace del correo de invitación',
      href: null,
      permission: null,
      steps: [
        'Instala en el móvil una app de autenticación: Google Authenticator, Microsoft Authenticator, 1Password o Authy.',
        'Abre el correo de invitación, pulsa el enlace y elige tu contraseña.',
        'Pulsa «Configurar la app de autenticación». Aparece un código QR.',
        'En la app del móvil, elige añadir una cuenta y escanea el código QR.',
        'Escribe en «Código» las seis cifras que muestra el móvil y pulsa «Verificar y activar».',
      ],
      tips: [
        'Activa la copia de seguridad de la app de autenticación: si cambias de móvil, la necesitarás.',
        'No hagas fotos del código QR ni lo mandes a nadie: quien lo tenga puede generar tus códigos.',
      ],
      asks: [
        'primer acceso al panel',
        'configurar la verificación en dos pasos',
        'escanear el código qr del móvil',
        'app de autenticación google authenticator',
        'activar mi cuenta',
      ],
    },
    {
      id: 'contrasena',
      title: 'He olvidado la contraseña o he cambiado de móvil',
      summary:
        'La contraseña la recuperas tú con un enlace al correo. El código del móvil, no: por seguridad lo tiene que retirar una persona.',
      place: 'Acceso → He olvidado mi contraseña',
      href: '/admin/recuperar',
      permission: null,
      steps: [
        'En la pantalla de acceso, pulsa «He olvidado mi contraseña».',
        'Escribe tu «Email» y pulsa «Enviar enlace».',
        'Abre el correo (mira también en spam) y pulsa el enlace. Solo vale una vez.',
        'Escribe el código del móvil si te lo pide y elige la contraseña nueva.',
      ],
      tips: [
        'Si has perdido el móvil o la app, avisa por teléfono a la persona responsable del proyecto. Comprobará que eres tú y retirará el código antiguo para que registres el nuevo.',
      ],
      asks: [
        'he olvidado la contraseña',
        'cambiar mi contraseña',
        'recuperar el acceso',
        'he perdido el móvil',
        'cambié de teléfono y no tengo el código',
      ],
    },
    {
      id: 'moverse',
      title: 'Conocer el panel',
      summary:
        'A la izquierda está el menú, con las secciones en grupos. A la derecha, la pantalla en la que trabajas. Solo ves las secciones a las que tu cuenta tiene acceso.',
      place: 'Menú de la izquierda',
      href: '/admin',
      permission: null,
      steps: [
        'Tienda: lo que pasa en el local. Mostrador (ventas), Inventario, Movimientos, Reposición y Compras.',
        'Web: lo que pasa en la tienda online. Pedidos web, Envíos, Mensajes, Clientes, Catálogo, Contenido, Suscriptores y Descuentos y promociones.',
        'Análisis: el Ayudante, que responde preguntas y hace tareas, y los Informes.',
        'Arriba a la derecha, «Pedir ayuda» abre el ayudante sin salir de donde estás.',
        'Abajo del menú, «Tienda pública ↗» abre la tienda como la ve un cliente y «Vista previa con borradores» la enseña también con lo que aún no has publicado.',
      ],
      figures: [
        {
          shot: 'inicio',
          caption: 'La pantalla de Inicio, con el menú a la izquierda.',
          after: 0,
        },
      ],
      tips: [
        'En una tablet o un móvil, el menú está detrás del botón «Menú».',
        'Los números de Inicio se pueden pulsar: llevan a la lista de lo que cuentan.',
      ],
      asks: [
        'qué hay en el menú',
        'cómo funciona el panel',
        'para qué sirve cada sección',
        'ver la tienda como un cliente',
        'vista previa con borradores',
        'por dónde empiezo',
      ],
    },
    {
      id: 'rutina',
      title: 'Qué mirar cada día',
      summary:
        'Cinco minutos al abrir y cinco al cerrar bastan para que la tienda y la web vayan a la par.',
      place: 'Inicio',
      href: '/admin',
      permission: null,
      steps: [
        'Al abrir, mira en Inicio «Pedidos web por preparar» y prepáralos.',
        'Mira «Mensajes por responder» y contesta. Un mensaje no debería esperar más de 24 horas.',
        'Mira «Stock bajo o agotado» por si hay que pedir algo.',
        'Durante el día, registra cada venta del local en Mostrador. Si no, la web seguirá vendiendo unidades que ya no tienes.',
        'Cuando llegue una caja, regístrala en Inventario o en Compras antes de colocarla.',
        'Al cerrar, comprueba en Mostrador que las «Últimas operaciones» coinciden con la caja.',
      ],
      asks: [
        'qué tengo que hacer cada día',
        'rutina diaria de la tienda',
        'tareas al abrir y al cerrar',
        'qué reviso por la mañana',
      ],
    },
  ],
};

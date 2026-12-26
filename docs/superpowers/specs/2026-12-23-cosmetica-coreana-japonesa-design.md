# Cosmética coreana y japonesa — diseño

Fecha: 23/12/2026 · Rama: `claude/wonderful-gauss-8pv6xl` · Estado: el usuario delega las decisiones («encárgate de trabajar en todo lo necesario»); las que se han tomado están marcadas aquí y en DECISIONS §209 y §210.

## 1. Intención

La tienda venderá más adelante cosmética coreana y japonesa. Hace falta su sección, con una animación al empezar, y que los productos se enseñen como los perfumes pero con un sello propio. Tiene que quedar lista para que, cuando lleguen los productos, baste con darlos de alta en el panel.

## 2. Qué es y qué no es

- **Es:** sección pública en es/ca/en, ficha propia, alta y edición en el panel, y que cesta, pago, existencias, precios, búsqueda, sitemap y feed funcionen con esos productos.
- **No es:** cargar productos. No hay ninguno todavía y no se inventan (CLAUDE.md): la sección pone «Próximamente… ven a descubrirlos a nuestra tienda» y no enseña nada de relleno.
- **Sería un fracaso** que un sérum apareciera como «fragancia» en la colección, en las casas o en el recorrido olfativo, o que la sección pareciera otra tienda.

## 3. Concepto

> La primera propuesta fue un jardín de arena dibujado en SVG. El usuario pidió cambiar la idea entera por algo más sensorial y con movimiento real (DECISIONS §210). Esta es la vigente.

**La gota.** Un cuentagotas de vidrio con sérum rosa: la gota crece, se estira, se suelta y cae sobre la piel, donde se aplasta y se recoge hasta quedar quieta. Es un vídeo trazado con luz física y movimiento calculado, sin marca. Alrededor, silencio: título, una frase y los cinco pasos de la rutina (limpiar, preparar, tratar, hidratar, proteger), que son el índice de la sección.

- Pulsar un paso filtra los productos.
- La tarjeta es la de los perfumes, con las **ondas de la gota** abriéndose delante del producto y la de su paso marcada.
- Color propio: **celadón**, el esmalte verde grisáceo que comparten la cerámica coreana y la japonesa. Un tono más del sistema (`data-tone="celadon"`), con las mismas primitivas, tipografía y retícula; es también el fondo del vídeo.
- Sin tópicos: ni flores de cerezo, ni sol rojo, ni caracteres de adorno.

El vídeo dura 8 s, se ve una vez, se puede parar y con «reducir movimiento» se ve ya terminado.

## 4. Enfoques considerados

| Decisión               | Elegido                                                           | Descartado                                                                                                                                             |
| ---------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Datos                  | Columnas en `products` (`category` y las propias de la cosmética) | Tabla de productos aparte: duplicaría formatos, precios, stock, pedidos y envíos. Tabla satélite: si su lectura falla, un sérum se vería como perfume. |
| Animación              | Vídeo calculado en Blender (§210)                                 | SVG + CSS: fue la primera versión, plana para lo que se buscaba. three.js: ni la piel ni el líquido saldrían realistas en el navegador.                |
| URL                    | `/cosmetica` y `/cosmetica/[slug]`; una URL cruzada redirige      | Reutilizar `/perfume/[slug]`: miente en la URL y en los metadatos.                                                                                     |
| Sin stock de productos | Sección visible con «Próximamente…» y el Club                     | Ocultarla con una variable: el usuario la quiere en la tienda ya. Fuera del sitemap hasta que haya algún producto.                                     |

## 5. Datos

`products`: `category` (`perfume` por defecto, `cosmetic`), `origin` (`korea`, `japan`), `cosmetic_type`, `skin_types`, `ingredients` (INCI), `pao_months` y `responsible_person`; en `product_translations`, `usage` y `warnings`. La base impide mezclar (un perfume sin campos de cosmética; una cosmética sin concentración ni escena 3D) y publicar una cosmética sin los datos del envase. El paso de la rutina se deduce del tipo; no se escribe a mano.

## 6. Para cuando haya productos

La tienda es distribuidora (decisión del titular, 07/12): el CPNP y la persona responsable son del fabricante o del importador. La ficha enseña lo que obliga el envase y el panel no deja publicar sin ello (§209). Lo que comprueba la tienda está en docs/LEGAL.md, igual que la revisión de los textos legales, que hoy hablan solo de perfumes.

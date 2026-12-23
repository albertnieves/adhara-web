# Cosmética coreana y japonesa — diseño

Fecha: 23/12/2026 · Rama: `claude/wonderful-gauss-8pv6xl` · Estado: el usuario delega las decisiones («encárgate de trabajar en todo lo necesario»); las que se han tomado están marcadas aquí y en DECISIONS §206.

## 1. Intención

La tienda venderá más adelante cosmética coreana y japonesa. Hace falta su sección, con una animación al empezar, y que los productos se enseñen como los perfumes pero con un sello propio. Tiene que quedar lista para que, cuando lleguen los productos, baste con darlos de alta en el panel.

## 2. Qué es y qué no es

- **Es:** sección pública en es/ca/en, ficha propia, alta y edición en el panel, y que cesta, pago, existencias, precios, búsqueda, sitemap y feed funcionen con esos productos.
- **No es:** cargar productos. No hay ninguno todavía y no se inventan (CLAUDE.md): la sección dice que la selección se está preparando y no enseña nada de relleno.
- **Sería un fracaso** que un sérum apareciera como «fragancia» en la colección, en las casas o en el recorrido olfativo, o que la sección pareciera otra tienda.

## 3. Concepto

El desierto de la marca y el jardín de arena rastrillada comparten materia: **arena**. Al entrar, el rastrillo dibuja la arena, cae una gota y sus ondas se quedan grabadas en **cinco surcos: los cinco pasos de la rutina** (limpiar, preparar, tratar, hidratar, proteger). El dibujo no es adorno: es el índice de la sección.

- Pasar por un paso marca su surco; pulsarlo filtra los productos.
- La tarjeta es la de los perfumes, con los mismos surcos abriéndose delante del producto y el de su paso marcado.
- Color propio: **celadón**, el esmalte verde grisáceo que comparten la cerámica coreana y la japonesa. Un tono más del sistema (`data-tone="celadon"`), con las mismas primitivas, tipografía y retícula.
- Sin tópicos: ni flores de cerezo, ni sol rojo, ni caracteres de adorno.

La animación es SVG y CSS: sale con el primer pintado, dura menos de 5 s, no se repite y con «reducir movimiento» se ve ya terminada.

## 4. Enfoques considerados

| Decisión               | Elegido                                                           | Descartado                                                                                                                                             |
| ---------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Datos                  | Columnas en `products` (`category` y las propias de la cosmética) | Tabla de productos aparte: duplicaría formatos, precios, stock, pedidos y envíos. Tabla satélite: si su lectura falla, un sérum se vería como perfume. |
| Animación              | SVG + CSS                                                         | three.js (cientos de kB para una escena que no gira) y vídeo (peso, y no enlaza con el filtro).                                                        |
| URL                    | `/cosmetica` y `/cosmetica/[slug]`; una URL cruzada redirige      | Reutilizar `/perfume/[slug]`: miente en la URL y en los metadatos.                                                                                     |
| Sin stock de productos | Sección visible con «en preparación» y el Club                    | Ocultarla con una variable: el usuario la quiere en la tienda ya. Fuera del sitemap hasta que haya algún producto.                                     |

## 5. Datos

`products`: `category` (`perfume` por defecto, `cosmetic`), `origin` (`korea`, `japan`), `cosmetic_type`, `skin_types`, `ingredients` (INCI) y `pao_months`. La base impide mezclar (un perfume sin campos de cosmética; una cosmética sin concentración ni escena 3D) y publicar una cosmética sin origen o tipo. El paso de la rutina se deduce del tipo; no se escribe a mano.

## 6. Para cuando haya productos

La venta de cosmética en la UE pide persona responsable, notificación CPNP y etiqueta en español (Reglamento (CE) 1223/2009). Es del titular; queda en docs/LEGAL.md, igual que revisar los textos legales, que hoy hablan solo de perfumes.

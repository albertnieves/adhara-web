# Secuencia de la portada

La portada de la tienda (`HeroFilm`, DECISIONS §206 a §208) abre con un vídeo mudo de 14,5 segundos, que en móvil va solo y en ordenador sigue al scroll: una gota cae de un alambique de cobre y llena el frasco del perfume protagonista, de noche a amanecer. Estos guiones lo calculan con Blender (trazado de rayos, sin tarjeta gráfica). No forman parte de la web: solo hacen falta para rehacerlo.

**Procedencia:** es una recreación en 3D de elaboración propia. El frasco de Khamrah (Lattafa) está modelado a partir de su foto oficial (`public/media/pilot/khamrah`), con proporciones estimadas, y las letras de la placa están trazadas a mano sobre ella. No es una fotografía del producto: la portada lo dice al pie y enlaza a la ficha. No se usa en el feed, en el JSON-LD ni en las tarjetas sociales.

## Rehacerlo

Python 3.13, `ffmpeg` y unas cuatro horas con cuatro núcleos. La escena tiene 112 momentos (0 a 111), que se calculan todos; lo que se mueve deprisa (la gota, la caída y el tapón) se calcula además imagen a imagen, y en lo lento las intermedias se interpolan (`flow.py`), porque ahí no se nota.

```bash
python -m venv .venv && .venv/bin/pip install -r requirements.txt
```

```bash
.venv/bin/python film.py L 1440 810 24 "range(112)" && .venv/bin/python film.py FL 1440 810 14 "FAST"
```

```bash
.venv/bin/python film.py P 640 1240 24 "range(112)" && .venv/bin/python film.py FP 640 1240 14 "FAST"
```

```bash
.venv/bin/python assemble.py L FL 1440x810 ../../public/media/film/khamrah-v2/landscape 23 scroll
```

```bash
.venv/bin/python assemble.py P FP 640x1240 ../../public/media/film/khamrah-v2/portrait 24
```

```bash
.venv/bin/python encode.py ../../public/media/film/khamrah-v2
```

`assemble.py` escribe cada vídeo en MP4 y en WebM. El último guarda la primera y la última imagen, para lo que se ve sin el vídeo. Se puede parar y seguir: las imágenes que ya existen no se repiten. Para probar un cambio, pocos momentos y pequeños: `film.py prueba 480 270 12 "[14, 66, 111]"`.

## Cambiar de protagonista

1. En `geom.py`, las medidas y la talla del frasco y del tapón; en `plate.py`, su etiqueta (escribe `platemask.png`); en `scene.py`, el color del líquido y los metales.
2. Calcular los dos encuadres en una carpeta **nueva** (`public/media/film/<slug>-v1`; al rehacer una, `-v2`): los navegadores guardan estos archivos un año.
3. En `src/modules/storefront/domain/hero-film.ts`, `slug` y `base`. El nombre, el precio y las notas salen de la ficha.
4. `pnpm check` y `pnpm exec playwright test home-film`.

## Guion

El ritmo está en `timeline.py`; `assemble.py` alarga un segundo el llenado para que dé tiempo a leer las notas. Si se cambia, revisar los tiempos de `FILM_CUES` y `DAWN` en `hero-film.ts`.

| Segundos  | Qué se ve                                        | Texto                            |
| --------- | ------------------------------------------------ | -------------------------------- |
| 0–2,8     | La gota crece en la boca del alambique, de noche | Titular de la portada            |
| 2,8–5,2   | Cae y la cámara baja con ella hasta el cuello    | «Todo empieza en una gota»       |
| 5,2–11    | El frasco se llena; empieza a clarear            | Notas de salida, corazón y fondo |
| 11–13,5   | Atomizador y tapón                               | Casa, nombre, precio y enlace    |
| 13,5–14,5 | El frasco terminado, al amanecer; ahí se queda   | El mismo                         |

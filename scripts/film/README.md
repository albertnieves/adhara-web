# Secuencia de la portada

La primera pantalla de la tienda (`HeroFilm`, DECISIONS §204) enseña 112 fotogramas al ritmo del scroll: una gota cae de un alambique de cobre y llena el frasco del perfume protagonista, de noche a amanecer. Estos guiones los calculan con Blender (trazado de rayos, sin tarjeta gráfica). No forman parte de la web: solo hacen falta para rehacerla.

**Procedencia:** es una recreación en 3D de elaboración propia. El frasco de Khamrah (Lattafa) está modelado a partir de su foto oficial (`public/media/pilot/khamrah`), con proporciones estimadas, y las letras de la placa están trazadas a mano sobre ella. No es una fotografía del producto: la portada lo dice al pie y enlaza a la ficha. No se usa en el feed, en el JSON-LD ni en las tarjetas sociales.

## Rehacerla

Python 3.13 y unas dos horas con cuatro núcleos:

```bash
python -m venv .venv && .venv/bin/pip install -r requirements.txt
```

```bash
.venv/bin/python film.py L 1440 810 24 "range(112)"
```

```bash
.venv/bin/python film.py P 640 1240 24 "range(112)"
```

```bash
.venv/bin/python encode.py ../../public/media/film/khamrah-v1
```

Se puede parar y seguir: los fotogramas que ya existen no se repiten. Para probar un cambio, pocos fotogramas y pequeños: `film.py prueba 480 270 12 "[14, 66, 111]"`.

## Cambiar de protagonista

1. En `geom.py`, las medidas y la talla del frasco y del tapón; en `plate.py`, su etiqueta (escribe `platemask.png`); en `scene.py`, el color del líquido y los metales.
2. Calcular los dos encuadres en una carpeta **nueva** (`public/media/film/<slug>-v1`): los navegadores guardan estos archivos un año.
3. En `src/modules/storefront/domain/hero-film.ts`, `slug` y `base`. El nombre, el precio y las notas salen de la ficha.
4. `pnpm check` y `pnpm exec playwright test home-film`.

## Guion

| Fotogramas | Qué se ve                                        | Texto                            |
| ---------- | ------------------------------------------------ | -------------------------------- |
| 0–24       | La gota crece en la boca del alambique, de noche | Titular de la portada            |
| 24–42      | Cae y la cámara baja con ella hasta el cuello    | «Todo empieza en una gota»       |
| 43–84      | El frasco se llena; empieza a clarear            | Notas de salida, corazón y fondo |
| 87–105     | Atomizador y tapón                               | —                                |
| 104–111    | El frasco terminado, al amanecer                 | Casa, nombre, precio y enlace    |

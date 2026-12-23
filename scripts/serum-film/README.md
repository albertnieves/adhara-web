# Vídeo de la gota de sérum

La entrada de `/cosmetica` (DECISIONS §207). Recreación propia y genérica: no es la foto ni el vídeo de ningún producto, y no lleva marca.

| Archivo       | Qué hace                                                                                           |
| ------------- | -------------------------------------------------------------------------------------------------- |
| `drip.py`     | La gota crece, se estira y se suelta (modelo de goteo de Fuchikami y otros, 1999). Da `drip.npz`.  |
| `impact.py`   | La gota toca la piel, se aplasta y se recoge (Navier–Stokes con simetría de eje). Da `impact.npz`. |
| `skin.py`     | Relieve de la piel: surcos, poros y la curva del cuerpo.                                           |
| `scene.py`    | Escena de Blender: vidrio, sérum, piel, luces y cámara.                                            |
| `film.py`     | Ritmo y movimiento de cámara; calcula las 241 imágenes (8 s a 30 por segundo).                     |
| `assemble.py` | Monta MP4 y WebM en los dos encuadres y las imágenes quietas.                                      |

## Volver a calcularlo

Python 3.13 y `ffmpeg`. No forma parte de la web ni de la CI: solo hace falta para cambiar el vídeo.

```bash
cd scripts/serum-film
python -m venv ~/serum-film && ~/serum-film/bin/pip install -r requirements.txt
~/serum-film/bin/python drip.py
~/serum-film/bin/python impact.py
~/serum-film/bin/python film.py ~/serum-png 1440 810 16 "range(0,241)"
~/serum-film/bin/python assemble.py ~/serum-png ../../public/media/film/serum-v2
```

Los dos cálculos de la gota tardan alrededor de un minuto. Las imágenes, unas dos horas en 4 núcleos; si se corta, al repetir la orden sigue por donde iba. Para una prueba rápida, `DETAIL=.6` y `512 288 6`.

La carpeta de destino lleva la versión porque el navegador guarda los archivos un año: un vídeo nuevo va en una carpeta nueva y se cambia `BASE` en `src/modules/storefront/domain/serum-film.ts`.

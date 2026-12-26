"""Monta los vídeos y las imágenes quietas a partir de los PNG de film.py.

uso: python assemble.py CARPETA_DE_PNG CARPETA_DESTINO
El encuadre alto es un recorte del ancho, centrado en la gota: una sola tanda de
cálculo sirve para los dos.
"""
import glob
import os
import subprocess
import sys

src, dst = sys.argv[1:3]
FPS = 30
CROP = {'wide': None, 'tall': (648, 810, 684, 0)}      # ancho, alto, x, y
TV = 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p'
COLOR = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv']

frames = sorted(glob.glob(f'{src}/*.png'))
assert len(frames) == 241, f'faltan imágenes: {len(frames)} de 241'
os.makedirs(dst, exist_ok=True)
for shot, box in CROP.items():
    cut = 'crop={}:{}:{}:{},'.format(*box) if box else ''
    read = ['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', f'{src}/%03d.png']
    out = ['-vf', cut + TV, *COLOR, '-an']
    jobs = [
        # MP4 para casi todos; WebM para los navegadores sin H.264.
        [*read, *out, '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '21', '-profile:v', 'high', '-movflags', '+faststart', f'{dst}/{shot}.mp4'],
        [*read, *out, '-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0', '-row-mt', '1', '-cpu-used', '2', f'{dst}/{shot}.webm'],
    ]
    for still, n in (('start', 0), ('end', 240)):
        jobs.append(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{src}/{n:03d}.png', *(['-vf', cut[:-1]] if box else []), '-c:v', 'libwebp', '-quality', '84', f'{dst}/{shot}-{still}.webp'])
    for run in [subprocess.Popen(j) for j in jobs]:
        if run.wait(): sys.exit(1)
for f in sorted(glob.glob(f'{dst}/*')): print(os.path.getsize(f) // 1024, 'KB', os.path.basename(f))

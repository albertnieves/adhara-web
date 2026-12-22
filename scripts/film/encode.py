"""Primera y última imagen de cada encuadre, en WebP. uso: python encode.py CARPETA_DESTINO"""
import sys
from PIL import Image
for src,name,size in (('L','landscape',(1440,810)),('P','portrait',(640,1240))):
    for f,k in ((0,'start'),(111,'end')):
        Image.open(f'{src}/{f:03d}.png').convert('RGB').resize(size,Image.LANCZOS).save(f'{sys.argv[1]}/{name}-{k}.webp','WEBP',quality=80,method=6)

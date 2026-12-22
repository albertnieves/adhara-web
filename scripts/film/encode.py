"""Pasa los PNG de L/ y P/ a WebP. uso: python encode.py CARPETA_DESTINO"""
import sys,os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
D=sys.argv[1]
def go(a):
    src,dst,size=a
    if os.path.exists(dst) and os.path.getmtime(dst)>os.path.getmtime(src): return
    im=Image.open(src).convert('RGB')
    if im.size!=size: im=im.resize(size,Image.LANCZOS)
    im.save(dst,'WEBP',quality=78,method=6)
jobs=[]
for s,n,size in (('L','landscape',(1440,810)),('P','portrait',(640,1240))):
    os.makedirs(f'{D}/{n}',exist_ok=True)
    if os.path.isdir(s):
        jobs+=[(f'{s}/{f}',f'{D}/{n}/{f[:-4]}.webp',size) for f in sorted(os.listdir(s)) if f.endswith('.png')]
with ThreadPoolExecutor(4) as ex: list(ex.map(go,jobs))

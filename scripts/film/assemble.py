"""Monta los vídeos: imágenes rápidas calculadas (FL, FP) y lentas interpoladas (L, P)."""
import sys,os,subprocess,cv2,numpy as np
from timeline import FPS,COUNT,FAST,moment
from flow import flows,mid
STRETCH=30    # imágenes que se añaden al llenado para poder leer las notas
a=max(n for n in FAST if moment(n)<50);b=min(n for n in FAST if moment(n)>50)
def plan():
    """[(imagen rápida o None, momento)] en orden"""
    out=[(n if n in S else None,moment(n)) for n in range(a+1)]
    fa,fb=moment(a),moment(b);va=fa-moment(a-1);vb=moment(b+1)-fb;m=b-a+STRETCH
    for i in range(1,m):       # misma velocidad que sus vecinas en los dos extremos
        t=i/m;h=lambda p:p
        out.append((None,(2*t**3-3*t*t+1)*fa+(t**3-2*t*t+t)*va*m+(3*t*t-2*t**3)*fb+(t**3-t*t)*vb*m))
    return out+[(n if n in S else None,moment(n)) for n in range(b,COUNT)]
S=set(FAST);PLAN=plan()
def second(f): return next(i for i,(_,g) in enumerate(PLAN) if g>=f)/FPS
if __name__=='__main__':
    slow,quick,size,dst,crf=sys.argv[1:6];w,h=map(int,size.split('x'))
    # Con «scroll», refrescos muy seguidos para poder ir hacia atrás sin esperar; si no, solo donde hay
    # movimiento. En el frasco ya quieto nunca: se verían.
    keys='expr:lt(t,13.5)*gte(n,n_forced*8)' if sys.argv[6:]==['scroll'] else '0,3.5,12.6'
    have=sorted(int(x[:3]) for x in os.listdir(slow));cache={};pair={}
    def img(k):
        if k not in cache:
            if len(cache)>4: cache.pop(next(iter(cache)))
            cache[k]=cv2.imread(f'{slow}/{k:03d}.png')
        return cache[k]
    # Una sola pasada con las dos salidas: MP4 para casi todos y WebM para los navegadores sin H.264.
    tv=['-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-g','500','-force_key_frames',keys,'-an']
    ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',size,'-r',str(FPS),'-i','-',
        '-vf','scale=out_color_matrix=bt709:out_range=tv',*tv,'-c:v','libx264','-preset','veryslow','-crf',crf,'-profile:v','high','-sc_threshold','0','-movflags','+faststart',dst+'.mp4',
        '-vf','scale=out_color_matrix=bt709:out_range=tv',*tv,'-c:v','libvpx-vp9','-crf','40','-b:v','0','-row-mt','1','-cpu-used','2',dst+'.webm'],stdin=subprocess.PIPE)
    for n,f in PLAN:
        q=f'{quick}/{n:03d}.png' if n is not None else ''
        if q and os.path.exists(q): o=cv2.imread(q)
        else:
            p=max(k for k in have if k<=f+1e-6);r=min([k for k in have if k>f] or [p])
            if r==p: o=img(p)
            else:
                if (p,r) not in pair: pair.clear();pair[p,r]=flows(img(p),img(r))
                o=mid(img(p),img(r),pair[p,r],(f-p)/(r-p))
        if o.shape[:2]!=(h,w): o=cv2.resize(o,(w,h),interpolation=cv2.INTER_AREA)
        ff.stdin.write(o.tobytes())
    ff.stdin.close();sys.exit(ff.wait())

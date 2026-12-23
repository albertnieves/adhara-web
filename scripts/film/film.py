"""Calcula las imágenes de la secuencia de la portada (ver README.md).

uso: python film.py CARPETA ANCHO ALTO MUESTRAS "expresión con los números"
Los números son momentos de la escena (0 a 111); si la carpeta empieza por F,
imágenes del vídeo (timeline.py). Se salta los PNG que ya existen; más alto que
ancho, encuadre vertical.
"""
import sys,time,os;sys.path.insert(0,'.')
import bpy,numpy as np,math
import scene as C,geom as G
from timeline import moment,FAST
from scipy.interpolate import PchipInterpolator as PC
outdir=sys.argv[1];w,h,spp=map(int,sys.argv[2:5]);frames=eval(sys.argv[5]);os.makedirs(outdir,exist_ok=True)
N=112;SP=C.SPOUT
def ss(a,b,x): t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)
def ss5(a,b,x): t=min(1,max(0,(x-a)/(b-a)));return t**3*(t*(6*t-15)+10)
K=lambda *p:PC([a for a,_ in p],[b for _,b in p])
cam=dict(
 az=K((0,-64),(24,-58),(42,-46),(84,-33),(104,-27),(111,-25)),
 D=K((0,10.5),(20,8.6),(27,10),(40,50),(60,53),(84,57),(104,63),(111,64)),
 tz=K((0,17.35),(20,17.25),(27,16.2),(40,6.9),(60,6.6),(84,7.0),(104,7.0),(111,7.0)),
 ez=K((0,.2),(20,.3),(27,1.2),(40,7.5),(60,7.5),(84,7),(104,7.5),(111,7.5)))
LZ0,LZ1=1.66,7.42;F0,F1=43,84
def level(f): return LZ0+(LZ1-LZ0)*min(1,max(0,(f-F0)/(F1-F0)))**.93
def streamhead(f): # el hilo baja tras la gota
    t=max(0,f-29);return SP-.02*t-.082*t*t
def streamtop(f):
    t=max(0,f-78);return SP-.05-(.42*t*t if t>0 else 0)
S=C.build();s=bpy.context.scene
if os.environ.get('VT'): s.view_settings.view_transform=os.environ['VT'];s.view_settings.look=os.environ.get('LOOK','None')
S['cam'].data.lens=62
PT=h>w
S['cam'].data.sensor_fit='VERTICAL' if PT else 'HORIZONTAL'
if PT: S['cam'].data.sensor_height=30.1;S['cam'].data.shift_y=-.175
else: S['cam'].data.shift_x=-.14
liqS=C.glass('stream',(1,.80,.42),1.362,(.93,.60,.24))
bub=C.glass('bub',(1,1,1),.76,(1,1,1))
def drop(f):
    """gota que crece en el pico, se estrangula y cae: perfil de revolución"""
    if f<24:
        g=ss(-14,22,f);R=.13+.20*g;d=.02+.50*g**1.7;neck=.21-.13*ss(16,24,f)
        z=np.linspace(-(d+R),.0,90);sph=np.sqrt(np.clip(R*R-(z+d)**2,0,None))
        k=np.clip(-z/max(d,.05),0,1);con=np.where(z>-d,.235*(1-k)**1.5+neck*(1-(1-k)**1.5)*1.0,0)
        con=np.where(z>-d,con*(1-ss5(0,1,0))+0,0)
        r=np.where(z>-d,np.maximum(sph,con),sph)
        # suaviza la unión
        ker=np.hanning(13);ker/=ker.sum();r2=np.convolve(np.pad(r,6,mode='edge'),ker,'valid');r2[:3]=r[:3]
        wob=.02*math.sin(f*.9)
        prof=[(max(a,.001),b+SP) for a,b in zip(r2,z)]+[(.2,SP+.12),(.001,SP+.14)]
        return prof
    t=f-23.5;zc=SP-.62-.03*t-.085*t*t
    if zc<level(max(f,F0))-.2: return None
    R=.325;e=1+.10*math.cos(t*1.9)*math.exp(-t*.12);a=np.linspace(-np.pi/2,np.pi/2,50)
    return [(max(R/math.sqrt(e)*math.cos(q),.001),zc+R*e*math.sin(q)) for q in a]
def light(d,f):
    S['dawn'].default_value=d;L=lambda a,b:a*(1-d)+b*d
    S['back'].data.energy=L(1500,300);S['rimL'].data.energy=L(2400,2200);S['rimR'].data.energy=L(1100,700)*(.12+.88*ss(40,52,f));S['key'].data.energy=L(1100,1700)
    S['sun'].data.energy=L(.32,5.2);S['sun'].data.color=(1,L(.55,.84),L(.25,.62));s.view_settings.exposure=L(.25,-.12)
su=G.Surf();states={}
for f in range(N):
    on=ss(F0-1,F0+3,f)*(1-ss(82,86,f));dep=level(f)-LZ0
    amp=.35+.65*ss(F0,F0+14,f)
    su.step(1/26,on*amp,dep);states[f]=su.h.copy()
rng=np.random.default_rng(5);B=[(rng.uniform(0,6.28),rng.uniform(.05,1.25)**1.0,rng.uniform(0,1),rng.uniform(.025,.075),rng.uniform(.6,1.5)) for _ in range(90)]
SX=C.mesh.__call__
tmp=[]
def spheres(cs):
    V0,F0_=G.lathe([(max(math.cos(q),.001),math.sin(q)) for q in np.linspace(-np.pi/2,np.pi/2,9)],12);V=[];F=[]
    for (x,y,z,r) in cs:
        o=len(V)*len(V0);V.append(V0*r+[x,y,z]);F+=[[i+o for i in q] for q in F0_]
    return np.vstack(V),F
for f in frames:
    fn=f'{outdir}/{f:03d}.png'
    if outdir[0]=='F': f=moment(f)   # F*: imágenes del vídeo; el resto, momentos enteros
    if os.path.exists(fn): continue
    for o in tmp: bpy.data.meshes.remove(o.data)
    tmp=[]
    light(ss(56,104,f),f)
    lift=16*ss(85,95,f)**1.5;S['spout'].location=(0,0,lift);S['spout'].hide_render=lift>15.5
    # tapón y atomizador
    a=1-ss5(87,97,f);S['atom'].location=(0,0,G.H+a*13);S['atom'].hide_render=S['tube'].hide_render=f<=87
    c=1-ss5(94,105,f);S['cap'].location=(0,0,G.H+.04+c*15);S['cap'].hide_render=f<=94
    p=drop(f)
    if p: tmp.append(C.mesh('drop',*G.lathe(p,64),liqS));S['rc'].objects.link(tmp[-1])
    i0=min(int(f),N-1);su.h=states[i0]+(states[min(i0+1,N-1)]-states[i0])*(f-i0);lv=level(f);st=None;zt=streamtop(f);zh=streamhead(f)
    rad=lambda z:.285*np.sqrt(1/np.sqrt(1+np.maximum(SP-z,0)*.55))*(1+.035*np.sin(z*2.6+f*2.1)+.02*np.sin(z*5.3+f*3.7))
    off=lambda z:(.03*np.sin(z*.7+f*.55)*np.clip((SP-z)/8,0,1),.03*np.cos(z*.6+f*.47)*np.clip((SP-z)/8,0,1))
    if f>=29 and zt>lv:
        if zh>1.7:
            def rh(z,zh=zh): 
                q=rad(z)*(1-.45*np.exp(-np.maximum(z-zh,0)*1.2))
                hd=np.sqrt(np.clip(.30**2-(z-zh-.30)**2,0,None));return np.where(z<zh,-.2,np.maximum(np.where(z>zh+.3,q,0),hd))
            r,o=rh,off;lo=zh
        else: r,o=rad,off;lo=max(CZ,lv-.5) if (CZ:=G.CZ0) else 0
        if zt<SP-.1:
            r0=r;r=lambda z:np.where(z>zt,-.2,r0(z)*np.clip((zt-z)/.5,0,1)**.4)
        st=(lo,min(zt+.05,SP+.05),r,o)
    if f>=F0 or st:
        pud=.4+3.6*ss(F0-1,F0+7,f) if f<F0+7 else None
        lev=lv if f>=F0 else -5
        if f>=F0: parts=G.liquid(lev,su,st,pud)
        else:
            zz=np.arange(st[0]-.1,st[1]+.05,.045);rs=np.maximum(r(zz),.001);cx,cy=o(zz);ph=np.linspace(0,2*np.pi,48,endpoint=False)
            m=(rs>.002);zz,rs,cx,cy=zz[m],rs[m],cx[m],cy[m]
            # Al nacer (29), el hilo aún no tiene largo.
            parts=[] if len(zz)<2 else [None,G.loft([np.c_[a_+q*np.cos(ph),b_+q*np.sin(ph),np.full(48,z_)] for a_,b_,q,z_ in zip(cx,cy,rs,zz)])]
        for i,P in enumerate(parts):
            if P: tmp.append(C.mesh('liq',P[0],P[1],S['liq'] if i==0 else liqS));S['rc'].objects.link(tmp[-1])
        if F0+4<f<92:
            on=ss(F0+4,F0+10,f)*(1-ss(82,92,f));cs=[]
            for (th,rr,ph,br,sp) in B[:int(90*on)]:
                q=((f*.05*sp+ph)%1);dep=min(lv-G.CZ0-.25,2.6)*(1-abs(2*q-1)**1.5);x=(rr*(.35+q))*math.cos(th+q);y=(rr*(.35+q))*math.sin(th+q)
                if dep>.15: cs.append((x,y,lv-.12-dep,br))
            if cs: tmp.append(C.mesh('bub',*spheres(cs),bub))
    az=math.radians(float(cam['az'](f)));D=float(cam['D'](f))*(1.22 if PT else 1);tz=float(cam['tz'](f));ez=float(cam['ez'](f))
    C.aim(S['cam'],(D*math.sin(az),-D*math.cos(az),tz+ez),(0,0,tz))
    k=16;px,py=-k*math.sin(az),k*math.cos(az);S['panel'].scale=(26,17,1);C.aim(S['panel'],(px,py,6.2),(2*px,2*py,6.2))
    dd=ss(56,104,f);S['panelE'].default_value=(2.1*(1-dd)+.55*dd)*ss(30,46,f);S['panelC'].default_value=(1,.62+.3*dd,.30+.5*dd,1)
    dof=S['cam'].data.dof;dof.focus_distance=D-(4*ss(28,40,f));dof.aperture_fstop=float(np.interp(D,[8,12,46,72,90],[1.6,1.3,.35,.32,.3]))
    s.render.resolution_x=w;s.render.resolution_y=h;s.cycles.samples=spp;s.cycles.seed=int(f*8);s.render.filepath=os.path.abspath(fn)
    t=time.time();bpy.ops.render.render(write_still=True);print('RENDER',f,round(time.time()-t,1),flush=True)

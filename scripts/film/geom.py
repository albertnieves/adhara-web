"""Formas de la secuencia de la portada: frasco, tapón, líquido, gota e hilo (cm)."""
import numpy as np
from skimage import measure
W=4.03; H=8.38; CR=.32            # medio lado, alto y radio de esquina
CI=3.42; CIR=.55; CZ0=1.62; CZ1=7.72   # cavidad
NR=.62; NO=.86; NZ=9.25           # cuello
PLATE=(.285,.695,.34,.755)
def cap(u,v,a,b,w,d,leaf=.0):
    ax,ay=a;bx,by=b;dx,dy=bx-ax,by-ay;L=dx*dx+dy*dy
    t=np.clip(((u-ax)*dx+(v-ay)*dy)/L,0,1)
    r=np.hypot(u-ax-t*dx,v-ay-t*dy)
    ww=w*(1-leaf*np.abs(2*t-1)**1.6)+1e-6
    q=np.clip(1-(r/ww)**2,0,1)
    return d*np.sqrt(q)*(q**.25)
def flutes(u,v,items):
    h=np.zeros_like(u)
    for it in items: h=np.maximum(h,cap(u,v,*it))
    return h
D=.13
BODY=[((x,.05),(x,.87),.021,.10) for x in (.745,.797,.85,.90,.948)]
BODY+=[((.045,.045),(.135,.125),.026,D),((.16,.04),(.27,.125),.028,D),((.29,.03),(.44,.105),.028,D),
 ((.045,.15),(.17,.255),.036,D),((.13,.125),(.275,.24),.036,D),((.25,.10),(.38,.185),.034,D),
 ((.11,.515),(.655,.075),.032,D),((.11,.605),(.665,.165),.034,D),((.10,.70),(.68,.25),.036,D),((.20,.70),(.50,.47),.03,D),
 ((.045,.84),(.17,.935),.030,D),((.13,.80),(.315,.935),.032,D),((.215,.745),(.46,.935),.032,D),((.34,.765),(.60,.93),.032,D),((.50,.765),(.725,.915),.032,D)]
CAPF=[((x,.20),(x,.95),.016,.07) for x in (.80,.845,.885,.93,.968)]
CAPF+=[((.10,.05),(.40,.34),.026,D,.8),((.25,.04),(.49,.38),.026,D,.8),((.41,.04),(.72,.45),.028,D,.8),((.55,.03),(.74,.27),.026,D,.8),
 ((.08,.24),(.56,.70),.028,D,.8),((.20,.20),(.70,.82),.028,D,.8),((.38,.20),(.71,.64),.026,D,.8),
 ((.07,.42),(.55,.88),.028,D,.8),((.07,.62),(.40,.95),.026,D,.8),((.30,.44),(.63,.94),.026,D,.8),((.06,.83),(.19,.97),.022,D,.8),
 ((.70,.10),(.78,.44),.012,.06,.8),((.76,.07),(.80,.2),.012,.06,.8),((.70,.40),(.775,.70),.012,.06,.8),((.70,.64),(.775,.92),.012,.06,.8)]
def rsq(n,hw,r):
    """cuadrado redondeado: puntos, normales, cara y u (0-1) por cara"""
    P=[];N=[];F=[];U=[]
    k=n//4
    for f in range(4):
        s=(np.arange(k)+.5)/k
        # longitud recta 2(hw-r) + arco repartido
        st=2*(hw-r);arc=np.pi/2*r;T=st+arc;d=s*T-arc/2
        x=np.empty(k);y=np.empty(k);nx=np.empty(k);ny=np.empty(k)
        m=(d>=0)&(d<=st);x[m]=-hw+r+d[m];y[m]=-hw;nx[m]=0;ny[m]=-1
        a=d<0;th=d[a]/r;x[a]=-hw+r+r*np.sin(th);y[a]=-hw+r-r*np.cos(th);nx[a]=np.sin(th);ny[a]=-np.cos(th)
        a=d>st;th=(d[a]-st)/r;x[a]=hw-r+r*np.sin(th);y[a]=-hw+r-r*np.cos(th);nx[a]=np.sin(th);ny[a]=-np.cos(th)
        c,sn=[(1,0),(0,1),(-1,0),(0,-1)][f]
        P.append(np.c_[c*x-sn*y,sn*x+c*y]);N.append(np.c_[c*nx-sn*ny,sn*nx+c*ny]);F.append(np.full(k,f));U.append((x+hw)/(2*hw))
    return np.vstack(P),np.vstack(N),np.concatenate(F),np.concatenate(U)
def loft(rings,close_start=True,close_end=True):
    n=len(rings[0]);V=np.vstack(rings);Fc=[]
    i=np.arange(n);j=(i+1)%n
    for r in range(len(rings)-1):
        Fc.append(np.c_[r*n+i,r*n+j,(r+1)*n+j,(r+1)*n+i])
    F=np.vstack(Fc).tolist()
    if close_start: F.append(list(range(n))[::-1])
    if close_end: F.append(list(range((len(rings)-1)*n,len(rings)*n)))
    return V,F
def ring3(xy,z): return np.c_[xy,np.full(len(xy),z)]
def disp(F,U,v,items,plate):
    h=np.zeros(len(U))
    for f in range(4):
        m=F==f;u=U[m] if f%2==0 else 1-U[m]
        hh=flutes(u,np.full(u.shape,v),items)
        if plate and f==0:
            a,b,c,d=PLATE;e=.02
            s=np.clip(np.maximum(np.maximum(a-e-u,u-b-e),np.maximum(c-e-v,v-d-e))/.012,0,1)
            hh=hh*s
        h[m]=hh
    return h
def circ(n,r,ph): return np.c_[r*np.cos(ph),r*np.sin(ph)]
def fil(r,k=7):
    a=np.linspace(0,np.pi/2,k);return r*(1-np.sin(a)),r*(1-np.cos(a))  # inset,dz
def bottle(n=720,nv=210):
    P,N,F,U=rsq(n,W,CR);ph=np.arctan2(P[:,1],P[:,0]);R=[]
    fr=.16;ins,dz=fil(fr)
    R.append(ring3(P*.05,0));R.append(ring3(P*.6,0))
    for a,b in zip(ins,dz): R.append(ring3(P-N*a,b))
    for z in np.linspace(fr,H-fr,nv)[1:-1]:
        h=disp(F,U,1-z/H,BODY,True);R.append(ring3(P-N*h[:,None],z))
    for a,b in zip(ins[::-1],dz[::-1]): R.append(ring3(P-N*a,H-b))
    c=circ(n,1,ph)
    for t in (.35,.7,.95): R.append(ring3((P-N*fr)*(1-t)+c*(NO+.08)*t,H))
    R+= [ring3(c*(NO+.02),H+.03),ring3(c*NO,H+.1),ring3(c*NO,NZ-.08),ring3(c*(NO-.03),NZ-.02),ring3(c*(NO-.08),NZ),ring3(c*(NR+.06),NZ),ring3(c*(NR+.02),NZ-.02),ring3(c*NR,NZ-.08)]
    R+= [ring3(c*NR,CZ1+.12),ring3(c*(NR+.03),CZ1+.03),ring3(c*(NR+.12),CZ1)]
    Q,M,_,_=rsq(n,CI,CIR);fr=.4;ins,dz=fil(fr,9)
    for t in (.3,.7): R.append(ring3((Q-M*fr)*t+c*(NR+.12)*(1-t),CZ1))
    for a,b in zip(ins,dz): R.append(ring3(Q-M*a,CZ1-b))
    for z in np.linspace(CZ1-fr,CZ0+fr,24)[1:-1]: R.append(ring3(Q,z))
    for a,b in zip(ins[::-1],dz[::-1]): R.append(ring3(Q-M*a,CZ0+b))
    R+= [ring3(Q*.5,CZ0),ring3(Q*.05,CZ0)]
    return loft(R)
def capmesh(n=720,nv=150):
    HC=5.62;w=3.95
    P,N,F,U=rsq(n,w,CR);R=[];fr=.12;ins,dz=fil(fr)
    Q,M,_,_=rsq(n,w-.62,.3)
    # hueco interior abierto por abajo
    R+= [ring3(Q*.05,HC-.75),ring3(Q*.9,HC-.75),ring3(Q-M*.1,HC-.75),ring3(Q-M*.03,HC-.78),ring3(Q,HC-.85),ring3(Q,.06),ring3(Q+M*.05,0)]
    for a,b in zip(ins,dz): R.append(ring3(P-N*a,b))
    for z in np.linspace(fr,HC-fr,nv)[1:-1]:
        h=disp(F,U,1-z/HC,CAPF,False);R.append(ring3(P-N*h[:,None],z))
    for a,b in zip(ins[::-1],dz[::-1]): R.append(ring3(P-N*a,HC-b))
    R+= [ring3(P*.6,HC),ring3(P*.05,HC)]
    V,Fc=loft(R);return V,Fc
def lathe(prof,n=96):
    ph=np.linspace(0,2*np.pi,n,endpoint=False)
    return loft([ring3(circ(n,max(r,1e-3),ph),z) for r,z in prof])
# ---- líquido -------------------------------------------------
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def sd_cavity(X,Y,Z,o=.02):
    c=CI+o;r=CIR
    qx=np.abs(X)-c+r;qy=np.abs(Y)-c+r
    d2=np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-r
    zc=(CZ0+CZ1)/2;hz=(CZ1-CZ0)/2+o;fr=.4
    a=d2+fr;b=np.abs(Z-zc)-hz+fr
    return np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0)-fr
class Surf:
    """superficie del líquido: ecuación de ondas con el impacto del hilo"""
    def __init__(s,g=112):
        s.g=g;s.x=np.linspace(-CI-.05,CI+.05,g);s.h=np.zeros((g,g));s.v=np.zeros((g,g));s.dx=s.x[1]-s.x[0]
        s.X,s.Y=np.meshgrid(s.x,s.x,indexing='ij');s.rng=np.random.default_rng(3);s.t=0
        s.modes=s.rng.uniform(0,6.28,(6,))
    def step(s,dt,on,depth):
        n=14;d=dt/n;c2=min(1,.25+depth)*95.
        for _ in range(n):
            s.t+=d;p=np.pad(s.h,1,mode='edge')
            lap=(p[2:,1:-1]+p[:-2,1:-1]+p[1:-1,2:]+p[1:-1,:-2]-4*s.h)/s.dx**2
            r0=.42;jx=.10*np.sin(s.t*31+1)+.05*np.sin(s.t*53);jy=.10*np.cos(s.t*27)
            R2=(s.X-jx)**2+(s.Y-jy)**2
            f=-on*(150+90*np.sin(s.t*41+.6*np.sin(s.t*17)))*np.exp(-R2/(2*r0**2))
            s.v+=d*(c2*lap+f-5.5*s.v)
            pv=np.pad(s.v,1,mode='edge');s.v+=.018*(pv[2:,1:-1]+pv[:-2,1:-1]+pv[1:-1,2:]+pv[1:-1,:-2]-4*s.v)
            s.v-=s.v.mean();s.h+=d*s.v
        s.h-=s.h.mean()
def liquid(level,surf,stream=None,puddle=None,res=.055,bubbles=()):
    """level: altura media; stream=(zlo,zhi,rfun); puddle=radio del charco inicial"""
    ax=np.arange(-CI-.2,CI+.2+res,res);k0=int(np.floor((CZ0-.15)/res));top=level+.9
    ztop=stream[1] if stream else top
    kt=int(np.ceil(min(top,CZ1+.1)/res));z=np.arange(k0,kt+1)*res
    X,Y,Z=np.meshgrid(ax,ax,z,indexing='ij')
    from scipy.ndimage import map_coordinates
    gi=(ax-surf.x[0])/surf.dx;GX,GY=np.meshgrid(gi,gi,indexing='ij')
    hh=map_coordinates(surf.h,[GX,GY],order=3,mode='nearest')
    cav=sd_cavity(X,Y,Z)
    wall=np.clip(-sd_cavity(X[:,:,0],Y[:,:,0],np.full(X.shape[:2],(CZ0+CZ1)/2)),0,9)
    hh=hh+.13*np.exp(-wall/.13)     # menisco
    L=level+hh
    if puddle is not None:
        R=np.hypot(X[:,:,0],Y[:,:,0]);th=np.arctan2(Y[:,:,0],X[:,:,0])
        Rp=puddle*(1+.05*np.sin(3*th+.7)+.03*np.sin(5*th+2))
        e=np.clip((Rp-R),-9,9)
        L=CZ0+np.where(e>0,(level-CZ0)*np.sqrt(np.clip(1-(1-np.minimum(e/.38,1))**2,0,1))+hh*np.clip(e/1.,0,1)*.5,-.3)
    d=(Z-L[:,:,None])*.85
    if stream:
        zs=z;rs=stream[2](zs);cx,cy=stream[3](zs)
        ds=np.hypot(X-cx[None,None],Y-cy[None,None])-rs[None,None]
        ds=np.maximum(ds,stream[0]-Z)
        d=smin(d,ds,.22)
    f=np.maximum(d,cav)
    for (bx,by,bz,br) in bubbles:
        f=np.maximum(f,br-np.sqrt((X-bx)**2+(Y-by)**2+(Z-bz)**2))
    f[0]=f[-1]=1;f[:,0]=f[:,-1]=1;f[:,:,0]=1
    if stream is None or stream[1]<=z[-1]: f[:,:,-1]=np.maximum(f[:,:,-1],.02)
    out=[]
    if f.min()<0:
        V,F,_,_=measure.marching_cubes(f,0,spacing=(res,)*3);V+= [ax[0],ax[0],z[0]];out.append((V,F))
    if stream and stream[1]>z[-1]:
        r2=.03;m=.75;ax2=np.arange(-m,m+r2,r2);z2=np.arange(z[-1],stream[1]+.3,r2*1.3)
        # solape con el tramo inferior
        X,Y,Z=np.meshgrid(ax2,ax2,z2,indexing='ij');rs=stream[2](z2);cx,cy=stream[3](z2)
        d=np.hypot(X-cx[None,None],Y-cy[None,None])-rs[None,None]
        d=np.maximum(d,stream[0]-Z);d=np.maximum(d,Z-stream[1])
        d[:,:,-1]=1
        if d.min()<0:
            V,F,_,_=measure.marching_cubes(d,0,spacing=(r2,r2,r2*1.3));V+= [ax2[0],ax2[0],z2[0]];out.append((V,F))
    return out

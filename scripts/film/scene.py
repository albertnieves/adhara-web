"""Escena de Blender: materiales, dunas, cielo de noche a amanecer, luces, alambique y cámara."""
import bpy,numpy as np,math,os
import geom as G
HERE=os.path.dirname(os.path.abspath(__file__))
def mesh(name,V,F,mat,smooth=True,loc=(0,0,0)):
    me=bpy.data.meshes.new(name);me.from_pydata(np.asarray(V).tolist(),[],F if isinstance(F,list) else F.tolist());me.update()
    if smooth: me.shade_smooth()
    o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);o.location=loc
    if mat: me.materials.append(mat)
    return o
def nodes(m):
    m.use_nodes=True;t=m.node_tree;t.nodes.clear();return t,t.nodes,t.links
def glass(name,col,ior,shadow,absorb=None,dens=0,rough=0.0):
    m=bpy.data.materials.new(name);t,n,l=nodes(m)
    o=n.new('ShaderNodeOutputMaterial');g=n.new('ShaderNodeBsdfGlass');g.inputs['Color'].default_value=(*col,1);g.inputs['IOR'].default_value=ior;g.inputs['Roughness'].default_value=rough
    tr=n.new('ShaderNodeBsdfTransparent');tr.inputs['Color'].default_value=(*shadow,1)
    mx=n.new('ShaderNodeMixShader');lp=n.new('ShaderNodeLightPath')
    l.new(lp.outputs['Is Shadow Ray'],mx.inputs[0]);l.new(g.outputs[0],mx.inputs[1]);l.new(tr.outputs[0],mx.inputs[2]);l.new(mx.outputs[0],o.inputs['Surface'])
    if absorb:
        a=n.new('ShaderNodeVolumeAbsorption');a.inputs['Color'].default_value=(*absorb,1);a.inputs['Density'].default_value=dens;l.new(a.outputs[0],o.inputs['Volume'])
    return m
def metal(name,col,rough,bump=0,scale=30,aniso=0):
    m=bpy.data.materials.new(name);t,n,l=nodes(m)
    o=n.new('ShaderNodeOutputMaterial');p=n.new('ShaderNodeBsdfPrincipled');p.inputs['Base Color'].default_value=(*col,1);p.inputs['Metallic'].default_value=1;p.inputs['Roughness'].default_value=rough;p.inputs['Anisotropic'].default_value=aniso
    l.new(p.outputs[0],o.inputs[0])
    if bump:
        ns=n.new('ShaderNodeTexNoise');ns.inputs['Scale'].default_value=scale;ns.inputs['Detail'].default_value=3;b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=bump;b.inputs['Distance'].default_value=.05
        tc=n.new('ShaderNodeTexCoord');l.new(tc.outputs['Object'],ns.inputs['Vector']);l.new(ns.outputs[0],b.inputs['Height']);l.new(b.outputs[0],p.inputs['Normal'])
    return m
def sand(m=None):
    m=bpy.data.materials.new('sand');t,n,l=nodes(m)
    o=n.new('ShaderNodeOutputMaterial');p=n.new('ShaderNodeBsdfPrincipled');p.inputs['Roughness'].default_value=.85
    ns=n.new('ShaderNodeTexNoise');ns.inputs['Scale'].default_value=16;ns.inputs['Detail'].default_value=8;ns.inputs['Roughness'].default_value=.72
    cr=n.new('ShaderNodeValToRGB');cr.color_ramp.elements[0].color=(.50,.36,.215,1);cr.color_ramp.elements[1].color=(.74,.585,.40,1);cr.color_ramp.elements[0].position=.3;cr.color_ramp.elements[1].position=.72
    tc=n.new('ShaderNodeTexCoord');l.new(tc.outputs['Object'],ns.inputs['Vector']);l.new(ns.outputs[0],cr.inputs[0]);l.new(cr.outputs[0],p.inputs['Base Color'])
    b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.9;b.inputs['Distance'].default_value=.06;l.new(ns.outputs[0],b.inputs['Height']);l.new(b.outputs[0],p.inputs['Normal']);l.new(p.outputs[0],o.inputs[0])
    return m
def dune_h(X,Y):
    # rizos de viento + duna suave que sube hacia el fondo
    w=1.1*np.sin(Y*.07+1)+.8*np.sin(Y*.19+X*.03)+.5*np.sin(X*.11-Y*.05)
    ph=(X*.36+Y*1.0)*.95+w*1.5
    r=.5+.5*np.sin(ph);r=r**1.4
    amp=.32*(.55+.45*np.sin(X*.05+1.3)*np.cos(Y*.04))
    d=np.hypot(X,Y);flat=1-np.exp(-(d/6.5)**4)
    big=2.8*np.sin(X*.021+.6)*np.clip((Y-10)/90,0,1)+1.6*np.clip((Y-20)/120,0,1)*np.sin(X*.05+Y*.02)
    # la arena abraza la base: el frasco está posado, no flota
    q=np.maximum(np.abs(X),np.abs(Y));mound=.20*np.exp(-((q-4.35)/.9)**2)*(1+.5*np.sin(X*1.7+Y*.9)+.35*np.sin(Y*2.3-X*1.1))
    grain=.035*np.sin(X*3.1+np.sin(Y*2.2)*1.3)*np.sin(Y*2.7+np.sin(X*1.9))*np.exp(-(d/14)**2)
    return (r*amp-.12)*flat+big*flat+.10*(1-flat)+mound+grain
def world():
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;t,n,l=nodes(w)
    o=n.new('ShaderNodeOutputWorld');b=n.new('ShaderNodeBackground');tc=n.new('ShaderNodeTexCoord');sx=n.new('ShaderNodeSeparateXYZ')
    l.new(tc.outputs['Generated'],sx.inputs[0])
    def ramp(st):
        c=n.new('ShaderNodeValToRGB');e=c.color_ramp.elements;c.color_ramp.interpolation='B_SPLINE'
        while len(e)<len(st): e.new(.5)
        for i,(p,co) in enumerate(st): e[i].position=p;e[i].color=(*co,1)
        return c
    mr=n.new('ShaderNodeMapRange');mr.inputs['From Min'].default_value=-.15;mr.inputs['From Max'].default_value=1;l.new(sx.outputs['Z'],mr.inputs[0])
    N=ramp([(0,(.06,.026,.012)),(.125,(.27,.105,.034)),(.17,(.10,.042,.024)),(.26,(.028,.018,.018)),(.5,(.012,.010,.013)),(1,(.004,.004,.007))])
    A=ramp([(0,(.68,.53,.37)),(.125,(1.0,.86,.67)),(.22,(.90,.78,.61)),(.4,(.58,.51,.42)),(1,(.22,.22,.24))])
    l.new(mr.outputs[0],N.inputs[0]);l.new(mr.outputs[0],A.inputs[0])
    # el resplandor de la noche se concentra tras el frasco (+Y)
    dp=n.new('ShaderNodeVectorMath');dp.operation='DOT_PRODUCT';dp.inputs[1].default_value=(.62,.785,0);l.new(tc.outputs['Generated'],dp.inputs[0])
    m2=n.new('ShaderNodeMapRange');m2.interpolation_type='SMOOTHERSTEP';m2.inputs['From Min'].default_value=.45;m2.inputs['From Max'].default_value=1.0;m2.inputs['To Min'].default_value=.10;m2.inputs['To Max'].default_value=1.25;l.new(dp.outputs['Value'],m2.inputs[0])
    vm=n.new('ShaderNodeVectorMath');vm.operation='SCALE';l.new(N.outputs[0],vm.inputs[0]);l.new(m2.outputs[0],vm.inputs['Scale'])
    mx=n.new('ShaderNodeMix');mx.data_type='RGBA';mx.name='dawn';l.new(vm.outputs[0],mx.inputs[6]);l.new(A.outputs[0],mx.inputs[7]);l.new(mx.outputs[2],b.inputs['Color']);l.new(b.outputs[0],o.inputs[0])
    return mx.inputs[0]
def area(name,loc,target,size,sy,col,e):
    L=bpy.data.lights.new(name,'AREA');L.shape='RECTANGLE';L.size=size;L.size_y=sy;L.color=col;L.energy=e
    o=bpy.data.objects.new(name,L);bpy.context.scene.collection.objects.link(o);aim(o,loc,target);return o
def aim(o,loc,target):
    from mathutils import Vector
    o.location=loc;o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
SPOUT=17.6
def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;S={}
    gl=glass('glass',(1,1,1),1.5,(.97,.965,.955));S['liq']=glass('liq',(1,1,1),1.362,(.99,.90,.72),(.985,.74,.17),.36)
    acr=glass('cap',(1,1,1),1.48,(.97,.965,.955))
    gold=metal('gold',(.93,.68,.32),.16);copper=metal('copper',(.86,.42,.22),.2,.35,2.2)
    V,F=G.bottle();S['bottle']=mesh('bottle',V,F,gl)
    V,F=G.capmesh();S['cap']=mesh('cap',V,F,acr)
    # atomizador dorado
    z=G.H
    pr=[(.02,.02),(1.02,.02),(1.06,.06),(1.06,.95),(1.02,1.0),(.86,1.02),(.84,1.1),(.84,1.15),(.78,1.2),(.62,1.22),(.62,1.9),(.60,1.95),(.60,2.0),(.66,2.03),(.68,2.08),(.68,3.2),(.64,3.28),(.02,3.3)]
    S['atom']=mesh('atom',*G.lathe(pr),gold)
    tube=[(.10,-6.2),(.13,-6.2),(.13,0),(.10,0)]
    S['tube']=mesh('tube',*G.lathe([(.12,-6.0),(.14,-6.0),(.14,.1),(.02,.1)],24),glass('tubem',(1,1,1),1.45,(.95,.95,.95)));S['tube'].parent=S['atom']
    # placa
    a,b,c,d=G.PLATE;w=2*G.W
    x0,x1,z0,z1=-G.W+a*w,-G.W+b*w,G.H*(1-d),G.H*(1-c);y=-G.W-.05
    r=.06;t=.12
    bpy.ops.mesh.primitive_cube_add(size=1,location=((x0+x1)/2,y+t/2-.02,(z0+z1)/2));p=bpy.context.object;p.scale=(x1-x0,t,z1-z0);bpy.ops.object.transform_apply(location=False,scale=True)
    bv=p.modifiers.new('b','BEVEL');bv.width=.05;bv.segments=4;p.data.shade_smooth();S['plate']=p
    m=bpy.data.materials.new('plate');tt,n,l=nodes(m);o=n.new('ShaderNodeOutputMaterial');P=n.new('ShaderNodeBsdfPrincipled')
    im=n.new('ShaderNodeTexImage');im.image=bpy.data.images.load(HERE+'/platemask.png');im.image.colorspace_settings.name='Non-Color';im.extension='CLIP';im.interpolation='Cubic'
    tc=n.new('ShaderNodeTexCoord');mp=n.new('ShaderNodeMapping');l.new(tc.outputs['Object'],mp.inputs[0])
    mp.inputs['Rotation'].default_value=(math.radians(-90),0,0);mp.inputs['Scale'].default_value=(1/(x1-x0),1,1/(z1-z0));mp.inputs['Location'].default_value=(.5,.5,0)
    sep=n.new('ShaderNodeSeparateXYZ');cmb=n.new('ShaderNodeCombineXYZ');l.new(tc.outputs['Object'],sep.inputs[0])
    def madd(s,k): 
        q=n.new('ShaderNodeMath');q.operation='MULTIPLY_ADD';q.inputs[1].default_value=k;q.inputs[2].default_value=.5;l.new(s,q.inputs[0]);return q.outputs[0]
    l.new(madd(sep.outputs['X'],1/(x1-x0)),cmb.inputs[0]);l.new(madd(sep.outputs['Z'],1/(z1-z0)),cmb.inputs[1]);l.new(cmb.outputs[0],im.inputs[0])
    mc=n.new('ShaderNodeMix');mc.data_type='RGBA';mc.inputs[6].default_value=(.86,.60,.24,1);mc.inputs[7].default_value=(.98,.95,.88,1);l.new(im.outputs[0],mc.inputs[0]);l.new(mc.outputs[2],P.inputs['Base Color'])
    inv=n.new('ShaderNodeMath');inv.operation='SUBTRACT';inv.inputs[0].default_value=1;l.new(im.outputs[0],inv.inputs[1]);mm=n.new('ShaderNodeMath');mm.operation='MULTIPLY';mm.inputs[1].default_value=.92;l.new(inv.outputs[0],mm.inputs[0]);l.new(mm.outputs[0],P.inputs['Metallic'])
    P.inputs['Roughness'].default_value=.34;l.new(P.outputs[0],o.inputs[0]);p.data.materials.clear();p.data.materials.append(m)
    # pico del alambique: tubo de cobre curvo
    pts=[];R=[]
    for k in np.linspace(0,1,70):
        if k<.18: q=(0,0,SPOUT+k*12);
        else:
            a2=(k-.18)/.82;an=a2*1.15;rr=11
            q=(rr*(1-math.cos(an)),0,SPOUT+.18*12+rr*math.sin(an))
        pts.append(q);R.append(.30+.55*k+.0*k)
    pts=np.array(pts);n_=64;rings=[]
    T=np.gradient(pts,axis=0);T/=np.linalg.norm(T,axis=1)[:,None]
    ph=np.linspace(0,2*np.pi,n_,endpoint=False)
    def rg(i,r): 
        B=np.array([0,1,0]);Nn=np.cross(B,T[i]);return pts[i]+r*(np.cos(ph)[:,None]*Nn+np.sin(ph)[:,None]*B)
    rings=[rg(i,R[i]-.07) for i in range(20,-1,-1)]
    e=rg(0,R[0]-.035);e[:,2]-=.03;rings.append(e)
    rings+=[rg(i,R[i]+(.05 if 3<=i<=4 else 0)) for i in range(70)]
    V,F=G.loft(rings);S['spout']=mesh('spout',V,F,copper)
    # arena: malla fina cerca y gruesa lejos
    def grid(xs,ys):
        X,Y=np.meshgrid(xs,ys,indexing='ij');Z=dune_h(X,Y);nx,ny=X.shape;i=np.arange(nx*ny).reshape(nx,ny)
        return np.c_[X.ravel(),Y.ravel(),Z.ravel()],np.c_[i[:-1,:-1].ravel(),i[1:,:-1].ravel(),i[1:,1:].ravel(),i[:-1,1:].ravel()]
    g=np.sinh(np.linspace(-1,1,1000)*4.6);g=g/g.max()*420
    S['sand']=mesh('sand',*grid(g,g),sand())
    S['dawn']=world()
    S['back']=area('back',(3,26,9),(0,0,6),18,11,(1,.62,.32),0)
    S['rimL']=area('rimL',(-15,5,11),(0,0,6),2.2,15,(1,.86,.70),0)
    S['rimR']=area('rimR',(13,3,12),(0,0,7),1.6,15,(.72,.82,1),0)
    S['key']=area('key',(-9,-17,17),(0,0,5),9,9,(1,.93,.84),0)
    # panel de luz tras el frasco: solo lo ven los rayos que cruzan el vidrio
    bpy.ops.mesh.primitive_plane_add(size=1);pn=bpy.context.object;m=bpy.data.materials.new('panel');t,n,l=nodes(m);o=n.new('ShaderNodeOutputMaterial');e=n.new('ShaderNodeEmission')
    tc=n.new('ShaderNodeTexCoord');gr=n.new('ShaderNodeTexGradient');gr.gradient_type='SPHERICAL';mp=n.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(2,2,2);l.new(tc.outputs['Object'],mp.inputs[0]);l.new(mp.outputs[0],gr.inputs[0])
    ml=n.new('ShaderNodeMath');ml.operation='MULTIPLY';l.new(gr.outputs['Fac'],ml.inputs[0]);l.new(ml.outputs[0],e.inputs['Strength']);tb=n.new('ShaderNodeBsdfTransparent');ad=n.new('ShaderNodeAddShader');l.new(e.outputs[0],ad.inputs[0]);l.new(tb.outputs[0],ad.inputs[1]);l.new(ad.outputs[0],o.inputs[0]);pn.data.materials.append(m)
    for a in ('camera','diffuse','glossy','shadow','volume_scatter'): setattr(pn,'visible_'+a,False)
    S['panel']=pn;S['panelE']=ml.inputs[1];S['panelC']=e.inputs['Color']
    sun=bpy.data.lights.new('sun','SUN');sun.angle=math.radians(7);sun.color=(1,.83,.62);so=bpy.data.objects.new('sun',sun);s.collection.objects.link(so);aim(so,(-30,38,26),(0,0,0));S['sun']=so
    cam=bpy.data.cameras.new('cam');co=bpy.data.objects.new('cam',cam);s.collection.objects.link(co);s.camera=co;S['cam']=co
    rc=bpy.data.collections.new('solo_frasco');S['rc']=rc
    for k in ('bottle','cap','atom','tube','plate','spout'): rc.objects.link(S[k])
    for k in ('rimL','rimR','key','back'): S[k].light_linking.receiver_collection=rc
    cam.dof.use_dof=True;cam.sensor_width=36
    s.render.engine='CYCLES';c=s.cycles;c.device='CPU';c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.denoising_input_passes='RGB_ALBEDO_NORMAL'
    c.max_bounces=22;c.transmission_bounces=20;c.glossy_bounces=6;c.diffuse_bounces=2;c.transparent_max_bounces=24;c.caustics_reflective=False;c.caustics_refractive=False;c.sample_clamp_indirect=6;c.use_adaptive_sampling=True;c.adaptive_threshold=.03
    s.render.use_persistent_data=False
    s.view_settings.view_transform='Khronos PBR Neutral'
    s.render.image_settings.file_format='PNG'
    return S

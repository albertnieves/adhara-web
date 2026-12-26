"""Escena de Blender: piel, cuentagotas, sérum, luces y cámara. 1 unidad = 2 mm.

El cuentagotas es genérico (casquillo y tetina blancos, pipeta de vidrio), sin
marca ni etiqueta: no representa ningún producto de la tienda.
"""
import math
import bpy
import numpy as np
from mathutils import Vector
from skin import Skin

TIP = 14.0                      # altura de la boca sobre la piel
A, WALL = .60, .15              # radio exterior de la boca y grosor del vidrio
PINK = (1, .43, .51)            # color del sérum
PIPE = 16.0                     # largo de la pipeta hasta el casquillo


def mesh(name, V, F, mat):
    V, F = np.asarray(V, 'f4'), np.asarray(F, 'i4'); me = bpy.data.meshes.new(name)
    me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel())
    n = F.shape[1]; me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel())
    me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(len(F)) * n)
    me.update(calc_edges=True); me.shade_smooth()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat); return o


def lathe(r, z, n=128, warp=None):
    """Superficie de revolución; `warp(ángulo, i)` la descentra o deforma."""
    r, z = np.asarray(r, float), np.asarray(z, float); a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    R = np.maximum(r, 1e-4)[:, None] * np.ones(n)
    if warp is not None: R = R * warp(a[None], r[:, None], z[:, None])
    V = np.stack([R * np.cos(a), R * np.sin(a), z[:, None] * np.ones(n)], -1).reshape(-1, 3)
    i = np.arange(len(r) - 1)[:, None] * n; j = np.arange(n)[None]; k = (j + 1) % n
    return V, np.stack([i + j, i + k, i + n + k, i + n + j], -1).reshape(-1, 4)


def fillet(pts, rad, steps=8):
    """Poligonal (r, z) con las esquinas redondeadas."""
    P = [np.array(p, float) for p in pts]; out = [P[0]]
    for a, b, c in zip(P, P[1:], P[2:]):
        u, v = a - b, c - b; k = min(rad, .48 * np.hypot(*u), .48 * np.hypot(*v)); p, q = b + u / np.hypot(*u) * k, b + v / np.hypot(*v) * k
        for t in np.linspace(0, 1, steps): out.append((1 - t) ** 2 * p + 2 * t * (1 - t) * b + t * t * q)
    out.append(P[-1]); return np.array(out).T


def tree(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); return m, t.nodes, t.links


def glass(name, ior, shadow, absorb=None, dens=0., focus=0.):
    m, n, l = tree(name); o = n.new('ShaderNodeOutputMaterial'); g = n.new('ShaderNodeBsdfGlass')
    g.inputs['Color'].default_value = (1, 1, 1, 1); g.inputs['IOR'].default_value = ior; g.inputs['Roughness'].default_value = 0
    tr = n.new('ShaderNodeBsdfTransparent'); mx = n.new('ShaderNodeMixShader'); lp = n.new('ShaderNodeLightPath')
    if focus:       # la gota hace de lupa: concentra la luz en el centro y deja el borde en sombra
        w = n.new('ShaderNodeLayerWeight'); w.inputs['Blend'].default_value = .5; r = n.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'EASE'
        e = r.color_ramp.elements; e[0].position, e[0].color = .05, (*(c * focus for c in shadow), 1); e[1].position, e[1].color = .72, (*(c * .42 for c in shadow), 1)
        l.new(w.outputs['Facing'], r.inputs[0]); l.new(r.outputs[0], tr.inputs['Color'])
    else: tr.inputs['Color'].default_value = (*shadow, 1)
    l.new(lp.outputs['Is Shadow Ray'], mx.inputs[0]); l.new(g.outputs[0], mx.inputs[1]); l.new(tr.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], o.inputs['Surface'])
    if absorb:
        a = n.new('ShaderNodeVolumeAbsorption'); a.inputs['Color'].default_value = (*absorb, 1); a.inputs['Density'].default_value = dens; l.new(a.outputs[0], o.inputs['Volume'])
    return m


def plastic(name, col, rough, sss=0.):
    m, n, l = tree(name); o = n.new('ShaderNodeOutputMaterial'); p = n.new('ShaderNodeBsdfPrincipled')
    p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Roughness'].default_value = rough
    p.inputs['Subsurface Weight'].default_value = sss; p.inputs['Subsurface Radius'].default_value = (1, .8, .7); p.inputs['Subsurface Scale'].default_value = .5
    l.new(p.outputs[0], o.inputs[0]); return m


def skin_material():
    m, n, l = tree('piel'); o = n.new('ShaderNodeOutputMaterial'); p = n.new('ShaderNodeBsdfPrincipled'); tc = n.new('ShaderNodeTexCoord')
    def noise(scale, detail, lo, hi):
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = detail; l.new(tc.outputs['Object'], t.inputs['Vector'])
        r = n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = lo; r.inputs['From Max'].default_value = hi; l.new(t.outputs[0], r.inputs[0]); return r.outputs[0]
    def mix(f, a, b):
        x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'
        if f is not None: l.new(f, x.inputs[0])
        for s, v in ((6, a), (7, b)):
            if isinstance(v, tuple): x.inputs[s].default_value = (*v, 1)
            else: l.new(v, x.inputs[s])
        return x.outputs[2]
    base = mix(noise(.35, 4, .35, .68), (.80, .555, .455), (.78, .485, .40))      # rubor
    base = mix(noise(2.6, 3, .60, .80), base, (.70, .435, .335))                    # pigmento
    at = n.new('ShaderNodeAttribute'); at.attribute_name = 'poro'
    k = n.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = .16; l.new(at.outputs['Fac'], k.inputs[0])
    base = mix(k.outputs[0], base, (.60, .32, .25)); l.new(base, p.inputs['Base Color'])
    p.subsurface_method = 'RANDOM_WALK_SKIN'
    p.inputs['Subsurface Weight'].default_value = 1; p.inputs['Subsurface Radius'].default_value = (1, .36, .20); p.inputs['Subsurface Scale'].default_value = .85; p.inputs['Subsurface Anisotropy'].default_value = .7
    p.inputs['IOR'].default_value = 1.42; p.inputs['Specular IOR Level'].default_value = .5
    r = n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .3; r.inputs['From Max'].default_value = .7; r.inputs['To Min'].default_value = .36; r.inputs['To Max'].default_value = .50
    t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 1.2; t.inputs['Detail'].default_value = 4; l.new(tc.outputs['Object'], t.inputs['Vector']); l.new(t.outputs[0], r.inputs[0]); l.new(r.outputs[0], p.inputs['Roughness'])
    p.inputs['Coat Weight'].default_value = .18; p.inputs['Coat Roughness'].default_value = .24; p.inputs['Coat IOR'].default_value = 1.45
    l.new(p.outputs[0], o.inputs[0]); return m


def aim(o, loc, target):
    o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


def area(name, loc, target, w, h, col, e, spread=180):
    L = bpy.data.lights.new(name, 'AREA'); L.shape = 'RECTANGLE'; L.size = w; L.size_y = h; L.color = col; L.energy = e; L.spread = math.radians(spread)
    o = bpy.data.objects.new(name, L); bpy.context.scene.collection.objects.link(o); aim(o, loc, target); o.visible_camera = False; return o


def world():
    """Fondo celadón de la sección: claro a la altura de la vista, algo más hondo arriba."""
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; n.clear()
    o = n.new('ShaderNodeOutputWorld'); b = n.new('ShaderNodeBackground'); tc = n.new('ShaderNodeTexCoord'); sx = n.new('ShaderNodeSeparateXYZ'); r = n.new('ShaderNodeValToRGB')
    r.color_ramp.interpolation = 'B_SPLINE'; e = r.color_ramp.elements
    lin = lambda h: tuple((c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)))
    e[0].position, e[0].color = .30, (*lin('dfe7e0'), 1); e[1].position, e[1].color = .85, (*lin('d3dfd6'), 1); q = e.new(.52); q.color = (*lin('e9efe9'), 1)
    m = n.new('ShaderNodeMapRange'); m.inputs['From Min'].default_value = -.5; m.inputs['From Max'].default_value = .5
    l.new(tc.outputs['Generated'], sx.inputs[0]); l.new(sx.outputs['Z'], m.inputs[0]); l.new(m.outputs[0], r.inputs[0]); 
    dp = n.new('ShaderNodeVectorMath'); dp.operation = 'DOT_PRODUCT'; dp.inputs[1].default_value = (.86, 0, .51); l.new(tc.outputs['Generated'], dp.inputs[0])
    v = n.new('ShaderNodeValToRGB'); v.color_ramp.interpolation = 'B_SPLINE'; q = v.color_ramp.elements; sh, li = (.80, .84, .815, 1), (1.10, 1.09, 1.07, 1)
    q[0].position, q[0].color = .30, sh; q[1].position, q[1].color = .95, sh
    for p, c in ((.42, sh), (.56, li), (.68, li), (.80, sh)): z = q.new(p); z.color = c
    mr = n.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -.35; mr.inputs['From Max'].default_value = .35; l.new(dp.outputs['Value'], mr.inputs[0]); l.new(mr.outputs[0], v.inputs[0])
    mu = n.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1; l.new(r.outputs[0], mu.inputs[6]); l.new(v.outputs[0], mu.inputs[7]); l.new(mu.outputs[2], b.inputs['Color'])
    lp = n.new('ShaderNodeLightPath'); s = n.new('ShaderNodeMapRange'); s.inputs['To Min'].default_value = .46; s.inputs['To Max'].default_value = 1.0
    l.new(lp.outputs['Is Camera Ray'], s.inputs[0]); 
    tr = n.new('ShaderNodeMath'); tr.operation = 'MAXIMUM'; l.new(lp.outputs['Is Camera Ray'], tr.inputs[0]); l.new(lp.outputs['Is Transmission Ray'], tr.inputs[1]); l.new(tr.outputs[0], s.inputs[0])
    l.new(s.outputs[0], b.inputs['Strength']); l.new(b.outputs[0], o.inputs[0])


def build(detail=1.):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; S = {}
    S['serum'] = glass('serum', 1.40, (1, .82, .84), PINK, .64); S['gota'] = glass('gota', 1.40, (1, .80, .82), PINK, .46, 1.5)
    S['burbuja'] = glass('burbuja', 1 / 1.40, (1, 1, 1))
    vidrio = glass('vidrio', 1.50, (.96, .975, .97)); blanco = plastic('blanco', (.86, .855, .845), .32, .15); goma = plastic('goma', (.84, .83, .82), .48, .3)
    # pipeta: por fuera, de la boca al casquillo; por dentro, de vuelta
    drop = bpy.data.objects.new('cuentagotas', None); s.collection.objects.link(drop); S['dropper'] = drop
    k = np.linspace(0, 1, 60); out_r = A + (1.72 - A) * (k * k * (3 - 2 * k)); zz = 7.5 * k
    ro = np.r_[A - WALL * .5, A - .035, A, out_r[1:], 1.72, 1.72, 1.72]; zo = np.r_[-.0, .0, .035, zz[1:], 8, PIPE + .25, PIPE + .3]
    ri = np.r_[1.5, 1.5, 1.5, (out_r - WALL - .07 * k)[::-1], A - WALL * .5]; zi = np.r_[PIPE + .3, PIPE + .25, 8, zz[::-1] + .02, 0]
    S['pipe'] = mesh('pipeta', *lathe(np.r_[ro, ri], np.r_[zo, zi], 160), vidrio)
    bore = out_r - WALL - .07 * k; S['inner'] = lambda z: np.interp(z, zz, bore)
    S['collar'] = mesh('casquillo', *lathe(*fillet([(1.3, PIPE + .4), (4.35, PIPE + .4), (4.35, PIPE + 8.6), (2.3, PIPE + 8.6)], .28), 160), blanco)
    k = np.linspace(0, 1, 50); neck = 2.75 - .55 * np.sin(k * np.pi / 2) ** .8; q = np.linspace(0, np.pi / 2, 24)
    S['bulb'] = mesh('tetina', *lathe(np.r_[neck, 2.2 * np.cos(q)], np.r_[PIPE + 8.5 + 6.6 * k, PIPE + 15.1 + 2.2 * np.sin(q)], 128), goma)
    m, n, l = tree('junta'); o = n.new('ShaderNodeOutputMaterial'); e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = (.80, .84, .81, 1); e.inputs[1].default_value = .8; l.new(e.outputs[0], o.inputs[0])
    S['seal'] = mesh('junta', *lathe([1.9, 0], [PIPE + .35] * 2, 64), m)
    for o in ('pipe', 'collar', 'bulb', 'seal'): S[o].parent = drop
    # piel
    sk = S['skin'] = Skin(); N = int(1500 * detail); g = np.sinh(np.linspace(-1, 1, N) * 3.1); g = g / g.max() * 95
    X, Y = np.meshgrid(g, g, indexing='ij'); Z = sk(X, Y); i = np.arange(N * N).reshape(N, N)
    o = S['piel'] = mesh('piel', np.c_[X.ravel(), Y.ravel(), Z.ravel()], np.c_[i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel()], skin_material())
    at = o.data.attributes.new('poro', 'FLOAT', 'POINT'); at.data.foreach_set('value', sk.look(sk.mask, X, Y).ravel().astype('f4'))
    world()
    S['key'] = area('ventana', (-26, 14, 24), (0, 0, 2), 11, 16, (1, .98, .95), 10500)
    S['rim'] = area('contra', (16, 40, 15), (0, 0, 1), 24, 8, (1, .96, .92), 7500)
    S['fill'] = area('relleno', (26, -22, 20), (0, 0, 8), 22, 22, (.96, 1, .98), 2600)
    S['sol'] = area('sol', (-13, 24, 21), (0, 0, 0), 1.6, 1.6, (1, .95, .88), 5200)
    c = bpy.data.cameras.new('cam'); co = bpy.data.objects.new('cam', c); s.collection.objects.link(co); s.camera = co; S['cam'] = co
    c.sensor_width = 36; c.lens = 90; c.dof.use_dof = True; c.dof.aperture_blades = 0; c.clip_end = 1000
    s.render.engine = 'CYCLES'; y = s.cycles; y.device = 'CPU'; y.use_denoising = True; y.denoiser = 'OPENIMAGEDENOISE'; y.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    y.max_bounces = 16; y.transmission_bounces = 14; y.glossy_bounces = 5; y.diffuse_bounces = 2; y.transparent_max_bounces = 16; y.caustics_reflective = False; y.caustics_refractive = False
    y.sample_clamp_indirect = 8; y.use_adaptive_sampling = True; y.adaptive_threshold = .02
    s.view_settings.view_transform = 'Khronos PBR Neutral'; s.render.image_settings.file_format = 'PNG'; s.render.use_persistent_data = True
    return S

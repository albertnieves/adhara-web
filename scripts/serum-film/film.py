"""Calcula las imágenes del vídeo (ver README.md).

uso: python film.py CARPETA ANCHO ALTO MUESTRAS "expresión con los números de imagen"
"""
import math
import os
import sys
import time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
import scene as C
from scipy.interpolate import PchipInterpolator

FPS, COUNT = 30, 241
HERE = os.path.dirname(os.path.abspath(__file__))
DRIP, HIT = np.load(HERE + '/drip.npz'), np.load(HERE + '/impact.npz')
PINCH = float(DRIP['T'][-1]); DT = float(DRIP['dt'])
LAND = float(np.interp(C.TIP - .02, DRIP['drop'][:, 0, -1], np.arange(1, 901) * DT))      # tiempo de caída
K = lambda *p: PchipInterpolator(*zip(*p))
# segundo del vídeo -> tiempo de la simulación (cámara lenta que cambia de ritmo)
HIT_AT = 5.0                    # segundo en el que toca la piel
CLOCK = K((0, 6), (1.2, 17), (2.4, 31.5), (3.1, 34.6), (4.0, PINCH), (4.55, PINCH + .72 * LAND), (HIT_AT, PINCH + LAND))
AFTER = K((HIT_AT, 0), (5.3, .50), (6.4, 1.9), (7.2, 3.2), (8.01, 4.6))
CAM = dict(
    tz=K((0, 24.5), (1.5, 16.0), (2.6, 12.6), (3.4, 11.2), (4.0, 10.2), (4.55, 6.6), (HIT_AT, 2.6), (5.7, 1.3), (7.2, .95), (8.01, .9)),
    D=K((0, 92), (1.5, 46), (2.6, 31), (3.4, 33), (4.0, 39), (4.55, 41), (HIT_AT, 39), (5.7, 34), (7.2, 30.5), (8.01, 30)),
    el=K((0, 3), (3.2, 4), (4.0, 6), (HIT_AT, 13), (6.0, 16), (8.01, 17)),
    az=K((0, -22), (4.0, -9), (6, -2), (8.01, 5)))


def at(P, T, t):
    i = int(np.clip(np.searchsorted(T, t) - 1, 0, len(T) - 2)); k = float(np.clip((t - T[i]) / (T[i + 1] - T[i]), 0, 1)); return P[i] * (1 - k) + P[i + 1] * k


def irregular(a, r, z):
    """La piel no es un vidrio: el borde del charco no es un círculo perfecto."""
    k = np.clip((r - 1.0) / .7, 0, 1) * np.exp(-np.maximum(z, 0) / .45)
    return 1 + k * (.022 * np.cos(2 * a + .6) + .014 * np.cos(3 * a + 2.1) + .010 * np.cos(5 * a + .4) + .007 * np.cos(8 * a + 1.9))


class Film:
    def __init__(self, detail=1.): self.S = C.build(detail); self.tmp = []

    def liquid(self, name, r, z, warp=None, n=128): self.tmp.append(C.mesh(name, *C.lathe(r, z, n, warp), self.S['serum'])); return self.tmp[-1]

    def bubbles(self, cs):
        q = np.linspace(-np.pi / 2, np.pi / 2, 15); V0, F0 = C.lathe(np.cos(q), np.sin(q), 24)
        if cs: self.tmp.append(C.mesh('burbujas', np.vstack([V0 * r + [x, y, z] for x, y, z, r in cs]), np.vstack([F0 + i * len(V0) for i in range(len(cs))]), self.S['burbuja']))

    def pose(self, n):
        t = n / FPS; S = self.S
        for o in self.tmp: bpy.data.meshes.remove(o.data)
        self.tmp = []; sim = float(CLOCK(min(t, HIT_AT))); fallen = t >= HIT_AT
        away = max(0, t - HIT_AT - .15); lift = 1.1 * away ** 2; S['dropper'].location = (0, 0, C.TIP + lift); tip = C.TIP + lift
        # líquido de la pipeta y lo que cuelga de la boca
        if sim <= PINCH: z, r = at(DRIP['hang'], DRIP['T'], sim)
        else: z, r = at(DRIP['rest'], np.arange(1, 901) * DT, min(sim - PINCH + (away * 2 if fallen else 0), 4.4))
        top = 11.6 - .10 * min(sim, PINCH) / 4; up = np.linspace(.03, top, 90); rin = S['inner'](up) + .012
        m = np.linspace(1, 0, 24); men = (rin[-1] * m, top - .28 * (1 - m ** 4))
        self.liquid('serum', np.r_[r[::-1], rin, men[0][1:]], np.r_[-z[::-1], up, men[1][1:]]).location = (0, 0, tip)
        bub = [(.42 * math.cos(a) * q, .42 * math.sin(a) * q, tip + h, b) for a, q, h, b in ((.4, .7, 2.1, .05), (2.2, .9, 3.6, .075), (4.1, .5, 5.2, .06), (5.4, 1.6, 6.8, .10), (1.2, 1.9, 8.4, .07), (3.3, 1.2, 9.4, .12))]
        if sim > PINCH and not fallen:
            z, r = at(DRIP['drop'], np.arange(1, 901) * DT, sim - PINCH); self.liquid('gota', r[::-1], -z[::-1]).location = (0, 0, C.TIP)
            bub.append((.22, -.1, C.TIP - float(z[-1]) + .95, .055))
        elif fallen:
            r, z = at(HIT['shape'], HIT['T'], float(AFTER(min(t, 8.0)))); r, z = r.copy(), z.copy()
            i = int(np.argmin(z[:40])) if len(z) else 0; r, z = r[i:], z[i:]
            # baja un poco más que la piel para que el líquido entre en los surcos; la cima, cerrada en el eje
            r = np.r_[r[0] + .02, r, 0]; z = np.r_[-.35, z, z[-1]]; o = self.liquid('gota', r, z - .02, irregular, 192); o.data.materials[0] = self.S['gota']
        else:
            bub.append((.2, -.12, C.TIP - float(z[-1]) + .8, .05))
        self.bubbles(bub)
        az, el, D, tz = (float(CAM[k](min(t, 8.0))) for k in ('az', 'el', 'D', 'tz')); az, el = math.radians(az), math.radians(el)
        C.aim(S['cam'], (D * math.sin(az) * math.cos(el), -D * math.cos(az) * math.cos(el), tz + D * math.sin(el)), (0, 0, tz))
        d = S['cam'].data; d.dof.focus_distance = D - .5; d.dof.aperture_fstop = .16 * D / 40 * float(np.interp(t, [0, 2, 8], [1.6, 1, 1]))
        d.shift_x = -.20

    def render(self, n, w, h, spp, fn):
        self.pose(n); s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y = w, h; s.cycles.samples = spp; s.cycles.seed = n; s.cycles.use_animated_seed = False
        s.render.filepath = os.path.abspath(fn); t = time.time(); bpy.ops.render.render(write_still=True); print('IMAGEN', n, round(time.time() - t, 1), flush=True)


if __name__ == '__main__':
    out, w, h, spp = sys.argv[1], *map(int, sys.argv[2:5]); os.makedirs(out, exist_ok=True); F = Film(float(os.environ.get('DETAIL', 1)))
    for n in eval(sys.argv[5]):
        fn = f'{out}/{n:03d}.png'
        if not os.path.exists(fn): F.render(n, w, h, spp, fn)

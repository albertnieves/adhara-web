"""Relieve de la piel: surcos finos cruzados, poros y ondulación suave.

Una baldosa que se repite sin costura, en unidades de la escena (1 = 2 mm).
"""
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

SIZE, RES = 20.0, 2000


def _cells(rng, n, warp, X, Y, stretch):
    """Distancia al borde entre celdas (surcos) y a su centro, con repetición."""
    p = rng.uniform(0, SIZE, (n, 2))
    for _ in range(2):                            # algo de orden: la piel no es azar puro
        q = np.vstack([p + [i * SIZE, j * SIZE] for i in (-1, 0, 1) for j in (-1, 0, 1)])
        d, k = cKDTree(q).query(p, 7); v = p - q[k[:, 1:]].mean(1); p = (p - .35 * v) % SIZE
    q = np.vstack([p + [i * SIZE, j * SIZE] for i in (-1, 0, 1) for j in (-1, 0, 1)]) * [1, stretch]
    d, _ = cKDTree(q).query(np.c_[(X + warp[0]).ravel(), ((Y + warp[1]) * stretch).ravel()], 2, workers=-1)
    d = d.reshape(*X.shape, 2)
    return d[..., 1] - d[..., 0], d[..., 0]


def tile():
    rng = np.random.default_rng(11); a = np.arange(RES) * SIZE / RES; X, Y = np.meshgrid(a, a, indexing='ij'); px = RES / SIZE
    smooth = lambda s: (lambda g: g / g.std())(gaussian_filter(rng.standard_normal((RES, RES)), s * px, mode='wrap'))
    w = (.10 * smooth(.5) + .02 * smooth(.08), .10 * smooth(.5) + .02 * smooth(.08))
    e1, _ = _cells(rng, 1500, w, X, Y, 1.35)      # surcos primarios, cada medio milímetro largo
    e2, _ = _cells(rng, 9000, w, X, Y, 1.1)       # secundarios
    depth = np.clip(.75 + .35 * smooth(1.2), .2, 1.4)
    h = -.026 * depth * np.exp(-(e1 / .085) ** 1.2) - .010 * depth * np.exp(-(e2 / .04) ** 1.2)
    p = rng.uniform(0, SIZE, (420, 2)); q = np.vstack([p + [i * SIZE, j * SIZE] for i in (-1, 0, 1) for j in (-1, 0, 1)])
    d, k = cKDTree(q).query(np.c_[(X + w[0]).ravel(), (Y + w[1]).ravel()], 1, workers=-1); r = rng.uniform(.030, .062, 420)[k % 420]
    pore = np.exp(-(d / r) ** 2).reshape(X.shape); h -= .030 * pore
    h += .012 * smooth(.35) + .010 * smooth(1.1) + .0022 * smooth(.02)
    return h.astype('f4'), np.clip(pore + .5 * np.exp(-(e1 / .05) ** 2), 0, 1).astype('f4')


def shape(X, Y):
    """La forma del cuerpo: una loma suave que cae hacia el fondo y los lados."""
    return -.0040 * np.maximum(Y - 2, 0) ** 2 - .0011 * np.minimum(Y - 2, 0) ** 2 * .6 - .0016 * (X - 6) ** 2 * (X < 6) - .0030 * (X - 6) ** 2 * (X >= 6) + .0016 * 36


class Skin:
    def __init__(self):
        self.t, self.mask = tile(); self.zero = self.raw(np.zeros(1), np.zeros(1))[0]

    def look(self, q, X, Y): return map_coordinates(q, [(np.ravel(X) + 7.3) * RES / SIZE, (np.ravel(Y) + 3.1) * RES / SIZE], order=1, mode='grid-wrap').reshape(np.shape(X))
    def raw(self, X, Y): return shape(X, Y) + self.look(self.t, X, Y)
    def __call__(self, X, Y): return shape(X, Y) - shape(np.zeros(1), np.zeros(1))[0] + self.look(self.t, X, Y)

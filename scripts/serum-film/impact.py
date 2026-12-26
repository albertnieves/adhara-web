"""El golpe de la gota contra la piel, calculado.

Navier-Stokes con superficie libre y simetría axial: malla MAC, superficie por
conjunto de nivel, tensión superficial en la presión de la superficie, y línea
de contacto con histéresis (avanza, y luego se queda agarrada a la piel). Mismas
unidades que drip.py. Escribe impact.npz con el perfil (radio, altura) en cada
instante.
"""
import sys
import numpy as np
from numba import njit

BO, OH = 0.81, .22
R0 = 0.957
V = float(sys.argv[1]) if len(sys.argv) > 1 else 2.8
NR, NZ, DX = 116, 84, 0.03
C_ADV, C_REC = np.cos(np.radians(110)), np.cos(np.radians(60))
SLIP = 0.06


@njit(cache=True)
def cr(a, b, c, d, t):
    return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))


@njit(cache=True)
def sample(q, x, y):
    n, m = q.shape
    x = min(max(x, 0.), n - 1.001); y = min(max(y, 0.), m - 1.001)
    i, j = int(x), int(y); s, t = x - i, y - j
    a = np.zeros(4)
    for k in range(4):
        ii = min(max(i - 1 + k, 0), n - 1)
        a[k] = cr(q[ii, max(j - 1, 0)], q[ii, j], q[ii, j + 1], q[ii, min(j + 2, m - 1)], t)
    v = cr(a[0], a[1], a[2], a[3], s)
    lo = min(q[i, j], q[i + 1, j], q[i, j + 1], q[i + 1, j + 1]); hi = max(q[i, j], q[i + 1, j], q[i, j + 1], q[i + 1, j + 1])
    e = .25 * (hi - lo)
    return min(max(v, lo - e), hi + e)


@njit(cache=True)
def extend(q, ok, it):
    n, m = q.shape
    for _ in range(it):
        new = ok.copy(); q2 = q.copy()
        for i in range(n):
            for j in range(m):
                if ok[i, j]: continue
                s = 0.; c = 0
                for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    k, l = i + a, j + b
                    if 0 <= k < n and 0 <= l < m and ok[k, l]: s += q[k, l]; c += 1
                if c: q2[i, j] = s / c; new[i, j] = True
        q[:] = q2; ok[:] = new


@njit(cache=True)
def ghost(phi, i):
    """phi bajo la pared: el ángulo que ya tiene, dentro de los que aguanta."""
    s = (phi[i, 1] - phi[i, 0]) / DX
    return phi[i, 0] - DX * min(max(s, C_ADV), C_REC)


@njit(cache=True)
def pad(phi):
    n, m = phi.shape; g = np.empty((n + 2, m + 2)); g[1:-1, 1:-1] = phi
    for i in range(n): g[i + 1, 0] = ghost(phi, i); g[i + 1, -1] = 2 * phi[i, -1] - phi[i, -2]
    g[0] = g[1]
    g[-1] = 2 * g[-2] - g[-3]
    return g


@njit(cache=True)
def reinit(phi, it):
    n, m = phi.shape; p0 = phi.copy(); g0 = pad(p0)
    for _ in range(it):
        g = pad(phi)
        for i in range(n):
            for j in range(m):
                a, b = i + 1, j + 1; f = p0[i, j]; s = 1. if f > 0 else -1.
                if g0[a, b] * g0[a + 1, b] < 0 or g0[a, b] * g0[a - 1, b] < 0 or g0[a, b] * g0[a, b + 1] < 0 or g0[a, b] * g0[a, b - 1] < 0:
                    d = np.sqrt((g0[a + 1, b] - g0[a - 1, b]) ** 2 + (g0[a, b + 1] - g0[a, b - 1]) ** 2) / 2
                    D = DX * f / max(d, 1e-3 * DX)
                    phi[i, j] = g[a, b] - .5 * (s * abs(g[a, b]) - D)
                else:
                    x1 = (g[a, b] - g[a - 1, b]) / DX; x2 = (g[a + 1, b] - g[a, b]) / DX; y1 = (g[a, b] - g[a, b - 1]) / DX; y2 = (g[a, b + 1] - g[a, b]) / DX
                    if s > 0: q = max(max(x1, 0.) ** 2, min(x2, 0.) ** 2) + max(max(y1, 0.) ** 2, min(y2, 0.) ** 2)
                    else: q = max(min(x1, 0.) ** 2, max(x2, 0.) ** 2) + max(min(y1, 0.) ** 2, max(y2, 0.) ** 2)
                    phi[i, j] = g[a, b] - .5 * DX * s * (np.sqrt(q) - 1)


@njit(cache=True)
def volume(phi):
    v = 0.; ar = 0.; e = 1.5 * DX
    for i in range(phi.shape[0]):
        r = (i + .5) * DX
        for j in range(phi.shape[1]):
            q = phi[i, j]
            if q < -e: v += r
            elif q < e:
                v += r * (.5 - .5 * (q / e + np.sin(np.pi * q / e) / np.pi)); ar += r * (.5 / e) * (1 + np.cos(np.pi * q / e))
    k = 2 * np.pi * DX * DX
    return v * k, ar * k


@njit(cache=True)
def curvature(g):
    n, m = g.shape; k = np.zeros((n - 2, m - 2))
    for i in range(1, n - 1):
        r = (i - .5) * DX
        for j in range(1, m - 1):
            x = (g[i + 1, j] - g[i - 1, j]) / 2 / DX; y = (g[i, j + 1] - g[i, j - 1]) / 2 / DX
            xx = (g[i + 1, j] - 2 * g[i, j] + g[i - 1, j]) / DX ** 2; yy = (g[i, j + 1] - 2 * g[i, j] + g[i, j - 1]) / DX ** 2
            xy = (g[i + 1, j + 1] - g[i - 1, j + 1] - g[i + 1, j - 1] + g[i - 1, j - 1]) / 4 / DX ** 2
            q = x * x + y * y + 1e-9
            k[i - 1, j - 1] = min(max((xx * y * y - 2 * x * y * xy + yy * x * x) / q ** 1.5 + x / np.sqrt(q) / r, -1 / DX), 1 / DX)
    return k


@njit(cache=True)
def advance(phi, u, w, p, dt, steps, vol0):
    n, m = phi.shape; s1 = 2 * SLIP / DX; wall = (s1 - 1) / (s1 + 1)
    for it in range(steps):
        inside = phi < 0
        ou = np.zeros(u.shape, np.bool_); ow = np.zeros(w.shape, np.bool_)
        for i in range(n):
            for j in range(m):
                if inside[i, j]: ou[i, j] = ou[i + 1, j] = True; ow[i, j] = ow[i, j + 1] = True
        extend(u, ou, 8); extend(w, ow, 8); u[0] = 0; w[:, 0] = 0
        # transporte
        ph2 = phi.copy(); u2 = u.copy(); w2 = w.copy(); c = dt / DX
        for i in range(n):
            for j in range(m):
                if abs(phi[i, j]) < 6 * DX:
                    a = .5 * (u[i, j] + u[i + 1, j]); b = .5 * (w[i, j] + w[i, j + 1])
                    x = i - .5 * c * a; y = j - .5 * c * b
                    a = sample(u, x + .5, y); b = sample(w, x, y + .5)
                    ph2[i, j] = sample(phi, i - c * a, j - c * b)
        for i in range(1, n):
            for j in range(m):
                if ou[i, j]:
                    b = .25 * (w[i, j] + w[i - 1, j] + w[i, j + 1] + w[i - 1, j + 1])
                    um = u[i, j - 1] if j else wall * u[i, 0]; up = u[i, j + 1] if j < m - 1 else u[i, j]; ur = u[i + 1, j]
                    r = i * DX
                    lap = ((r + .5 * DX) * (ur - u[i, j]) - (r - .5 * DX) * (u[i, j] - u[i - 1, j])) / r / DX ** 2 + (up - 2 * u[i, j] + um) / DX ** 2 - u[i, j] / r ** 2
                    u2[i, j] = sample(u, i - c * u[i, j], j - c * b) + dt * OH * lap
        for i in range(n):
            for j in range(1, m):
                if ow[i, j]:
                    a = .25 * (u[i, j] + u[i + 1, j] + u[i, j - 1] + u[i + 1, j - 1])
                    r = (i + .5) * DX; wl = w[i - 1, j] if i else w[i, j]; wr = w[i + 1, j] if i < n - 1 else w[i, j]
                    lap = ((r + .5 * DX) * (wr - w[i, j]) - (r - .5 * DX) * (w[i, j] - wl)) / r / DX ** 2 + (w[i, j + 1] - 2 * w[i, j] + w[i, j - 1]) / DX ** 2
                    w2[i, j] = sample(w, i - c * a, j - c * w[i, j]) + dt * (OH * lap - BO)
        for i in range(n):                  # sin película de aire atrapada: toca y moja
            if ph2[i, 0] > 0 and ph2[i, 1] < 0: ph2[i, 0] = .5 * ph2[i, 1]
        phi[:] = ph2; u[:] = u2; w[:] = w2; w[:, 0] = 0; u[0] = 0
        if it % 4 == 0: reinit(phi, 4)
        v, ar = volume(phi); phi += (v - vol0) / ar
        k = curvature(pad(phi))
        # presión: en la superficie vale la curvatura
        co = np.zeros((n, m, 5)); rhs = np.zeros((n, m))
        for i in range(n):
            r = (i + .5) * DX
            for j in range(m):
                if phi[i, j] >= 0: p[i, j] = 0; continue
                rhs[i, j] = -((r + .5 * DX) * u[i + 1, j] - (r - .5 * DX) * u[i, j]) / r / DX / dt - (w[i, j + 1] - w[i, j]) / DX / dt
                for q in range(4):
                    a, b = i + (1 if q == 0 else -1 if q == 1 else 0), j + (1 if q == 2 else -1 if q == 3 else 0)
                    f = (1 + .5 * DX / r if q == 0 else 1 - .5 * DX / r if q == 1 else 1.) / DX ** 2
                    if a < 0 or b < 0 or a >= n or b >= m: continue
                    if phi[a, b] < 0: co[i, j, q] = f; co[i, j, 4] += f
                    else:
                        t = max(phi[i, j] / (phi[i, j] - phi[a, b]), .08); ks = (1 - t) * k[i, j] + t * k[a, b]
                        co[i, j, 4] += f / t; rhs[i, j] += f / t * ks
        for s in range(400):
            err = 0.
            for c2 in range(2):
                for i in range(n):
                    for j in range((i + c2) % 2, m, 2):
                        if phi[i, j] >= 0: continue
                        e = rhs[i, j]
                        if co[i, j, 0] > 0: e += co[i, j, 0] * p[i + 1, j]
                        if co[i, j, 1] > 0: e += co[i, j, 1] * p[i - 1, j]
                        if co[i, j, 2] > 0: e += co[i, j, 2] * p[i, j + 1]
                        if co[i, j, 3] > 0: e += co[i, j, 3] * p[i, j - 1]
                        d = e / co[i, j, 4] - p[i, j]; p[i, j] += 1.85 * d; err = max(err, abs(d))
            if err < 2e-3: break
        for i in range(1, n):
            for j in range(m):
                A, B = phi[i - 1, j] < 0, phi[i, j] < 0
                if A and B: u[i, j] -= dt * (p[i, j] - p[i - 1, j]) / DX
                elif A: t = max(phi[i - 1, j] / (phi[i - 1, j] - phi[i, j]), .08); u[i, j] -= dt * ((1 - t) * k[i - 1, j] + t * k[i, j] - p[i - 1, j]) / DX / t
                elif B: t = max(phi[i, j] / (phi[i, j] - phi[i - 1, j]), .08); u[i, j] -= dt * (p[i, j] - (1 - t) * k[i, j] - t * k[i - 1, j]) / DX / t
        for i in range(n):
            for j in range(1, m):
                A, B = phi[i, j - 1] < 0, phi[i, j] < 0
                if A and B: w[i, j] -= dt * (p[i, j] - p[i, j - 1]) / DX
                elif A: t = max(phi[i, j - 1] / (phi[i, j - 1] - phi[i, j]), .08); w[i, j] -= dt * ((1 - t) * k[i, j - 1] + t * k[i, j] - p[i, j - 1]) / DX / t
                elif B: t = max(phi[i, j] / (phi[i, j] - phi[i, j - 1]), .08); w[i, j] -= dt * (p[i, j] - (1 - t) * k[i, j] - t * k[i, j - 1]) / DX / t


def outline(phi):
    """Contorno phi=0 desde la pared (o el polo de abajo) hasta la cima."""
    from skimage.measure import find_contours
    from scipy.ndimage import gaussian_filter1d
    g = np.asarray(pad(phi)); n = 3
    c = max(find_contours(np.vstack([g[1:1 + n][::-1], g[1:]]), 0), key=len)
    r, z = (c[:, 0] - n + .5) * DX, (c[:, 1] - .5) * DX
    if z[0] > z[-1]: r, z = r[::-1], z[::-1]
    # se corta en el eje después de suavizar, para que la cima salga redonda
    s = np.r_[0, np.cumsum(np.hypot(np.diff(r), np.diff(z)))]; q = np.linspace(0, s[-1], 500); r, z = np.interp(q, s, r), np.interp(q, s, z)
    r, z = gaussian_filter1d(r, 7, mode='nearest'), gaussian_filter1d(z, 7, mode='nearest')
    m = (r > 0) & (z > -DX * .5); r, z = r[m], z[m]
    q = np.linspace(0, len(r) - 1, 260); a = np.arange(len(r)); return np.interp(q, a, r), np.interp(q, a, z)


if __name__ == '__main__':
    x = (np.arange(NR) + .5) * DX; y = (np.arange(NZ) + .5) * DX; X, Y = np.meshgrid(x, y, indexing='ij')
    phi = np.hypot(X, Y - R0 + .05) - R0
    u = np.zeros((NR + 1, NZ)); w = np.where(np.ones((NR, NZ + 1), bool), -V, 0.); p = np.zeros((NR, NZ)); vol = volume(phi)[0]
    dt = 4e-4; out = [outline(phi)]; T = [0.]; t = 0
    while t < 9:
        k = 50 if t < 3 else 125
        advance(phi, u, w, p, dt, k, vol); t += k * dt; out.append(outline(phi)); T.append(t)
        if not np.isfinite(phi).all(): print('roto en', t); break
    np.savez_compressed('impact.npz', T=np.array(T), shape=np.array(out, 'f4'), v=V)
    a = np.array([o[0][0] for o in out]); h = np.array([o[1].max() for o in out])
    for i in range(0, len(T), max(1, len(T) // 24)): print(f'{T[i]:.2f} base {a[i]:.2f} alto {h[i]:.2f}')

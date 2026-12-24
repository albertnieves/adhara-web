"""La gota que cuelga del cuentagotas y se suelta, calculada (no animada a mano).

Modelo lagrangiano de Fuchikami, Ishioka y Kiyono (1999): el líquido se corta
en rodajas de volumen fijo que se mueven por la gravedad, la tensión superficial
y la viscosidad. De ahí salen el cuello, el hilo y el rebote de la gota al
soltarse. Unidades: longitud 2 mm; tiempo, el capilar (unos 13 ms).
Escribe drip.npz con el perfil (z hacia abajo, radio) en cada instante.
"""
import numpy as np
from numba import njit

BO, OH, A = 0.81, 0.22, 0.60   # gravedad, viscosidad y radio de la boca


@njit(cache=True)
def forces(z, vol, a, top):
    n = len(vol)
    f = np.zeros(n + 1)
    d = z[1:] - z[:-1]
    r = np.sqrt(vol / (np.pi * d))
    dr = -r / (2 * d)
    for j in range(n):                      # peso
        f[j] += .5 * BO * vol[j]; f[j + 1] += .5 * BO * vol[j]
    for j in range(-1, n):                  # energía de superficie, -dE/dz
        if j < 0:
            if not top: continue
            r0, r1, L = a, r[0], .5 * d[0]
            q = np.sqrt((r1 - r0) ** 2 + L * L)
            er1 = np.pi * (q + (r0 + r1) * (r1 - r0) / q); eL = np.pi * (r0 + r1) * L / q
            g = er1 * dr[0] + .5 * eL
            f[1] -= g; f[0] += g
        elif j == n - 1:
            r0, L = r[j], .5 * d[j]; q = np.sqrt(r0 * r0 + L * L)
            er = np.pi * (q + r0 * r0 / q); eL = np.pi * r0 * L / q
            g = er * dr[j] + .5 * eL
            f[j + 1] -= g; f[j] += g
        else:
            r0, r1 = r[j], r[j + 1]; L = .5 * (d[j] + d[j + 1]); q = np.sqrt((r1 - r0) ** 2 + L * L)
            e0 = np.pi * (q - (r0 + r1) * (r1 - r0) / q); e1 = np.pi * (q + (r0 + r1) * (r1 - r0) / q); eL = np.pi * (r0 + r1) * L / q
            g0 = e0 * dr[j] + .5 * eL; g1 = e1 * dr[j + 1] + .5 * eL
            f[j + 1] -= g0; f[j] += g0; f[j + 2] -= g1; f[j + 1] += g1
    if not top:                              # tapa de arriba de la gota ya suelta
        r0, L = r[0], .5 * d[0]; q = np.sqrt(r0 * r0 + L * L)
        er = np.pi * (q + r0 * r0 / q); eL = np.pi * r0 * L / q
        g = er * dr[0] + .5 * eL
        f[1] -= g; f[0] += g
    return f


@njit(cache=True)
def step(z, v, vol, a, top, dt):
    """Velocidad con la viscosidad implícita (tridiagonal) y avance."""
    n = len(vol); d = z[1:] - z[:-1]
    f = forces(z, vol, a, top)
    m = np.zeros(n + 1); m[:-1] += vol / 2; m[1:] += vol / 2
    k = 6 * OH * vol / (d * d)
    lo = np.zeros(n + 1); di = m.copy(); up = np.zeros(n + 1); b = m * v + dt * f
    for j in range(n):
        di[j] += dt * k[j]; di[j + 1] += dt * k[j]; up[j] -= dt * k[j]; lo[j + 1] -= dt * k[j]
    s = 0
    if top: di[0] = 1; up[0] = 0; b[0] = 0
    for j in range(1, n + 1):
        w = lo[j] / di[j - 1]; di[j] -= w * up[j - 1]; b[j] -= w * b[j - 1]
    v[n] = b[n] / di[n]
    for j in range(n - 1, -1, -1): v[j] = (b[j] - up[j] * v[j + 1]) / di[j]
    for j in range(n + 1): z[j] += dt * v[j]


@njit(cache=True)
def run(z, v, vol, a, top, dt, steps, flow, rmin):
    for i in range(steps):
        if flow > 0: vol[0] += flow * dt
        step(z, v, vol, a, top, dt)
        if i % 20 == 0:
            d = z[1:] - z[:-1]
            r = np.sqrt(vol / (np.pi * d))
            k = len(r) - 4
            if r[3:k].min() < rmin: return i
    return steps


def remesh(z, v, vol, n):
    """Rodajas nuevas: finas donde el radio es pequeño y en las puntas."""
    d = np.diff(z); r = np.sqrt(vol / np.pi / d); zc = .5 * (z[1:] + z[:-1])
    fine = np.linspace(z[0], z[-1], 3000); rr = np.interp(fine, zc, r)
    end = np.minimum(fine - z[0] if r[0] < .3 * r.max() and TOP is False else 9, z[-1] - fine)
    w = 1 / (.018 + .055 * np.clip(rr / .8, 0, 1)) + 1 / (.02 + end * .35)
    c = np.r_[0, np.cumsum(.5 * (w[1:] + w[:-1]) * np.diff(fine))]; c /= c[-1]
    zn = np.interp(np.linspace(0, 1, n + 1), c, fine)
    cum = np.interp(zn, z, np.r_[0, np.cumsum(vol)])
    return zn, np.interp(zn, z, v), np.diff(cum)


def profile(z, vol, top):
    d = np.diff(z); r = np.sqrt(vol / np.pi / d); zc = .5 * (z[1:] + z[:-1])
    if top: zc = np.r_[z[0], zc, z[-1]]; r = np.r_[A, r, 0]
    else: zc = np.r_[z[0], zc, z[-1]]; r = np.r_[0, r, 0]
    # muestreo por arco: denso y liso en los polos
    s = np.r_[0, np.cumsum(np.hypot(np.diff(zc), np.diff(r)))]; q = np.linspace(0, s[-1], 260)
    return np.interp(q, s, zc), np.interp(q, s, r)


TOP = True
if __name__ == '__main__':
    from scipy.ndimage import gaussian_filter1d
    n = 90
    z = np.linspace(0, .45, n + 1); zc = .5 * (z[1:] + z[:-1])
    vol = np.pi * A * A * np.clip(1 - (zc / .47) ** 2, .02, 1) * np.diff(z); v = np.zeros(n + 1)
    P, T = [], []; t = 0; dt = 4e-5; chunk = 250
    while True:                                   # crece y se estira
        r = np.sqrt(vol / np.pi / np.diff(z)); neck = r[:len(r) // 3 + int(np.argmax(r[len(r) // 3:])) + 1].min()
        # el dedo aprieta hasta que el cuello cede; el resto lo hace el peso
        i = run(z, v, vol, A, True, dt, chunk, .11 if neck > .40 else 0, .02)
        t += i * dt; T.append(t); P.append(np.array(profile(z, vol, True)))
        if i < chunk: break
        z, v, vol = remesh(z, v, vol, n if z[-1] < 2.5 else 150)
        if t > 60: print('no se suelta', vol.sum(), z[-1]); break
    hang = len(T); print('se suelta en', round(t, 2), 'volumen', vol.sum(), 'largo', z[-1])
    d = np.diff(z); r = np.sqrt(vol / np.pi / d); k = 3 + int(np.argmin(r[3:-4])); print('cuello', z[k], r[k])
    # dos cuerpos: lo que se recoge en la boca y la gota
    u = [z[:k + 1].copy(), v[:k + 1].copy(), vol[:k].copy()]; w = [z[k + 1:].copy(), v[k + 1:].copy(), vol[k + 1:].copy()]
    R, D = [], []
    for i in range(900):
        TOP = True; u = list(remesh(*u, 60)); run(*u, A, True, dt, 125, 0, -1); R.append(np.array(profile(u[0], u[2], True)))
        TOP = False; w = list(remesh(*w, 110)); run(*w, A, False, dt, 125, 0, -1); D.append(np.array(profile(w[0], w[2], False)))
        if not np.isfinite(w[0]).all() or not np.isfinite(u[0]).all(): print('roto', i); break
    print('gota: volumen', w[2].sum(), 'radio', (w[2].sum() * 3 / 4 / np.pi) ** (1 / 3), 'v', np.average(w[1][1:], weights=w[2]))
    np.savez_compressed('drip.npz', T=np.array(T), hang=np.array(P, 'f4'), rest=np.array(R, 'f4'), drop=np.array(D, 'f4'), dt=125 * dt)

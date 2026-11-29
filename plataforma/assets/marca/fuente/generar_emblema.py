# Genera el emblema «K de khipu» y los archivos de marca.
# Dos trazos: la cuerda colgante (el palo de la K) y un cordón que se anuda alrededor de ella
# y sale en los dos brazos de la K. Cruces alternados (arriba, abajo, arriba, abajo) a lo largo del cordón.
# Uso: python3 generar_emblema.py [carpeta_de_salida]   (por defecto, la carpeta de marca, ../)
import numpy as np, json, os, re, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(AQUI)
SW, GAP = 9.0, 1.7

# Palo: la cuerda colgante, de arriba abajo.
PALO = ((36.0, 7.0), (36.0, 93.0))
# Cordón: brazo de arriba → arco de abajo del ojo → punta izquierda → arco de arriba → pierna.
CORDON = [
    (88, 7), (79, 19), (70, 31), (62, 42), (54, 52), (45, 59), (34, 63), (22, 62),
    (13, 56), (10, 47), (15, 39), (25, 34), (38, 33), (49, 37), (57, 44), (64, 54),
    (71, 67), (77, 80), (82, 93),
]

def catmull(P, n_per=300, alpha=0.5):
    P = np.array(P, float)
    P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        t0 = 0; t1 = t0 + np.linalg.norm(p1 - p0) ** alpha
        t2 = t1 + np.linalg.norm(p2 - p1) ** alpha; t3 = t2 + np.linalg.norm(p3 - p2) ** alpha
        t = np.linspace(t1, t2, n_per, endpoint=False)[:, None]
        A1 = (t1 - t) / (t1 - t0) * p0 + (t - t0) / (t1 - t0) * p1
        A2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2
        A3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3
        B1 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2
        B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3
        out.append((t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2)
    out.append(P[-2][None])
    return np.vstack(out)

class Trazo:
    def __init__(self, P, s0):
        self.P = np.asarray(P, float); self.seg = self.P[1:] - self.P[:-1]
        self.ds = np.hypot(*self.seg.T); self.S = np.concatenate([[0], np.cumsum(self.ds)])
        self.L = self.S[-1]; self.s0 = s0          # s0: dónde empieza en el tiempo global
    def at(self, s):
        s = min(max(s, 0), self.L); i = min(max(np.searchsorted(self.S, s, side='right') - 1, 0), len(self.ds) - 1)
        return self.P[i] + (s - self.S[i]) / self.ds[i] * self.seg[i]
    def tan(self, s):
        v = self.at(s + 0.3) - self.at(s - 0.3); return v / np.hypot(*v)
    def d(self, a, b, step=2.0):
        n = max(3, int(np.ceil((b - a) / step))); h = (b - a) / n
        pts = [self.at(a + k * h) for k in range(-1, n + 2)]
        out = f'M{pts[1][0]:.2f} {pts[1][1]:.2f}'
        for k in range(1, n + 1):
            p0, p1, p2, p3 = pts[k - 1], pts[k], pts[k + 1], pts[k + 2]
            c1 = p1 + (p2 - p0) / 6; c2 = p2 - (p3 - p1) / 6
            out += f'C{c1[0]:.2f} {c1[1]:.2f} {c2[0]:.2f} {c2[1]:.2f} {p2[0]:.2f} {p2[1]:.2f}'
        return out

def cruces(A, B, mismo):
    res = []
    for i in range(len(A.seg)):
        p, r = A.P[i], A.seg[i]
        j0 = i + 2 if mismo else 0
        q, sg = B.P[j0:-1], B.seg[j0:]
        den = r[0] * sg[:, 1] - r[1] * sg[:, 0]; qp = q - p
        with np.errstate(divide='ignore', invalid='ignore'):
            tt = (qp[:, 0] * sg[:, 1] - qp[:, 1] * sg[:, 0]) / den
            uu = (qp[:, 0] * r[1] - qp[:, 1] * r[0]) / den
        for k in np.where((tt >= 0) & (tt < 1) & (uu >= 0) & (uu < 1))[0]:
            j = j0 + k
            res.append((A.S[i] + tt[k] * A.ds[i], B.S[j] + uu[k] * B.ds[j]))
    return res

palo = Trazo(np.linspace(PALO[0], PALO[1], 200), 0.0)
cord = Trazo(catmull(CORDON), palo.L + 6.0)     # el palo cuelga primero; después se anuda el cordón

# Encuentros: (trazo, s) de cada lado
X = []
for sc, sp in cruces(cord, palo, False): X.append([(cord, sc), (palo, sp)])
for s1, s2 in cruces(cord, cord, True): X.append([(cord, s1), (cord, s2)])
print('cruces', len(X))
# Alternar a lo largo del cordón: arriba, abajo, arriba, abajo…
pasos = sorted([(s, xi, k) for xi, c in enumerate(X) for k, (t, s) in enumerate(c) if t is cord])
estado = {}   # índice del lado que va ARRIBA en cada cruce
for n, (s, xi, k) in enumerate(pasos):
    if xi not in estado: estado[xi] = k if n % 2 == 0 else 1 - k

ventanas = {palo: [], cord: []}
for xi, c in enumerate(X):
    ka = estado[xi]; (ta, sa), (tb, sb) = c[ka], c[1 - ka]
    u, v = ta.tan(sa), tb.tan(sb); sn = abs(u[0] * v[1] - u[1] * v[0])
    half = (SW / 2 + GAP) / max(sn, 0.35)
    ventanas[tb].append((sb - half, sb + half, ta, sa))

def piezas(t):
    w = sorted(ventanas[t], key=lambda v: v[0]); cuts = [0.0]
    for a, b, *_ in w: cuts += [max(a, 0), min(b, t.L)]
    cuts.append(t.L)
    return [(cuts[k], cuts[k + 1]) for k in range(0, len(cuts), 2) if cuts[k + 1] - cuts[k] > 0.5]

static_paths, els = [], []
E = SW + GAP + 1.5
for t in (palo, cord):
    for a, b in piezas(t):
        static_paths.append(t.d(a, b))
        els.append(dict(k='p', a=round(t.s0 + a, 3), b=round(t.s0 + b, 3), d=t.d(a, b)))
    for a, b, ta, sa in ventanas[t]:
        ba, bb = max(sa - E, 0), min(sa + E, ta.L)
        els.append(dict(k='w', a=round(t.s0 + a, 3), b=round(t.s0 + b, 3), d=t.d(a, b, 1.5),
                        ba=round(ta.s0 + ba, 3), bb=round(ta.s0 + bb, 3), bd=ta.d(ba, bb, 1.5)))
L = cord.s0 + cord.L
geom = dict(sw=SW, gap=GAP, L=round(float(L), 3), bw=round(3 * SW + 2 * GAP + 3, 2), els=els)
json.dump(geom, open(os.path.join(AQUI, 'geom_final.json'), 'w'))
print('L', round(L, 1), 'palo', round(palo.L, 1))

def g(color, sw=SW):
    return (f'<g fill="none" stroke="{color}" stroke-width="{sw}" stroke-linecap="butt" stroke-linejoin="round">'
            + ''.join(f'<path d="{d}"/>' for d in static_paths) + '</g>')
HEAD = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"'
TIT = 'role="img" aria-label="Emblema del Buscador de Huánuco: la K de khipu, un cordón anudado a una cuerda colgante"><title>Buscador de Huánuco</title>'
open(f'{OUT}/emblema.svg', 'w').write(f'{HEAD} {TIT}{g("currentColor")}</svg>\n')
open(f'{OUT}/emblema-blanco.svg', 'w').write(f'{HEAD} {TIT}{g("#ffffff")}</svg>\n')
open(f'{OUT}/emblema-color.svg', 'w').write(
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" {TIT}<rect width="120" height="120" rx="22" fill="#a3163b"/>'
    f'<g transform="translate(20 20) scale(.8)">{g("#ffffff")}</g></svg>\n')
open(f'{OUT}/favicon.svg', 'w').write(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="20" fill="#a3163b"/>'
    f'<g transform="translate(14 14) scale(.72)">{g("#ffffff", SW * 1.15)}</g></svg>\n')
# Wordmark: se conserva el texto en contornos de marca.svg y se cambia solo el emblema.
for f, col in (('marca.svg', '#a3163b'), ('marca-blanco.svg', '#ffffff')):
    p = os.path.join(OUT, f)
    if os.path.exists(p):
        s = open(p).read()
        s = re.sub(r'<g fill="none".*?</g>', lambda m: g(col), s, count=1, flags=re.S)
        open(p, 'w').write(s)

"""Firma v3 del quipu de Huánuco: razón de verosimilitud con alineación flexible.

Fases 1-4 del plan (`docs/PLAN_FIRMA_V3.md`), según `v3/PREREGISTRO.md`:
  1. Modelo de fondo ajustado al corpus (validación cruzada por museo).
  2. Huánuco como gramática con 24 variantes documentales.
  3. Alineación flexible: cada segmento del modelo toma 1-3 grupos registrados;
     dos disposiciones; hueco opcional para el grupo 5; dos sentidos de lectura.
  4. Puntaje = log P(datos | Huánuco) - log P(datos | fondo), promediado (media
     log-exp) sobre alineaciones, sentidos e imputaciones de los vacíos.

Solo usa el corpus oficial Open Quipu y la ficha QU1001.
"""
import itertools
import math
import random
from collections import Counter

import numpy as np

from quipu import colors, huanuco

ROLES = [1, 2, 3, 4, 6, 7]
M_SIZES = np.array([2, 4, 6, 9, 1, 1], dtype=float)
K_PRIOR = {1: 0.7, 2: 0.2, 3: 0.1}
LAYOUTS = {"modelo": [1, 2, 3, 4, 6, 7], "contigua": [1, 2, 6, 3, 4, 7]}
FAMILIES = ["A", "Bc", "Bo", "H", "G", "L", "M", "Z", "R", "N", "Y"]
FAM_IDX = {f: i for i, f in enumerate(FAMILIES)}
SMOOTH = 0.5
MAX_MISSING = 0.30


# ---------------------------------------------------------------- variantes
def variants():
    """24 variantes documentales de las sumas de grupo (orden de ROLES)."""
    out = []
    for plata in (60, 120):
        for sal in (40, 60, 50):
            for oro in (120, 116):
                s = {1: 800, 2: 700, 3: 800 + (plata - 60) + (oro - 120), 4: 580 + (sal - 40), 6: 500, 7: 500}
                for g5 in (True, False):
                    out.append({
                        "id": f"plata{plata}_sal{sal}_oro{oro}_g5{'si' if g5 else 'no'}",
                        "sums": np.array([s[r] for r in ROLES], dtype=float), "g5": g5,
                        "original": plata == 60 and sal == 40 and oro == 120 and g5,
                    })
    return out


def permuted_sums(base):
    """Las 179 permutaciones de las sumas de la variante original (sin la identidad)."""
    seen, out = set(), []
    for p in itertools.permutations(range(6)):
        v = tuple(base[list(p)])
        if v not in seen and list(p) != list(range(6)):
            seen.add(v)
            out.append(np.array(v))
    return out


def model_color_relations():
    """Qué pares de grupos del modelo comparten color dominante (QU1001)."""
    dom = {}
    for g in ROLES:
        fams = [colors.family(c) for _, _, c, gg in huanuco.PENDANTS if gg == g]
        dom[g] = Counter(fams).most_common(1)[0][0]
    pairs = [(a, b) for i, a in enumerate(ROLES) for b in ROLES[i + 1:]]
    return pairs, np.array([dom[a] == dom[b] for a, b in pairs])


COLOR_LIFT = 0.30  # v3.1: cuánto más (o menos) espera Huánuco coincidir en color que el fondo


def p_h_color(H, pb, mrel):
    """P_H(mismo color dominante) relativo al fondo (v3.1).

    v3 usaba P_H = 0,65 fijo, pero el fondo comparte color el ~73 % de las veces:
    coincidir con una relación «mismo» del modelo restaba. Ahora Huánuco siempre
    espera algo más (si el modelo dice «mismo») o algo menos (si dice «distinto")
    que el fondo; COLOR_LIFT es la amplitud y queda baja porque el testimonio de
    1549 no registra colores."""
    lift = getattr(H, "color_lift", COLOR_LIFT)
    return pb + (1 - pb) * lift if mrel else pb * (1 - lift)


def model_pair_counts():
    eq = tot = 0
    for g in ROLES:
        vals = [v for _, v, _, gg in huanuco.PENDANTS if gg == g]
        for a, b in zip(vals, vals[1:]):
            tot += 1
            eq += a == b
    return eq, tot


def model_pair_rate():
    eq = tot = 0
    for g in ROLES:
        vals = [v for _, v, _, gg in huanuco.PENDANTS if gg == g]
        for a, b in zip(vals, vals[1:]):
            tot += 1
            eq += a == b
    return eq / tot


# ---------------------------------------------------------------- alineaciones
def build_alignments(max_gap=3):
    """Tabla de alineaciones relativas al inicio. Cada fila: offsets (inicio, fin)
    de los 6 segmentos en orden de ROLES, largo total, disposición, hueco, prior."""
    rows = []
    for layout, order in LAYOUTS.items():
        gaps = range(0, max_gap + 1) if layout == "modelo" else [0]
        for ks in itertools.product((1, 2, 3), repeat=6):
            kmap = dict(zip(order, ks))
            for g in gaps:
                pos, se = 0, {}
                for r in order:
                    if layout == "modelo" and r == 6:
                        pos += g
                    se[r] = (pos, pos + kmap[r])
                    pos += kmap[r]
                prior = 0.5 * math.prod(K_PRIOR[k] for k in ks)
                rows.append(([se[r][0] for r in ROLES], [se[r][1] for r in ROLES], pos,
                             0 if layout == "modelo" else 1, g, prior,
                             [ROLES.index(r) for r in order]))
    starts = np.array([r[0] for r in rows])
    ends = np.array([r[1] for r in rows])
    length = np.array([r[2] for r in rows])
    layout = np.array([r[3] for r in rows])
    gap = np.array([r[4] for r in rows])
    prior = np.array([r[5] for r in rows])
    read = np.array([r[6] for r in rows])  # índices de ROLES en orden de lectura
    return {"s": starts, "e": ends, "L": length, "layout": layout, "gap": gap,
            "logprior": np.log(prior), "read": read}


ALIGN = build_alignments()


# ---------------------------------------------------------------- utilidades numéricas
def lgamma_vec(x):
    return np.vectorize(math.lgamma)(x)


def logdir_const(a):
    """Constante log de la Dirichlet para filas de a (…,6)."""
    a = np.atleast_2d(a)
    return np.array([math.lgamma(r.sum()) - sum(math.lgamma(v) for v in r) for r in a])


class LBetaTable:
    """log B(E+a, T-E+b) - log B(a, b) con tablas de lgamma (E, T enteros)."""

    def __init__(self, a, b, nmax=5000):
        k = np.arange(nmax + 1)
        self.la = np.array([math.lgamma(x + a) for x in k])
        self.lb = np.array([math.lgamma(x + b) for x in k])
        self.lab = np.array([math.lgamma(x + a + b) for x in k])
        self.c = math.lgamma(a) + math.lgamma(b) - math.lgamma(a + b)
        self.nmax = nmax

    def __call__(self, E, T):
        E = np.minimum(E.astype(int), self.nmax)
        T = np.minimum(T.astype(int), self.nmax)
        return self.la[E] + self.lb[T - E] - self.lab[T] - self.c


def fit_beta(rates, weights):
    """Beta por momentos sobre tasas por grupo (sobredispersión entre quipus)."""
    rates, weights = np.asarray(rates, float), np.asarray(weights, float)
    m = np.average(rates, weights=weights)
    v = np.average((rates - m) ** 2, weights=weights) + 1e-9
    k = max(m * (1 - m) / v - 1, 1.0)
    return max(m * k, 0.05), max((1 - m) * k, 0.05)


def smooth_props(x):
    x = x + SMOOTH
    return x / x.sum(axis=-1, keepdims=True)


def fit_dirichlet(samples):
    """Dirichlet por método de momentos (robusto) sobre proporciones suavizadas."""
    m = samples.mean(axis=0)
    v = samples.var(axis=0) + 1e-9
    a0 = np.median(m * (1 - m) / v - 1)
    a0 = max(a0, 0.5)
    return a0 * m


def logmeanexp(x, axis=None, w=None):
    x = np.asarray(x, dtype=float)
    if w is None:
        mx = np.max(x, axis=axis, keepdims=True)
        mx = np.where(np.isfinite(mx), mx, 0.0)
        out = mx + np.log(np.mean(np.exp(x - mx), axis=axis, keepdims=True))
    else:
        lw = np.log(w) - np.log(np.sum(w))
        y = x + lw
        mx = np.max(y, axis=axis, keepdims=True)
        mx = np.where(np.isfinite(mx), mx, 0.0)
        out = mx + np.log(np.sum(np.exp(y - mx), axis=axis, keepdims=True))
    return np.squeeze(out, axis=axis) if axis is not None else float(np.squeeze(out))


# ---------------------------------------------------------------- registros
def group_arrays(cords):
    """Resume las cuerdas en grupos registrados (orden registrado)."""
    groups = []
    for c in cords:
        if groups and groups[-1]["gid"] == c["group"]:
            groups[-1]["cords"].append(c)
        else:
            groups.append({"gid": c["group"], "cords": [c]})
    out = []
    for g in groups:
        vals = [c["value"] for c in g["cords"]]
        fams = np.zeros(len(FAMILIES))
        for c in g["cords"]:
            f = colors.family(c["color"])
            if f in FAM_IDX:
                fams[FAM_IDX[f]] += 1
        known = [(a, b) for a, b in zip(vals, vals[1:]) if a is not None and b is not None]
        out.append({
            "vals": vals, "n": len(vals), "miss": sum(v is None for v in vals),
            "eq": sum(a == b for a, b in known), "pairs": len(known), "fams": fams,
            "orders": [c["order"] for c in g["cords"]], "cord_ids": [c["cord_id"] for c in g["cords"]],
        })
    return out


# ---------------------------------------------------------------- fondo
class Background:
    """Modelo de fondo: cómo es un quipu típico del corpus (fase 1)."""

    def __init__(self, records, rng, n_samples=20000):
        values, eq, pairs = [], 0, 0
        grp_lists = []
        for r in records:
            g = group_arrays(r["cords"])
            grp_lists.append(g)
            for x in g:
                values += [v for v in x["vals"] if v is not None]
                eq += x["eq"]
                pairs += x["pairs"]
        self.values = np.array(values, dtype=float) if values else np.array([1.0])
        self.p_pair = (eq + 1) / (pairs + 2)
        rates = [x["eq"] / x["pairs"] for g in grp_lists for x in g if x["pairs"] >= 3]
        wts = [x["pairs"] for g in grp_lists for x in g if x["pairs"] >= 3]
        self.beta_pair = fit_beta(rates, wts)
        self.lbt_pair = LBetaTable(*self.beta_pair)
        props, sizes, single, eqc, eqn, same, samen = [], [], 0, 0, 0, 0, 0
        logN = []
        cand = [g for g in grp_lists if len(g) >= 6]
        nseg = 0
        for _ in range(n_samples):
            g = cand[rng.randrange(len(cand))]
            ks = [rng.choices((1, 2, 3), weights=(0.7, 0.2, 0.1))[0] for _ in range(6)]
            L = sum(ks)
            if L > len(g):
                continue
            s0 = rng.randrange(len(g) - L + 1)
            segs, pos = [], s0
            for k in ks:
                segs.append(g[pos:pos + k])
                pos += k
            if any(x["miss"] for seg in segs for x in seg):
                continue
            S = np.array([sum(sum(x["vals"]) for x in seg) for seg in segs], dtype=float)
            N = np.array([sum(x["n"] for x in seg) for seg in segs], dtype=float)
            props.append(smooth_props(S))
            sizes.append(smooth_props(N))
            logN.append(math.log(N.sum()))
            nseg += 6
            single += int((N == 1).sum())
            singles = [i for i in range(6) if N[i] == 1]
            for i, j in itertools.combinations(singles, 2):
                eqn += 1
                eqc += S[i] == S[j]
            doms = [int(np.argmax(sum(x["fams"] for x in seg))) if sum(x["fams"].sum() for x in seg) else -1
                    for seg in segs]
            for i, j in itertools.combinations(range(6), 2):
                if doms[i] >= 0 and doms[j] >= 0:
                    samen += 1
                    same += doms[i] == doms[j]
        props, sizes = np.array(props), np.array(sizes)
        self.logN_mu, self.logN_sd = float(np.mean(logN)), float(np.std(logN) + 1e-6)
        self.n_windows = len(props)
        self.a_prop = fit_dirichlet(props)
        self.a_size = fit_dirichlet(sizes)
        self.c_prop = logdir_const(self.a_prop)[0]
        self.c_size = logdir_const(self.a_size)[0]
        self.p_single = (single + 1) / (nseg + 2)
        self.p_eqclose = (eqc + 1) / (eqn + 2)
        self.p_samecolor = (same + 1) / (samen + 2)

    def summary(self):
        return {"ventanas": self.n_windows, "p_par_igual": round(self.p_pair, 4),
                "p_segmento_una_cuerda": round(self.p_single, 4),
                "p_cierres_iguales": round(self.p_eqclose, 4),
                "p_mismo_color": round(self.p_samecolor, 4),
                "beta_pares": [round(x, 3) for x in self.beta_pair],
                "log_cuerdas_ventana": [round(self.logN_mu, 3), round(self.logN_sd, 3)],
                "alpha_prop": [round(x, 3) for x in self.a_prop],
                "alpha_size": [round(x, 3) for x in self.a_size]}


# ---------------------------------------------------------------- Huánuco
class Huanuco:
    """Gramática de Huánuco con sus variantes (fase 2) y parámetros del universo."""

    def __init__(self, kappa=150, kappa_size=20, p_single=0.9, p_eqclose=0.8, p_color=0.65,
                 use_color=True, extra_sums=None, logN_sd=0.6):
        self.vars = variants()
        sums = [v["sums"] for v in self.vars]
        self.g5 = np.array([v["g5"] for v in self.vars])
        if extra_sums is not None:  # modelos falsos (permutaciones), con hueco opcional como la original
            sums += list(extra_sums)
            self.g5 = np.concatenate([self.g5, np.ones(len(extra_sums), dtype=bool)])
        P = np.array([s / s.sum() for s in sums])
        self.a = kappa * P
        self.c = logdir_const(self.a)
        self.a_size = kappa_size * M_SIZES / M_SIZES.sum()
        self.c_size = logdir_const(self.a_size)[0]
        self.p_single, self.p_eqclose, self.p_color = p_single, p_eqclose, p_color
        self.use_color = use_color
        self.p_pair = model_pair_rate()
        eqm, totm = model_pair_counts()
        self.lbt_pair = LBetaTable(eqm + 1, totm - eqm + 1)
        self.logN_mu, self.logN_sd = math.log(M_SIZES.sum()), logN_sd
        self.pairs, self.rel = model_color_relations()
        self.pair_idx = [(ROLES.index(a), ROLES.index(b)) for a, b in self.pairs]
        self.n_true = len(self.vars)


# ---------------------------------------------------------------- puntaje
def score_direction(groups, H, B, rng, K=8, want_best=False):
    """Matriz de puntajes (variantes × alineaciones) promediada sobre imputaciones."""
    m = len(groups)
    A = ALIGN
    ok_len = A["L"] <= m
    if not ok_len.any():
        return None
    n = np.array([g["n"] for g in groups], dtype=float)
    miss = np.array([g["miss"] for g in groups], dtype=float)
    eq = np.array([g["eq"] for g in groups], dtype=float)
    pr = np.array([g["pairs"] for g in groups], dtype=float)
    fams = np.array([g["fams"] for g in groups])
    cum = lambda x: np.concatenate([np.zeros((1,) + x.shape[1:]), np.cumsum(x, axis=0)])
    cn, cm, ce, cp, cf = cum(n), cum(miss), cum(eq), cum(pr), cum(fams)
    any_miss = miss.sum() > 0
    imps = []
    for _ in range(K if any_miss else 1):
        s = np.array([sum(v if v is not None else float(B.values[rng.randrange(len(B.values))]) for v in g["vals"])
                      for g in groups], dtype=float)
        imps.append(cum(s))
    singles_known = np.array([g["n"] == 1 and g["miss"] == 0 for g in groups])
    single_val = np.array([g["vals"][0] if g["n"] == 1 and g["miss"] == 0 else np.nan for g in groups])

    results = []  # por inicio: (puntajes V×A_s, logprior A_s, info)
    idx_valid = np.where(ok_len)[0]
    for st in range(m):
        sel = idx_valid[A["L"][idx_valid] <= m - st]
        if len(sel) == 0:
            break
        s_off = A["s"][sel] + st
        e_off = A["e"][sel] + st
        Nseg = cn[e_off] - cn[s_off]
        Mseg = cm[e_off] - cm[s_off]
        frac_miss = Mseg.sum(1) / Nseg.sum(1)
        keep = frac_miss <= MAX_MISSING
        if not keep.any():
            continue
        sel, s_off, e_off, Nseg, Mseg = sel[keep], s_off[keep], e_off[keep], Nseg[keep], Mseg[keep]
        read = A["read"][sel]
        # tamaños
        szp = smooth_props(Nseg)
        szr = np.take_along_axis(szp, read, axis=1)
        t_size = (H.c_size + (np.log(szp) * (H.a_size - 1)).sum(1)) - (B.c_size + (np.log(szr) * (B.a_size - 1)).sum(1))
        # pares
        E = (ce[e_off] - ce[s_off]).sum(1)
        T = (cp[e_off] - cp[s_off]).sum(1)
        t_pair = H.lbt_pair(E, T) - B.lbt_pair(E, T)
        lN = np.log(Nseg.sum(1))
        t_len = (-0.5 * ((lN - H.logN_mu) / H.logN_sd) ** 2 - math.log(H.logN_sd)) - \
                (-0.5 * ((lN - B.logN_mu) / B.logN_sd) ** 2 - math.log(B.logN_sd))
        # cierres (roles 6 y 7 = índices 4 y 5)
        t_close = np.zeros(len(sel))
        for i in (4, 5):
            one = Nseg[:, i] == 1
            t_close += np.where(one, math.log(H.p_single / B.p_single), math.log((1 - H.p_single) / (1 - B.p_single)))
        both = (Nseg[:, 4] == 1) & (Nseg[:, 5] == 1)
        gi6, gi7 = s_off[:, 4], s_off[:, 5]
        known = both & singles_known[np.minimum(gi6, m - 1)] & singles_known[np.minimum(gi7, m - 1)]
        same_v = single_val[np.minimum(gi6, m - 1)] == single_val[np.minimum(gi7, m - 1)]
        t_close += np.where(known, np.where(same_v, math.log(H.p_eqclose / B.p_eqclose),
                                            math.log((1 - H.p_eqclose) / (1 - B.p_eqclose))), 0.0)
        # color
        t_color = np.zeros(len(sel))
        if H.use_color:
            F = cf[e_off] - cf[s_off]  # (A,6,F)
            dom = np.where(F.sum(2) > 0, F.argmax(2), -1)
            for (i, j), mrel in zip(H.pair_idx, H.rel):
                valid = (dom[:, i] >= 0) & (dom[:, j] >= 0)
                same = dom[:, i] == dom[:, j]
                pb = B.p_samecolor
                ph = p_h_color(H, pb, mrel) if getattr(H, "v31", True) else (H.p_color if mrel else 1 - H.p_color)
                t_color += np.where(valid, np.where(same, math.log(ph / pb), math.log((1 - ph) / (1 - pb))), 0.0)
        shared = t_size + t_pair + t_close + t_color + t_len
        # proporciones, por imputación
        per_imp = []
        for ci in imps:
            S = ci[e_off] - ci[s_off]
            P = smooth_props(S)
            lp = np.log(P)
            lpr = np.take_along_axis(lp, read, axis=1)
            t_bg = B.c_prop + (lpr * (B.a_prop - 1)).sum(1)
            t_h = H.c[:, None] + (H.a - 1) @ lp.T  # (V, A)
            per_imp.append(t_h - t_bg[None, :] + shared[None, :])
        sc = logmeanexp(np.stack(per_imp), axis=0)  # (V, A)
        # el grupo 5: presente = hueco 1-3 en «modelo»; ausente = hueco 0 o «contigua»
        gap = A["gap"][sel]
        lay = A["layout"][sel]
        allowed = np.where(H.g5[:, None], (lay[None, :] == 1) | (gap[None, :] >= 1), gap[None, :] == 0)
        lpri = A["logprior"][sel]
        sc = np.where(allowed, sc, -np.inf)
        results.append((sc, lpri, st, sel, s_off, e_off))
    if not results:
        return None
    allsc = np.concatenate([r[0] for r in results], axis=1)
    allpr = np.concatenate([r[1] for r in results])
    w = np.exp(allpr)
    # media log-exp ponderada por el prior, por variante, solo sobre alineaciones permitidas
    out = np.empty(allsc.shape[0])
    for v in range(allsc.shape[0]):
        ok = np.isfinite(allsc[v])
        out[v] = logmeanexp(allsc[v, ok], w=w[ok]) if ok.any() else -np.inf
    best = None
    if want_best:
        v0 = 0  # variante original
        j = int(np.nanargmax(np.where(np.isfinite(allsc[v0]), allsc[v0] + allpr, -np.inf)))
        acc = 0
        for sc, lpri, st, sel, s_off, e_off in results:
            if j < acc + sc.shape[1]:
                k = j - acc
                best = {"start": st, "seg_start": s_off[k].tolist(), "seg_end": e_off[k].tolist(),
                        "layout": "modelo" if ALIGN["layout"][sel[k]] == 0 else "contigua",
                        "gap": int(ALIGN["gap"][sel[k]]), "score": float(allsc[v0, j])}
                break
            acc += sc.shape[1]
    return out, best


def score_record(cords, H, B, rng, K=8, want_best=False):
    """LR por variante: media log-exp sobre los dos sentidos de lectura."""
    g = group_arrays(cords)
    fw = score_direction(g, H, B, rng, K, want_best)
    bw = score_direction(list(reversed(g)), H, B, rng, K, want_best)
    outs = [x for x in (fw, bw) if x is not None]
    if not outs:
        return None
    lr = logmeanexp(np.stack([o[0] for o in outs]), axis=0) if len(outs) == 2 else outs[0][0]
    res = {"lr": lr, "groups": g}
    if want_best:
        cand = [(o[1], name) for o, name in ((fw, "registrado"), (bw, "invertido")) if o is not None and o[1]]
        if cand:
            b, name = max(cand, key=lambda t: t[0]["score"])
            b["sentido"] = name
            res["best"] = b
    return res

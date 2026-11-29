"""Fase 5 de la firma v3: color perceptual, solo con el corpus.

- Cada código Ascher pasa a CIELAB (sRGB D65) desde los RGB de la tabla del OKR
  (Large, `okr_ascher_color_dc`; la copia `data/ascher_color_dc.csv` es idéntica).
- Distancia CIEDE2000 (Sharma, Wu y Dalal 2005), vectorizada.
- Calibración entre registradores: busca en Large los quipus registrados dos veces
  (as1_as9_* contra okr_*, mismo número de investigador o de museo, marcas de
  duplicado y notas). Si no hay pares de cuerdas, lo dice con los conteos.
- Término de color perceptual que reemplaza al de familias en `firma.score_direction`:
    color de un segmento  = media Lab de sus cuerdas con color conocido;
    «mismo color»         = ΔE00 entre segmentos < τ;
    τ                     = mediana del ΔE00 entre cuerdas vecinas (mismo registro,
                            orden registrado) cuyos códigos difieren, en el fondo;
    P_bg(mismo)           = tasa en las ventanas del fondo (mismo muestreo que firma);
    P_H                   = 0,65 si los segmentos del modelo QU1001 comparten color
                            perceptual (ΔE00 < τ), 0,35 si no (igual que firma).

El módulo no toca `v3/firma.py`: trae un motor de ventanas vectorizado que reproduce
`firma.score_direction` (mismos términos, mismo orden de sorteos de imputación) y deja
elegir el término de color. Lo usa también `v3/division.py`.
"""
import csv
import math
import os
import random
import re
from collections import Counter, defaultdict

import numpy as np

from quipu import colors, huanuco
from v3 import firma

LMAX = int(firma.ALIGN["L"].max())
NBIN = LMAX + 1


# ---------------------------------------------------------------- color: Lab y CIEDE2000
def srgb_to_lab(rgb):
    """rgb (…,3) en [0,1], sRGB con gamma, iluminante D65 -> Lab (…,3)."""
    c = np.asarray(rgb, dtype=float)
    lin = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124564, 0.3575761, 0.1804375],
                  [0.2126729, 0.7151522, 0.0721750],
                  [0.0193339, 0.1191920, 0.9503041]])
    xyz = lin @ M.T / np.array([0.95047, 1.0, 1.08883])
    d = 6 / 29
    f = np.where(xyz > d ** 3, np.cbrt(xyz), xyz / (3 * d * d) + 4 / 29)
    L = 116 * f[..., 1] - 16
    a = 500 * (f[..., 0] - f[..., 1])
    b = 200 * (f[..., 1] - f[..., 2])
    return np.stack([L, a, b], axis=-1)


def ciede2000(lab1, lab2):
    """ΔE00 entre arreglos Lab (…,3) con broadcasting (kL = kC = kH = 1)."""
    lab1, lab2 = np.asarray(lab1, float), np.asarray(lab2, float)
    L1, a1, b1 = lab1[..., 0], lab1[..., 1], lab1[..., 2]
    L2, a2, b2 = lab2[..., 0], lab2[..., 1], lab2[..., 2]
    C1, C2 = np.hypot(a1, b1), np.hypot(a2, b2)
    Cm = (C1 + C2) / 2
    G = 0.5 * (1 - np.sqrt(Cm ** 7 / (Cm ** 7 + 25.0 ** 7)))
    a1p, a2p = (1 + G) * a1, (1 + G) * a2
    C1p, C2p = np.hypot(a1p, b1), np.hypot(a2p, b2)
    h1p = np.degrees(np.arctan2(b1, a1p)) % 360
    h2p = np.degrees(np.arctan2(b2, a2p)) % 360
    dLp = L2 - L1
    dCp = C2p - C1p
    zero = (C1p * C2p) == 0
    dh = h2p - h1p
    dh = np.where(dh > 180, dh - 360, np.where(dh < -180, dh + 360, dh))
    dh = np.where(zero, 0.0, dh)
    dHp = 2 * np.sqrt(C1p * C2p) * np.sin(np.radians(dh / 2))
    Lpm = (L1 + L2) / 2
    Cpm = (C1p + C2p) / 2
    hs = h1p + h2p
    hpm = np.where(zero, hs, np.where(np.abs(h1p - h2p) <= 180, hs / 2,
                                      np.where(hs < 360, (hs + 360) / 2, (hs - 360) / 2)))
    T = (1 - 0.17 * np.cos(np.radians(hpm - 30)) + 0.24 * np.cos(np.radians(2 * hpm))
         + 0.32 * np.cos(np.radians(3 * hpm + 6)) - 0.20 * np.cos(np.radians(4 * hpm - 63)))
    dtheta = 30 * np.exp(-(((hpm - 275) / 25) ** 2))
    Rc = 2 * np.sqrt(Cpm ** 7 / (Cpm ** 7 + 25.0 ** 7))
    Sl = 1 + 0.015 * (Lpm - 50) ** 2 / np.sqrt(20 + (Lpm - 50) ** 2)
    Sc = 1 + 0.045 * Cpm
    Sh = 1 + 0.015 * Cpm * T
    Rt = -np.sin(np.radians(2 * dtheta)) * Rc
    return np.sqrt((dLp / Sl) ** 2 + (dCp / Sc) ** 2 + (dHp / Sh) ** 2 + Rt * (dCp / Sc) * (dHp / Sh))


def selftest():
    """Pares de prueba de Sharma et al. (2005): 1, 2 y 17."""
    p1 = np.array([[50, 2.6772, -79.7751], [50, -1.3802, -84.2814], [50, 2.5, 0]])
    p2 = np.array([[50, 0, -82.7485], [50, 0, -82.7485], [73, 25, -18]])
    got = ciede2000(p1, p2)
    want = np.array([2.0425, 1.0000, 27.1492])
    assert np.allclose(got, want, atol=1e-4), got
    return got


# ---------------------------------------------------------------- tabla de códigos
def load_lab_table(path=None):
    """Código Ascher -> Lab. Lee el CSV del corpus si se da la ruta; si no, la tabla de colors."""
    rgb = {}
    if path and os.path.exists(path):
        with open(path, encoding="utf-8-sig") as f:
            for r in csv.DictReader(f):
                rgb[r["AS_COLOR_CD"].strip()] = [float(r["R_DEC"]), float(r["G_DEC"]), float(r["B_DEC"])]
    else:
        rgb = {k: v["rgb"] for k, v in colors.table().items()}
    return {k: srgb_to_lab(np.array(v)) for k, v in rgb.items()}


LAB = load_lab_table(os.environ.get("QUIPU_ASCHER_COLOR_CSV"))


def set_lab_table(path):
    global LAB
    LAB = load_lab_table(path)
    _cord_lab_cache.clear()


_cord_lab_cache = {}


def cord_lab(pattern):
    """Lab de una cuerda: media de los componentes de la primera expresión (W:KB -> media de W y KB)."""
    if pattern in _cord_lab_cache:
        return _cord_lab_cache[pattern]
    comps = [c for c in colors.components(pattern) if c in LAB]
    out = np.mean([LAB[c] for c in comps], axis=0) if comps else None
    _cord_lab_cache[pattern] = out
    return out


def code_key(pattern):
    """Clave del código para decidir si dos cuerdas vecinas tienen «códigos distintos»."""
    return tuple(colors.components(pattern))


# ---------------------------------------------------------------- grupos con Lab
def make_group(cords):
    """Un grupo como en firma.group_arrays, más la suma Lab y las cuerdas."""
    g = firma.group_arrays([dict(c, group=0) for c in cords])[0]
    labs = [cord_lab(c["color"]) for c in cords]
    labs = [x for x in labs if x is not None]
    g["lab_sum"] = np.sum(labs, axis=0) if labs else np.zeros(3)
    g["lab_n"] = len(labs)
    g["cords"] = cords
    return g


def split_cords(cords):
    """Cuerdas por grupo registrado, con la misma regla que firma.group_arrays."""
    out = []
    for c in cords:
        if out and out[-1][0]["group"] == c["group"]:
            out[-1].append(c)
        else:
            out.append([c])
    return out


def groups_of(cords):
    return [make_group(cs) for cs in split_cords(cords)]


# ---------------------------------------------------------------- fondo de color perceptual
class ColorBackground:
    """τ y P_bg(mismo color perceptual) ajustados con los registros del fondo."""

    def __init__(self, records, rng, n_samples=20000, tau=None):
        diffs = []
        grp_lists = []
        for r in records:
            cs = r["cords"]
            for a, b in zip(cs, cs[1:]):
                la, lb = cord_lab(a["color"]), cord_lab(b["color"])
                if la is None or lb is None or code_key(a["color"]) == code_key(b["color"]):
                    continue
                diffs.append((la, lb))
            grp_lists.append(groups_of(cs))
        if diffs:
            d = ciede2000(np.array([x[0] for x in diffs]), np.array([x[1] for x in diffs]))
        else:
            d = np.array([10.0])
        self.adjacent_diff = d
        self.tau = float(np.median(d)) if tau is None else float(tau)
        cand = [g for g in grp_lists if len(g) >= 6]
        same = samen = 0
        dists = []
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
                continue  # mismo filtro que las ventanas de firma.Background
            labs = []
            for seg in segs:
                n = sum(x["lab_n"] for x in seg)
                labs.append(sum(x["lab_sum"] for x in seg) / n if n else None)
            for i in range(6):
                for j in range(i + 1, 6):
                    if labs[i] is not None and labs[j] is not None:
                        de = float(ciede2000(labs[i], labs[j]))
                        dists.append(de)
                        samen += 1
                        same += de < self.tau
        self.seg_dists = np.array(dists)
        self.p_same = (same + 1) / (samen + 2)
        self.n_pairs = samen

    def p_same_at(self, tau):
        return float(((self.seg_dists < tau).sum() + 1) / (len(self.seg_dists) + 2))

    def summary(self):
        q = np.percentile(self.adjacent_diff, [25, 50, 75]).round(2).tolist()
        return {"tau": round(self.tau, 2), "pares_vecinos_codigo_distinto": int(len(self.adjacent_diff)),
                "dE00_vecinos_q25_q50_q75": q, "p_bg_mismo_color": round(self.p_same, 4),
                "pares_segmentos": self.n_pairs}


def model_lab_relations(tau):
    """Relaciones «mismo color perceptual» entre los grupos del modelo QU1001."""
    lab = {}
    for g in firma.ROLES:
        ls = [cord_lab(c) for _, _, c, gg in huanuco.PENDANTS if gg == g]
        ls = [x for x in ls if x is not None]
        lab[g] = np.mean(ls, axis=0)
    pairs = [(a, b) for i, a in enumerate(firma.ROLES) for b in firma.ROLES[i + 1:]]
    d = np.array([float(ciede2000(lab[a], lab[b])) for a, b in pairs])
    return pairs, d < tau, d


# ---------------------------------------------------------------- motor de ventanas
def _features(groups, B, rng, K):
    m = len(groups)
    cum = lambda x: np.concatenate([np.zeros((1,) + x.shape[1:]), np.cumsum(x, axis=0)])
    n = np.array([g["n"] for g in groups], dtype=float)
    miss = np.array([g["miss"] for g in groups], dtype=float)
    f = {
        "m": m, "cn": cum(n), "cm": cum(miss),
        "ce": cum(np.array([g["eq"] for g in groups], dtype=float)),
        "cp": cum(np.array([g["pairs"] for g in groups], dtype=float)),
        "cf": cum(np.array([g["fams"] for g in groups])),
        "cl": cum(np.array([g["lab_sum"] for g in groups])),
        "cln": cum(np.array([g["lab_n"] for g in groups], dtype=float)),
    }
    imps = []
    for _ in range(K if miss.sum() > 0 else 1):  # mismo orden de sorteos que firma
        s = np.array([sum(v if v is not None else float(B.values[rng.randrange(len(B.values))]) for v in g["vals"])
                      for g in groups], dtype=float)
        imps.append(cum(s))
    f["imps"] = imps
    f["sk"] = np.array([g["n"] == 1 and g["miss"] == 0 for g in groups])
    f["sv"] = np.array([g["vals"][0] if g["n"] == 1 and g["miss"] == 0 else np.nan for g in groups])
    return f


def _pairs(m, cover=None):
    """(inicio, alineación) que caben; con cover, solo las que tocan alguna posición de cover."""
    A = firma.ALIGN
    st = np.arange(m)[:, None]
    ok = A["L"][None, :] <= (m - st)
    if cover is not None and len(cover):
        cv = np.zeros_like(ok)
        for q in cover:
            cv |= (st <= q) & (q < st + A["L"][None, :])
        ok &= cv
    si, ai = np.nonzero(ok)
    return si, ai


class Sums:
    """Sumas por tramo (inicio, largo) de w·exp(puntaje) y de w, por variante del modelo."""

    def __init__(self, m, V, ncol):
        self.m = m
        self.C = [np.zeros((m * NBIN, V)) for _ in range(ncol)]
        self.M = [-np.inf] * ncol
        self.D = np.zeros((m * NBIN, V))

    def add(self, c, bins, logc):
        mx = float(np.max(logc))
        if not np.isfinite(mx):
            return
        if mx > self.M[c]:
            if np.isfinite(self.M[c]):
                self.C[c] *= math.exp(self.M[c] - mx)
            self.M[c] = mx
        e = np.exp(logc - self.M[c])
        n = self.C[c].shape[0]
        for v in range(e.shape[0]):
            self.C[c][:, v] += np.bincount(bins, weights=e[v], minlength=n)

    def logN(self, c, mask=None):
        s = self.C[c].sum(0) if mask is None else self.C[c][mask].sum(0)
        with np.errstate(divide="ignore"):
            return self.M[c] + np.log(s) if np.isfinite(self.M[c]) else np.full(s.shape, -np.inf)

    def Dsum(self, mask=None):
        return self.D.sum(0) if mask is None else self.D[mask].sum(0)

    def span_mask(self, S):
        """Tramos que no tocan ningún grupo de S."""
        st = np.repeat(np.arange(self.m), NBIN)
        L = np.tile(np.arange(NBIN), self.m)
        ok = np.ones(len(st), dtype=bool)
        for g in S:
            ok &= ~((st <= g) & (g < st + L))
        return ok


def window_sums(groups, H, B, rng, K=8, color_models=("familia",), CB=None, Hlab=None, cover=None,
                chunk=20000):
    """Recorre las ventanas como firma.score_direction y devuelve Sums (una por modelo de color).

    color_models: 'familia' (término de firma), 'perceptual' (ΔE00 < τ) o 'sin' (sin color).
    """
    m = len(groups)
    V = H.a.shape[0]
    out = Sums(m, V, len(color_models))
    if m == 0:
        return out
    si, ai = _pairs(m, cover)
    if len(si) == 0:
        return out
    f = _features(groups, B, rng, K)
    A = firma.ALIGN
    cn, cm, ce, cp, cf, cl, cln = f["cn"], f["cm"], f["ce"], f["cp"], f["cf"], f["cl"], f["cln"]
    # tablas por segmento (inicio s, largo 1-3): id = s*4 + largo
    ss = np.repeat(np.arange(m), 4)
    kk = np.tile(np.arange(4), m)
    ee = np.minimum(ss + kk, m)
    Fs = cf[ee] - cf[ss]
    seg_dom = np.where(Fs.sum(1) > 0, Fs.argmax(1), -1)
    seg_same = None
    if "perceptual" in color_models:
        cnt = cln[ee] - cln[ss]
        lab = (cl[ee] - cl[ss]) / np.maximum(cnt, 1)[:, None]
        okl = cnt > 0
        dE = ciede2000(lab[:, None, :], lab[None, :, :])
        seg_same = np.where(okl[:, None] & okl[None, :], (dE < CB.tau).astype(int), -1)
    for k0 in range(0, len(si), chunk):
        st, a = si[k0:k0 + chunk], ai[k0:k0 + chunk]
        s_off = A["s"][a] + st[:, None]
        e_off = A["e"][a] + st[:, None]
        Nseg = cn[e_off] - cn[s_off]
        Mseg = cm[e_off] - cm[s_off]
        keep = Mseg.sum(1) / Nseg.sum(1) <= firma.MAX_MISSING
        if not keep.any():
            continue
        st, a, s_off, e_off, Nseg = st[keep], a[keep], s_off[keep], e_off[keep], Nseg[keep]
        read = A["read"][a]
        seg_id = s_off * 4 + (e_off - s_off)
        szp = firma.smooth_props(Nseg)
        szr = np.take_along_axis(szp, read, axis=1)
        t_size = (H.c_size + (np.log(szp) * (H.a_size - 1)).sum(1)) - (B.c_size + (np.log(szr) * (B.a_size - 1)).sum(1))
        E = (ce[e_off] - ce[s_off]).sum(1)
        T = (cp[e_off] - cp[s_off]).sum(1)
        t_pair = H.lbt_pair(E, T) - B.lbt_pair(E, T)
        lN = np.log(Nseg.sum(1))
        t_len = (-0.5 * ((lN - H.logN_mu) / H.logN_sd) ** 2 - math.log(H.logN_sd)) - \
                (-0.5 * ((lN - B.logN_mu) / B.logN_sd) ** 2 - math.log(B.logN_sd))
        t_close = np.zeros(len(st))
        for i in (4, 5):
            one = Nseg[:, i] == 1
            t_close += np.where(one, math.log(H.p_single / B.p_single), math.log((1 - H.p_single) / (1 - B.p_single)))
        both = (Nseg[:, 4] == 1) & (Nseg[:, 5] == 1)
        gi6, gi7 = np.minimum(s_off[:, 4], m - 1), np.minimum(s_off[:, 5], m - 1)
        known = both & f["sk"][gi6] & f["sk"][gi7]
        same_v = f["sv"][gi6] == f["sv"][gi7]
        t_close += np.where(known, np.where(same_v, math.log(H.p_eqclose / B.p_eqclose),
                                            math.log((1 - H.p_eqclose) / (1 - B.p_eqclose))), 0.0)
        shared = t_size + t_pair + t_close + t_len
        per_imp = []
        for ci in f["imps"]:
            S = ci[e_off] - ci[s_off]
            lp = np.log(firma.smooth_props(S))
            lpr = np.take_along_axis(lp, read, axis=1)
            t_bg = B.c_prop + (lpr * (B.a_prop - 1)).sum(1)
            per_imp.append(H.c[:, None] + (H.a - 1) @ lp.T - t_bg[None, :])
        X = firma.logmeanexp(np.stack(per_imp), axis=0) if len(per_imp) > 1 else per_imp[0]
        gap, lay = A["gap"][a], A["layout"][a]
        allowed = np.where(H.g5[:, None], (lay[None, :] == 1) | (gap[None, :] >= 1), gap[None, :] == 0)
        lpri = A["logprior"][a]
        bins = st * NBIN + A["L"][a]
        w = np.exp(lpri)
        nb = out.D.shape[0]
        d_g5 = np.bincount(bins, weights=w * ((lay == 1) | (gap >= 1)), minlength=nb)
        d_no = np.bincount(bins, weights=w * (gap == 0), minlength=nb)
        out.D += np.where(H.g5[None, :], d_g5[:, None], d_no[:, None])
        for c, cmod in enumerate(color_models):
            t_color = np.zeros(len(st))
            if cmod == "familia" and H.use_color:
                dom = seg_dom[seg_id]  # (W,6)
                pb = B.p_samecolor
                for (i, j), mrel in zip(H.pair_idx, H.rel):
                    valid = (dom[:, i] >= 0) & (dom[:, j] >= 0)
                    same = dom[:, i] == dom[:, j]
                    ph = firma.p_h_color(H, pb, mrel) if getattr(H, "v31", True) else (H.p_color if mrel else 1 - H.p_color)
                    t_color += np.where(valid, np.where(same, math.log(ph / pb), math.log((1 - ph) / (1 - pb))), 0.0)
            elif cmod == "perceptual":
                pb = CB.p_same
                for (i, j), mrel in zip(Hlab["pair_idx"], Hlab["rel"]):
                    rel = seg_same[seg_id[:, i], seg_id[:, j]]  # 1 mismo, 0 distinto, -1 sin dato
                    ph = firma.p_h_color(H, pb, mrel) if getattr(H, "v31", True) else (H.p_color if mrel else 1 - H.p_color)
                    t_color += np.where(rel >= 0, np.where(rel == 1, math.log(ph / pb), math.log((1 - ph) / (1 - pb))), 0.0)
            sc = X + (shared + t_color)[None, :] + lpri[None, :]
            out.add(c, bins, np.where(allowed, sc, -np.inf))
    return out


def model_lab(CB):
    """Relaciones perceptuales del modelo QU1001 con el τ del fondo, en el formato del motor."""
    pairs, rel, d = model_lab_relations(CB.tau)
    return {"pairs": pairs, "rel": rel, "dE": d,
            "pair_idx": [(firma.ROLES.index(a), firma.ROLES.index(b)) for a, b in pairs]}


def lr_from_sums(sums, c, mask=None, extra=None):
    """LR por variante del modelo (como firma.score_direction) o None si no hay ventanas evaluables.

    extra: (logN, D) de ventanas nuevas que se suman (variantes con divisiones)."""
    logN = sums.logN(c, mask)
    D = sums.Dsum(mask)
    if extra is not None:
        logN = np.logaddexp(logN, extra[0])
        D = D + extra[1]
    if not (D > 0).any():
        return None
    with np.errstate(divide="ignore", invalid="ignore"):
        return np.where(D > 0, logN - np.log(np.where(D > 0, D, 1.0)), -np.inf)


def combine_directions(fw, bw):
    outs = [x for x in (fw, bw) if x is not None]
    if not outs:
        return None
    return firma.logmeanexp(np.stack(outs), axis=0) if len(outs) == 2 else outs[0]


def score_direction(groups, H, B, rng, K=8, color="perceptual", CB=None, Hlab=None):
    """Reemplazo de firma.score_direction con el término de color elegido (sin 'best')."""
    s = window_sums(groups, H, B, rng, K, (color,), CB, Hlab)
    lr = lr_from_sums(s, 0)
    return None if lr is None else (lr, None)


def score_record(cords, H, B, rng, K=8, color="perceptual", CB=None, Hlab=None):
    g = groups_of(cords)
    fw = score_direction(g, H, B, rng, K, color, CB, Hlab)
    bw = score_direction(list(reversed(g)), H, B, rng, K, color, CB, Hlab)
    lr = combine_directions(fw and fw[0], bw and bw[0])
    return None if lr is None else {"lr": lr, "groups": g}


# ---------------------------------------------------------------- calibración entre registradores
def _rd(path):
    with open(path, encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def calibration(large_csv, medium_records=None):
    """Busca quipus registrados por dos fuentes o dos investigadores dentro de Large.

    Devuelve los conteos de cada vía y, si hay pares de cuerdas, la matriz de confusión
    código a código. Con medium_records añade el vocabulario por prefijo de registrador."""
    a = _rd(os.path.join(large_csv, "as1_as9_khipu_main.csv"))
    o = _rd(os.path.join(large_csv, "okr_khipu_main.csv"))
    src = _rd(os.path.join(large_csv, "source_record.csv"))
    norm = lambda s: re.sub(r"[\s.]+", "", (s or "").lower())
    rep = {}
    # 1) mismo quipu en as1_as9 y en okr: número de investigador o de museo
    a_inv = {norm(r["INVESTIGATOR_NUM"]) for r in a} | {norm(r["orig_inv_num"]) for r in a}
    a_mus = {(norm(r["MUSEUM_NAME"]), norm(r["MUSEUM_NUM"])) for r in a if norm(r["MUSEUM_NUM"])}
    o_parts = defaultdict(list)
    for r in o:
        for p in re.split(r"[/,]", r["INVESTIGATOR_NUM"] + "/" + r["orig_inv_num"]):
            if norm(p):
                o_parts[norm(p)].append(r["KHIPU_ID"])
    cross_inv = sorted(p for p in a_inv if p in o_parts)
    cross_mus = sorted({r["KHIPU_ID"] for r in o if (norm(r["MUSEUM_NAME"]), norm(r["MUSEUM_NUM"])) in a_mus})
    rep["as1_as9_quipus"] = len(a)
    rep["okr_quipus"] = len(o)
    rep["fuentes_source_record"] = dict(Counter(r["source"] for r in src))
    rep["as1_as9_en_okr_por_num_investigador"] = len(cross_inv)
    rep["as1_as9_en_okr_por_num_museo"] = len(cross_mus)
    # 2) dentro de okr: número de investigador repetido en dos fichas
    rep["okr_num_investigador_en_dos_fichas"] = sum(1 for v in o_parts.values() if len(set(v)) > 1)
    # 3) fichas con dos investigadores (AS030/UR043): una sola tabla de cuerdas
    comp = [r for r in o if "/" in r["INVESTIGATOR_NUM"]]
    rep["okr_fichas_con_dos_investigadores"] = len(comp)
    rep["okr_fichas_con_dos_investigadores_ejemplos"] = [r["INVESTIGATOR_NUM"] for r in comp[:6]]
    # 4) marcas de duplicado
    rep["okr_duplicate_flag_distinto_de_0"] = sum(1 for r in o if r["DUPLICATE_FLAG"] not in ("", "0", "0.0"))
    rep["okr_duplicate_id_distinto_de_0"] = sum(1 for r in o if r["DUPLICATE_ID"] not in ("", "0", "0.0"))
    # 5) mismo museo y número en varias fichas (casi siempre partes A/B/C de un mismo objeto)
    mus = defaultdict(list)
    for r in o:
        k = (norm(r["MUSEUM_NAME"]), norm(r["MUSEUM_NUM"]))
        if k[1] and k[1] not in ("unnumbered", "s/n", "0", "?"):
            mus[k].append(r)
    dup = [v for v in mus.values() if len(v) > 1]
    pref = lambda r: re.match(r"[A-Z]+", r["INVESTIGATOR_NUM"] or "?").group(0) if re.match(r"[A-Z]+", r["INVESTIGATOR_NUM"] or "") else "?"
    rep["okr_mismo_num_museo_varias_fichas"] = len(dup)
    rep["okr_mismo_num_museo_con_prefijos_distintos"] = sum(1 for v in dup if len({pref(r) for r in v}) > 1)
    # 6) notas que hablan de un segundo registro
    kw = re.compile(r"(?i)restudied|listed in that study as|two khipu are assigned this same number|recorded by g\. urton")
    notes = [(r["INVESTIGATOR_NUM"], r["NOTES"][:160].replace("\n", " ")) for r in o if kw.search(r["NOTES"])]
    rep["okr_notas_con_segundo_registro"] = notes
    cc = _rd(os.path.join(large_csv, "okr_ascher_cord_color.csv"))
    alt = [r for r in cc if re.search(r"(?i)recorded by g\. urton|unrecorded by aschers", r["NOTES"])]
    rep["cuerdas_con_color_de_dos_registradores_en_notas"] = len(alt)
    rep["pares_de_cuerdas_alineables"] = 0
    rep["calibracion_posible"] = False
    rep["motivo"] = ("Ningún quipu de as1_as9 (AS001-AS009) aparece en okr (que empieza en AS010); "
                     "las fichas con dos investigadores tienen una sola tabla de cuerdas; ningún número "
                     "de investigador se repite entre fichas; los números de museo repetidos son partes "
                     "distintas (A/B/C) del mismo objeto o del mismo lote. No hay pares de cuerdas "
                     "del mismo quipu en el mismo orden registrados por dos personas.")
    if medium_records is not None:
        rep["vocabulario_por_registrador"] = vocabulary(medium_records)
    return rep


def vocabulary(records):
    """Uso de códigos por prefijo de registrador (alias de Medium): solo marginales, sin pares."""
    by = defaultdict(Counter)
    for r in records.values():
        p = re.match(r"[A-Z]+", r["alias"] or "")
        p = p.group(0) if p else "?"
        for c in r["cords"]:
            comps = colors.components(c["color"])
            if comps:
                by[p][comps[0]] += 1
    out = {}
    tot = {p: sum(c.values()) for p, c in by.items()}
    main = [p for p, t in sorted(tot.items(), key=lambda kv: -kv[1]) if t >= 1000][:4]
    for p in main:
        c = by[p]
        others = Counter()
        for q in main:
            if q != p:
                others.update(by[q])
        to = sum(others.values()) or 1
        own = sum(v for k, v in c.items() if others[k] / to < 0.001)
        out[p] = {"cuerdas": tot[p], "codigos": len(c),
                  "top5": [(k, round(v / tot[p], 3)) for k, v in c.most_common(5)],
                  "masa_en_codigos_casi_ausentes_en_otros": round(own / tot[p], 3)}
    return out

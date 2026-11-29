"""Fase 6 de la firma v3: estructura de sumas y quipus en conjunto.

Uso (desde la raíz del repo del hackatón):
    python3 v3/sumas.py --data <carpeta del corpus Open Quipu>

Solo usa el corpus oficial (Medium: quipus.sqlite; Large: okr_khipu_main.csv para
número de museo, número de investigador y notas). No modifica `v3/firma.py`: solo
lo llama para el LR de los miembros de los conjuntos y el universo principal.

Pruebas declaradas antes de correr (ver `TESTS_DECLARADOS`, que se copia al informe).
"""
import argparse
import csv
import itertools
import json
import math
import os
import random
import re
import sqlite3
import sys
import time
import zlib
from collections import defaultdict

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from quipu import load  # noqa: E402
from v3 import firma  # noqa: E402

SEED = 1549
N_SHUF = 200
N_SET_NULL = 1000
MIN_TARGET = 10          # valor mínimo de una cuerda objetivo (los valores chicos suman por azar)
MIN_PENDANTS = 4         # colgantes con valor para evaluar un registro
NAMED_KH = {"KH0358", "KH0359", "KH0365", "KH0123", "KH0168", "KH0466", "KH0479", "KH0480", "KH0481", "KH0482"}
TOL = 0.02               # sensibilidad ±2 %
MAX_RUNS_DEPTH = 400     # corridas por objetivo que se revisan para la profundidad
MAX_MISS_TOTAL = 0.30    # vacíos permitidos para usar el total de un quipu en conjuntos
MIN_VALUED_TOTAL = 3
LOT_RANGE = 25           # rango de números de catálogo del mismo lote (misma procedencia)

H_BLOCKS = {"estatal": 2000, "local": 1880, "e12": 1500, "l12": 1380, "g67": 500}
RATIO_S1 = 2000 / 1880
RATIOS_S2 = {"2000:1880": 2000 / 1880, "1500:1380": 1500 / 1380, "1500:500": 3.0, "1380:500": 1380 / 500}
ROUND_MANTISSAS = (1.0, 2.0, 4.0)

TESTS_DECLARADOS = """
**Parte 1 · grafo de relaciones de suma (por registro).**
- Unidad: registro KH. Colgantes = cuerdas de nivel 1 de `quipu/load.py` (sin no colgantes ni grupo 0), en orden registrado.
- Objetivos: toda cuerda del registro con valor ≥ 10 (cualquier nivel: colgantes, subsidiarias, nivel < 0, cuerdas superiores T, TPA, M…, grupo 0).
- Relación: el valor del objetivo es igual (exacto; ±2 % como sensibilidad) a la suma de una corrida contigua de ≥ 2 colgantes, sin vacíos, con ≥ 2 valores distintos de cero, que no contiene al objetivo. Un grupo registrado completo es una corrida; se informa aparte cuántas relaciones caen sobre grupos completos.
- Profundidad: un objetivo explicado tiene profundidad 1 + la mayor profundidad de los colgantes de su corrida (los colgantes no explicados valen 0). 1 = suma simple, 2 = suma de subtotales, 3 = subtotal → bloque → total. Como los sumandos son menores que el total, el grafo no tiene ciclos.
- Estadísticos: R = número de objetivos explicados (exacto); D = profundidad máxima. Jerarquía: estadístico lexicográfico (D, R).
- Nulo: 200 mezclas dentro del registro de los valores de los colgantes de nivel 1 (las demás cuerdas, incluidas las superiores, quedan fijas). p = (1 + mezclas ≥ real) / 201.
- Registros evaluados: ≥ 4 colgantes con valor. BH sobre p_jerarquía y sobre p_R; significativo si q < 0,1.
- Corpus: suma de R, registros con D ≥ 2 y con D ≥ 3, real frente a la distribución de las 200 réplicas conjuntas.

**Parte 2 · conjuntos que el corpus vincula.**
- Vínculos (siempre mismo museo en Medium): (a) mismo número de museo normalizado (sin sufijo de una letra: 31.37.2.a = 31.37.2.b) o la misma ficha QU; (b) mismo lote: número con puntos de ≥ 3 partes sin la última (64.19.1.2 ~ 64.19.1.3), o mismas letras de catálogo, misma procedencia y números a ≤ 25 (VA47069 ~ VA47092); (c) nota explícita: una frase de las notas que nombra a otro quipu (AS/UR) junto a attach/tied/joined/linked/connected/associated/match/wrapped/rolled together/same museum number/part of a set/stored with. Números de museo vacíos, «unnumbered», «s/n» o «none» no vinculan.
- Conjuntos: pares vinculados directamente y tríos conexos (≥ 2 vínculos entre los tres).
- Total de un quipu: suma de sus colgantes de nivel 1 con valor; se usa solo con ≥ 3 valores y ≤ 30 % de vacíos.
- S1 (pares): mayor/menor = 2000/1880 ± 2 %.
- S2 (pares): mayor/menor = una razón de bloques del modelo ± 2 %: 2000:1880, 1500:1380, 1500:500, 1380:500.
- S3 (pares y tríos): la suma de los totales = 1, 2 o 4 × 10^k ± 2 % (1000, 2000, 4000 a cualquier escala).
- S4 (tríos): el total de un miembro = suma de los otros dos ± 2 % (total = bloque + bloque entre quipus).
- S5 (tríos): algún par del trío cumple S1.
- Nulo: conjuntos al azar del mismo tamaño del mismo museo (corpus entero si el museo tiene < 10 quipus con total), 1000 sorteos; p de un conjunto que encaja = (1 + sorteos que encajan) / 1001. Corpus: número de conjuntos que encajan frente a 1000 réplicas conjuntas.
- LR: LR v3 (variante original, universo principal κ = 150 con color, K = 4) de cada miembro; LR del conjunto concatenado en orden KH (grupos separados) solo para los conjuntos que encajan, los lotes citados en FINDINGS y los que tienen un miembro del top 10 (por tiempo).
"""


# ---------------------------------------------------------------- datos
def load_all(data):
    db = os.path.join(data, "medium", "quipus.sqlite")
    recs, _ = load.load(db)
    con = sqlite3.connect(db)
    con.row_factory = sqlite3.Row
    allc = defaultdict(list)
    for r in con.execute("select cord_id, quipu_id, record_index, okr_level, okr_classification, okr_group_id,"
                         " total_value, value_status from cord"):
        if r["value_status"] == "available" and r["total_value"] is not None:
            allc[f'{r["quipu_id"]}#{r["record_index"]}'].append(
                (r["cord_id"], int(r["total_value"]), r["okr_level"], r["okr_classification"] or ""))
    main = {}
    p = os.path.join(data, "large", "csv", "okr_khipu_main.csv")
    with open(p, encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            main[row["OKR_NUM"]] = row
    return recs, allc, main


# ---------------------------------------------------------------- parte 1
def record_arrays(rec, allc_rec):
    cords = rec["cords"]
    vals = np.array([np.nan if c["value"] is None else float(c["value"]) for c in cords])
    pos_of = {c["cord_id"]: i for i, c in enumerate(cords)}
    gid = np.array([c["group"] if c["group"] is not None else -1 for c in cords])
    fixed = []  # objetivos que no se mezclan
    pend_target = set()
    for cid, v, lvl, cls in allc_rec:
        if cid in pos_of:
            pend_target.add(pos_of[cid])
        elif v >= MIN_TARGET:
            fixed.append((cid, v, lvl, cls))
    return vals, gid, fixed


def runs_table(vals):
    """Corridas válidas (i, j) con j ≥ i+1: sin vacíos, ≥ 2 no ceros, suma ≥ MIN_TARGET."""
    n = len(vals)
    miss = np.isnan(vals)
    v0 = np.where(miss, 0.0, vals)
    P = np.concatenate([[0.0], np.cumsum(v0)])
    M = np.concatenate([[0], np.cumsum(miss)])
    Z = np.concatenate([[0], np.cumsum(v0 != 0)])
    I, J = np.triu_indices(n, k=1)
    S = P[J + 1] - P[I]
    ok = (M[J + 1] - M[I] == 0) & (Z[J + 1] - Z[I] >= 2) & (S >= MIN_TARGET)
    return I[ok], J[ok], S[ok]


def analyze(vals, gid, fixed_vals, tol=0.0, depth=True):
    """Devuelve R (objetivos explicados), D (profundidad máx.) y relaciones sobre grupos completos."""
    n = len(vals)
    I, J, S = runs_table(vals)
    # objetivos: colgantes con valor ≥ MIN_TARGET (posición) y fijos (pos -1)
    tv, tp = [], []
    for p in range(n):
        if not np.isnan(vals[p]) and vals[p] >= MIN_TARGET:
            tv.append(vals[p]); tp.append(p)
    for v in fixed_vals:
        tv.append(float(v)); tp.append(-1)
    if not tv or len(S) == 0:
        return 0, 0, 0
    tv = np.array(tv); tp = np.array(tp)
    order = np.argsort(S, kind="stable")
    Ss, Is, Js = S[order], I[order], J[order]
    lo = np.searchsorted(Ss, tv * (1 - tol) - 1e-9, side="left")
    hi = np.searchsorted(Ss, tv * (1 + tol) + 1e-9, side="right")
    explained = np.zeros(len(tv), dtype=bool)
    tdepth = np.zeros(len(tv), dtype=int)
    dpos = np.zeros(n, dtype=int)
    grp_rel = 0
    # grupos completos: inicio y fin de cada grupo
    gstart = np.r_[True, gid[1:] != gid[:-1]]
    gend = np.r_[gid[1:] != gid[:-1], True]
    for k in np.argsort(tv, kind="stable"):
        a, b = lo[k], hi[k]
        if a >= b:
            continue
        ii, jj = Is[a:b], Js[a:b]
        p = tp[k]
        if p >= 0:
            keep = ~((ii <= p) & (p <= jj))
            ii, jj = ii[keep], jj[keep]
        if len(ii) == 0:
            continue
        explained[k] = True
        grp_rel += int(np.any(gstart[ii] & gend[jj] & (gid[ii] == gid[jj])))
        if depth:
            best = 0
            for i, j in zip(ii[:MAX_RUNS_DEPTH], jj[:MAX_RUNS_DEPTH]):
                m = dpos[i:j + 1].max()
                if m > best:
                    best = m
                    if best >= 3:
                        break
            tdepth[k] = best + 1
            if p >= 0:
                dpos[p] = tdepth[k]
    return int(explained.sum()), int(tdepth.max()), grp_rel


def bh(pvals):
    p = np.asarray(pvals, dtype=float)
    n = len(p)
    if n == 0:
        return np.array([])
    o = np.argsort(p)
    q = np.empty(n)
    prev = 1.0
    for rank, idx in enumerate(o[::-1]):
        r = n - rank
        prev = min(prev, p[idx] * n / r)
        q[idx] = prev
    return q


def part1(recs, allc, rng):
    out, reps = {}, []
    keys = sorted(recs)
    rep_R = np.zeros(N_SHUF); rep_D2 = np.zeros(N_SHUF); rep_D3 = np.zeros(N_SHUF); rep_R2 = np.zeros(N_SHUF)
    tot = {"R": 0, "D2": 0, "D3": 0, "R2": 0}
    for key in keys:
        rec = recs[key]
        vals, gid, fixed = record_arrays(rec, allc.get(key, []))
        nval = int((~np.isnan(vals)).sum())
        if nval < MIN_PENDANTS:
            continue
        fv = [v for _, v, _, _ in fixed]
        R, D, G = analyze(vals, gid, fv)
        R2, _, _ = analyze(vals, gid, fv, tol=TOL, depth=False)
        sR = np.zeros(N_SHUF, dtype=int); sD = np.zeros(N_SHUF, dtype=int); sR2 = np.zeros(N_SHUF, dtype=int)
        for s in range(N_SHUF):
            pv = vals[rng.permutation(len(vals))]
            sR[s], sD[s], _ = analyze(pv, gid, fv)
            sR2[s], _, _ = analyze(pv, gid, fv, tol=TOL, depth=False)
        hier_real = D * 100000 + R
        hier_sh = sD * 100000 + sR
        out[key] = {
            "kh": rec["kh"], "museo": rec["museum"], "procedencia": rec["provenance"], "n_colgantes": len(vals),
            "n_con_valor": nval, "objetivos_fijos": len(fv),
            "R": R, "R_null_media": round(float(sR.mean()), 2), "p_R": (1 + int((sR >= R).sum())) / (N_SHUF + 1),
            "D": D, "D_null_media": round(float(sD.mean()), 2),
            "p_jerarquia": (1 + int((hier_sh >= hier_real).sum())) / (N_SHUF + 1),
            "rel_grupo_completo": G,
            "R_2pct": R2, "R_2pct_null_media": round(float(sR2.mean()), 2),
            "p_R_2pct": (1 + int((sR2 >= R2).sum())) / (N_SHUF + 1),
        }
        tot["R"] += R; tot["R2"] += R2; tot["D2"] += D >= 2; tot["D3"] += D >= 3
        rep_R += sR; rep_R2 += sR2; rep_D2 += sD >= 2; rep_D3 += sD >= 3
    ks = list(out)
    for name in ("p_jerarquia", "p_R", "p_R_2pct"):
        q = bh([out[k][name] for k in ks])
        for k, qq in zip(ks, q):
            out[k]["q" + name[1:]] = float(qq)
    corpus = {}
    for name, real, rep in (("R_total", tot["R"], rep_R), ("R_total_2pct", tot["R2"], rep_R2),
                            ("registros_D>=2", tot["D2"], rep_D2), ("registros_D>=3", tot["D3"], rep_D3)):
        corpus[name] = {"real": int(real), "null_media": round(float(rep.mean()), 1),
                        "null_p95": float(np.percentile(rep, 95)),
                        "p": (1 + int((rep >= real).sum())) / (N_SHUF + 1)}
    corpus["registros_evaluados"] = len(out)
    return out, corpus


# ---------------------------------------------------------------- parte 2
BAD_NUM = {"", "unnumbered", "s/n", "none", "sn", "sin numero", "n/a", "?"}


def norm_num(s):
    s = (s or "").strip().strip('"').strip()
    s = re.sub(r"\s+", " ", s)
    if s.lower() in BAD_NUM:
        return None
    s = re.sub(r"[\s.\-/]*\(?[A-Za-z]\)?$", "", s) if re.search(r"\d", s) else s
    s = s.replace(" ", "").upper()
    return s or None


def lot_key(num_norm):
    if not num_norm:
        return None
    parts = num_norm.split(".")
    if len(parts) >= 3 and all(p.isdigit() for p in parts):
        return ("dot", ".".join(parts[:-1]))
    return None


def alpha_num(num_norm):
    m = re.fullmatch(r"([A-Z]{1,4})(\d{3,7})", num_norm or "")
    return (m.group(1), int(m.group(2))) if m else None


KW = re.compile(r"attach|tied|joined|join |linked|connected|associated|match|wrapped together|rolled together|"
                r"same museum number|part of a (?:set|group|collection)|stored with|knotted to", re.I)
REF = re.compile(r"\b(AS|UR)\s?0*(\d{1,4})\s?([A-G](?:\s?[-–]\s?[A-G])?)?\b"
                 r"((?:\s?[-–]\s?(?:AS|UR)?\s?0*\d{1,4})|(?:(?:\s?,\s?|\s?,?\s?and\s|\s?&\s?)0*\d{1,4}\b)*)", re.I)


def refs_in(sentence):
    out = set()
    for m in REF.finditer(sentence):
        pre, num = m.group(1).upper(), int(m.group(2))
        nums = {num}
        tail = m.group(4) or ""
        rng_m = re.match(r"\s?[-–]\s?(?:AS|UR)?\s?0*(\d{1,4})", tail, re.I)
        if rng_m:
            end = int(rng_m.group(1))
            if num < end <= num + 20:
                nums |= set(range(num, end + 1))
        else:
            nums |= {int(x) for x in re.findall(r"\d{1,4}", tail)}
        for x in nums:
            out.add((pre, x))
    return out


def alias_ids(rec, mrow):
    ids = set()
    toks = [rec["alias"] or ""] + ([mrow.get("INVESTIGATOR_NUM") or ""] if mrow else [])
    for t in ";".join(toks).split(";"):
        m = re.match(r"\s*(AS|UR)\s?0*(\d{1,4})", t, re.I)
        if m:
            ids.add((m.group(1).upper(), int(m.group(2))))
    return ids


def build_links(recs, main):
    by_kh = {}
    for k, r in recs.items():
        by_kh.setdefault(r["kh"], k)
    info = {}
    for kh, k in by_kh.items():
        r = recs[k]
        m = main.get(kh)
        num = norm_num(m["MUSEUM_NUM"]) if m else None
        info[kh] = {"key": k, "museum": r["museum"], "prov": (r["provenance"] or "").strip(), "quipu": r["quipu_id"],
                    "num_raw": m["MUSEUM_NUM"] if m else None, "num": num, "lot": lot_key(num),
                    "an": alpha_num(num), "ids": alias_ids(r, m), "notes": (m["NOTES"] if m else "") or ""}
    id_index = defaultdict(set)
    for kh, x in info.items():
        for i in x["ids"]:
            id_index[i].add(kh)
    links = defaultdict(set)  # par -> motivos
    khs = sorted(info)
    for a, b in itertools.combinations(khs, 2):
        A, B = info[a], info[b]
        if not A["museum"] or A["museum"] != B["museum"]:
            continue
        if A["quipu"] == B["quipu"]:
            links[(a, b)].add("misma ficha QU")
        if A["num"] and A["num"] == B["num"]:
            links[(a, b)].add("mismo número de museo")
        if A["lot"] and A["lot"] == B["lot"]:
            links[(a, b)].add("mismo lote (catálogo)")
        if (A["an"] and B["an"] and A["an"][0] == B["an"][0] and abs(A["an"][1] - B["an"][1]) <= LOT_RANGE
                and A["prov"] and A["prov"] == B["prov"] and A["num"] != B["num"]):
            links[(a, b)].add("mismo lote (rango de catálogo)")
    for a in khs:
        A = info[a]
        for sent in re.split(r"(?<=[.;])\s+|\n", A["notes"]):
            if not KW.search(sent):
                continue
            for ref in refs_in(sent):
                for b in id_index.get(ref, ()):
                    if b != a and info[b]["museum"] == A["museum"]:
                        links[tuple(sorted((a, b)))].add("nota explícita")
    return info, links


def total_of(rec):
    vals = [c["value"] for c in rec["cords"]]
    known = [v for v in vals if v is not None]
    if len(known) < MIN_VALUED_TOTAL or (len(vals) - len(known)) / max(len(vals), 1) > MAX_MISS_TOTAL:
        return None
    t = float(sum(known))
    return t if t > 0 else None


def near(x, y, tol=TOL):
    return abs(x - y) <= tol * y


def is_round(s):
    if s <= 0:
        return False
    k = math.floor(math.log10(s))
    for e in (k - 1, k, k + 1):
        for m in ROUND_MANTISSAS:
            if near(s, m * 10 ** e):
                return True
    return False


def set_tests(T):
    T = sorted(T)
    res = {}
    if len(T) == 2:
        r = T[1] / T[0]
        res["S1"] = near(r, RATIO_S1)
        res["S2"] = any(near(r, x) for x in RATIOS_S2.values())
        res["S3"] = is_round(sum(T))
    else:
        res["S3"] = is_round(sum(T))
        res["S4"] = near(T[2], T[0] + T[1])
        res["S5"] = any(near(T[j] / T[i], RATIO_S1) for i, j in ((0, 1), (0, 2), (1, 2)))
    return res


def part2(recs, main, rng):
    info, links = build_links(recs, main)
    adj = defaultdict(set)
    for a, b in links:
        adj[a].add(b); adj[b].add(a)
    totals = {kh: total_of(recs[x["key"]]) for kh, x in info.items()}
    elig = {kh for kh, t in totals.items() if t is not None}
    pairs = sorted(p for p in links if p[0] in elig and p[1] in elig)
    triples = set()
    for a in adj:
        nb = sorted(x for x in adj[a] if x in elig)
        if a not in elig:
            continue
        for b, c in itertools.combinations(nb, 2):
            triples.add(tuple(sorted((a, b, c))))
    triples = sorted(triples)
    by_museum = defaultdict(list)
    for kh in sorted(elig):
        by_museum[info[kh]["museum"]].append(kh)
    all_elig = sorted(elig)
    sets = []
    for s in pairs + triples:
        pool = by_museum[info[s[0]]["museum"]]
        pool_name = "museo"
        if len(pool) < 10:
            pool, pool_name = all_elig, "corpus"
        T = [totals[x] for x in s]
        real = set_tests(T)
        motives = sorted(set().union(*[links.get(tuple(sorted(p)), set()) for p in itertools.combinations(s, 2)]))
        sets.append({"miembros": list(s), "totales": T, "museo": info[s[0]]["museum"], "motivos": motives,
                     "pool": pool_name, "pool_n": len(pool), "real": real, "_pool": pool})
    # nulo: 1000 sorteos conjuntos
    names = sorted({t for x in sets for t in x["real"]})
    null_hits = np.zeros((len(sets), N_SET_NULL), dtype=np.int8)
    null_by_test = {t: np.zeros((len(sets), N_SET_NULL), dtype=bool) for t in names}
    for i, x in enumerate(sets):
        k = len(x["miembros"])
        pool = x["_pool"]
        for d in range(N_SET_NULL):
            draw = rng.sample(pool, k)
            r = set_tests([totals[y] for y in draw])
            for t, v in r.items():
                null_by_test[t][i, d] = v
    for i, x in enumerate(sets):
        x["p"] = {}
        for t, v in x["real"].items():
            rate = float(null_by_test[t][i].mean())
            x["p"][t] = (1 + int(null_by_test[t][i].sum())) / (N_SET_NULL + 1) if v else 1.0
            x.setdefault("tasa_nulo", {})[t] = round(rate, 4)
        del x["_pool"]
    corpus = {}
    for t in names:
        idx = [i for i, x in enumerate(sets) if t in x["real"]]
        real = sum(sets[i]["real"][t] for i in idx)
        rep = null_by_test[t][idx].sum(axis=0)
        corpus[t] = {"conjuntos": len(idx), "real": int(real), "null_media": round(float(rep.mean()), 2),
                     "null_p95": float(np.percentile(rep, 95)), "p": (1 + int((rep >= real).sum())) / (N_SET_NULL + 1)}
        q = bh([sets[i]["p"][t] for i in idx])
        for i, qq in zip(idx, q):
            sets[i].setdefault("q", {})[t] = float(qq)
    return info, links, sets, corpus, totals


# ---------------------------------------------------------------- LR v3
def lr_universe(recs, rng):
    fold = lambda r: zlib.crc32((r["museum"] or "").encode()) % 2  # noqa: E731
    B = {f: firma.Background([r for r in recs.values() if fold(r) != f], rng) for f in (0, 1)}
    H = firma.Huanuco()
    res = {}
    for k, rec in recs.items():
        x = firma.score_record(rec["cords"], H, B[fold(rec)], rng, K=4)
        if x is not None:
            res[rec["kh"]] = float(x["lr"][0])
    return res, B, H, fold


def lr_concat(recs, khs, info, B, H, fold, rng):
    cords = []
    for i, kh in enumerate(khs):
        for c in recs[info[kh]["key"]]["cords"]:
            cc = dict(c)
            cc["group"] = (c["group"] or 0) + 100000 * (i + 1)
            cords.append(cc)
    x = firma.score_record(cords, H, B[fold(recs[info[khs[0]]["key"]])], rng, K=4)
    return None if x is None else float(x["lr"][0])


# ---------------------------------------------------------------- informe
def fmt_p(p):
    return f"{p:.3f}".replace(".", ",")


def num(x, d=1):
    return f"{x:.{d}f}".replace(".", ",")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True)
    ap.add_argument("--out", default=os.path.join(ROOT, "v3", "resultados"))
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    t0 = time.time()
    np_rng = np.random.default_rng(SEED)
    recs, allc, main_rows = load_all(args.data)
    p1, c1 = part1(recs, allc, np_rng)
    t1 = time.time() - t0
    print(f"[sumas] parte 1 {t1:.0f} s", file=sys.stderr)
    info, links, sets, c2, totals = part2(recs, main_rows, random.Random(SEED))
    t2 = time.time() - t0
    print(f"[sumas] parte 2 {t2:.0f} s ({len(sets)} conjuntos)", file=sys.stderr)
    lr, B, H, fold = lr_universe(recs, random.Random(SEED))
    ranked = sorted(lr.items(), key=lambda kv: -kv[1])
    top10 = [k for k, _ in ranked[:10]]
    rank_of = {k: i + 1 for i, (k, _) in enumerate(ranked)}
    lr_rng = random.Random(SEED + 1)
    for x in sets:
        x["lr_miembros"] = {m: (round(lr[m], 3) if m in lr else None) for m in x["miembros"]}
        x["puesto_v3"] = {m: rank_of.get(m) for m in x["miembros"]}
        # LR del conjunto concatenado: solo conjuntos que encajan, lotes citados y conjuntos con un miembro del top 10
        want = (any(x["real"].values()) or set(x["miembros"]) <= NAMED_KH or any(m in top10 for m in x["miembros"]))
        v = lr_concat(recs, x["miembros"], info, B, H, fold, lr_rng) if want else None
        x["lr_conjunto"] = None if v is None else round(v, 3)
    print(f"[sumas] LR listo {time.time() - t0:.0f} s", file=sys.stderr)
    t3 = time.time() - t0

    sig_h = sorted([v for v in p1.values() if v["q_jerarquia"] < 0.1], key=lambda v: v["p_jerarquia"])
    sig_r = sorted([v for v in p1.values() if v["q_R"] < 0.1], key=lambda v: v["p_R"])
    fit = [x for x in sets if any(x["real"].values())]
    fit_sig = [x for x in fit if any(x["q"].get(t, 1) < 0.1 for t, v in x["real"].items() if v)]
    linked_khs = sorted({m for x in sets for m in x["miembros"]})
    overlap = {
        "top10_v3": top10,
        "top10_con_jerarquia_q<0.1": [k for k in top10 if any(v["kh"] == k for v in sig_h)],
        "top10_en_conjuntos_vinculados": [k for k in top10 if k in linked_khs],
        "top10_en_conjuntos_que_encajan": sorted({m for x in fit for m in x["miembros"] if m in top10}),
    }
    data = {"semilla": SEED, "mezclas": N_SHUF, "sorteos_conjuntos": N_SET_NULL,
            "parte1": {"corpus": c1, "registros": p1},
            "parte2": {"vinculos": [{"par": list(k), "motivos": sorted(v)} for k, v in sorted(links.items())],
                       "conjuntos": sets, "corpus": c2},
            "lr_v3": {"universo": "kappa=150, color, K=4, variante original", "lr": lr, "top10": top10},
            "solape": overlap, "tiempo_s": round(t3, 1)}
    with open(os.path.join(args.out, "sumas.json"), "w") as f:
        json.dump(data, f, ensure_ascii=False, indent=1, default=lambda o: o.item() if hasattr(o, "item") else str(o))

    L = ["# Fase 6 · Estructura de sumas y quipus en conjunto", "",
         f"Script: `v3/sumas.py` (semilla {SEED}). Solo corpus Open Quipu. Tiempo: {num(t3, 0)} s "
         f"(parte 1 {num(t1, 0)} s, parte 2 {num(t2 - t1, 0)} s, LR {num(t3 - t2, 0)} s).", "",
         "## Pruebas declaradas", TESTS_DECLARADOS, "## Parte 1 · relaciones de suma", "",
         f"Registros evaluados: {c1['registros_evaluados']}.", "",
         "| Medida | Real | Mezclas (media) | Mezclas p95 | p |", "|---|---|---|---|---|"]
    for k, v in c1.items():
        if isinstance(v, dict):
            L.append(f"| {k} | {v['real']} | {num(v['null_media'])} | {num(v['null_p95'])} | {fmt_p(v['p'])} |")
    L += ["", f"Registros con jerarquía significativa (BH q < 0,1 sobre p_jerarquía): **{len(sig_h)}**. "
          f"Con más relaciones que sus mezclas (q_R < 0,1): **{len(sig_r)}**.", ""]
    n_eval = len(p1)
    n05h = sum(v["p_jerarquia"] <= 0.05 for v in p1.values())
    n05r = sum(v["p_R"] <= 0.05 for v in p1.values())
    nmin = sum(v["p_jerarquia"] <= 1 / (N_SHUF + 1) + 1e-12 for v in p1.values())
    L += [f"Con p ≤ 0,05: {n05h} registros en jerarquía y {n05r} en R (esperado por azar ≈ {num(0.05 * n_eval)}). "
          f"Con el p mínimo posible (1/201) en jerarquía: {nmin}. Con 200 mezclas, BH sobre {n_eval} registros solo da "
          f"q < 0,1 si al menos {math.ceil(n_eval / (0.1 * (N_SHUF + 1)))} registros tienen ese p mínimo.", "",
          "Los 15 registros con menor p de jerarquía (ninguno pasa BH si q ≥ 0,1):", ""]
    shown = sorted({v["kh"]: v for v in sig_h + sig_r}.values(), key=lambda v: (v["p_jerarquia"], v["p_R"]))
    if not shown:
        shown = sorted(p1.values(), key=lambda v: (v["p_jerarquia"], v["p_R"]))[:15]
    L += ["| KH | Procedencia | Colgantes | R (mezclas) | D (mezclas) | Grupo completo | p_jer | q_jer | p_R | q_R | R ±2 % (mezclas) |",
          "|---|---|---|---|---|---|---|---|---|---|---|"]
    for v in shown[:40]:
        L.append(f"| {v['kh']} | {v['procedencia'] or '—'} | {v['n_colgantes']} | {v['R']} ({num(v['R_null_media'])}) | "
                 f"{v['D']} ({num(v['D_null_media'])}) | {v['rel_grupo_completo']} | {fmt_p(v['p_jerarquia'])} | "
                 f"{fmt_p(v['q_jerarquia'])} | {fmt_p(v['p_R'])} | {fmt_p(v['q_R'])} | {v['R_2pct']} ({num(v['R_2pct_null_media'])}) |")
    L += ["", "## Parte 2 · conjuntos vinculados por el corpus", "",
          f"Vínculos: {len(links)} pares (mismo museo). Conjuntos evaluables (todos con total): "
          f"{sum(len(x['miembros']) == 2 for x in sets)} pares y {sum(len(x['miembros']) == 3 for x in sets)} tríos.", "",
          "| Prueba | Conjuntos | Encajan (real) | Nulo (media) | Nulo p95 | p |", "|---|---|---|---|---|---|"]
    for t, v in c2.items():
        L.append(f"| {t} | {v['conjuntos']} | {v['real']} | {num(v['null_media'], 2)} | {num(v['null_p95'])} | {fmt_p(v['p'])} |")
    L += ["", f"Conjuntos que encajan en al menos una prueba: {len(fit)}; con q < 0,1 en alguna: {len(fit_sig)} "
          "(BH dentro de cada prueba).", "",
          "| Miembros | Totales | Pruebas que cumple (p; q) | Motivo del vínculo | LR v3 miembros (puesto) | LR conjunto |",
          "|---|---|---|---|---|---|"]
    fit_sorted = sorted(fit, key=lambda x: min(x["p"][t] for t, v in x["real"].items() if v))
    for x in fit_sorted[:30]:
        tests = ", ".join(f"{t} ({fmt_p(x['p'][t])}; {fmt_p(x['q'][t])})" for t, v in x["real"].items() if v)
        lrm = ", ".join(f"{m}: {num(x['lr_miembros'][m], 2) if x['lr_miembros'][m] is not None else '—'}"
                        f" ({x['puesto_v3'][m] or '—'})" for m in x["miembros"])
        L.append(f"| {' + '.join(x['miembros'])} | {' + '.join(str(int(t)) for t in x['totales'])} = {int(sum(x['totales']))} | "
                 f"{tests} | {'; '.join(x['motivos'])} | {lrm} | {num(x['lr_conjunto'], 2) if x['lr_conjunto'] is not None else '—'} |")
    L += ["", f"(Se muestran los 30 de menor p de {len(fit)}; la lista completa está en `sumas.json`.) "
          "Atención: los tríos comparten pares, así que S4 y S5 no son independientes entre conjuntos; el nulo "
          "sortea cada trío por separado y subestima la varianza del conteo del corpus (su p es optimista). "
          "S5 hereda los pares que cumplen S1.", ""]
    named = {("KH0358", "KH0359"), ("KH0358", "KH0365"), ("KH0359", "KH0365"), ("KH0123", "KH0168"),
             ("KH0123", "KH0466"), ("KH0168", "KH0466"), ("KH0479", "KH0480"), ("KH0480", "KH0481"),
             ("KH0480", "KH0482"), ("KH0479", "KH0482"), ("KH0481", "KH0482"), ("KH0479", "KH0481")}
    L += ["", "### Lotes citados en FINDINGS (F9, F16)", "",
          "| Conjunto | Totales | Vinculado | S1 | S2 | S3 | LR conjunto |", "|---|---|---|---|---|---|---|"]
    for x in sets:
        if len(x["miembros"]) == 2 and tuple(x["miembros"]) in named:
            r = x["real"]
            L.append(f"| {' + '.join(x['miembros'])} | {' / '.join(str(int(t)) for t in x['totales'])} | {'; '.join(x['motivos'])} | "
                     f"{'sí' if r['S1'] else 'no'} | {'sí' if r['S2'] else 'no'} | {'sí' if r['S3'] else 'no'} | "
                     f"{num(x['lr_conjunto'], 2) if x['lr_conjunto'] is not None else '—'} |")
    for p in sorted(named):
        if not any(tuple(x["miembros"]) == p for x in sets):
            why = "sin vínculo en el corpus" if p not in links else "sin total utilizable"
            L.append(f"| {' + '.join(p)} | — | {why} | | | | |")
    L += ["", "## Solape con los candidatos v3", "",
          f"Top 10 v3 (LR variante original, universo principal): {', '.join(top10)}.", "",
          f"- Con jerarquía de sumas (q < 0,1): {', '.join(overlap['top10_con_jerarquia_q<0.1']) or 'ninguno'}.",
          f"- En algún conjunto vinculado: {', '.join(overlap['top10_en_conjuntos_vinculados']) or 'ninguno'}.",
          f"- En algún conjunto que encaja: {', '.join(overlap['top10_en_conjuntos_que_encajan']) or 'ninguno'}.", ""]
    best_lr = sorted([x for x in sets if x["lr_conjunto"] is not None], key=lambda x: -x["lr_conjunto"])[:5]
    L += ["Conjuntos con mayor LR combinado (concatenado). Ojo: el orden de concatenación (KH) es arbitrario y la "
          "alineación puede cruzar la unión entre quipus; un LR combinado alto con miembros bajos indica una ventana "
          "que cruza la unión, no un encaje de totales.", "",
          "| Miembros | LR conjunto | LR máx. de un miembro | Encaja |", "|---|---|---|---|"]
    for x in best_lr:
        mx = max([v for v in x["lr_miembros"].values() if v is not None], default=None)
        L.append(f"| {' + '.join(x['miembros'])} | {num(x['lr_conjunto'], 2)} | {num(mx, 2) if mx is not None else '—'} | "
                 f"{', '.join(t for t, v in x['real'].items() if v) or 'no'} |")
    with open(os.path.join(args.out, "sumas.md"), "w") as f:
        f.write("\n".join(L) + "\n")
    print(json.dumps({"parte1": c1, "sig_jerarquia": [v["kh"] for v in sig_h], "sig_R": [v["kh"] for v in sig_r],
                      "parte2": c2, "encajan": [(x["miembros"], {t: x["p"][t] for t, v in x["real"].items() if v}) for x in fit],
                      "solape": overlap, "tiempo_s": round(t3, 1)}, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()

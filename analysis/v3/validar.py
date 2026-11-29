"""Fase 7 · Suite de validación de la firma v3 (según `v3/PREREGISTRO.md`).

Uso (desde la raíz de hackathon-quipu):
    python3 v3/validar.py --data <carpeta del corpus Open Quipu>

Universo principal: κ = 150, cierres 0,9 / 0,8, con color, las 24 variantes
(la «original» es la variante 0). El fondo de cada registro se ajusta en el otro
pliegue de museos (pliegue = crc32(museo) % 2).

Produce en `v3/resultados/`:
  - ranking_v3.csv      todos los registros con LR, p, q, p_esp y estabilidad;
  - validacion_v3.json  todos los números de las pruebas;
  - criterios.md        cada criterio preregistrado: cumple / no cumple.

Semillas fijas. Las imputaciones de un registro usan una semilla propia
(crc32 de su clave), así el LR original es el mismo en todos los cálculos.
"""
import os

for _v in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ.setdefault(_v, "1")  # un hilo por proceso: el paralelismo va por procesos

import argparse
import csv
import json
import math
import multiprocessing as mp
import os
import random
import sys
import time
import warnings
import zlib

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
warnings.filterwarnings("ignore")

import numpy as np  # noqa: E402

from quipu import huanuco, load, null  # noqa: E402
from v3 import firma  # noqa: E402

SEED = 1549
K_MAIN = 8
K_SHUF = 2
N_SHUF = 200
N_SHUF_PLANT = 100
MIN_REPS = 20
STOP_GE = 20          # parada secuencial de las mezclas del registro
STOP_GE_PLANT = 5     # plantados: con 5 de 100 ya p >= 0,05 (decisión exacta)
N_SYNTH = 200
N_PLANT = 300
PRINCIPAL = (150, True, (0.9, 0.8))
KAPPAS = (50, 150, 400)
COLORS = (True, False)
CLOSERS = ((0.7, 0.6), (0.9, 0.8))
OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "resultados")

# Estado global (se comparte con los procesos hijos por fork).
G = {}


def crc(s):
    return zlib.crc32(str(s).encode())


def fold_of(rec):
    return crc(rec.get("museum") or "") % 2


def make_H(kappa, color, closers, extra=None):
    return firma.Huanuco(kappa=kappa, p_single=closers[0], p_eqclose=closers[1], use_color=color,
                         extra_sums=extra)


def lr_of(cords, H, fold, seed, K, want_best=False):
    r = firma.score_record(cords, H, G["B"][fold], random.Random(seed), K=K, want_best=want_best)
    if r is not None and np.isfinite(r["lr"][0]):
        return r
    if G.get("splits"):
        # v3.1: divisiones de grupos solo si el registro no es evaluable sin dividir
        from v3 import division
        d = division.score_record(cords, H, G["B"][fold], random.Random(seed), K=K, seed=seed)
        lr = d["lr"][0]
        if lr is not None and np.isfinite(lr[0]):
            return {"lr": lr, "groups": None, "dividido": True}
    return None


# ---------------------------------------------------------------- tareas (procesos hijos)
def task_main(key):
    rec = G["recs"][key]
    r = lr_of(rec["cords"], G["H"][PRINCIPAL], fold_of(rec), crc(key), K_MAIN, want_best=True)
    if r is None:
        return key, None
    return key, {"lr": r["lr"].tolist(), "best": r.get("best")}


def task_universe(args):
    key, combo = args
    rec = G["recs"][key]
    r = lr_of(rec["cords"], G["H"][combo], fold_of(rec), crc(key), K_MAIN)
    return key, combo, (None if r is None else r["lr"].tolist())


def task_pesp(key):
    rec = G["recs"][key]
    r = lr_of(rec["cords"], G["Hperm"], fold_of(rec), crc(key), K_MAIN)
    if r is None:
        return key, None
    lr = r["lr"]
    nt = G["Hperm"].n_true
    return key, {"orig": float(lr[0]), "perm": lr[nt:].tolist()}


def shuffle_p(cords, fold, seed, n_rep, stop_ge=None):
    """p condicional dentro del registro: misma K para el observado y las mezclas.

    Parada secuencial (Besag y Clifford, 1991): con `stop_ge` = h, se corta al llegar a
    h mezclas evaluables con LR >= observado y p = h / n (válido; solo afecta a registros
    con p grande). Sin corte, p = (1 + ge) / (1 + n)."""
    H = G["H"][PRINCIPAL]
    obs = lr_of(cords, H, fold, seed, K_SHUF)
    if obs is None:
        return None
    o = float(obs["lr"][0])
    rng = random.Random(seed + 7)
    n = ge = 0
    for i in range(n_rep):
        sh = null.shuffled(cords, rng)
        r = lr_of(sh, H, fold, seed + 1000 + i, K_SHUF)
        if r is not None:
            n += 1
            ge += float(r["lr"][0]) >= o
            if stop_ge is not None and ge >= stop_ge:
                break
    stopped = stop_ge is not None and ge >= stop_ge
    if n < MIN_REPS and not stopped:
        return {"obs_k2": o, "n_reps": n, "ge": ge, "p": None, "cortada": False}
    p = ge / n if stopped else (1 + ge) / (1 + n)
    return {"obs_k2": o, "n_reps": n, "ge": ge, "p": min(1.0, p), "cortada": stopped}


def task_shuffle(key):
    rec = G["recs"][key]
    return key, shuffle_p(rec["cords"], fold_of(rec), crc(key) + 11, N_SHUF, stop_ge=STOP_GE)


def task_synth(i):
    s = G["synth"][i]
    r = lr_of(s["cords"], G["H"][PRINCIPAL], s["fold"], SEED + 50000 + i, K_MAIN)
    return i, (None if r is None else float(r["lr"][0]))


def task_plant_lr(i):
    p = G["plants"][i]
    r = lr_of(p["cords"], G["H"][PRINCIPAL], p["fold"], SEED + 90000 + i, K_MAIN)
    return i, (None if r is None else r["lr"].tolist())


def task_plant_p(i):
    p = G["plants"][i]
    return i, shuffle_p(p["cords"], p["fold"], SEED + 70000 + i * 997, N_SHUF_PLANT, stop_ge=STOP_GE_PLANT)


def run_pool(fn, items, label, procs):
    t = time.time()
    with mp.get_context("fork").Pool(procs) as pool:
        out = list(pool.imap_unordered(fn, items, chunksize=1))
    print(f"  {label}: {len(items)} tareas en {time.time() - t:.1f} s", flush=True)
    return out


# ---------------------------------------------------------------- generadores
def group_ids(cords):
    gids = []
    for c in cords:
        if not gids or gids[-1] != c["group"]:
            gids.append(c["group"])
    return gids


def build_pools(records):
    sizes, vals, cols = [], [], []
    for r in records:
        for g in firma.group_arrays(r["cords"]):
            sizes.append(g["n"])
        for c in r["cords"]:
            vals.append(c["value"])
            cols.append(c["color"])
    return {"sizes": sizes, "vals": vals, "cols": cols}


def make_synth(i, rng, recs, evaluable, pools):
    tmpl = recs[evaluable[rng.randrange(len(evaluable))]]
    f = fold_of(tmpl)
    pool = pools[f]  # mismos registros con los que se ajustó el fondo de ese pliegue
    m = len(group_ids(tmpl["cords"]))
    cords, o = [], 0
    for g in range(m):
        for _ in range(pool["sizes"][rng.randrange(len(pool["sizes"]))]):
            o += 1
            cords.append({"order": o, "value": pool["vals"][rng.randrange(len(pool["vals"]))],
                          "color": pool["cols"][rng.randrange(len(pool["cols"]))],
                          "group": g + 1, "spacing": None, "subs": [], "cord_id": f"sint{i}:{o}"})
    return {"cords": cords, "fold": f, "groups": m, "template": tmpl["kh"]}


def huanuco_groups(variant):
    """Cuerdas de QU1001 ajustadas a una variante: lista de grupos [(valor, color)]."""
    vid = variant["id"]
    plata = int(vid.split("_")[0][5:])
    sal = int(vid.split("_")[1][3:])
    oro = int(vid.split("_")[2][3:])
    groups = {}
    for o, v, c, g in huanuco.PENDANTS:
        if o == 10 and plata == 120:
            v = 120   # plata «60 y 60»
        if o == 7:
            v = oro   # oro
        if o == 14:
            v = sal   # sal
        groups.setdefault(g, []).append([v, c])
    order = [1, 2, 3, 4, 5, 6, 7] if variant["g5"] else [1, 2, 3, 4, 6, 7]
    out = [groups[g] for g in order]
    sums = [sum(v for v, _ in grp) for g, grp in zip(order, out) if g != 5]
    assert np.allclose(sums, variant["sums"]), (vid, sums)
    return out


def make_plant(i, rng, recs, keys_host, var_list):
    vi = rng.randrange(len(var_list))
    groups = [[list(x) for x in g] for g in huanuco_groups(var_list[vi])]
    scale = rng.uniform(0.05, 1.0)
    for g in groups:
        for x in g:
            x[0] = max(1, int(round(x[0] * scale * rng.uniform(0.9, 1.1))))
    flat = [x for g in groups for x in g]
    frac = rng.uniform(0.0, 0.20)
    n_blank = int(round(frac * len(flat)))
    for idx in rng.sample(range(len(flat)), n_blank):
        flat[idx][0] = None
    ops = []
    for _ in range(rng.randint(0, 2)):
        if rng.random() < 0.5 and len(groups) > 1:
            j = rng.randrange(len(groups) - 1)
            groups[j:j + 2] = [groups[j] + groups[j + 1]]
            ops.append("fusión")
        else:
            cand = [j for j, g in enumerate(groups) if len(g) >= 2]
            if not cand:
                continue
            j = rng.choice(cand)
            cut = rng.randint(1, len(groups[j]) - 1)
            groups[j:j + 1] = [groups[j][:cut], groups[j][cut:]]
            ops.append("división")
    host = recs[keys_host[rng.randrange(len(keys_host))]]
    hc = host["cords"]
    bounds = [0] + [k for k in range(1, len(hc)) if hc[k]["group"] != hc[k - 1]["group"]] + [len(hc)]
    at = rng.choice(bounds)
    used = {c["group"] for c in hc}
    gid0 = (max([g for g in used if isinstance(g, int)] or [0]) + 1000)
    planted = []
    for j, g in enumerate(groups):
        for x in g:
            planted.append({"value": x[0], "color": x[1], "group": gid0 + j, "spacing": None,
                            "subs": [], "cord_id": f"plant{i}:{len(planted)}"})
    cords = [dict(c) for c in hc[:at]] + planted + [dict(c) for c in hc[at:]]
    for o, c in enumerate(cords, 1):
        c["order"] = o
    return {"cords": cords, "fold": fold_of(host), "variant": var_list[vi]["id"], "scale": scale,
            "missing_frac": n_blank / len(flat), "ops": ops, "host": host["kh"], "at_group": bounds.index(at)}


# ---------------------------------------------------------------- resumen de la alineación
def best_summary(rec, best):
    if not best:
        return ""
    gids = group_ids(rec["cords"])
    gs = firma.group_arrays(rec["cords"])
    m = len(gids)
    inv = best["sentido"] == "invertido"
    parts = []
    for role, s, e in zip(firma.ROLES, best["seg_start"], best["seg_end"]):
        idx = list(range(s, e))
        orig = sorted((m - 1 - k) if inv else k for k in idx)
        tot = sum(sum(v for v in gs[k]["vals"] if v is not None) for k in orig)
        miss = sum(gs[k]["miss"] for k in orig)
        pos = f"{orig[0] + 1}" if len(orig) == 1 else f"{orig[0] + 1}-{orig[-1] + 1}"
        parts.append(f"G{role}=g{pos}:{tot}{'*' if miss else ''}")
    return (f"{best['sentido']}, {best['layout']}, hueco {best['gap']}; " + " ".join(parts))


# ---------------------------------------------------------------- principal
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True)
    ap.add_argument("--procs", type=int, default=4)
    ap.add_argument("--rapido", action="store_true", help="prueba de humo: pocas mezclas y plantados")
    ap.add_argument("--splits", action="store_true", help="v3.1: divisiones de grupos si el registro no es evaluable")
    ap.add_argument("--out", default=None, help="carpeta de salida (por defecto v3/resultados)")
    args = ap.parse_args()
    global OUT_DIR
    G["splits"] = args.splits
    G["etiqueta"] = "v3.1 (color corregido + divisiones; corrección posterior al preregistro)" if args.splits else "v3"
    if args.out:
        OUT_DIR = args.out
    if args.rapido:
        global N_SHUF, N_SHUF_PLANT, N_SYNTH, N_PLANT
        N_SHUF, N_SHUF_PLANT, N_SYNTH, N_PLANT = 25, 25, 30, 30
        OUT_DIR = OUT_DIR + "_rapido"
    t0 = time.time()
    procs = args.procs

    recs, n_quipus = load.load(os.path.join(args.data, "medium", "quipus.sqlite"))
    G["recs"] = recs
    rng_bg = random.Random(SEED)
    G["B"] = {f: firma.Background([r for r in recs.values() if fold_of(r) != f], rng_bg) for f in (0, 1)}
    combos = [(k, c, cl) for k in KAPPAS for c in COLORS for cl in CLOSERS]
    G["H"] = {cb: make_H(*cb) for cb in combos}
    var_list = firma.variants()
    assert var_list[0]["original"]
    base = var_list[0]["sums"]
    # permuted_sums deja pasar una copia de la original (cambiar 800 por 800): se quita, quedan 179.
    perms = [x for x in firma.permuted_sums(base) if not np.array_equal(x, base)]
    assert len(perms) == 179, len(perms)
    G["Hperm"] = make_H(*PRINCIPAL, extra=perms)
    n_perm = len(G["Hperm"].vars) and (G["Hperm"].a.shape[0] - G["Hperm"].n_true)
    print(f"registros {len(recs)}; fondo listo en {time.time() - t0:.1f} s", flush=True)

    keys = sorted(recs, key=lambda k: -len(recs[k]["cords"]))  # grandes primero (mejor reparto)

    # 1. LR del universo principal
    print("1. LR principal (K=8)", flush=True)
    main_res = dict(run_pool(task_main, keys, "LR principal", procs))
    evaluable = [k for k in keys if main_res[k] is not None]
    lr0 = {k: main_res[k]["lr"][0] for k in evaluable}
    lrall = {k: np.array(main_res[k]["lr"]) for k in evaluable}
    print(f"  evaluables: {len(evaluable)}", flush=True)
    ranked = sorted(evaluable, key=lambda k: -lr0[k])
    top5, top10 = ranked[:5], ranked[:10]
    thr95 = float(np.percentile([lr0[k] for k in evaluable], 95))

    # 2. p dentro del registro
    print("2. Mezclas dentro del registro", flush=True)
    shuf = dict(run_pool(task_shuffle, evaluable, "mezclas", procs))
    with_p = [k for k in evaluable if shuf[k] and shuf[k]["p"] is not None]
    qv = dict(zip(with_p, null.bh([shuf[k]["p"] for k in with_p])))

    # 3. p_esp
    print("3. Modelos con sumas permutadas", flush=True)
    pesp_raw = dict(run_pool(task_pesp, evaluable, "permutadas", procs))
    pesp = {}
    for k, v in pesp_raw.items():
        if v is None:
            continue
        perm = np.array(v["perm"])
        pesp[k] = {"p_esp": float((perm >= v["orig"]).mean()), "med_perm": float(np.median(perm)),
                   "orig": v["orig"], "supera_mediana": bool(v["orig"] > np.median(perm))}

    # 4. Nulo sintético
    print("4. Nulo sintético", flush=True)
    rng_s = random.Random(SEED + 4)
    pools = {f: build_pools([r for r in recs.values() if fold_of(r) != f]) for f in (0, 1)}
    G["synth"] = [make_synth(i, rng_s, recs, sorted(evaluable), pools) for i in range(N_SYNTH)]
    syn = dict(run_pool(task_synth, list(range(N_SYNTH)), "sintéticos", procs))
    syn_lr = np.array([v for v in syn.values() if v is not None])
    syn95 = float(np.percentile(syn_lr, 95)) if len(syn_lr) else float("nan")
    real_above = float(np.mean([lr0[k] > syn95 for k in evaluable]))

    # 5. Huánucos plantados
    print("5. Huánucos plantados", flush=True)
    rng_p = random.Random(SEED + 5)
    hosts = sorted(k for k in recs if len(group_ids(recs[k]["cords"])) >= 1)
    G["plants"] = [make_plant(i, rng_p, recs, hosts, var_list) for i in range(N_PLANT)]
    plr = dict(run_pool(task_plant_lr, list(range(N_PLANT)), "plantados LR", procs))
    in_top = [i for i in range(N_PLANT) if plr[i] is not None and plr[i][0] >= thr95]
    pp = dict(run_pool(task_plant_p, in_top, "plantados mezclas", procs)) if in_top else {}
    plants_out = []
    for i, p in enumerate(G["plants"]):
        lr = plr[i]
        pv = pp.get(i)
        pval = pv["p"] if pv else None
        rec_ok = lr is not None and lr[0] >= thr95 and pval is not None and pval < 0.05
        plants_out.append({"i": i, "host": p["host"], "variant": p["variant"], "scale": round(p["scale"], 3),
                           "missing_frac": round(p["missing_frac"], 3), "ops": p["ops"],
                           "at_group": p["at_group"], "lr_original": None if lr is None else round(lr[0], 3),
                           "top5pct": bool(lr is not None and lr[0] >= thr95), "p": pval, "recuperado": rec_ok})
    bins = [(0.0, 0.05), (0.05, 0.10), (0.10, 0.15), (0.15, 0.2001)]
    by_bin = {}
    for lo, hi in bins:
        sel = [x for x in plants_out if lo <= x["missing_frac"] < hi]
        by_bin[f"{int(lo * 100)}-{int(round(min(hi, 0.2) * 100))}%"] = {
            "n": len(sel), "recall": round(float(np.mean([x["recuperado"] for x in sel])), 3) if sel else None}
    by_ops = {}
    for nops in (0, 1, 2):
        sel = [x for x in plants_out if len(x["ops"]) == nops]
        by_ops[str(nops)] = {"n": len(sel), "recall": round(float(np.mean([x["recuperado"] for x in sel])), 3) if sel else None}
    by_scale = {}
    for lo, hi in ((0.05, 0.25), (0.25, 0.5), (0.5, 1.01)):
        sel = [x for x in plants_out if lo <= x["scale"] < hi]
        by_scale[f"{lo}-{min(hi, 1.0)}"] = {"n": len(sel), "recall": round(float(np.mean([x["recuperado"] for x in sel])), 3) if sel else None}
    recall = float(np.mean([x["recuperado"] for x in plants_out]))
    recall_top = float(np.mean([x["top5pct"] for x in plants_out]))
    le20 = [x for x in plants_out if x["missing_frac"] <= 0.20]
    recall_le20 = float(np.mean([x["recuperado"] for x in le20]))

    # 6. Multiverso
    print("6. Multiverso", flush=True)
    others = [cb for cb in combos if cb != PRINCIPAL]
    uni_raw = run_pool(task_universe, [(k, cb) for cb in others for k in evaluable], "universos", procs)
    U = {PRINCIPAL: {k: lrall[k] for k in evaluable}}
    for k, cb, lr in uni_raw:
        if lr is not None:
            U.setdefault(cb, {})[k] = np.array(lr)
    universes = []
    in_top10 = {k: 0 for k in evaluable}
    for cb in combos:
        d = U.get(cb, {})
        ks = list(d)
        mat = np.array([d[k] for k in ks])
        for v in range(mat.shape[1]):
            order = np.argsort(-mat[:, v], kind="stable")
            t5 = [ks[j] for j in order[:5]]
            for j in order[:10]:
                in_top10[ks[j]] += 1
            universes.append({"kappa": cb[0], "color": cb[1], "cierres": list(cb[2]), "variante": var_list[v]["id"],
                              "top5": [recs[k]["kh"] for k in t5], "comparte": len(set(t5) & set(top5))})
    n_uni = len(universes)
    stab = float(np.mean([u["comparte"] >= 4 for u in universes]))
    pct10 = {k: in_top10[k] / n_uni for k in evaluable}
    by_combo = {}
    for cb in combos:
        sel = [u for u in universes if (u["kappa"], u["color"], tuple(u["cierres"])) == cb]
        by_combo[f"k{cb[0]}_{'color' if cb[1] else 'sincolor'}_{cb[2][0]}/{cb[2][1]}"] = round(
            float(np.mean([u["comparte"] >= 4 for u in sel])), 3)

    # 7. Criterio 5: sin color
    nc = (150, False, (0.9, 0.8))
    dnc = U[nc]
    rank_nc = sorted(dnc, key=lambda k: -dnc[k][0])
    top10_nc = rank_nc[:10]
    c5 = {recs[k]["kh"]: (rank_nc.index(k) + 1 if k in rank_nc else None) for k in top5}
    c5_ok = all(k in top10_nc for k in top5)

    # ---------------------------------------------------------------- salidas
    os.makedirs(OUT_DIR, exist_ok=True)
    rank_pos = {k: i + 1 for i, k in enumerate(ranked)}
    rows = []
    for k in sorted(recs, key=lambda k: (rank_pos.get(k, 10 ** 6), recs[k]["kh"] or "")):
        rec = recs[k]
        ev = k in lr0
        s = shuf.get(k) or {}
        rows.append({
            "puesto": rank_pos.get(k, ""), "kh": rec["kh"], "qu": rec["quipu_id"], "registro": rec["record_index"],
            "procedencia": rec["provenance"] or "", "museo": rec["museum"] or "",
            "n_cuerdas": len(rec["cords"]), "n_grupos": len(group_ids(rec["cords"])),
            "evaluable": int(ev),
            "lr_original": round(lr0[k], 3) if ev else "",
            "lr_mediana_variantes": round(float(np.median(lrall[k])), 3) if ev else "",
            "n_variantes_lr_pos": int((lrall[k] > 0).sum()) if ev else "",
            "p": round(s["p"], 4) if s.get("p") is not None else "",
            "n_mezclas": s.get("n_reps", ""),
            "q": round(qv[k], 4) if k in qv else "",
            "p_esp": round(pesp[k]["p_esp"], 4) if k in pesp else "",
            "lr_mediana_permutadas": round(pesp[k]["med_perm"], 3) if k in pesp else "",
            "pct_universos_top10": round(100 * pct10[k], 1) if ev else "",
            "mejor_alineacion": best_summary(rec, main_res[k]["best"]) if ev else "",
        })
    with open(os.path.join(OUT_DIR, "ranking_v3.csv"), "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)

    def top_row(k):
        r = next(x for x in rows if x["kh"] == recs[k]["kh"] and x["registro"] == recs[k]["record_index"])
        return {x: r[x] for x in ("puesto", "kh", "procedencia", "n_cuerdas", "lr_original", "lr_mediana_variantes",
                                  "n_variantes_lr_pos", "p", "q", "p_esp", "pct_universos_top10")}

    c4 = {recs[k]["kh"]: pesp[k] for k in top5 if k in pesp}
    c4_ok = all(pesp[k]["supera_mediana"] for k in top5 if k in pesp) and all(k in pesp for k in top5)
    c4_top10 = sum(pesp[k]["supera_mediana"] for k in top10 if k in pesp)
    runtime = time.time() - t0
    crit = {
        "1_cobertura": {"umbral": ">= 300 evaluables", "valor": len(evaluable), "cumple": len(evaluable) >= 300},
        "2_estabilidad": {"umbral": ">= 80 % de universos con >= 4 del top 5", "valor": round(stab, 3),
                          "universos": n_uni, "cumple": stab >= 0.80},
        "3_sensibilidad": {"umbral": ">= 80 % de plantados recuperados con <= 20 % de vacíos",
                           "valor": round(recall_le20, 3), "n": len(le20), "cumple": recall_le20 >= 0.80},
        "4_especificidad": {"umbral": "LR original > mediana de las 179 permutadas en cada candidato del top 5",
                            "valor": {kh: v["supera_mediana"] for kh, v in c4.items()},
                            "top10_que_superan": c4_top10, "cumple": bool(c4_ok)},
        "5_color": {"umbral": "cada candidato del top 5 sigue en el top 10 sin color",
                    "valor": c5, "cumple": bool(c5_ok)},
    }
    out = {
        "fecha": time.strftime("%Y-%m-%d %H:%M"), "semilla": SEED, "tiempo_s": round(runtime, 1),
        "universo_principal": {"kappa": 150, "color": True, "cierres": [0.9, 0.8], "variantes": 24, "K": K_MAIN},
        "registros": len(recs), "quipus": n_quipus, "evaluables": len(evaluable),
        "no_evaluables": {"menos_de_6_grupos": sum(1 for k in recs if k not in lr0 and len(group_ids(recs[k]["cords"])) < 6),
                          "otros (vacíos > 30 % en toda ventana)": sum(1 for k in recs if k not in lr0 and len(group_ids(recs[k]["cords"])) >= 6)},
        "fondo": {str(f): G["B"][f].summary() for f in (0, 1)},
        "umbral_top5pct_lr": round(thr95, 3),
        "top10": [top_row(k) for k in top10],
        "mezclas": {"n": N_SHUF, "K": K_SHUF, "min_evaluables": MIN_REPS, "con_p": len(with_p),
                    "parada_secuencial_h": STOP_GE,
                    "cortadas": sum(1 for k in with_p if shuf[k].get("cortada")),
                    "completas_200": sum(1 for k in with_p if not shuf[k].get("cortada")),
                    "sin_p": [recs[k]["kh"] for k in evaluable if k not in with_p],
                    "p_lt_005": sum(shuf[k]["p"] < 0.05 for k in with_p),
                    "q_lt_010": sum(qv[k] < 0.10 for k in with_p), "q_lt_005": sum(qv[k] < 0.05 for k in with_p)},
        "p_esp": {"n_permutadas": int(n_perm), "top5": c4,
                  "evaluables_que_superan_mediana": sum(v["supera_mediana"] for v in pesp.values()),
                  "evaluables": len(pesp)},
        "nulo_sintetico": {"n": N_SYNTH, "evaluables": int(len(syn_lr)),
                           "lr_percentiles": {str(q): round(float(np.percentile(syn_lr, q)), 3) for q in (5, 25, 50, 75, 95, 99)},
                           "lr_max": round(float(syn_lr.max()), 3),
                           "real_percentiles": {str(q): round(float(np.percentile(list(lr0.values()), q)), 3) for q in (5, 25, 50, 75, 95, 99)},
                           "p95_sintetico": round(syn95, 3), "fraccion_reales_sobre_p95": round(real_above, 3),
                           "reales_sobre_p95": int(sum(lr0[k] > syn95 for k in evaluable)),
                           "top5_sobre_max_sintetico": {recs[k]["kh"]: bool(lr0[k] > syn_lr.max()) for k in top5}},
        "plantados": {"n": N_PLANT, "recall": round(recall, 3), "recall_top5pct_lr": round(recall_top, 3),
                      "recall_hasta_20pct_vacios": round(recall_le20, 3), "por_vacios": by_bin,
                      "por_fusiones_divisiones": by_ops, "por_escala": by_scale,
                      "no_evaluables": sum(x["lr_original"] is None for x in plants_out), "detalle": plants_out},
        "multiverso": {"universos": n_uni, "estabilidad": round(stab, 3), "por_combinacion": by_combo,
                       "top5_principal": [recs[k]["kh"] for k in top5],
                       "pct_universos_top10_top10": {recs[k]["kh"]: round(100 * pct10[k], 1) for k in top10},
                       "universos_detalle": universes},
        "sin_color": {"top10": [recs[k]["kh"] for k in top10_nc], "puesto_top5": c5},
        "criterios": crit,
    }
    with open(os.path.join(OUT_DIR, "validacion_v3.json"), "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1, default=lambda o: o.item() if hasattr(o, "item") else str(o))
    write_md(out, recs, top10)
    print(f"Listo en {runtime / 60:.1f} min", flush=True)
    print(json.dumps(crit, ensure_ascii=False, indent=1, default=str))


def fmt(x, d=2):
    if x is None or x == "":
        return "—"
    if isinstance(x, float):
        return f"{x:.{d}f}".replace(".", ",")
    return str(x)


def write_md(o, recs, top10):
    c = o["criterios"]
    ok = lambda b: "**Cumple**" if b else "**No cumple**"
    pl = o["plantados"]
    ns = o["nulo_sintetico"]
    L = ["# Criterios preregistrados · firma " + G.get("etiqueta", "v3"), "",
         f"Corrida del {o['fecha']} con `python3 v3/validar.py` (semilla {o['semilla']}, {fmt(o['tiempo_s'] / 60, 1)} min). "
         "Universo principal: κ = 150, cierres 0,9 / 0,8, con color, 24 variantes; el puesto sale de la variante original. "
         "El fondo de cada registro se ajusta con los museos del otro pliegue.", "",
         "| # | Criterio | Umbral | Resultado | |", "|---|---|---|---|---|",
         f"| 1 | Cobertura | ≥ 300 registros evaluables | {c['1_cobertura']['valor']} de {o['registros']} | {ok(c['1_cobertura']['cumple'])} |",
         f"| 2 | Estabilidad | top 5 comparte ≥ 4 en ≥ 80 % de los universos | {fmt(100 * c['2_estabilidad']['valor'], 1)} % de {c['2_estabilidad']['universos']} | {ok(c['2_estabilidad']['cumple'])} |",
         f"| 3 | Sensibilidad | ≥ 80 % de plantados con ≤ 20 % de vacíos | {fmt(100 * c['3_sensibilidad']['valor'], 1)} % de {c['3_sensibilidad']['n']} | {ok(c['3_sensibilidad']['cumple'])} |",
         f"| 4 | Especificidad | LR original > mediana de las permutadas en el top 5 | {sum(c['4_especificidad']['valor'].values())} de 5 | {ok(c['4_especificidad']['cumple'])} |",
         f"| 5 | Color | top 5 sigue en el top 10 sin color | {sum(1 for v in c['5_color']['valor'].values() if v and v <= 10)} de 5 | {ok(c['5_color']['cumple'])} |",
         "", "## Qué dice cada uno", "",
         f"**1. Cobertura.** Se pudieron evaluar {c['1_cobertura']['valor']} registros. "
         f"{o['no_evaluables']['menos_de_6_grupos']} tienen menos de 6 grupos registrados, y la gramática necesita al menos uno por segmento; "
         f"{o['no_evaluables']['otros (vacíos > 30 % en toda ventana)']} tienen más del 30 % de cuerdas vacías en todas sus ventanas.", "",
         f"**2. Estabilidad.** En {fmt(100 * c['2_estabilidad']['valor'], 1)} % de los {c['2_estabilidad']['universos']} universos "
         f"(κ 50/150/400 × color sí/no × cierres 0,7/0,6 y 0,9/0,8 × 24 variantes) el top 5 comparte al menos 4 registros con el del universo principal. "
         "Por combinación de parámetros (las 24 variantes juntas):", ""]
    for k, v in o["multiverso"]["por_combinacion"].items():
        L.append(f"- {k}: {fmt(100 * v, 1)} %")
    L += ["", f"**3. Sensibilidad.** Se plantaron {pl['n']} Huánucos dañados (escala ×0,05 a ×1, ruido ±10 %, 0 a 20 % de vacíos, 0 a 2 fusiones o divisiones) dentro de registros reales. "
          f"Recuperado = el registro queda en el 5 % superior del LR real (LR ≥ {fmt(o['umbral_top5pct_lr'])}) y su p de mezclas (100) es menor que 0,05. "
          f"Se recuperó el {fmt(100 * pl['recall_hasta_20pct_vacios'], 1)} %; solo por el LR, el {fmt(100 * pl['recall_top5pct_lr'], 1)} %.", "",
          "| Vacíos | Plantados | Recuperados |", "|---|---|---|"]
    for k, v in pl["por_vacios"].items():
        L.append(f"| {k} | {v['n']} | {fmt(100 * v['recall'], 1) + ' %' if v['recall'] is not None else '—'} |")
    L += ["", "| Fusiones o divisiones | Plantados | Recuperados |", "|---|---|---|"]
    for k, v in pl["por_fusiones_divisiones"].items():
        L.append(f"| {k} | {v['n']} | {fmt(100 * v['recall'], 1) + ' %' if v['recall'] is not None else '—'} |")
    L += ["", "| Escala | Plantados | Recuperados |", "|---|---|---|"]
    for k, v in pl["por_escala"].items():
        L.append(f"| {k} | {v['n']} | {fmt(100 * v['recall'], 1) + ' %' if v['recall'] is not None else '—'} |")
    c4 = o["p_esp"]["top5"]
    L += ["", "**4. Especificidad.** Para cada candidato del top 5 se comparó el LR de la variante original con el de las "
          f"{o['p_esp']['n_permutadas']} variantes con las mismas sumas en otro orden. p_esp = fracción de permutadas con LR igual o mayor.", "",
          "| Registro | LR original | Mediana permutadas | p_esp | ¿Supera la mediana? |", "|---|---|---|---|---|"]
    for kh, v in c4.items():
        L.append(f"| {kh} | {fmt(v['orig'])} | {fmt(v['med_perm'])} | {fmt(v['p_esp'], 3)} | {'sí' if v['supera_mediana'] else 'no'} |")
    L += ["", f"En el top 10, {c['4_especificidad']['top10_que_superan']} de 10 superan la mediana; en todos los evaluables, "
          f"{o['p_esp']['evaluables_que_superan_mediana']} de {o['p_esp']['evaluables']}.", "",
          "**5. Color.** Puesto de cada candidato del top 5 en el universo principal sin color:", ""]
    for kh, v in c["5_color"]["valor"].items():
        L.append(f"- {kh}: puesto {v if v else '—'}")
    L += ["", "## Top 10 del universo principal", "",
          "| # | KH | Procedencia | Cuerdas | LR | Mediana 24 var. | Var. > 0 | p | q | p_esp | % universos top 10 |",
          "|---|---|---|---|---|---|---|---|---|---|---|"]
    for r in o["top10"]:
        L.append(f"| {r['puesto']} | {r['kh']} | {r['procedencia'] or '—'} | {r['n_cuerdas']} | {fmt(r['lr_original'])} | "
                 f"{fmt(r['lr_mediana_variantes'])} | {r['n_variantes_lr_pos']} | {fmt(r['p'], 3)} | {fmt(r['q'], 3)} | "
                 f"{fmt(r['p_esp'], 3)} | {fmt(r['pct_universos_top10'], 1)} |")
    mz = o["mezclas"]
    L += ["", "## Otras pruebas", "",
          f"- **Mezclas dentro del registro** ({mz['n']}, K = {mz['K']}, mínimo {mz['min_evaluables']} evaluables): {mz['con_p']} registros con p; "
          f"{mz['p_lt_005']} con p < 0,05; {mz['q_lt_010']} con q < 0,10 y {mz['q_lt_005']} con q < 0,05 (BH sobre todos los registros con p). "
          f"Para que la corrida quepa en el tiempo se usó parada secuencial (Besag y Clifford, 1991): una mezcla se corta al llegar a {mz['parada_secuencial_h']} réplicas con LR igual o mayor que el observado "
          f"y p = {mz['parada_secuencial_h']} / n. Es un p válido y solo toca a los registros con p grande ({mz['cortadas']} cortados; {mz['completas_200']} con las 200 completas). "
          "En los plantados se corta al llegar a 5 de 100, que ya da p ≥ 0,05: la decisión «recuperado» es la misma que con las 100.",
          f"- **Nulo sintético** ({ns['n']} quipus generados con los tamaños, valores y colores del fondo, con el número de grupos de un registro real al azar; {ns['evaluables']} evaluables): "
          f"percentil 95 del LR sintético = {fmt(ns['p95_sintetico'])}, máximo = {fmt(ns['lr_max'])}. "
          f"El {fmt(100 * ns['fraccion_reales_sobre_p95'], 1)} % de los registros reales ({ns['reales_sobre_p95']}) queda por encima del percentil 95 sintético (se esperaría ~5 % si los reales fueran como el fondo).",
          "", "Si un criterio no se cumple, se informa como resultado (preregistro)."]
    with open(os.path.join(OUT_DIR, "criterios.md"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(L) + "\n")


if __name__ == "__main__":
    main()

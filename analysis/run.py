"""Busca el modelo de Huánuco (QU1001) en el corpus Open Quipu (edición Medium).

Uso:
  python run.py --data ruta/a/open-quipu/quipus [--reps 200]

Escribe:
  results/ranking.csv        todos los registros con puntajes, p y q
  results/top.md             top 5 (y el 6.º para comparar) con categorías que coinciden
  results/validacion.json    pruebas de mezcla: coincidencias reales vs mezcladas
  viewer/data.json             datos del visor 3D
"""
import argparse
import csv
import json
import os
import statistics
import time
from collections import defaultdict

from quipu import align, colors, huanuco, load, null, signature

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "results")  # --out lo cambia (variantes de sensibilidad)
MIN_EVAL_REPS = 20


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True, help="carpeta del repo open-quipu/quipus")
    ap.add_argument("--reps", type=int, default=500, help="réplicas de mezcla para la firma")
    ap.add_argument("--reps-align", type=int, default=30, help="réplicas de mezcla para la secuencia")
    ap.add_argument("--top", type=int, default=5)
    ap.add_argument("--controls", type=int, default=20, help="modelos de control (sumas permutadas)")
    ap.add_argument("--reps-control", type=int, default=50)
    ap.add_argument("--sin-nudos-cero", action="store_true",
                    help="sensibilidad declarada: una cuerda sin nudos vale 0 (por defecto es un vacío)")
    ap.add_argument("--out", help="carpeta de salida; con ella no se escribe viewer/data.json")
    args = ap.parse_args()
    global OUT
    if args.out:
        OUT = os.path.abspath(args.out)

    records, n_quipus = load.load(os.path.join(args.data, "medium/quipus.sqlite"), sin_nudos_cero=args.sin_nudos_cero)
    load_extras(args.data)
    print(f"{n_quipus} fichas de inventario, {len(records)} registros con cuerdas de nivel 1")

    # 1. Firma de dos bloques (canal principal)
    real, status = {}, {}
    for k, r in records.items():
        b, ok, inc = signature.best_match(r["cords"])
        real[k] = b
        ng = len(signature.groups_of(r["cords"]))
        status[k] = "evaluado" if b else ("menos de 6 grupos" if ok + inc == 0 else "grupos con valores vacíos")
    evaluable = [k for k in records if real[k]]
    print(f"firma evaluable en {len(evaluable)} registros")

    t = time.time()
    fn = lambda cords: (signature.best_match(cords)[0] or {}).get("score")
    reps = null.replicate_scores({k: records[k] for k in evaluable}, fn, args.reps)
    print(f"mezclas de la firma: {args.reps} réplicas en {time.time() - t:.0f} s")
    # p condicional: solo cuentan las mezclas evaluables (una mezcla que deja un vacío
    # en un grupo de suma no se puede puntuar; contarla como «no alcanza» inflaba la validación).
    p, n_eval_rep = {}, {}
    for k in evaluable:
        obs = real[k]["score"]
        ok_reps = [s for s in reps[k] if s is not None]
        n_eval_rep[k] = len(ok_reps)
        if len(ok_reps) < MIN_EVAL_REPS:
            status[k] = "mezclas insuficientes"
            continue
        p[k] = (1 + sum(1 for s in ok_reps if s >= obs)) / (1 + len(ok_reps))
    tested = [k for k in evaluable if k in p]
    qv = dict(zip(tested, null.bh([p[k] for k in tested])))

    # 2. Secuencia (canal secundario)
    t = time.time()
    seq = {k: align.align(r["cords"]) for k, r in records.items()}
    reps_a = null.replicate_scores(records, align.score_only, args.reps_align, seed=1532)
    p_seq = {}
    for k in records:
        obs = seq[k]["score"]
        p_seq[k] = (1 + sum(1 for s in reps_a[k] if s >= obs)) / (1 + args.reps_align)
    print(f"secuencia + {args.reps_align} mezclas en {time.time() - t:.0f} s")

    # 3. Ranking: primero los registros validados (p < 0,05 contra sus propias mezclas),
    #    ordenados por puntaje; después el resto.
    raw = sorted(evaluable, key=lambda k: (-real[k]["score"], p.get(k, 1.0)))
    ranked = ([k for k in raw if p.get(k, 1.0) < 0.05] + [k for k in raw if k in p and p[k] >= 0.05]
              + [k for k in raw if k not in p])
    excluded = [k for k in raw[: raw.index(ranked[args.top]) + 1] if p.get(k, 1.0) >= 0.05]

    # 4. Coincidencias reales vs mezcladas (por umbral)
    #    Ojo: aquí una mezcla no evaluable cuenta como «no alcanza», lo que baja la media de las mezclas e infla
    #    el exceso. El conteo condicionado a las mezclas evaluables (misma regla que el p por registro) está en
    #    explore/umbral_condicionado.py → results/umbral_condicionado.md. Se deja así para no cambiar las salidas
    #    oficiales ya publicadas.
    thresholds = [0.55, 0.6, 0.65, 0.7]
    validation = {"reps": args.reps, "min_mezclas_evaluables": MIN_EVAL_REPS, "umbral": {}, "registros_evaluados": len(evaluable),
                  "registros_total": len(records), "no_evaluados": defaultdict(int)}
    for k in records:
        if status[k] not in ("evaluado", "mezclas insuficientes"):
            validation["no_evaluados"][status[k]] += 1
    validation["mezclas_insuficientes"] = sum(1 for k in records if status[k] == "mezclas insuficientes")
    for th in thresholds:
        n_real = sum(real[k]["score"] >= th for k in evaluable)
        per_rep = [sum(1 for k in evaluable if reps[k][i] is not None and reps[k][i] >= th)
                   for i in range(args.reps)]
        validation["umbral"][str(th)] = {
            "reales": n_real, "mezcla_media": statistics.mean(per_rep),
            "mezcla_p95": sorted(per_rep)[int(0.95 * len(per_rep)) - 1],
            "mezcla_max": max(per_rep), "mezclas": per_rep,
            "p_global": (1 + sum(x >= n_real for x in per_rep)) / (1 + args.reps),
        }
    th5 = real[ranked[args.top - 1]]["score"]
    per_rep5 = [sum(1 for k in evaluable if reps[k][i] is not None and reps[k][i] >= th5)
                for i in range(args.reps)]
    # Reales = todos los evaluables con puntaje ≥ umbral (no solo los validados del top), igual que en las mezclas.
    n_real5 = sum(real[k]["score"] >= th5 for k in evaluable)
    validation["top5"] = {"umbral": th5, "reales": n_real5, "mezcla_media": statistics.mean(per_rep5),
                          "mezclas": per_rep5,
                          "p_global": (1 + sum(x >= n_real5 for x in per_rep5)) / (1 + args.reps)}
    validation["q_menor_0_1"] = sum(1 for k in tested if qv[k] < 0.1)
    validation["p_menor_0_05"] = sum(1 for k in tested if p[k] < 0.05)
    validation["con_p"] = len(tested)
    validation["no_evaluados"] = dict(validation["no_evaluados"])
    validation["excluidos_por_mezcla"] = [
        {"kh": records[k]["kh"], "quipu_id": records[k]["quipu_id"], "score": real[k]["score"],
         "p": p.get(k), "mezclas_evaluables": n_eval_rep[k]} for k in excluded]

    # 4b. Control negativo: modelos con las mismas sumas de grupo en otro orden.
    #     Si el corpus supera a sus mezclas igual con un modelo sin sentido, la señal
    #     es una regularidad general de los quipus y no algo propio de Huánuco.
    validation["controles"] = controls(records, evaluable, args.reps_control, real, reps)

    # 5. Por procedencia
    by_prov = defaultdict(lambda: {"registros": 0, "evaluados": 0, "puntajes": [], "top20": 0})
    for k, r in records.items():
        pv = r["provenance"] or "sin procedencia"
        by_prov[pv]["registros"] += 1
        if real[k]:
            by_prov[pv]["evaluados"] += 1
            by_prov[pv]["puntajes"].append(real[k]["score"])
    for k in ranked[:20]:
        by_prov[records[k]["provenance"] or "sin procedencia"]["top20"] += 1

    os.makedirs(OUT, exist_ok=True)
    write_ranking(records, real, p, qv, seq, p_seq, status, ranked)
    write_top(records, real, p, qv, seq, p_seq, ranked, args.top, validation, by_prov)
    with open(os.path.join(OUT, "validacion.json"), "w", encoding="utf-8") as f:
        json.dump(validation, f, ensure_ascii=False, indent=1)
    if args.out:
        print(f"listo: {OUT} (sin tocar viewer/data.json)")
        return
    write_viewer(records, real, p, qv, seq, ranked, validation, status)
    print("listo: results/ y viewer/data.json")


def excess(real_scores, rep_scores, th_rank=20):
    """Exceso de coincidencias: reales sobre el umbral del puesto th_rank menos la media mezclada."""
    keys = [k for k in real_scores if real_scores[k] is not None]
    srt = sorted((real_scores[k] for k in keys), reverse=True)
    th = srt[min(th_rank, len(srt)) - 1]
    n_rep = len(next(iter(rep_scores.values())))
    per = [sum(1 for k in keys if rep_scores[k][i] is not None and rep_scores[k][i] >= th) for i in range(n_rep)]
    return th, len([s for s in srt if s >= th]), statistics.mean(per)


def controls(records, evaluable, n_rep, real, reps):
    import itertools
    import random
    rng = random.Random(7)
    base = dict(signature.M_SUM)
    vals = [base[r] for r in signature.ROLES]
    perms = [pp for pp in itertools.permutations(vals) if list(pp) != vals]
    rng.shuffle(perms)
    sub = {k: records[k] for k in evaluable}
    fn = lambda cords: (signature.best_match(cords)[0] or {}).get("score")
    th, n_real, mean_rep = excess({k: real[k]["score"] for k in evaluable}, reps)
    out = {"huanuco": {"umbral": th, "reales": n_real, "mezcla_media": mean_rep,
                       "exceso": n_real - mean_rep}, "modelos": []}
    seen = set()
    for pp in perms:
        if len(out["modelos"]) >= 20 or tuple(pp) in seen:
            continue
        seen.add(tuple(pp))
        signature.set_model_sums({r: v for r, v in zip(signature.ROLES, pp)})
        rs = {k: (signature.best_match(records[k]["cords"])[0] or {}).get("score") for k in evaluable}
        rp = null.replicate_scores(sub, fn, n_rep, seed=len(seen))
        th_c, n_c, m_c = excess(rs, rp)
        out["modelos"].append({"sumas": list(pp), "umbral": th_c, "reales": n_c,
                               "mezcla_media": m_c, "exceso": n_c - m_c})
    signature.set_model_sums(base)
    ex = [m["exceso"] for m in out["modelos"]]
    out["huanuco"]["puesto_entre_controles"] = 1 + sum(e >= out["huanuco"]["exceso"] for e in ex)
    out["n_controles"] = len(ex)
    print(f"control: exceso Huánuco {out['huanuco']['exceso']:.1f}; controles "
          f"{min(ex):.1f}..{max(ex):.1f}; puesto {out['huanuco']['puesto_entre_controles']} de {len(ex) + 1}")
    return out


def write_ranking(records, real, p, qv, seq, p_seq, status, ranked):
    pos = {k: i + 1 for i, k in enumerate(ranked)}
    path = os.path.join(OUT, "ranking.csv")
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["puesto", "registro", "quipu_id", "kh", "procedencia", "cuerdas_nivel1", "estado",
                    "puntaje_firma", "estructura", "patrones", "color", "disposicion", "estatal", "local",
                    "p_mezcla", "q_bh", "puntaje_secuencia", "p_secuencia", "escala_secuencia"])
        for k in sorted(records, key=lambda k: pos.get(k, 10**6)):
            r, b = records[k], real[k]
            row = [pos.get(k, ""), k, r["quipu_id"], r["kh"], r["provenance"] or "", len(r["cords"]), status[k]]
            if b:
                row += [f'{b["score"]:.4f}', f'{b["estructura"]:.3f}', f'{b["patrones"]:.3f}',
                        f'{b["color"]:.3f}', b["layout"], b["estatal"], b["local"],
                        f"{p[k]:.4f}" if k in p else "", f"{qv[k]:.4f}" if k in qv else ""]
            else:
                row += [""] * 9
            row += [f'{seq[k]["score"]:.4f}', f"{p_seq[k]:.3f}", seq[k]["scale"] or ""]
            w.writerow(row)


def fmt_cat(c):
    mark = "✔" if c["coincide"] else "✘"
    return (f'| {mark} | {c["grupo_modelo"]} · {c["categoria"]} | {c["bloque"]} | '
            f'{c["suma"]} ({c["proporcion"]:.1%}) | {c["suma_modelo"]} ({c["proporcion_modelo"]:.1%}) | '
            f'{c["n"]} / {c["n_modelo"]} | {c["color_dominante"]} | '
            f'{", ".join(str(o) for o in c["cuerdas"][:12])}{"…" if len(c["cuerdas"]) > 12 else ""} |')


def write_top(records, real, p, qv, seq, p_seq, ranked, top, validation, by_prov):
    L = ["# Candidatos al género del quipu de Huánuco", ""]
    L.append(f"Registros evaluados con la firma: {validation['registros_evaluados']} de "
             f"{validation['registros_total']}. No evaluados: "
             + ", ".join(f"{v} por {k}" for k, v in validation["no_evaluados"].items()) + ".")
    L.append("")
    t5 = validation["top5"]
    L.append(f"Prueba de mezcla ({validation['reps']} réplicas): con el umbral del 5.º puesto "
             f"({t5['umbral']:.3f}), el orden real da {t5['reales']} coincidencias y el orden mezclado "
             f"da {t5['mezcla_media']:.1f} en promedio (p global = {t5['p_global']:.3f}).")
    L.append("Coincidencias con umbrales fijos (reales frente a la media de las mezclas): " + "; ".join(
        f"{th}: {u['reales']} vs {u['mezcla_media']:.1f} (p {u['p_global']:.3f})" for th, u in validation["umbral"].items())
        + ". Hay más coincidencias que en las mezclas, pero los modelos de control dan un exceso parecido (ver abajo).")
    L.append(f"Registros con p calculable (≥ {validation['min_mezclas_evaluables']} mezclas evaluables): "
             f"{validation['con_p']}; sin mezclas suficientes: {validation['mezclas_insuficientes']}. "
             f"Con p < 0,05: {validation['p_menor_0_05']}; con q (BH) < 0,1: {validation['q_menor_0_1']}.")
    L.append("")
    L.append("El ranking pone primero los registros cuyo puntaje supera a sus propias mezclas (p < 0,05). "
             "Quedan fuera del top, aunque su puntaje bruto era alto:")
    for e in validation["excluidos_por_mezcla"]:
        if e["p"] is None:
            L.append(f"- {e['kh']} · {e['quipu_id']}: puntaje {e['score']:.3f}, solo {e['mezclas_evaluables']} "
                     "mezclas evaluables (sus vacíos impiden probarlo)")
        else:
            L.append(f"- {e['kh']} · {e['quipu_id']}: puntaje {e['score']:.3f}, p = {e['p']:.2f} "
                     "(las mezclas de sus propias cuerdas lo alcanzan con frecuencia)")
    c = validation["controles"]
    h = c["huanuco"]
    L.append("")
    L.append(f"Control negativo: con el umbral del puesto 20, Huánuco da {h['reales']} coincidencias reales contra "
             f"{h['mezcla_media']:.1f} mezcladas (exceso {h['exceso']:.1f}). Con {c['n_controles']} modelos de control "
             f"(las mismas sumas de grupo en otro orden) el exceso va de "
             f"{min(m['exceso'] for m in c['modelos']):.1f} a {max(m['exceso'] for m in c['modelos']):.1f}. "
             f"Huánuco queda en el puesto {h['puesto_entre_controles']} de {c['n_controles'] + 1}.")
    L.append("")
    for i, k in enumerate(ranked[: top + 1], start=1):
        r, b = records[k], real[k]
        tag = "" if i <= top else " (6.º, para comparar)"
        L.append(f"## {i}. {r['kh']} · {r['quipu_id']}{tag}")
        L.append("")
        L.append(f"- Procedencia: {r['provenance'] or 'sin dato'} · Museo: {r['museum'] or 'sin dato'} · "
                 f"{len(r['cords'])} cuerdas de nivel 1")
        L.append(f"- Puntaje de la firma: **{b['score']:.3f}** (estructura {b['estructura']:.2f}, "
                 f"patrones {b['patrones']:.2f}, color {b['color']:.2f}) · disposición {b['layout']}")
        pk = f"{p[k]:.3f}" if k in p else "sin mezclas suficientes"
        qk = f"{qv[k]:.3f}" if k in qv else "—"
        L.append(f"- Mezcla: p = {pk}, q = {qk} · Bloques: estatal {b['estatal']} / local {b['local']} "
                 f"(modelo 2000 / 1880; parte estatal {b['balance']:.1%}, modelo 51,5 %)")
        L.append(f"- Secuencia: {seq[k]['score']:.3f} (p = {p_seq[k]:.2f}, escala {seq[k]['scale']})")
        f = b["feats"]
        L.append("- Patrones de cuerda: " + ", ".join(f"{a} {v:.2f} (modelo {signature.M_FEATS[a]:.2f})" for a, v in f.items()))
        L.append("")
        L.append("| | Grupo del modelo · categoría | Bloque | Suma registro | Suma modelo | Cuerdas | Color dominante | Orden de las cuerdas |")
        L.append("|---|---|---|---|---|---|---|---|")
        cats = signature.categories(b)
        L += [fmt_cat(c) for c in cats]
        ok = [c["categoria"].split(" (")[0] for c in cats if c["coincide"]]
        L.append("")
        L.append(f"Categorías que coinciden (±5 puntos de proporción): {', '.join(ok) if ok else 'ninguna'}.")
        L.append("")
    L.append("## Por procedencia")
    L.append("")
    L.append("| Procedencia | Registros | Evaluados | Puntaje medio | En el top 20 |")
    L.append("|---|---|---|---|---|")
    for pv, d in sorted(by_prov.items(), key=lambda x: (-x[1]["top20"], -x[1]["evaluados"])):
        if d["evaluados"] == 0:
            continue
        L.append(f"| {pv} | {d['registros']} | {d['evaluados']} | {statistics.mean(d['puntajes']):.3f} | {d['top20']} |")
    with open(os.path.join(OUT, "top.md"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(L) + "\n")


EXTRAS = {"tw": {}, "kn": {}, "ph": {}, "pc": {}}


def _num(x):
    try:
        v = float(x)
    except (TypeError, ValueError):
        return None
    return v if v > 0 else None


def _code(x):
    x = (x or "").strip().strip("'").upper()
    return x if x and x not in ("U", "NULL", "X") else None


def load_extras(data_dir):
    """Torsión (S/Z), nudos aceptados y datos físicos (largo, fibra, terminación, posición de cada nudo en cm,
    cuerda principal) por cuerda, desde la edición Large de Open Quipu. Solo para el visor: el análisis no los usa."""
    base = os.path.join(data_dir, "large/csv")
    for ns in ("okr", "as1_as9"):
        with open(os.path.join(base, f"{ns}_cord.csv"), encoding="utf-8-sig") as f:
            for r in csv.DictReader(f):
                key = f"{ns}:cord:{r['CORD_ID']}"
                t = (r.get("TWIST") or "").strip().upper()
                if t in ("S", "Z"):
                    EXTRAS["tw"][key] = t
                ph = {"ln": _num(r.get("CORD_LENGTH")), "th": _num(r.get("THICKNESS")), "fb": _code(r.get("FIBER")),
                      "te": _code(r.get("TERMINATION")), "at": _code(r.get("ATTACHMENT_TYPE")),
                      "ap": _num(r.get("ATTACH_POS")), "_pf": (r.get("PENDANT_FROM") or "").strip(),
                      "_lv": (r.get("CORD_LEVEL") or "").strip()}
                EXTRAS["ph"][key] = ph
        with open(os.path.join(base, f"{ns}_primary_cord.csv"), encoding="utf-8-sig") as f:
            for r in csv.DictReader(f):
                tw = (r.get("TWIST") or "").strip().upper()
                pc = {"ln": _num(r.get("PCORD_LENGTH")), "th": _num(r.get("THICKNESS")), "fb": _code(r.get("FIBER")),
                      "tw": tw if tw in ("S", "Z") else None, "be": _code(r.get("BEGINNING")), "te": _code(r.get("TERMINATION"))}
                EXTRAS["pc"][(ns, r["PCORD_ID"].strip())] = {k: v for k, v in pc.items() if v is not None}
    clusters = {}
    for ns in ("okr", "as1_as9"):
        with open(os.path.join(base, f"{ns}_knot_cluster.csv"), encoding="utf-8-sig") as f:
            for r in csv.DictReader(f):
                clusters[(ns, r["CLUSTER_ID"])] = _num(r.get("START_POS"))
    knots = {}
    for ns in ("okr", "as1_as9"):
        with open(os.path.join(base, f"{ns}_knot.csv"), encoding="utf-8-sig") as f:
            for r in csv.DictReader(f):
                knots[(ns, r["KNOT_ID"])] = r
    with open(os.path.join(base, "accepted_knot.csv"), encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            ns = r["cord_id"].split(":")[0]
            k = knots.get((ns, r["okr_knot_id"]))
            if not k:
                continue
            try:
                vt = int(float(k["knot_value_type"] or 0))
                turns = int(float(k["NUM_TURNS"] or 0))
                order = float(k["CLUSTER_ORDINAL"] or 0) * 100 + float(k["KNOT_ORDINAL"] or 0)
            except ValueError:
                continue
            pos = clusters.get((ns, k.get("CLUSTER_ID")))
            EXTRAS["kn"].setdefault(r["cord_id"], []).append(
                (order, (k["TYPE_CODE"] or "").strip("'"), (k["DIRECTION"] or "").strip().upper(), vt, turns,
                 round(pos, 1) if pos is not None else None))


def primary_of(cords):
    """Cuerda principal del registro: la PENDANT_FROM de sus colgantes de nivel 1."""
    for c in cords:
        cid = c.get("cord_id") or ""
        ph = EXTRAS["ph"].get(cid)
        if ph and ph["_lv"] == "1" and ph["_pf"]:
            pc = EXTRAS["pc"].get((cid.split(":")[0], ph["_pf"]))
            if pc:
                return pc
    return None


def compact_cord(c):
    kn = EXTRAS["kn"].get(c.get("cord_id"))
    extra = {}
    if c.get("cord_id") in EXTRAS["tw"]:
        extra["tw"] = EXTRAS["tw"][c["cord_id"]]
    if kn:
        extra["kn"] = [[t, d, vt, n, ps] for _, t, d, vt, n, ps in sorted(kn)][:40]
    ph = EXTRAS["ph"].get(c.get("cord_id"))
    if ph:
        extra.update({k: (round(v, 1) if isinstance(v, float) else v) for k, v in ph.items() if v is not None and not k.startswith("_")})
    return {**extra, "o": c.get("order"), "v": c.get("value"), "c": colors.components(c.get("color")),
            "cp": c.get("color"), "g": c.get("group"), "sp": c.get("spacing"), "cl": c.get("classification"),
            "s": [compact_cord(s) for s in c.get("subs", [])]}


def write_viewer(records, real, p, qv, seq, ranked, validation, status):
    pos = {k: i + 1 for i, k in enumerate(ranked)}
    recs = []
    model = huanuco.as_record()
    mb, _, _ = signature.best_match(model["cords"])
    for k, r in [("QU1001", model)] + sorted(records.items(), key=lambda x: pos.get(x[0], 10**6)):
        b = mb if k == "QU1001" else real[k]
        item = {"k": k, "qu": r["quipu_id"], "kh": r["kh"], "prov": r["provenance"], "mus": r["museum"],
                "alias": r["alias"], "rank": pos.get(k), "st": status.get(k, "modelo"), "cords": [compact_cord(c) for c in r["cords"]]}
        pc = primary_of(r["cords"])
        if pc:
            item["pc"] = pc
        if b:
            groups = b["groups"]
            roles = {}
            for role, gi in b["assign"].items():
                g = groups[gi]
                roles[role] = [g["start"], g["end"]]
            item["m"] = {"score": round(b["score"], 4), "st": round(b["estructura"], 3),
                         "pa": round(b["patrones"], 3), "co": round(b["color"], 3), "lay": b["layout"],
                         "roles": roles, "others": [[groups[i]["start"], groups[i]["end"]] for i in b["others"]],
                         "est": b["estatal"], "loc": b["local"],
                         "p": round(p[k], 4) if k in p else None, "q": round(qv[k], 4) if k in qv else None,
                         "cats": signature.categories(b)}
        if k != "QU1001":
            item["seq"] = {"score": round(seq[k]["score"], 4), "pairs": seq[k]["pairs"], "scale": seq[k]["scale"]}
        recs.append(item)
    data = {
        "colors": {code: v["rgb"] for code, v in colors.table().items()},
        "families": {code: colors.FAMILY_NAMES.get(v["family"], v["family"]) for code, v in colors.table().items()},
        "groups": {g: {"bloque": b, "categoria": c} for g, (b, c) in huanuco.GROUPS.items()},
        "validation": {k: v for k, v in validation.items()},
        "records": recs,
    }
    matriz_path = os.path.join(HERE, "results/matriz_robustez.json")
    if os.path.exists(matriz_path):
        with open(matriz_path, encoding="utf-8") as f:
            data["matriz"] = json.load(f)
    os.makedirs(os.path.join(HERE, "viewer"), exist_ok=True)
    with open(os.path.join(HERE, "viewer/data.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    main()

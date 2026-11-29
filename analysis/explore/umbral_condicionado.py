"""Coincidencias reales frente a mezcladas por umbral, condicionando a las mezclas evaluables.

run.py cuenta, en cada réplica, cuántos registros superan el umbral; una mezcla que deja un vacío en un
grupo de suma no se puede puntuar y allí cuenta como «no alcanza». Eso baja la media de las mezclas e
infla el exceso. El p por registro de run.py ya condiciona a las mezclas evaluables; este script aplica la
misma regla al conteo por umbral:

  para cada registro k, q_k = parte de sus mezclas evaluables con puntaje >= umbral
  media condicionada = suma de q_k;  p = P(X >= reales), con X ~ Poisson-binomial(q_k)

Usa las mismas mezclas que run.py (null.replicate_scores, semilla 1549) y el umbral del 5.º puesto de
results/validacion.json. No cambia las salidas oficiales. Escribe results/umbral_condicionado.md.
Uso (desde analysis/): python3 explore/umbral_condicionado.py --data <corpus> [--reps 500]
Solo librería estándar.
"""
import argparse
import json
import os
import statistics
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
REPO = os.path.dirname(ROOT)
sys.path.insert(0, ROOT)

from quipu import load, null, signature  # noqa: E402


def p_poisson_binomial(qs, n_obs):
    """P(X >= n_obs) para X suma de Bernoulli independientes con probabilidades qs."""
    dist = [1.0]
    for q in qs:
        nxt = [0.0] * (len(dist) + 1)
        for i, pr in enumerate(dist):
            nxt[i] += pr * (1 - q)
            nxt[i + 1] += pr * q
        dist = nxt
    return sum(dist[n_obs:])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True)
    ap.add_argument("--reps", type=int, default=500)
    ap.add_argument("--out", default=os.path.join(REPO, "results", "umbral_condicionado.md"))
    a = ap.parse_args()
    with open(os.path.join(REPO, "results", "validacion.json"), encoding="utf-8") as f:
        th5 = json.load(f)["top5"]["umbral"]
    records, _ = load.load(os.path.join(a.data, "medium", "quipus.sqlite"))
    real = {k: signature.best_match(r["cords"])[0] for k, r in records.items()}
    evaluable = [k for k in records if real[k]]
    t = time.time()
    fn = lambda cords: (signature.best_match(cords)[0] or {}).get("score")
    reps = null.replicate_scores({k: records[k] for k in evaluable}, fn, a.reps)
    secs = time.time() - t
    no_eval = sum(s is None for k in evaluable for s in reps[k]) / (len(evaluable) * a.reps)

    filas = []
    for etiqueta, th in [("5.º puesto (%.3f)" % th5, th5), ("0,55", 0.55), ("0,60", 0.60), ("0,65", 0.65), ("0,70", 0.70)]:
        n_real = sum(real[k]["score"] >= th for k in evaluable)
        per_rep = [sum(1 for k in evaluable if reps[k][i] is not None and reps[k][i] >= th) for i in range(a.reps)]
        p_ant = (1 + sum(x >= n_real for x in per_rep)) / (1 + a.reps)
        qs = []
        for k in evaluable:
            ev = [s for s in reps[k] if s is not None]
            if ev:
                qs.append(sum(s >= th for s in ev) / len(ev))
        filas.append((etiqueta, n_real, statistics.mean(per_rep), p_ant, sum(qs), p_poisson_binomial(qs, n_real)))

    lin = [
        "# Coincidencias por umbral, condicionadas a las mezclas evaluables",
        "",
        "Generado por `analysis/explore/umbral_condicionado.py` (%d mezclas, semilla 1549, %d registros evaluables; %.0f s)." % (a.reps, len(evaluable), secs),
        "",
        "El conteo de `run.py` cuenta como «no alcanza» las mezclas que no se pueden puntuar (el %.0f %% de las mezclas de los" % (100 * no_eval),
        "registros evaluables), lo que baja la media de las mezclas e infla el exceso. Aquí se usa la misma regla que el p por",
        "registro: para cada registro, la parte de sus mezclas evaluables que alcanza el umbral; el p sale de la suma de esas",
        "probabilidades (Poisson-binomial). La columna «anterior» repite la convención de `run.py` y `results/top.md`.",
        "",
        "| Umbral | Reales | Media de mezclas (anterior) | p (anterior) | Media de mezclas (condicionada) | p (condicionado) |",
        "|---|---|---|---|---|---|",
    ]
    for e, n, m_a, p_a, m_c, p_c in filas:
        lin.append(f"| {e} | {n} | {m_a:.1f} | {p_a:.3f} | {m_c:.1f} | {p_c:.4f} |")
    lin += [
        "",
        "El control negativo (Huánuco 12.º de 21 frente a modelos falsos) usa la misma convención para Huánuco y para los",
        "falsos, así que su lectura no cambia. El umbral del 5.º puesto sale de los propios datos: su p no es una prueba",
        "independiente.",
        "",
    ]
    with open(a.out, "w", encoding="utf-8") as f:
        f.write("\n".join(lin))
    print("\n".join(lin))


if __name__ == "__main__":
    main()

"""Diagnóstico exploratorio: ¿aparece en el corpus el nivel de las 12 categorías del protocolo?

El protocolo de la reconstrucción de Huánuco (bootcamp del autor del modelo) ordena los 23 servicios del
testimonio en 2 bloques, 7 grupos (racimos separados por espacios) y 12 categorías. Las categorías viven
dentro de los grupos:

  G1 = 400 | 400            albañiles · agricultores
  G2 = 300 | 400            yanaconas · mitmas
  G3 = 360 | 440            extractores · tejedores
  G4 = 240 | 180 | 40 | 120 pastores · productores · cazadores · artesanos
  G6 = 500, G7 = 500        una categoría cada uno

La firma v2 compara en el nivel de bloques y grupos. Este script NO cambia la regla ni los candidatos:
toma la mejor ventana v2 de cada registro evaluable y mira, dentro de cada grupo emparejado,
  1. si el grupo tiene cuerdas suficientes para partirse en sus categorías;
  2. el mejor ajuste de las proporciones internas con cortes solo por orden de cuerdas (0 a 1);
  3. cuántos de esos cortes caen en un cambio de familia de color, frente a la tasa base de cambios de
     color entre cuerdas vecinas dentro de un grupo (si los cortes caen en el color tanto como cualquier
     par de vecinas, el color no marca las categorías).
En la ficha QU1001 los cortes caen en un cambio de color 5 de 6 veces: allí el color marca las categorías.

Es exploratorio y posterior a ver los resultados: no se usa para ordenar candidatos.
Escribe results/categorias_protocolo.md. Uso (desde analysis/): python3 explore/categorias_protocolo.py --data <corpus>
Solo librería estándar.
"""
import argparse
import itertools
import os
import statistics
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, ROOT)

from quipu import huanuco, load, signature  # noqa: E402

SUB = {1: [400, 400], 2: [300, 400], 3: [360, 440], 4: [240, 180, 40, 120]}
CANDIDATOS = ["KH0494", "KH0008", "KH0480", "KH0131", "KH0408"]


def mejor_corte(vals, partes):
    """Cortes contiguos (por orden) que mejor reproducen las proporciones internas: (ajuste, cortes)."""
    k, n, tot = len(partes), len(vals), sum(vals)
    if n < k or tot <= 0:
        return None, None
    obj = [p / sum(partes) for p in partes]
    best = (None, None)
    for cuts in itertools.combinations(range(1, n), k - 1):
        b = (0,) + cuts + (n,)
        props = [sum(vals[b[i]:b[i + 1]]) / tot for i in range(k)]
        fit = 1 - 0.5 * sum(abs(p - o) for p, o in zip(props, obj))
        if best[0] is None or fit > best[0]:
            best = (fit, cuts)
    return best


def analiza(cords):
    b, _, _ = signature.best_match(cords)
    if not b:
        return None
    g = b["groups"]
    fits, en_color, cortes, no_alcanza, vecinas, vecinas_color = {}, 0, 0, 0, 0, 0
    for r, partes in SUB.items():
        grp = g[b["assign"][r]]
        vals, fams = [c["value"] for c in grp["cords"]], grp["fams"]
        vecinas += max(0, len(fams) - 1)
        vecinas_color += sum(fams[i] != fams[i - 1] for i in range(1, len(fams)))
        fit, cuts = mejor_corte(vals, partes)
        if fit is None:
            no_alcanza += 1
            continue
        fits[r] = fit
        cortes += len(cuts)
        en_color += sum(fams[c] != fams[c - 1] for c in cuts)
    return {"score": b["score"], "ajuste": statistics.mean(fits.values()) if fits else None,
            "no_alcanza": no_alcanza, "en_color": en_color, "cortes": cortes,
            "vecinas": vecinas, "vecinas_color": vecinas_color}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True, help="carpeta del corpus Open Quipu (con medium/quipus.sqlite)")
    ap.add_argument("--out", default=os.path.join(os.path.dirname(ROOT), "results", "categorias_protocolo.md"))
    a = ap.parse_args()
    records, _ = load.load(os.path.join(a.data, "medium", "quipus.sqlite"))
    ref = analiza(huanuco.as_record()["cords"])
    res = {}
    for k, r in records.items():
        x = analiza(r["cords"])
        if x:
            res[r.get("kh") or k] = x
    todos = [x for x in res.values() if x["no_alcanza"] == 0]
    ajustes = sorted(x["ajuste"] for x in res.values() if x["ajuste"] is not None)
    ec, ct = sum(x["en_color"] for x in res.values()), sum(x["cortes"] for x in res.values())
    vc, vv = sum(x["vecinas_color"] for x in res.values()), sum(x["vecinas"] for x in res.values())
    pct = lambda a_, b_: f"{100 * a_ / b_:.0f} %" if b_ else "—"
    lineas = [
        "# Nivel de las 12 categorías del protocolo (diagnóstico exploratorio)",
        "",
        "Generado por `analysis/explore/categorias_protocolo.py`. No cambia la regla v2 ni los candidatos: mira, dentro de los grupos",
        "de la mejor ventana de cada registro evaluable, si se pueden leer las categorías del protocolo.",
        "",
        f"- Registros evaluables por la firma v2: **{len(res)}**. Con cuerdas suficientes para partir todos sus grupos en categorías: **{len(todos)}**.",
        f"- Ajuste interno con cortes libres por orden (0 a 1): QU1001 {ref['ajuste']:.2f}; corpus mediana **{statistics.median(ajustes):.2f}**, percentil 90 {ajustes[int(0.9 * len(ajustes))]:.2f}.",
        "  Con cortes libres casi cualquier grupo se ajusta: este ajuste no distingue por sí solo.",
        f"- Cortes que caen en un cambio de color: QU1001 **{ref['en_color']} de {ref['cortes']}**; corpus {ec} de {ct} ({pct(ec, ct)}),",
        f"  frente a una tasa base de {pct(vc, vv)} de vecinas con distinto color dentro de los mismos grupos.",
        "",
        "| Candidato | Puntaje v2 | Ajuste interno | Grupos sin cuerdas suficientes | Cortes en cambio de color |",
        "|---|---|---|---|---|",
    ]
    for kh in CANDIDATOS:
        x = res.get(kh)
        if x:
            aj = f"{x['ajuste']:.2f}" if x["ajuste"] is not None else "—"
            lineas.append(f"| {kh} | {x['score']:.3f} | {aj} | {x['no_alcanza']} | {x['en_color']} de {x['cortes']} |")
    lineas += [
        "",
        "**Lectura.** En la ficha, el color marca las categorías dentro de los grupos. En el corpus, los cortes que mejor",
        "reproducen las proporciones del protocolo caen en un cambio de color algo más que cualquier par de vecinas, pero muy",
        "lejos de la ficha, y en los candidatos casi nunca. El nivel de categorías, tal como lo marca la ficha, no aparece:",
        "confirmarlo o descartarlo exige un estudio preregistrado con datos no vistos (Método, «Siguiente paso: v4»).",
        "",
    ]
    with open(a.out, "w", encoding="utf-8") as f:
        f.write("\n".join(lineas))
    print("\n".join(lineas))


if __name__ == "__main__":
    main()

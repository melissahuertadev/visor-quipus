"""Fichas de demo para el jurado: una hoja por candidato y por el modelo QU1001.

Para cada registro (KH0494, KH0008, KH0480, KH0131 = candidatos condicionales; KH0408 y
KH0321 = superan sus mezclas pero no son específicos de Huánuco) escribe
results/fichas/<KH>.md con:
  - cabecera (KH, QU, alias, procedencia, museo, colgantes, registrador);
  - la mejor ventana de la solución v2 (quipu.signature.best_match), una fila por grupo del
    modelo: categoría, cuerdas (recorded_order), valores cuerda por cuerda («vacío», nunca 0),
    códigos de color, suma, proporción frente a la del modelo y si coincide (±5 puntos);
  - subsidiarias de las cuerdas de la ventana;
  - lo que falta: cuerdas vacías, cuerdas excluidas (no colgantes y grupo 0, con sus valores;
    se marca la cuerda superior que repite la suma de un grupo vecino) y grupos fuera de la ventana;
  - una «Lectura» de 3 líneas que no sobreafirma, con el punto débil de loop/FINDINGS.md.
Además results/fichas/QU1001.md (el modelo, misma forma) y results/fichas/comparacion_5_6.md
(5.º KH0408 frente a 6.º KH0321 del ranking por robustez, loop/robustez_iter3.md).
Exporta las coincidencias para el visor original y para la API de la plataforma.

Las cifras de los ataques (p, p_esp, z) se citan de loop/robustez_iter3.md y FINDINGS F14, F18,
F20 y F21; las ventanas, sumas y proporciones se calculan aquí con el corpus.

Uso (desde la raíz del repo): python3 analysis/explore/fichas.py --data <corpus open-quipu/quipus>
Solo librería estándar.
"""
import argparse
import json
import os
import re
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, ROOT)

from quipu import colors, huanuco, load, signature  # noqa: E402

OUT = os.path.join(os.path.dirname(ROOT), "results", "fichas")
CANDIDATES = ["KH0494", "KH0008", "KH0480", "KH0131", "KH0408", "KH0321"]
ROW_ORDER = [1, 2, 3, 4, "otros", 6, 7]
STATUS_ES = {"no_knots": "sin nudos", "omitted_knots": "nudos omitidos",
             "invalid_contribution": "aporte inválido"}
CLASS_ES = {"T": "cuerda superior (T)", "TPA": "cuerda superior (TPA)", "M": "marcador (M)",
            "K": "nudo (K)", "PA": "lazo (PA)", "X": "extensión (X)"}

# Estado y punto débil de cada candidato (loop/FINDINGS.md: F14, F17, F18, F20, F21, F25, F27, F28 y síntesis).
NOTES = {
    "KH0494": {
        "estado": "Candidato condicional (F14 6/6 ataques; F18 p 0,0015, q 0,034, p_esp 0,033).",
        "fuerte": "supera 2.000 mezclas (p 0,0015) y a casi todos los modelos falsos (p_esp 0,033); "
                  "sin color también supera sus mezclas (p 0,041, F25), así que la estructura aporta.",
        "debil": "su especificidad frente a las permutaciones de sumas depende del color fino: sin color "
                 "p_esp 0,139 (F25, F28) y con familias gruesas su p pasa de 0,0035 a 0,278 (F20); la "
                 "mezcla por grupos enteros queda al límite (p 0,045 en la matriz; 0,042–0,051 según "
                 "semilla, F21); no entra al top 5 con ninguna de las 16 combinaciones de pesos (top 10 "
                 "en 94 %). "
                 "Incahuasi registra bienes de almacén, no turnos de trabajo (F17).",
    },
    "KH0008": {
        "estado": "Candidato condicional (F14 5/6; F18 p 0,0022, q 0,034, p_esp 0,017).",
        "fuerte": "supera sus mezclas y es específico frente a las 179 permutaciones de sumas (p_esp 0,017).",
        "debil": "frente a sus mezclas lo distingue el color, no la estructura: con familias gruesas cae "
                 "(p 0,0016 → 0,453, F20) y sin color deja de superar sus mezclas (p 0,535, F25); su "
                 "especificidad no cambia sin color (p_esp 0,017, F28); leído al revés no valida "
                 "(p 0,994, F14); sin procedencia.",
    },
    "KH0480": {
        "estado": "Candidato condicional (F14 4/6; parte del objeto VA 42607 con KH0479, KH0481, KH0482).",
        "fuerte": "resiste el color grueso (p 0,024, F20) y la mezcla por grupos enteros (p 0,011, F21).",
        "debil": "especificidad en el límite (p_esp 0,050; sin color 0,133, F25, F28) y solo 577 de 2.000 "
                 "mezclas evaluables (F18); leído al revés no valida (p 0,529 en F14; 0,480 en la matriz, "
                 "con solo 99 de 500 mezclas evaluables).",
    },
    "KH0131": {
        "estado": "Candidato condicional (F14 4/6, marcado como diminuto).",
        "fuerte": "resiste el color grueso (p 0,0005, F20) y la mezcla por grupos enteros (p 0,013, F21).",
        "debil": "solo 11 colgantes, con 4 grupos de una cuerda en la ventana: con valores de 1 a 7 casi "
                 "cualquier proporción es alcanzable; especificidad en el límite (p_esp 0,050, F18).",
    },
    "KH0408": {
        "estado": "Supera sus mezclas, no es específico de Huánuco (F14 4/6; F18 p_esp 0,289).",
        "fuerte": "es el único que pasa Bonferroni (F18), 1.º por z frente a sus mezclas (5,00) y sube con "
                 "color grueso (p 0,0005, F20).",
        "debil": "los modelos falsos con las mismas sumas en otro orden lo explican igual (p_esp 0,289): la "
                 "estructura es regular, pero no propia de Huánuco; sus 9 hermanos de Callango no son "
                 "evaluables (F19).",
    },
    "KH0321": {
        "estado": "Supera sus mezclas, no es específico de Huánuco (F14 4/6; p_esp 0,689).",
        "fuerte": "valida también leído al revés (p 0,007) y con las tres semillas (p 0,005).",
        "debil": "no resiste la mezcla por grupos enteros (p 0,186), cae con color grueso (F20) y los "
                 "modelos falsos lo explican mejor que Huánuco (p_esp 0,689); usa la disposición "
                 "contigua [1 2 6][3 4 7], no la de la ficha; sin procedencia (no es de Santa, F9).",
    },
}


def fmt_num(x):
    return f"{x:,}".replace(",", ".") if isinstance(x, int) else str(x)


def fmt_val(c):
    if c["value"] is None:
        st = STATUS_ES.get(c.get("value_status"), c.get("value_status") or "")
        return f"vacío ({st})" if st else "vacío"
    v = c["value"]
    return fmt_num(int(v)) if float(v).is_integer() else str(v)


def fmt_col(c):
    return c["color"] if c["color"] else "sin dato"


def dec(x, n=3):
    return f"{x:.{n}f}".replace(".", ",")


def pct(x):
    return f"{100 * x:.1f}".replace(".", ",")


def registrars(alias):
    out = []
    for a in (alias or "").split(";"):
        m = re.match(r"[A-Za-z]+", a.strip())
        if m:
            name = {"UR": "UR (Urton)", "AS": "AS (Ascher)"}.get(m.group(0), m.group(0))
            if name not in out:
                out.append(name)
    return ", ".join(out) or "sin dato"


def group_row(g, model_group, best, total):
    vals = " · ".join(fmt_val(c) for c in g["cords"])
    cols = " · ".join(fmt_col(c) for c in g["cords"])
    cords = ", ".join(str(c["order"]) for c in g["cords"])
    if g["sum"] is None:
        suma, prop, coin = f"incompleta ({g['missing']} vacío/s)", "—", "no evaluable"
    else:
        suma = fmt_num(int(g["sum"])) if float(g["sum"]).is_integer() else str(g["sum"])
        if model_group in signature.ROLES:
            p = g["sum"] / total
            pm = signature.M_SUM[model_group] / signature.M_TOTAL
            prop = f"{pct(p)} % / {pct(pm)} %"
            coin = "sí" if abs(p - pm) <= 0.05 else f"no ({'+' if p > pm else '−'}{pct(abs(p - pm))} pts)"
        else:
            prop, coin = "fuera de las sumas", "—"
    return cords, vals, cols, suma, prop, coin


def window_table(best, title_model=False):
    groups = best["groups"]
    total = sum(best["sums"].values())
    corpus_column = "" if title_model else " `okr_group_id` en Medium |"
    corpus_divider = "" if title_model else "---|"
    lines = [f"| Grupo del modelo |{corpus_column} Categoría de servicio | Cuerdas (recorded_order) | Valores | Colores | Suma | Proporción / modelo | Coincide (±5 pts) |",
             f"|---|{corpus_divider}---|---|---|---|---|---|---|"]
    order = ROW_ORDER if best["layout"] == "modelo" else [1, 2, 6, 3, 4, 7, "otros"]
    for r in order:
        if r == "otros":
            if best["others"]:
                for gi in best["others"]:
                    g = groups[gi]
                    cords, vals, cols, suma, prop, coin = group_row(g, 5, best, total)
                    corpus_id = "" if title_model else f" {g['gid'] if g['gid'] is not None else 'sin dato'} |"
                    lines.append(f"| (otros) |{corpus_id} {huanuco.GROUPS[5][1]} | {cords} | {vals} | {cols} | {suma} | fuera de las sumas | — |")
            else:
                why = "disposición contigua [1 2 6][3 4 7]: no hay hueco" if best["layout"] == "contigua" \
                    else "ningún grupo entre el 4 y el 6 en esta ventana"
                corpus_id = "" if title_model else " — |"
                lines.append(f"| (otros) |{corpus_id} {huanuco.GROUPS[5][1]} | — | — | — | — | {why} | — |")
            continue
        g = groups[best["assign"][r]]
        cords, vals, cols, suma, prop, coin = group_row(g, r, best, total)
        bloque = huanuco.GROUPS[r][0]
        corpus_id = "" if title_model else f" {g['gid'] if g['gid'] is not None else 'sin dato'} |"
        lines.append(f"| {r} ({bloque}) |{corpus_id} {huanuco.GROUPS[r][1]} | {cords} | {vals} | {cols} | {suma} | {prop} | {coin} |")
    return "\n".join(lines)


def window_cords(best):
    groups = best["groups"]
    idx = list(best["assign"].values()) + list(best["others"])
    out = []
    for gi in sorted(idx):
        out.extend(groups[gi]["cords"])
    return out


def subs_section(best):
    rows = []

    def walk(parent_label, subs, depth):
        for s in subs:
            rows.append(f"| {parent_label} | {depth} | {fmt_val(s)} | {fmt_col(s)} |")
            walk(parent_label, s["subs"], depth + 1)

    for c in window_cords(best):
        walk(str(c["order"]), c["subs"], 2)
    if not rows:
        return "Ninguna cuerda de la ventana tiene subsidiarias."
    return "\n".join(["| Cuerda padre | Nivel | Valor | Color |", "|---|---|---|---|"] + rows)


def excluded_section(full_cords, pendant_groups, best=None):
    """Cuerdas excluidas del nivel 1 (no colgantes o grupo 0) y si repiten la suma de un grupo vecino."""
    excl = [c for c in full_cords
            if (c["classification"] or "") in load.NON_PENDANT or c["group"] == 0]
    if not excl:
        return "Ninguna: todas las cuerdas de nivel 1 del registro son colgantes con grupo > 0.", 0, 0
    # vecinos: grupo de colgantes anterior y siguiente por recorded_order
    ranges = [(g["cords"][0]["order"], g["cords"][-1]["order"], g) for g in pendant_groups]
    lines = ["| Cuerda | Tipo | Valor | Color | Suma del grupo anterior | Suma del grupo siguiente | ¿Repite una suma vecina? |",
             "|---|---|---|---|---|---|---|"]
    n_rep = 0
    for c in excl:
        o = c["order"]
        prev = [g for a, b, g in ranges if b < o]
        nxt = [g for a, b, g in ranges if a > o]
        gp = prev[-1] if prev else None
        gn = nxt[0] if nxt else None
        sp = "—" if gp is None else ("incompleta" if gp["sum"] is None else fmt_num(int(gp["sum"])))
        sn = "—" if gn is None else ("incompleta" if gn["sum"] is None else fmt_num(int(gn["sum"])))
        rep = []
        role = {}
        if best is not None:
            for r, gi in best["assign"].items():
                role[id(pendant_groups[gi])] = r

        def tag(g):
            r = role.get(id(g))
            return f" (grupo {r} del modelo en la ventana)" if r else ""
        if c["value"] is not None:
            if gp is not None and gp["sum"] == c["value"]:
                rep.append("sí, la del anterior" + tag(gp))
            if gn is not None and gn["sum"] == c["value"]:
                rep.append("sí, la del siguiente" + tag(gn))
        if rep:
            n_rep += 1
        tipo = CLASS_ES.get(c["classification"], c["classification"] or "colgante") if c["group"] != 0 \
            else "grupo 0"
        lines.append(f"| {o} | {tipo} | {fmt_val(c)} | {fmt_col(c)} | {sp} | {sn} | {'; '.join(rep) or 'no'} |")
    return "\n".join(lines), len(excl), n_rep


def outside_groups(best):
    groups = best["groups"]
    inside = set(best["assign"].values()) | set(best["others"])
    rows = []
    for i, g in enumerate(groups):
        if i in inside:
            continue
        s = f"incompleta ({g['missing']} vacío/s)" if g["sum"] is None else fmt_num(int(g["sum"]))
        rows.append(f"| {g['cords'][0]['order']}–{g['cords'][-1]['order']} | {g['n']} | {s} |")
    if not rows:
        return "Ninguno: la ventana cubre todos los grupos del registro."
    return f"{len(rows)} de {len(groups)} grupos quedan fuera.\n\n" + \
        "\n".join(["| Cuerdas | Colgantes | Suma |", "|---|---|---|"] + rows)


def odd_colors(best):
    """Códigos de color de la ventana (colgantes y subsidiarias) que no están en la tabla Ascher."""
    tab = colors.table()
    found = []

    def check(label, c):
        raw = c["color"] or ""
        toks = [t for t in re.split(r"[:\-/*%\s|()]+", raw) if t]

        def splits(t):  # códigos pegados (p. ej. «MBW» = MB + W) son la convención de Ascher
            if not t:
                return True
            return any(t[:n] in tab and splits(t[n:]) for n in (2, 1))
        bad = [t for t in toks if not splits(t)]
        if bad or raw.strip() != raw or raw.endswith(":") or " :" in raw:
            found.append(f"cuerda {label}: «{raw}»")

    def walk(label, subs):
        for x in subs:
            check(f"{label} (subsidiaria)", x)
            walk(label, x["subs"])
    for c in window_cords(best):
        if c["color"]:
            check(str(c["order"]), c)
        walk(str(c["order"]), c["subs"])
    return found


def n_matches(best):
    return sum(c["coincide"] for c in signature.categories(best))


def lectura(kh, best):
    nt = NOTES[kh]
    m = n_matches(best)
    disp = "la de la ficha [1 2][3 4](otros)[6][7]" if best["layout"] == "modelo" \
        else "dos bloques contiguos [1 2 6][3 4 7], no la de la ficha"
    if m >= 4:
        first = (f"Estructura compatible: en {m} de 6 grupos la proporción de la suma queda a ±5 puntos de la "
                 f"de QU1001")
    else:
        parts = {"color": best["color"], "patrones": best["patrones"], "cierres": best["cierres"],
                 "tamaños de grupo": best["tamanos"]}
        hi = [f"{k} {dec(v)}" for k, v in sorted(parts.items(), key=lambda kv: -kv[1]) if v >= 0.7]
        src = ", ".join(hi) if hi else "ningún componente por encima de 0,7"
        first = (f"Estructura compatible solo en parte: en {m} de 6 grupos la proporción queda a ±5 puntos "
                 f"(componente de proporciones {dec(best['proporcion'])}); el puntaje sale sobre todo de "
                 f"{src}")
    return (f"1. {first}; disposición: {disp}. Es un parecido de forma, no una lectura: no dice que el "
            f"registro cuente lo mismo ni en las mismas unidades.\n"
            f"2. A favor: {nt['fuerte']}\n"
            f"3. Punto débil: {nt['debil']}")


def header(rec, n_pend, kh=None):
    return (f"| Campo | Valor |\n|---|---|\n"
            f"| KH | {kh or rec.get('kh') or '— (modelo)'} |\n"
            f"| QU | {rec['quipu_id']} |\n"
            f"| Alias | {rec['alias'] or 'sin dato'} |\n"
            f"| Procedencia | {rec['provenance'] or 'sin dato'} |\n"
            f"| Museo | {rec['museum'] or 'sin dato'} |\n"
            f"| Colgantes de nivel 1 (v2) | {n_pend} |\n"
            f"| Registrador (prefijo del alias) | {registrars(rec['alias']) if rec.get('kh') else 'Alejo Rojas (reconstrucción)'} |")


def sheet(kh, rec, full_rec):
    best, ok, inc = signature.best_match(rec["cords"])
    empties = [c for c in rec["cords"] if c["value"] is None]
    excl_md, n_excl, n_rep = excluded_section(full_rec["cords"], best["groups"], best)
    lo, hi = best["span"]
    span = f"cuerdas {rec['cords'][lo]['order']}–{rec['cords'][hi]['order']}"
    md = [f"# {kh} · {rec['alias']}", "",
          f"_{NOTES[kh]['estado']}_", "",
          header(rec, len(rec["cords"]), kh), "",
          "## Mejor ventana (solución v2)", "",
          f"Puntaje {dec(best['score'])} (estructura {dec(best['estructura'])}, patrones {dec(best['patrones'])}, "
          f"color {dec(best['color'])}) · disposición {best['layout']} · {span} · {ok} ventanas completas evaluadas, "
          f"{inc} con vacíos (no se puntúan). Bloque estatal (1+2+6) = {fmt_num(int(best['estatal']))}, "
          f"local (3+4+7) = {fmt_num(int(best['local']))} (modelo 2.000 y 1.880). "
          f"Coinciden {n_matches(best)} de 6 categorías.", "",
          "**Criterio de agrupación.** En Huánuco (QU1001), los grupos se toman de los rangos de cuerdas "
          "de la tabla `model_group_spacing` de la ficha de referencia. En esta ficha arqueológica, "
          "las cuerdas consecutivas con el mismo `okr_group_id` de Medium forman un grupo. La firma v2 "
          "compara los grupos asignados en cada ventana y conserva la ventana con mayor puntaje.", "",
          window_table(best), "",
          "Las proporciones son la suma del grupo sobre la suma de los seis grupos de la ventana; "
          "en el modelo, sobre 3.880. Los colores son códigos Ascher tal como los registró el autor.", "",
          "## Subsidiarias de las cuerdas de la ventana", "",
          subs_section(best), "",
          "## Lo que falta", "",
          "### Cuerdas vacías en el registro", ""]
    if empties:
        md.append(f"{len(empties)} colgantes sin valor (vacío, no cero): " +
                  ", ".join(f"{c['order']} ({STATUS_ES.get(c['value_status'], c['value_status'])})" for c in empties)
                  + ".")
        inw = [c for c in empties if c in window_cords(best)]
        md.append("")
        md.append(f"Dentro de la ventana: {len(inw)}." if inw else "Ninguna cae dentro de la ventana.")
    else:
        md.append("Ninguna: todos los colgantes de nivel 1 tienen valor.")
    md += ["", f"### Cuerdas excluidas del nivel 1 ({n_excl})", "",
           "Se excluyen las que no son colgantes (T, TPA, M, K, PA, X, A–F; la guía de Open Quipu dibuja las T "
           "hacia arriba) y las de grupo 0.", "", excl_md, ""]
    if n_excl:
        md.append(f"{n_rep} de {n_excl} repiten la suma de un grupo vecino (relación de suma: si se contaran "
                  f"como colgantes, duplicarían un total).")
        md.append("")
    odd = odd_colors(best)
    md += ["### Códigos de color dudosos en la ventana", "",
           ("Ninguno: todos los códigos de la ventana están en la tabla Ascher del corpus." if not odd else
            f"{len(odd)} códigos que no están en la tabla Ascher o vienen mal formados (se leen con la primera "
            "componente válida; no cambian las sumas): " + "; ".join(odd) + "."), ""]
    md += ["### Grupos fuera de la ventana", "", outside_groups(best), "",
           "## Lectura", "", lectura(kh, best), ""]
    return "\n".join(md), best, {"empties": len(empties), "excl": n_excl, "rep": n_rep, "evaluadas": ok}


def model_sheet():
    rec = huanuco.as_record()
    for c in rec["cords"]:
        c["value_status"] = "available"
        c["classification"] = None
    groups = signature.groups_of(rec["cords"])
    gi = {g["gid"]: i for i, g in enumerate(groups)}
    assign = {r: gi[r] for r in signature.ROLES}
    best = signature.score_window(rec["cords"], groups, "modelo", assign, [gi[5]])
    best["groups"] = groups
    md = ["# QU1001 · Huánuco (reconstrucción moderna del testimonio de 1549)", "",
          "_El modelo: ficha de referencia de Alejo Rojas (hackatonquipu.com/bases#modelo)._", "",
          header(rec, len(rec["cords"]), "— (modelo)"), "",
          "## Ventana del modelo (sus 7 grupos)", "",
          "**Criterio de agrupación.** Los grupos de QU1001 siguen los rangos de cuerdas de la "
          "tabla `model_group_spacing` de la [ficha de referencia](https://hackatonquipu.com/bases#modelo). "
          "Por ejemplo, el grupo 1 abarca las cuerdas 1 y 2. El campo `okr_group_id` se usa "
          "para identificar los grupos del corpus Medium.", "",
          f"Puntaje del modelo contra sí mismo {dec(best['score'])} (estructura {dec(best['estructura'])}, "
          f"patrones {dec(best['patrones'])}, color {dec(best['color'])}). Estatal (400 + 400) + (150 + 150 + 200 + 200) "
          f"+ 500 = {fmt_num(best['estatal'])}; local (120 + 60 + 120 + 60 + 400 + 40) + (240 + 40 + 40 + 40 + 60 + 40 + 40 "
          f"+ 40 + 40) + 500 = {fmt_num(best['local'])}.", "",
          window_table(best, title_model=True), "",
          "## Subsidiarias", "", subs_section(best), "",
          "## Lo que falta", "",
          "- Ninguna cuerda vacía y ninguna excluida: es una reconstrucción, no un objeto.",
          "- Elecciones del autor, no lecturas directas (F13): plata «60 y 60» → 60; oro «3 de cada 100» → 120; "
          "sal «60, 40 o 50» → 40. Las subsidiarias (10, 20) y el grupo 5 no están en las 23 cuerdas del "
          "testimonio; el total de 4.000 tampoco.",
          "- Los colores son códigos Ascher elegidos en la reconstrucción moderna; el testimonio de 1549 no "
          "registra colores (F27; las bases solo declaran ilustrativo el espaciado). Por eso un candidato "
          "cuya especificidad depende del color fino es más débil que uno que depende de la estructura.", "",
          "## Lectura", "",
          "1. Lo que se busca es una forma: seis sumas en proporción 800 : 700 : 800 : 580 : 500 : 500, dos "
          "cierres de una cuerda iguales, pares de valores iguales y subsidiarias pequeñas.\n"
          "2. Esa forma se compara por proporciones, no por valores: un quipu que cuente en otras unidades "
          "puede tener la misma estructura.\n"
          "3. Límite: es una reconstrucción moderna; las cifras elegidas por el autor y los colores "
          "de la reconstrucción son parte del modelo, no del testimonio.", ""]
    return "\n".join(md)


def comparison(bests, recs):
    a, b = "KH0408", "KH0321"
    ba, bb = bests[a], bests[b]
    ca, cb = signature.categories(ba), signature.categories(bb)
    rows = []
    for x, y in zip(ca, cb):
        def cell(c):
            s = "—" if c["suma"] is None else fmt_num(int(c["suma"]))
            return f"{s} ({pct(c['proporcion'])} %) {'✓' if c['coincide'] else '✗'}"
        rows.append(f"| {x['grupo_modelo']} | {pct(x['proporcion_modelo'])} % | {cell(x)} | {cell(y)} |")
    md = [f"# 5.º frente a 6.º del ranking por robustez: {a} y {b}", "",
          "Fuente del orden: `loop/robustez_iter3.md` (Escéptico iter 3, F14). Regla de orden declarada: "
          "ataques que pasa, después p_esp (especificidad frente a las 179 permutaciones de las sumas), "
          "después puntaje.", "",
          "## Quiénes son", "",
          f"| | {a} (5.º) | {b} (6.º) |", "|---|---|---|",
          f"| Alias, procedencia | {recs[a]['alias']}, {recs[a]['provenance']} | {recs[b]['alias']}, {recs[b]['provenance'] or 'sin dato (no es de Santa, F9)'} |",
          f"| Colgantes (v2) | {len(recs[a]['cords'])} | {len(recs[b]['cords'])} |",
          f"| Disposición de la mejor ventana | {ba['layout']} | {bb['layout']} |",
          f"| Puntaje | {dec(ba['score'])} | {dec(bb['score'])} |",
          f"| Categorías que coinciden (±5 pts) | {n_matches(ba)} de 6 | {n_matches(bb)} de 6 |", "",
          "## Los seis ataques (F14)", "",
          f"| Ataque | {a} | {b} | Quién gana |", "|---|---|---|---|",
          "| (a) orden invertido, p < 0,05 | 0,076 ✗ | 0,007 ✓ | KH0321 |",
          "| (b) top 10 en ≥ 75 % de 16 pesos | 100 % ✓ | 94 % ✓ | empate (ambos pasan) |",
          "| (c) mezcla por grupos enteros, p < 0,05 | 0,016 ✓ | 0,186 ✗ | KH0408 |",
          "| (d) z frente a sus mezclas (puesto) | 5,00 (1.º) ✓ | 2,61 (6.º) ✓ | empate (ambos pasan; KH0408 más alto) |",
          "| (e) tres semillas, p < 0,05 | 0,002 / 0,002 / 0,002 ✓ | 0,005 / 0,005 / 0,005 ✓ | empate |",
          "| (f) p_esp < 0,05 | 0,289 ✗ | 0,689 ✗ | ninguno pasa |",
          "| **Ataques que pasa** | **4/6 (b c d e)** | **4/6 (a b d e)** | **empate** |", "",
          "## Qué evidencia decidió el orden", "",
          "1. **Empate en ataques (4 de 6 cada uno), pero no en los mismos.** KH0408 resiste la mezcla por grupos "
          "enteros (cada grupo se mueve completo, con su orden interno: p 0,016) y KH0321 no (0,186): en KH0321 "
          "el mismo contenido de grupos, puesto en otro orden, puntúa casi igual, así que el orden de sus grupos "
          "no aporta a la señal; en KH0408 sí. KH0321 a cambio resiste leer el "
          "quipu al revés (0,007) y KH0408 no (0,076).",
          "2. **El desempate fue la especificidad.** p_esp 0,289 frente a 0,689: ninguno es propio de Huánuco, "
          "pero en KH0321 cerca del 69 % de los modelos falsos (mismas sumas en otro orden) puntúan igual o más "
          "que Huánuco; en KH0408, cerca del 29 %.",
          f"3. **El puntaje iba al revés.** KH0321 puntúa más ({dec(bb['score'])} frente a {dec(ba['score'])}); por "
          f"puntaje solo, el orden se invertiría. La diferencia es mínima ({dec(bb['score'] - ba['score'])}).",
          "4. **La evidencia posterior refuerza el orden.** F18 (2.000 mezclas): KH0408 es el único de los 13 que "
          "pasa Bonferroni. F20 (familias de color gruesas: claro / oscuro / color): KH0408 sube a p 0,0005 y "
          "KH0321 cae, es decir, KH0408 no depende del color fino y KH0321 sí.",
          f"5. **En las cuerdas.** KH0408 tiene seis grupos de 5 colgantes y coinciden {n_matches(ba)} de 6 "
          f"proporciones; KH0321 coincide en {n_matches(bb)} de 6, con grupos de 9 a 27 colgantes y en la "
          "disposición contigua [1 2 6][3 4 7], que no es la de la ficha.", "",
          "| Grupo | Modelo | KH0408: suma (proporción) | KH0321: suma (proporción) |", "|---|---|---|---|"] + rows + [
          "",
          "## Lo que no cambia", "",
          "Ninguno de los dos es candidato a «registrar lo mismo» que Huánuco: ambos superan a sus propias mezclas, "
          "pero los modelos falsos los explican igual o mejor. Por eso quedan fuera de los cuatro candidatos "
          "condicionales y se muestran como ejemplo de estructura regular de quipu, no específica.", "",
          "Fichas: [KH0408](KH0408.md) · [KH0321](KH0321.md) · [modelo](QU1001.md).", ""]
    return "\n".join(md)


def window_trace(cords, groups):
    rows = []
    for layout, assign, others in signature.windows(groups):
        result = signature.score_window(cords, groups, layout, assign, others)
        if result is None:
            continue
        start, end = result["span"]
        rows.append({
            "inicio": cords[start]["order"],
            "fin": cords[end]["order"],
            "disposicion": layout,
            "intermedios": [
                {"inicio": groups[index]["cords"][0]["order"],
                 "fin": groups[index]["cords"][-1]["order"]}
                for index in others
            ],
            "puntaje": result["score"],
        })
    return sorted(rows, key=lambda row: (row["inicio"], row["fin"], row["disposicion"] != "modelo"))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True)
    args = ap.parse_args()
    t0 = time.time()
    db = os.path.join(args.data, "medium/quipus.sqlite")
    recs, _ = load.load(db)
    full, _ = load.load(db, exclude_non_pendants=False, drop_group_zero=False)
    by_kh = {r["kh"]: r for r in recs.values()}
    full_kh = {r["kh"]: r for r in full.values()}
    os.makedirs(OUT, exist_ok=True)
    bests = {}
    coincidencias = []
    for kh in CANDIDATES:
        record = by_kh[kh]
        md, best, info = sheet(kh, record, full_kh[kh])
        bests[kh] = best
        start, end = best["span"]
        coincidencias.append({
            "kh": kh,
            "quipu_id": record["quipu_id"],
            "provenance": record["provenance"],
            "puntaje": round(best["score"], 3),
            "tramo": {
                "inicio": record["cords"][start]["order"],
                "fin": record["cords"][end]["order"],
                "evaluados": info["evaluadas"],
            },
            "pesos": {
                "estructura": signature.W_STRUCT,
                "patrones": signature.W_PATTERN,
                "color": signature.W_COLOR,
            },
            "aportes": {
                "estructura": best["estructura"] * signature.W_STRUCT,
                "patrones": best["patrones"] * signature.W_PATTERN,
                "color": best["color"] * signature.W_COLOR,
            },
            "estructura": {
                key: {"peso": weight, "similitud": best[key]}
                for key, weight in (
                    ("proporcion", signature.W_PROPORTION),
                    ("tamanos", signature.W_SIZE),
                    ("cierres", signature.W_CLOSERS),
                    ("exactos", signature.W_EXACT),
                )
            },
            "grupos": [
                {key: row[key] for key in (
                    "grupo_modelo", "cuerdas", "suma", "proporcion",
                    "proporcion_modelo", "coincide",
                )}
                for row in signature.categories(best)
            ],
        })
        with open(os.path.join(OUT, f"{kh}.md"), "w", encoding="utf-8") as f:
            f.write(md)
        print(f"{kh}: puntaje {best['score']:.3f} {best['layout']}, coinciden {n_matches(best)}/6, "
              f"vacías {info['empties']}, excluidas {info['excl']} (repiten suma vecina {info['rep']})")
    with open(os.path.join(OUT, "QU1001.md"), "w", encoding="utf-8") as f:
        f.write(model_sheet())
    with open(os.path.join(OUT, "comparacion_5_6.md"), "w", encoding="utf-8") as f:
        f.write(comparison(bests, by_kh))
    example = next(row for row in coincidencias if row["kh"] == "KH0408")
    example["tramo"]["pruebas"] = window_trace(by_kh["KH0408"]["cords"], bests["KH0408"]["groups"])
    repo = os.path.dirname(ROOT)
    for directory in (("src",), ("plataforma", "datos")):
        path = os.path.join(repo, *directory, "coincidencias.json")
        with open(path, "w", encoding="utf-8") as f:
            json.dump(coincidencias, f, ensure_ascii=False, indent=2)
            f.write("\n")
    print(f"escrito en {os.path.relpath(OUT, ROOT)} en {time.time() - t0:.1f} s")


if __name__ == "__main__":
    main()

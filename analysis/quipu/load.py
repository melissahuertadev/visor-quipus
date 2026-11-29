"""Carga la edición Medium de Open Quipu como registros (una ficha KH por registro).

Un registro conserva el orden de las cuerdas de nivel 1 (recorded_order, cord_id),
sus grupos (okr_group_id), espaciado, valor (None si no está disponible: un vacío
no es cero), color y subsidiarias en árbol.
"""
import json
import sqlite3

# Cuerdas de nivel 1 que no son colgantes (okr_grouping_class_dc): cuerdas superiores,
# marcadores, nudos, lazos, extensiones y lados de barra. La guía de Open Quipu indica
# que las T salen hacia arriba; en los candidatos repetían la suma del grupo vecino (F2).
NON_PENDANT = {"T", "TPA", "M", "K", "PA", "X", "A", "B", "C", "D", "E", "F"}


def load(db_path, exclude_non_pendants=True, drop_group_zero=True, sin_nudos_cero=False):
    """sin_nudos_cero: variante de sensibilidad declarada. Por defecto (False) una cuerda sin nudos
    (value_status «no_knots») es un vacío, como piden las bases; con True vale 0, como respondió la
    organización. omitted_knots e invalid_contribution siguen siendo vacíos en los dos casos."""
    con = sqlite3.connect(db_path)
    con.row_factory = sqlite3.Row
    quipus = {r["quipu_id"]: dict(r) for r in con.execute("select * from quipu")}
    rows = con.execute(
        "select * from cord order by quipu_id, record_index, okr_level, recorded_order, cord_id"
    ).fetchall()

    nodes = {}
    for r in rows:
        v = r["total_value"] if r["value_status"] == "available" else None
        if sin_nudos_cero and r["value_status"] == "no_knots":
            v = 0
        nodes[r["cord_id"]] = {
            "cord_id": r["cord_id"], "quipu_id": r["quipu_id"], "record_index": r["record_index"],
            "level": r["okr_level"], "parent": r["parent_cord_id"], "order": r["recorded_order"],
            "value": v, "value_status": r["value_status"], "color": r["color_pattern"],
            "group": r["okr_group_id"], "spacing": r["group_spacing_cm"],
            "classification": r["okr_classification"], "subs": [],
        }
    for n in nodes.values():
        if n["level"] != 1 and n["parent"] in nodes:
            nodes[n["parent"]]["subs"].append(n)

    records = {}
    for n in nodes.values():
        if n["level"] != 1:
            continue
        if exclude_non_pendants and (n["classification"] or "") in NON_PENDANT:
            continue
        if drop_group_zero and n["group"] == 0:
            continue  # la guía agrupa solo con okr_group_id > 0 (H29)
        key = f'{n["quipu_id"]}#{n["record_index"]}'
        if key not in records:
            q = quipus[n["quipu_id"]]
            okr = json.loads(q["okr_ids"] or "[]")
            idx = n["record_index"] - 1
            records[key] = {
                "key": key, "quipu_id": n["quipu_id"], "record_index": n["record_index"],
                "kh": okr[idx] if 0 <= idx < len(okr) else None,
                "alias": q["alias"], "museum": q["museum"], "provenance": q["provenance"],
                "image_url": q["image_url"], "cords": [],
            }
        records[key]["cords"].append(n)
    for rec in records.values():
        rec["cords"].sort(key=lambda c: (c["order"] if c["order"] is not None else 1e9, c["cord_id"]))
        for c in rec["cords"]:
            c["subs"].sort(key=lambda s: (s["order"] if s["order"] is not None else 1e9, s["cord_id"]))
    return records, len(quipus)

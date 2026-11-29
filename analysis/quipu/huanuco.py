"""Ficha de referencia QU1001: reconstrucción moderna del quipu de Huánuco (1549).

Valores y códigos de color Ascher copiados de la tabla `cord` publicada en
hackatonquipu.com/bases#modelo. Los grupos siguen `model_group_spacing`.
Las categorías de servicio siguen la presentación de Alejo Rojas: los rótulos (yanaconas y mitmas,
estatal/local, una cuerda por entrada del testimonio) son su lectura, no del documento, que nombra
«indios e indias» y servicios al Inca. El total de 4.000 (cuatro waranqas = hogares) no está en el
testimonio, pero fija el oro: 120 es el 3 % de 4.000.
Fuente documental: visita de 1549 de Juan de Mori y Hernando Alonso Malpartida (Helmer,
Travaux de l'IFEA 5, 1955-56; reimpresa en Ortiz de Zúñiga, Visita 1562, t. I, ed. Murra 1967).
Elecciones del modelo: plata «60 y 60» -> 60; oro «3 de cada 100» -> 120; sal «60, 40 o 50» -> 40.
"""

# (orden, valor, color, grupo del modelo)
PENDANTS = [
    (1, 400, "W", 1), (2, 400, "W:KB", 1),
    (3, 150, "KB", 2), (4, 150, "KB", 2), (5, 200, "W", 2), (6, 200, "W", 2),
    (7, 120, "AB", 3), (8, 60, "AB", 3), (9, 120, "AB", 3), (10, 60, "AB", 3),
    (11, 400, "W", 3), (12, 40, "W", 3),
    (13, 240, "AB", 4), (14, 40, "W", 4), (15, 40, "W", 4), (16, 40, "W", 4),
    (17, 60, "W", 4), (18, 40, "AB", 4), (19, 40, "W", 4), (20, 40, "W", 4),
    (21, 40, "W", 4),
    (22, 68, "BL", 5), (23, 40, "GG", 5), (24, 40, "GG", 5),
    (25, 500, "W", 6),
    (26, 500, "W:KB", 7),
]

# subsidiarias: (cuerda padre, valor, color)
SUBSIDIARIES = [(3, 10, "BL"), (4, 20, "BL")]

# Grupo del modelo -> (bloque, categoría de servicio). Rótulos del autor del modelo.
GROUPS = {
    1: ("estatal", "Albañiles y agricultores del Cuzco (400 + 400)"),
    2: ("estatal", "Yanaconas y mitmas, rótulo del modelo (150 + 150 + 200 + 200)"),
    3: ("local", "Extractores y tejedores (oro, plata, plumas, miel, cumbi, tintes)"),
    4: ("local", "Pastores, productores, cazadores y artesanos"),
    5: ("otros", "Otros servicios (tambo 68; cargadores 80 en dos cuerdas de 40; vírgenes sin cuerda): fuera de las sumas"),
    6: ("estatal", "Guerra y andas o hamacas (500)"),
    7: ("local", "Agricultura en sus tierras (500)"),
}

SPACING_CM = {1: 2.0, 2: 4.0, 3: 2.0, 4: 3.0, 5: 6.0, 6: 2.0, 7: None}

# Grupos que entran en las sumas del modelo, en el orden de la ficha.
SUM_GROUPS = [1, 2, 3, 4, 6, 7]


def group_sums():
    s = {}
    for _, v, _, g in PENDANTS:
        s[g] = s.get(g, 0) + v
    return s


def group_sizes():
    s = {}
    for _, _, _, g in PENDANTS:
        s[g] = s.get(g, 0) + 1
    return s


def as_record():
    """El modelo con la misma forma que un registro del corpus (ver load.py)."""
    subs = {}
    for parent, v, c in SUBSIDIARIES:
        subs.setdefault(parent, []).append({"value": v, "color": c, "subs": []})
    cords = []
    for o, v, c, g in PENDANTS:
        cords.append({"order": o, "value": v, "color": c, "group": g,
                      "spacing": SPACING_CM[g], "subs": subs.get(o, []),
                      "cord_id": f"huanuco:cord:{o}"})
    return {"key": "QU1001", "quipu_id": "QU1001", "kh": None,
            "alias": "Huánuco (reconstrucción moderna)", "provenance": "Huánuco, 1549 (visita)",
            "museum": None, "cords": cords}


if __name__ == "__main__":
    s = group_sums()
    est = s[1] + s[2] + s[6]
    loc = s[3] + s[4] + s[7]
    print("sumas por grupo:", s)
    print(f"estatal ({s[1]} + {s[2]}) + {s[6]} = {est}")
    print(f"local   ({s[3]} + {s[4]}) + {s[7]} = {loc}")

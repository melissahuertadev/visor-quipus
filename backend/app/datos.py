"""Corpus en memoria: lee el JSON que genera analysis/run.py y lo sirve por partes.

El análisis no cambia: sigue escribiendo plataforma/datos/quipus_visor.json. Esta capa solo lo indexa
(por clave de registro, KH y QU) y arma resúmenes livianos para listas, la sala y el grafo.
"""
from __future__ import annotations

import json
import os
from collections import Counter
from dataclasses import dataclass, field
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
DIR_DATOS = Path(os.environ.get("QUIPU_DIR_DATOS") or RAIZ / "plataforma" / "datos")
DATOS_POR_DEFECTO = DIR_DATOS / "quipus_visor.json"
ARCHIVOS_PUBLICOS = {
    "validacion_v2.json", "validacion_v3.json", "validacion_v31.json", "validacion_loren.json",
    "matriz_robustez.json", "correlaciones_metodos.json", "consenso.json",
    "ranking_v2.csv", "ranking_v3.csv", "ranking_v31.csv", "ranking_loren.csv",
    # Coincidencias por grupo, referencia de Huánuco y auditorías.
    "coincidencias.json", "huanuco_reference.json", "corpus_profiles.json", "attributes_audit.json", "hierarchy_audit.json",
}
MEDIUM = DIR_DATOS / "quipus_medium.json"  # cuerdas crudas de la edición Medium (scripts/export_cords.py)

# Top 5 condicional por robustez (loop/FINDINGS.md F14, F18), revisado después de la revisión arqueológica:
# KH0008 sale del top 5 y queda como curiosidad de color (sin procedencia, grupos que no vienen del espaciado,
# lo sostiene solo el color); entra el 6.º, KH0321 (results/fichas/comparacion_5_6.md).
FINALISTAS = {
    "KH0494": "candidato condicional",
    "KH0480": "candidato condicional",
    "KH0131": "candidato condicional (pequeño)",
    "KH0408": "candidato condicional",
    "KH0321": "candidato condicional",
    "KH0008": "curiosidad de color",
}
ORDEN_FINALISTAS = ["KH0494", "KH0480", "KH0131", "KH0408", "KH0321", "KH0008"]
FILTROS = ("validados", "evaluados", "todos")


def es_valido(r: dict) -> bool:
    m = r.get("m")
    return bool(m) and m.get("p") is not None and m["p"] < 0.05 and r["k"] != "QU1001"


def _dominante(valores) -> str | None:
    c = Counter(v for v in valores if v)
    return c.most_common(1)[0][0] if c else None


def resumen(r: dict) -> dict:
    """Lo que necesita una lista, la cartela de la sala o un nodo del grafo (sin cuerdas)."""
    m = r.get("m")
    return {
        "k": r["k"], "kh": r.get("kh"), "qu": r.get("qu"), "prov": r.get("prov"), "mus": r.get("mus"),
        "alias": r.get("alias"), "rank": r.get("rank"), "st": r.get("st"),
        "n": len(r.get("cords", [])),
        "fb": _dominante(c.get("fb") for c in r.get("cords", [])),
        "color": _dominante((c.get("c") or [None])[0] for c in r.get("cords", [])),
        "m": {"score": m["score"], "p": m.get("p"), "q": m.get("q")} if m else None,
        "final": FINALISTAS.get(r.get("kh") or ""),
        "valido": es_valido(r),
    }


@dataclass
class Corpus:
    registros: list[dict]
    catalogo: dict
    matriz: dict | None
    por_clave: dict[str, dict] = field(default_factory=dict)
    resumenes: list[dict] = field(default_factory=list)

    def __post_init__(self) -> None:
        for r in self.registros:
            for k in (r["k"], r.get("kh"), r.get("qu")):
                if k and k not in self.por_clave:
                    self.por_clave[k] = r
        self.resumenes = [resumen(r) for r in self.registros]

    def buscar(self, clave: str) -> dict | None:
        return self.por_clave.get(clave)

    def lista(self, filtro: str = "todos", q: str = "") -> list[dict]:
        q = q.strip().lower()
        out = []
        for s in self.resumenes:
            if s["k"] != "QU1001":
                if filtro == "validados" and not s["valido"]:
                    continue
                if filtro == "evaluados" and not s["m"]:
                    continue
            if q and not any(v and q in str(v).lower() for v in (s["k"], s["kh"], s["qu"], s["prov"], s["alias"])):
                continue
            out.append(s)
        return out

    def sala(self) -> list[dict]:
        """Orden de la sala: la pieza de referencia, los cinco candidatos condicionales, la curiosidad de color y los demás con p < 0,05."""
        por_kh = {s["kh"]: s for s in self.resumenes if s["kh"]}
        ref = next(s for s in self.resumenes if s["k"] == "QU1001")
        fin = [por_kh[k] for k in ORDEN_FINALISTAS if k in por_kh]
        resto = sorted((s for s in self.resumenes if s["valido"] and not s["final"]), key=lambda s: -s["m"]["score"])
        return [ref, *fin, *resto]


class Medium:
    """Cuerdas crudas de la edición Medium, como las usa el comparador cuerda a cuerda (se cargan al primer pedido)."""

    def __init__(self, ruta: Path = None):
        self.ruta = Path(ruta or MEDIUM)
        self._quipus: dict | None = None

    def cuerdas(self, quipu_id: str, record_index: int) -> list[dict] | None:
        if self._quipus is None:
            with open(self.ruta, encoding="utf-8") as f:
                self._quipus = json.load(f)["quipus"]
        todas = self._quipus.get(quipu_id)
        if todas is None:
            return None
        return [c for c in todas if c.get("record_index") == record_index]


class Auditorias:
    """Perfil y auditorías de un registro (corpus_profiles, attributes_audit, hierarchy_audit), por QU e índice."""

    ARCHIVOS = {"perfil": "corpus_profiles.json", "atributos": "attributes_audit.json", "jerarquia": "hierarchy_audit.json"}

    def __init__(self, dir_datos: Path = None):
        self.dir = Path(dir_datos or DIR_DATOS)
        self._indice: dict[tuple[str, int], dict] | None = None

    def _cargar(self) -> dict[tuple[str, int], dict]:
        indice: dict[tuple[str, int], dict] = {}
        for nombre, archivo in self.ARCHIVOS.items():
            with open(self.dir / archivo, encoding="utf-8") as f:
                d = json.load(f)
            filas = d["profiles"] if isinstance(d, dict) else d
            for fila in filas:
                indice.setdefault((fila["quipuId"], fila.get("recordIndex", 1)), {})[nombre] = fila
        return indice

    def de(self, quipu_id: str, record_index: int) -> dict | None:
        if self._indice is None:
            self._indice = self._cargar()
        return self._indice.get((quipu_id, record_index))


def indice_de_registro(r: dict) -> int:
    """La clave «QU0479#2» es el registro 2 de QU0479; sin «#», el 1."""
    k = r["k"]
    return int(k.split("#", 1)[1]) if "#" in k else 1


def cargar(ruta: str | os.PathLike | None = None) -> Corpus:
    ruta = Path(ruta or os.environ.get("QUIPU_DATOS") or DATOS_POR_DEFECTO)
    with open(ruta, encoding="utf-8") as f:
        d = json.load(f)
    catalogo = {k: d[k] for k in ("colors", "families", "groups", "validation") if k in d}
    return Corpus(registros=d["records"], catalogo=catalogo, matriz=d.get("matriz"))

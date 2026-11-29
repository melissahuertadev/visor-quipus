import json

import pytest
from fastapi.testclient import TestClient

from app import datos
from app.main import crear_app


def cuerda(v, c="W", fb="CN"):
    return {"o": 1, "v": v, "c": [c], "cp": c, "g": 1, "sp": 1.0, "cl": None, "s": [], "fb": fb}


@pytest.fixture()
def cliente(tmp_path):
    d = {
        "colors": {"W": [1, 1, 1]}, "families": {"W": "blanco"}, "groups": {"1": {"bloque": "estatal", "categoria": "x"}},
        "validation": {"reps": 500},
        "records": [
            {"k": "QU1001", "qu": "QU1001", "kh": None, "prov": "Huánuco", "st": "modelo", "cords": [cuerda(400)], "m": {"score": 1.0, "p": None, "q": None}},
            {"k": "QU0479#1", "qu": "QU0479", "kh": "KH0494", "prov": "Incahuasi", "st": "evaluado", "rank": 10, "cords": [cuerda(347, fb="CN"), cuerda(332, fb="CN")], "m": {"score": 0.62, "p": 0.001, "q": 0.03}},
            {"k": "QU0001#1", "qu": "QU0001", "kh": "KH0002", "prov": "Ica", "st": "evaluado", "cords": [cuerda(1, "AB", "CL")], "m": {"score": 0.4, "p": 0.6, "q": 0.9}},
            {"k": "QU0002#1", "qu": "QU0002", "kh": "KH0003", "prov": None, "st": "menos de 6 grupos", "cords": [cuerda(None)]},
        ],
        "matriz": {"candidatos": [{"kh": "KH0494", "ataques_superados": 6}]},
    }
    p = tmp_path / "quipus_visor.json"
    p.write_text(json.dumps(d), encoding="utf-8")
    c = datos.cargar(p)
    med = tmp_path / "quipus_medium.json"
    med.write_text(json.dumps({"quipus": {"QU0479": [
        {"cord_id": "a", "record_index": 1, "okr_level": 1, "total_value": 347},
        {"cord_id": "b", "record_index": 2, "okr_level": 1, "total_value": 9},
    ]}, "reconstructions": {}}), encoding="utf-8")
    m = datos.Medium(med)
    aud = tmp_path / "auditorias"
    aud.mkdir()
    fila = {"quipuId": "QU0479", "recordIndex": 1, "totalCords": 2}
    (aud / "corpus_profiles.json").write_text(json.dumps([{**fila, "maxDepth": 1}]), encoding="utf-8")
    (aud / "attributes_audit.json").write_text(json.dumps({"totals": {}, "profiles": [{**fila, "valuesMissing": 0}]}), encoding="utf-8")
    (aud / "hierarchy_audit.json").write_text(json.dumps([{**fila, "cycles": 0}]), encoding="utf-8")
    a = datos.Auditorias(aud)
    return TestClient(crear_app(lambda: c, lambda: m, lambda: a))


def test_salud(cliente):
    assert cliente.get("/api/salud").json() == {"ok": True, "registros": 3}


def test_filtros(cliente):
    claves = lambda f: [r["k"] for r in cliente.get(f"/api/registros?filtro={f}").json()]
    assert claves("validados") == ["QU1001", "QU0479#1"]
    assert claves("evaluados") == ["QU1001", "QU0479#1", "QU0001#1"]
    assert len(claves("todos")) == 4
    assert cliente.get("/api/registros?filtro=otro").status_code == 422


def test_busqueda_y_resumen(cliente):
    r = cliente.get("/api/registros?q=inca").json()
    assert [x["kh"] for x in r] == ["KH0494"]
    s = r[0]
    assert s["n"] == 2 and s["fb"] == "CN" and s["final"] == "candidato condicional" and s["valido"] is True
    assert "cords" not in s


def test_registro_por_kh_qu_y_clave(cliente):
    for k in ("KH0494", "QU0479", "QU0479#1"):
        r = cliente.get(f"/api/registros/{k}").json()
        assert r["k"] == "QU0479#1" and len(r["cords"]) == 2
    assert cliente.get("/api/registros/KH9999").status_code == 404


def test_sala_en_orden(cliente):
    assert [s["k"] for s in cliente.get("/api/sala").json()] == ["QU1001", "QU0479#1"]


def test_catalogo_y_matriz(cliente):
    assert cliente.get("/api/catalogo").json()["families"] == {"W": "blanco"}
    assert cliente.get("/api/matriz").json()["candidatos"][0]["kh"] == "KH0494"


def test_gzip(cliente):
    r = cliente.get("/api/registros?filtro=todos", headers={"Accept-Encoding": "gzip"})
    assert r.status_code == 200


def test_datos_publicos(cliente, tmp_path, monkeypatch):
    monkeypatch.setattr(datos, "DIR_DATOS", tmp_path)
    (tmp_path / "consenso.json").write_text('{"ok": 1}', encoding="utf-8")
    (tmp_path / "ranking_v2.csv").write_text("kh,puesto\nKH0494,1\n", encoding="utf-8")
    assert cliente.get("/api/datos/consenso.json").json() == {"ok": 1}
    r = cliente.get("/api/datos/ranking_v2.csv")
    assert r.status_code == 200 and r.headers["content-type"].startswith("text/csv")
    assert cliente.get("/api/datos/quipus_visor.json").status_code == 404
    assert cliente.get("/api/datos/..%2Fsecreto").status_code == 404
    assert cliente.get("/api/datos/validacion_v3.json").status_code == 404  # en la lista, pero falta el archivo


def test_medium_por_registro(cliente):
    r = cliente.get("/api/medium/KH0494").json()
    assert r["qu"] == "QU0479" and r["record_index"] == 1 and [c["cord_id"] for c in r["cords"]] == ["a"]
    assert cliente.get("/api/medium/QU1001").status_code == 404   # el modelo va por la referencia
    assert cliente.get("/api/medium/KH0002").status_code == 404   # sin cuerdas en Medium
    assert cliente.get("/api/medium/KH9999").status_code == 404


def test_indice_de_registro():
    assert datos.indice_de_registro({"k": "QU0479#2"}) == 2
    assert datos.indice_de_registro({"k": "QU1001"}) == 1


def test_auditoria_por_registro(cliente):
    r = cliente.get("/api/auditoria/KH0494").json()
    assert r["perfil"]["maxDepth"] == 1 and r["atributos"]["valuesMissing"] == 0 and r["jerarquia"]["cycles"] == 0
    assert cliente.get("/api/auditoria/QU1001").status_code == 404
    assert cliente.get("/api/auditoria/KH0002").status_code == 404   # no auditado


def test_acceso_con_clave(tmp_path):
    import base64
    from app import datos as d
    rec = {"k": "QU1001", "qu": "QU1001", "kh": None, "cords": [cuerda(400)], "m": {"score": 1.0, "p": None, "q": None}}
    c = d.Corpus(registros=[rec], catalogo={}, matriz=None)
    app = crear_app(lambda: c, clave="secreta", usuario="jurado")
    cli = TestClient(app)
    basic = lambda u, p: {"Authorization": "Basic " + base64.b64encode(f"{u}:{p}".encode()).decode()}
    r = cli.get("/api/sala")
    assert r.status_code == 401 and "Basic" in r.headers["www-authenticate"]
    assert cli.get("/api/sala", headers=basic("jurado", "mal")).status_code == 401
    assert cli.get("/api/sala", headers=basic("otro", "secreta")).status_code == 401
    assert cli.get("/api/sala", headers=basic("jurado", "secreta")).status_code == 200
    assert cli.get("/api/salud").status_code == 200          # chequeo de vida sin clave
    assert cli.get("/api/sala", headers={"Authorization": "Basic !!!"}).status_code == 401


def test_sin_clave_no_pide_nada(cliente):
    assert cliente.get("/api/sala").status_code == 200

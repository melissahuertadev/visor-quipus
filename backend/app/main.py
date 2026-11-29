"""API del Buscador de Huánuco (FastAPI).

Rutas:
  /api/salud                 estado y número de registros
  /api/catalogo              colores Ascher, familias, grupos del modelo y parámetros de validación
  /api/registros             resúmenes (filtro=validados|evaluados|todos, q=texto)
  /api/registros/{clave}     un registro completo con sus cuerdas (clave = K, KH o QU)
  /api/sala                  las piezas de la sala, en orden
  /api/matriz                matriz de ataques de los candidatos
  /api/datos/{archivo}       resultados de la validación (validacion_*.json, ranking_*.csv, consenso…),
                             coincidencias, referencia de Huánuco y auditorías del corpus
  /api/medium/{clave}        cuerdas crudas de un registro (edición Medium), para el comparador cuerda a cuerda
  /api/auditoria/{clave}     perfil, atributos y jerarquía de un registro (auditorías del corpus)
  /...                       el frontend compilado (SPA: cualquier ruta sin archivo cae en index.html)
"""
from __future__ import annotations

import base64
import os
import secrets
from functools import lru_cache
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles

from . import datos

RAIZ = datos.RAIZ
FRONT = Path(os.environ.get("QUIPU_FRONT") or RAIZ / "frontend" / "dist")


@lru_cache(maxsize=1)
def corpus() -> datos.Corpus:
    return datos.cargar()


@lru_cache(maxsize=1)
def medium() -> datos.Medium:
    return datos.Medium()


@lru_cache(maxsize=1)
def auditorias() -> datos.Auditorias:
    return datos.Auditorias()


def _clave_correcta(cabecera: str, usuario: str, clave: str) -> bool:
    if not cabecera.startswith("Basic "):
        return False
    try:
        u, _, c = base64.b64decode(cabecera[6:]).decode("utf-8").partition(":")
    except (ValueError, UnicodeDecodeError):
        return False
    # compare_digest en las dos partes: no revela por el tiempo de respuesta cuánto acertó
    return secrets.compare_digest(u.encode(), usuario.encode()) & secrets.compare_digest(c.encode(), clave.encode())


def crear_app(cargar_corpus=corpus, cargar_medium=medium, cargar_auditorias=auditorias,
              clave: str | None = None, usuario: str | None = None) -> FastAPI:
    app = FastAPI(title="Buscador de Huánuco", version="0.1.0", docs_url="/api/docs", openapi_url="/api/openapi.json")
    app.add_middleware(GZipMiddleware, minimum_size=1024, compresslevel=6)

    # Acceso con usuario y contraseña compartidos (en vez del login de Google por IAP).
    # Se activa con QUIPU_CLAVE; sin ella la app no pide nada (para desarrollo local o detrás de IAP).
    # La clave protege todo, incluida la API que sirve las cuerdas del corpus (bases §8: no redistribuir).
    clave = clave if clave is not None else os.environ.get("QUIPU_CLAVE") or None
    usuario = usuario if usuario is not None else os.environ.get("QUIPU_USUARIO", "jurado")
    if clave:
        @app.middleware("http")
        async def pedir_clave(request: Request, call_next):
            if request.url.path == "/api/salud" or _clave_correcta(request.headers.get("authorization", ""), usuario, clave):
                return await call_next(request)
            return Response("Se necesita usuario y contraseña.", status_code=401, media_type="text/plain; charset=utf-8",
                            headers={"WWW-Authenticate": 'Basic realm="Buscador de Huanuco", charset="UTF-8"'})

    @app.get("/api/salud")
    def salud():
        c = cargar_corpus()
        return {"ok": True, "registros": len(c.registros) - 1}

    @app.get("/api/catalogo")
    def catalogo():
        return cargar_corpus().catalogo

    @app.get("/api/registros")
    def registros(filtro: str = Query("todos", pattern="^(validados|evaluados|todos)$"), q: str = Query("", max_length=80)):
        return cargar_corpus().lista(filtro, q)

    @app.get("/api/registros/{clave}")
    def registro(clave: str):
        r = cargar_corpus().buscar(clave)
        if r is None:
            raise HTTPException(404, f"No hay un registro {clave!r}.")
        return JSONResponse(r, headers={"Cache-Control": "public, max-age=3600"})

    @app.get("/api/sala")
    def sala():
        return cargar_corpus().sala()

    @app.get("/api/datos/{archivo}")
    def archivo_datos(archivo: str):
        # Solo los resultados publicados junto a la plataforma; el corpus completo va por /api/registros.
        if archivo not in datos.ARCHIVOS_PUBLICOS:
            raise HTTPException(404, f"No hay un archivo {archivo!r}.")
        f = datos.DIR_DATOS / archivo
        if not f.is_file():
            raise HTTPException(404, f"Falta {archivo!r}: corre el análisis.")
        tipo = "text/csv; charset=utf-8" if archivo.endswith(".csv") else "application/json"
        return FileResponse(f, media_type=tipo, headers={"Cache-Control": "public, max-age=3600"})

    @app.get("/api/medium/{clave}")
    def cuerdas_medium(clave: str):
        r = cargar_corpus().buscar(clave)
        if r is None or r["k"] == "QU1001":
            raise HTTPException(404, f"No hay cuerdas crudas para {clave!r}.")
        try:
            cuerdas = cargar_medium().cuerdas(r["qu"], datos.indice_de_registro(r))
        except FileNotFoundError:
            raise HTTPException(503, "Faltan las cuerdas crudas: corre scripts/export_cords.py.")
        if not cuerdas:
            raise HTTPException(404, f"El corpus Medium no tiene cuerdas para {clave!r}.")
        return JSONResponse({"k": r["k"], "kh": r.get("kh"), "qu": r["qu"], "record_index": datos.indice_de_registro(r), "cords": cuerdas},
                            headers={"Cache-Control": "public, max-age=3600"})

    @app.get("/api/auditoria/{clave}")
    def auditoria(clave: str):
        r = cargar_corpus().buscar(clave)
        if r is None or r["k"] == "QU1001":
            raise HTTPException(404, f"No hay auditoría para {clave!r}.")
        try:
            a = cargar_auditorias().de(r["qu"], datos.indice_de_registro(r))
        except FileNotFoundError:
            raise HTTPException(503, "Faltan las auditorías del corpus (corpus_profiles.json y otras).")
        if not a:
            raise HTTPException(404, f"Las auditorías no incluyen {clave!r}.")
        return JSONResponse(a, headers={"Cache-Control": "public, max-age=3600"})

    @app.get("/api/matriz")
    def matriz():
        return cargar_corpus().matriz or {}

    # Frontend compilado: archivos tal cual y, para cualquier otra ruta, index.html (enrutado del cliente).
    if FRONT.exists():
        app.mount("/assets", StaticFiles(directory=FRONT / "assets"), name="front-assets")

        @app.get("/{ruta:path}", include_in_schema=False)
        def spa(ruta: str):
            if ruta.startswith("api/"):
                raise HTTPException(404)
            f = (FRONT / ruta).resolve()
            if ruta and f.is_file() and FRONT.resolve() in f.parents:
                return FileResponse(f)
            return FileResponse(FRONT / "index.html", headers={"Cache-Control": "no-cache"})

    return app


app = crear_app()

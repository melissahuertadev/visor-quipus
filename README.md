# Buscador de Huánuco

**Binary Warmis** · Hackatón Global del Quipu 2026.

**Pregunta principal: nivel 2** (los cinco quipus del corpus Open Quipu que mejor representan el género del modelo de Huánuco de 1549), **con respaldo de nivel 3** (pruebas de que los parecidos no son casualidad).

- **Candidatos condicionales**, por robustez: KH0494 (Incahuasi), KH0480 (Pachacamac), KH0131 (Ica), KH0408 (cerca de Callango) y KH0321 (sin procedencia). Cada uno con su punto débil; ninguno resiste todos los ataques. La procedencia es la atribuida por el museo: el corpus no documenta el contexto de excavación.
- **KH0008 queda como curiosidad de color**, fuera del top 5, por decisión posterior a la revisión arqueológica: no tiene procedencia (posible mercado de antigüedades), sus grupos no vienen del espaciado (21 de sus 32 primeras cuerdas tienen espaciado 0), sus cuerdas superiores repiten sumas al estilo de una contabilidad jerárquica, y lo sostiene solo el color. Entra el 6.º por robustez, KH0321 (`results/fichas/comparacion_5_6.md`).
- **Respuesta en una frase:** en el corpus hay estructura numérica que no se explica por azar (9 coincidencias frente a 4,3 en mezclas, p 0,008, contando solo las mezclas que se pueden puntuar), pero no es propia de Huánuco (12.º de 21 frente a modelos falsos), y la prueba preregistrada no cumplió sus criterios.
- **Resumen de una página para el jurado** (pregunta respondida y uso del corpus): `docs/ENTREGA.md`.
- **Dónde verlo:** la plataforma (`frontend/` + `backend/`, abajo), la exposición en `/exposicion` (recorrido de 3 minutos en `/exposicion?ruta=pitch`), el análisis en `analysis/` y `docs/ANALISIS.md`, y las fichas de cada candidato en `results/fichas/`.

## Visor original

Visor del equipo para recorrer un quipu por ID: sus cuerdas en el orden registrado, con posición, valor y código de color. Cuando el dibujo supera el ancho de la pantalla, aparece una miniatura para navegar por las cuerdas.

### Ejecutar el visor

Necesitas Node.js 22.12 o posterior con npm. También funciona con Node.js 20 a partir de la versión 20.19.

Clona el repositorio o descárgalo desde GitHub con **Code → Download ZIP** y descomprímelo. Abre una terminal en la carpeta que contiene `package.json` y ejecuta:

```sh
npm ci
npm run dev
```

Abre [http://localhost:5173](http://localhost:5173) o la dirección que indique Vite en la terminal. Antes, genera `public/quipus.json` con `python3 scripts/export_cords.py --db analysis/data/open-quipu/medium/quipus.sqlite`. Ese archivo es el corpus crudo y no se sube al repo: las bases prohíben redistribuir el dataset fuera del evento (§8).

Pulsa **Reconstrucción** en los quipus con datos estructurales de Medium. Cuando un ID QU reúne varias fichas, selecciona el código KH para ver cada una por separado. El esquema sigue las conexiones y el orden registrados y muestra las separaciones en centímetros. En los esquemas anchos puedes desplazarte horizontalmente.

## Generar un HTML para abrir sin servidor

Con las dependencias instaladas y Python 3 disponible como `python3`, ejecuta:

```sh
npm run offline
```

Abre `dist/visor-quipus.html` en el navegador. También puedes compartir ese archivo por separado, ya que contiene el código y los datos.

## Actualizar los datos desde SQLite

Este paso es opcional y requiere Python 3. Las bases SQLite se guardan localmente en la raíz del proyecto. Para exportar **Medium** (`quipus-medium.sqlite`), ejecuta:

```sh
python3 scripts/export_cords.py
```

Para volver a exportar **Small** (`quipus-small.sqlite`), ejecuta:

```sh
python3 scripts/export_cords.py --db quipus-small.sqlite
```

También puedes pasar la ruta de otra base mediante `--db`.

El script abre SQLite en modo de solo lectura y actualiza `public/quipus.json`. El visor conserva los IDs del catálogo `quipu`, incluidos los que todavía no tienen filas en `cord`. Si vas a compartir el HTML autónomo, vuelve a ejecutar `npm run offline` después de actualizar los datos.

## Análisis: búsqueda del modelo de Huánuco

La carpeta `analysis/` busca en el corpus Open Quipu (edición Medium) la firma del quipu de Huánuco de 1549 (ficha QU1001) y valida cada resultado contra el azar. Usa solo la biblioteca estándar de Python, más numpy para la firma v3.

```sh
git clone --depth 1 https://github.com/open-quipu/quipus.git analysis/data/open-quipu
cd analysis && python3 run.py --data data/open-quipu --reps 500   # firma v2, ~2 min
```

- **Firma v2** (`analysis/run.py`, `analysis/quipu/`): dos bloques de grupos con las proporciones 800 : 700 : 800 : 580 : 500 : 500, patrones y color. Resultados en `results/` (ranking, matriz de 8 ataques y fichas cuerda por cuerda).
- **Firma v3** (`analysis/v3/`): razón de verosimilitud contra un modelo de fondo del corpus, con 24 variantes documentales del modelo y alineación flexible. Se preregistró en `analysis/v3/PREREGISTRO.md` antes de correrla.
- **Loop de investigación** (`docs/loop/`): 30 hallazgos con su script en `analysis/explore/`. Resumen en `docs/loop/RESUMEN.md`.
- **Documentos:** glosario (`docs/GLOSARIO.md`), estado del arte (`docs/estado-del-arte.md`), plan de la firma v3 y formato común para los métodos de comparación (`docs/CONTRATO_METODOS.md`).

**Por qué una plantilla y no clustering.** No usamos K-Means ni otro agrupamiento: comparamos cada ficha con el modelo fijo (QU1001) con una regla escrita antes de mirar. Un reanálisis de 650 quipus (arXiv 2610.38580, preprint) encuentra que el tamaño explica entre el 42 y el 70 % de la variación estructural y que el agrupamiento genérico no supera a un modelo nulo; por eso las pruebas comparan cada ficha con mezclas de sus propias cuerdas, del mismo tamaño. «Grupo» en este repo es siempre `okr_group_id`, nunca un grupo calculado.

### Uso del corpus

- **Fuente:** Open Quipu (github.com/open-quipu/quipus), edición Medium, basada en OKR 2.1.0 (MIT). La tabla de colores Ascher sale de la edición Large. No se usaron datos fuera del corpus oficial.
- **Unidad:** cada ficha KH. Se toman las colgantes de nivel 1 con sus subsidiarias.
- **Exclusiones:** cuerdas no colgantes (T, TPA, M, K, PA, X, A–F) y grupo 0.
- **Valores:** un valor vacío nunca cuenta como cero.
- **Sensibilidad «sin nudos = 0»:** la organización respondió que una cuerda sin nudos vale 0, mientras las bases piden no contarla como cero. Corrimos la misma regla con las dos lecturas (`python3 analysis/run.py … --sin-nudos-cero --out …`): como vacío se evalúan 103 registros (9 frente a 3,8, p 0,004); como cero, 294 (15 frente a 10,6, p 0,086), con las mezclas no evaluables contadas como en `run.py`. Los cinco candidatos superan sus mezclas en las dos. Detalle en `results/sensibilidad_sin_nudos_cero.md`.
- **Cobertura** (584 registros KH en 600 quipus): la firma v2 evalúa 103 (277 quedan fuera por tener menos de 6 grupos y 204 por vacíos); la v3 preregistrada, 242 (fuera: 277 + 65); la v3.1, 328 (fuera: 217 + 39, es decir, 256). Cifras de `results/top.md` y `plataforma/datos/validacion_v3*.json`.
- **Conteo por umbral corregido:** `run.py` contaba como «no alcanza» las mezclas que no se pueden puntuar (el 35 % en los registros evaluables), lo que inflaba el exceso. Contando solo las mezclas evaluables: con el umbral del 5.º puesto, 9 frente a 4,3 (p 0,008; antes 3,8 y p 0,004); con 0,60, 40 frente a 30,7 (p 0,005; antes 25,8 y p 0,002). El exceso se mantiene, más chico. Detalle en `results/umbral_condicionado.md` (`analysis/explore/umbral_condicionado.py`).
- **Procedencia:** es la atribuida por cada museo; el corpus no documenta el contexto de excavación, y en colecciones como la de Berlín muchas fichas vienen de compra o donación. 225 fichas no tienen procedencia; 19 son de Huaquerones, un sitio con saqueo documentado. KH0480 es uno de cuatro registros consecutivos (KH0479–KH0482, UR243–246) del mismo museo y procedencia, posiblemente del mismo hallazgo: no son evidencias independientes.
- **Fichas repetidas:** no hay dos registros con la misma secuencia de valores (con 10 o más valores). Las parejas que parecen gemelas (QU0294 y QU0295, QU0402 y QU0579) son fichas sin ningún valor registrado: no se evalúan y no afectan el ranking.
- **Registrador:** los cinco candidatos son registros de Urton (UR; KH0131 también tiene registro de Ascher). Los registradores usan vocabularios de color distintos, y la parte de color de la firma no se normaliza por registrador.
- **Redistribución:** el corpus crudo no se sube al repo (bases §8): `public/quipus.json`, `plataforma/datos/quipus_medium.json`, `quipus_visor.json` y `analysis/viewer/data.json` se generan con los scripts y están en `.gitignore`. La demo desplegada está protegida (login de Google con IAP, o usuario y contraseña con `CLAVE=`), así que la API de cuerdas no queda pública.

### Uso de herramientas de IA

Usamos **Claude Code** (Anthropic, modelos Claude) en todo el proyecto:

- **Investigación:** lectura de las bases, de la literatura y de las fuentes etnohistóricas; estado del arte y glosario (`docs/`).
- **Análisis** (`analysis/`): código de las firmas v2 y v3, la validación (mezclas, modelos falsos, Huánucos plantados, multiverso), los métodos de comparación cuerda a cuerda y las fichas de candidatos. En el loop de investigación, unos 30 subagentes propusieron y atacaron hipótesis; un rol escéptico intentaba romper cada hallazgo y cada uno quedó con su script.
- **Plataforma:** el backend (FastAPI, `backend/`), el frontend (React y TypeScript, `frontend/`), la sala 3D con three.js (geometría, materiales del textil, física de las cuerdas), las páginas de lectura, la exposición y los scripts de despliegue en Cloud Run.
- **Textos:** redacción y revisión de páginas, notas del orador y documentación.

El equipo definió la pregunta y el modelo, revisó la regla antes de correrla, los resultados y los textos, y puede explicar cada módulo. Los errores encontrados en el camino (cuerdas superiores contadas como colgantes, mezclas no evaluables contadas a favor, afirmaciones falsas en textos) están documentados con su corrección.

## Licencia

MIT (ver `LICENSE`).

## Sala de quipus (plataforma)

`plataforma/explorador.html` + módulos en `plataforma/assets/museo/` (three.js 0.170 desde jsDelivr, sin bundler):

- `sala.js`: la entrada. Una pared con nichos iluminados: QU1001, los 5 candidatos condicionales, KH0008 (curiosidad de color) y los demás registros con p < 0,05; al final, la puerta a «Todo el corpus».
- `cosmos.js`: todo el corpus como constelación (distancia a Huánuco = 1 − puntaje, sector = procedencia, altura = cuerdas).
- `quipu3d.js`: la reconstrucción física, al modo de las fotos de museo (pieza tendida sobre negro, principal sinuosa, colgantes en abanico). Cada cuerda es un tubo de dos cabos con brillo anisótropo por cabo, segundo lóbulo tipo Kajiya-Kay (fórmula de Scthe/WebFX, MIT) y surco entre cabos.
- `fisica.js`: cuerdas con Verlet y restricciones de distancia en la CPU; el desplazamiento va a una textura que lee el vertex shader. El puntero aparta las cuerdas y el viento las mece.
- `pelusa.js`: fibras sueltas y capas de vello solo en las cuerdas cercanas a la cámara.
- `ui.js`: cartela, cajón «Saber más», visita guiada, leyenda y calidad (alta, media, ligera; baja sola si los FPS caen).
- `main.js`: motor, vistas, puntero y teclado. `?foto=KH0494` renderiza una pieza sin interfaz (así se generan `assets/img/piezas/`).

Son datos (Open Quipu, edición Large): largo de cada cuerda (`ln`), posición de cada grupo de nudos en cm (5.º elemento de `kn`), torsión (`tw`), fibra (`fb`), punta (`te`), amarre (`at`), posición de las subsidiarias (`ap`), cuerda principal (`pc`) y color Ascher. Son convenciones: el grosor, la curva de la principal, el abanico, las ondulaciones, el movimiento, la pelusa y la luz.

`analysis/run.py` exporta esos campos a `plataforma/datos/quipus_visor.json` (solo para el visor; el análisis no cambia). La vista anterior, con esquema y franja enlazada, queda en `explorador-clasico.html`.

## Sistema backend + frontend

La plataforma ya no son páginas estáticas: es una API con un frontend aparte.

- `backend/` (FastAPI, Python): lee el JSON que genera `analysis/run.py` y lo sirve por partes, en lugar de mandar al navegador 8,5 MB de una vez. Rutas: `/api/salud`, `/api/catalogo`, `/api/registros?filtro=&q=` (resúmenes), `/api/registros/{K|KH|QU}` (registro completo), `/api/sala`, `/api/matriz`, `/api/datos/{archivo}` (resultados de la validación, coincidencias, referencia de Huánuco y auditorías, con lista blanca), `/api/medium/{clave}` (cuerdas crudas de la edición Medium, para el comparador) y `/api/auditoria/{clave}` (perfil, atributos y jerarquía de un registro); documentación en `/api/docs`. Sirve también el frontend compilado.
- `frontend/` (React + TypeScript + Vite, three.js por npm). Rutas: `/` inicio, `/sala` y `/sala/KH0494` (sala, quipu y grafo del corpus), `/validacion`, `/metodo`, `/procedencia`, `/glosario`, `/clasico`, `/coincidencias`, `/como-funciona` y `/exposicion`. Cada página se carga aparte.
  - `src/exposicion/`: la exposición, a pantalla completa (láminas de 1920 × 1080; flechas o clic, N notas del orador, F pantalla completa, se imprime una lámina por página). Une el deck de la presentación con las láminas del método y suma datos vivos: el reparto de Huánuco, la auditoría del corpus, el radar de las seis coincidencias y la comparación cuerda a cuerda sobre KH0494. `/presentacion` redirige aquí.
  - `src/museo/` (TypeScript estricto): el motor 3D de la sala; lee de la API y se monta y desmonta con la ruta. Los tipos del dominio (registro, cuerda, nudo, firma, física) están en `src/museo/tipos.ts`.
  - `src/paginas/contenido/*.html` + `src/paginas/scripts/*.ts` + `src/estilos/*.css`: las páginas de lectura, portadas de `plataforma/` con un script de migración. El HTML va como fragmento, el CSS con alcance por página (`.pg-<página>`) y el script (`iniciar()`, que devuelve su limpieza) se ejecuta al montar; sus oyentes, observadores y bucles se quitan al salir. Utilidades comunes en `src/paginas/scripts/comun.ts`.
  - Todo el frontend es TypeScript estricto (`allowJs: false`); el único JavaScript es `src/vendor/tejido.js` (la animación del emblema), con sus tipos en `tejido.d.ts`. Los JSON de la validación se tipan como `JSONAnalisis` porque su forma la define el script del análisis que los escribe.
  - `src/huanuco/` y `src/comparador/`: las páginas de Huánuco y el comparador cuerda a cuerda. Las coincidencias por grupo, el modelo de Huánuco, «Cómo funciona» y la «Exposición» van en sus rutas; el comparador (`patternMatcher.ts`: alineamiento global, por posición y por atributos, topología y grupos) se abre en el cajón de cada quipu de la sala, junto con la auditoría del registro. Sus componentes leen las coincidencias al cargarse, así que `App.tsx` baja los datos antes de importarlos.
  - Estilos de esas páginas: `src/huanuco/*.orig.css` son los originales; `node scripts/acotar-css.mjs` genera `estilos-originales.css` y `como-funciona.css`, acotados a `.pg-huanuco` y con los colores pasados a los tokens del sitio (tema claro y oscuro). Los retoques a mano van en `ajustes.css`.
- Datos de Huánuco y auditorías en `plataforma/datos/`: `huanuco_reference.json`, `corpus_profiles.json`, `attributes_audit.json` y `hierarchy_audit.json` van en el repo; `coincidencias.json` lo escribe `analysis/explore/fichas.py`; `quipus_medium.json` (14 MB, fuera del repo) lo escribe `scripts/export_cords.py` y `deploy-app.sh` lo genera si falta.
- `plataforma/` guarda los datos que sirve la API (`plataforma/datos/`) y la versión estática anterior, que solo usa `deploy/deploy.sh` como respaldo. El backend ya no la publica.

Desarrollo:

```sh
cd backend && uv sync && uv run uvicorn app.main:app --reload --port 8000   # API en :8000
cd frontend && npm ci && npm run dev                                       # http://localhost:5173 (pasa /api a :8000)
cd backend && uv run pytest                                               # pruebas de la API
cd frontend && npm run typecheck && npm run build                         # tipos y build
cd frontend && npm test                                                   # comparador cuerda a cuerda (vitest; se salta si faltan los datos)
```

Despliegue (mismo servicio de Cloud Run; con IAP por defecto, o con usuario y contraseña si se pasa `CLAVE=`; el análisis se corre antes si faltan los datos):

```sh
PROJECT_ID=quipu-hack REGION=us-central1 ALLOWED="user:…" bash deploy/deploy-app.sh
```

`deploy/deploy.sh` sigue desplegando la versión estática por si hay que volver atrás.

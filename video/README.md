# Entrega · Binary Warmis · Buscador de Huánuco

Hackatón Global del Quipu 2026. Repositorio: https://github.com/estparcae/buscador-huanuco

## Pregunta respondida

**Principal: nivel 2.** Los cinco quipus del corpus que mejor representan el género del modelo de Huánuco de 1549 (ficha QU1001).
**Respaldo: nivel 3.** Pruebas de que los parecidos no son casualidad.

**Respuesta.** En el corpus hay estructura numérica que no se explica por azar, pero no es propia de Huánuco. Proponemos cinco **candidatos condicionales**, cada uno con su punto débil; ninguno resiste todas las pruebas.

| Evidencia | Resultado |
|---|---|
| Coincidencias reales frente a mezclas de las cuerdas dentro de cada ficha (500 mezclas) | 9 frente a 4,3 · p 0,008 |
| Huánuco frente a 20 modelos falsos (las mismas sumas en otro orden) | 12.º de 21: la señal no es propia de Huánuco |
| Prueba preregistrada (firma v3, criterios escritos antes de correr) | 0 de 5 criterios: es el resultado oficial |
| Mezcla de grupos enteros (el orden de los grupos) | La superan 4 de los 5 candidatos |

## Candidatos condicionales (nivel 2)

| Quipu | Procedencia (atribuida por el museo) | Grupos cercanos | Ataques superados | Punto débil |
|---|---|---|---|---|
| KH0494 | Incahuasi | 4 de 6 | 6 de 8 | Su grupo 7 es una sola cuerda; Incahuasi es un archivo de almacenes, no una visita de servicios |
| KH0480 | Pachacamac | 4 de 6 | 6 de 8 | Comparte el número de inventario VA42607 con otras tres fichas: no son evidencias independientes |
| KH0131 | Ica | 2 de 6 | 6 de 8 | 11 cuerdas con valores de 1 a 6 en la ventana: casi cualquier proporción encaja |
| KH0408 | Cerca de Callango | 5 de 6 | 6 de 8 | Todas sus cuerdas son de un solo color: el color no aporta |
| KH0321 | Sin procedencia registrada | 3 de 6 | 4 de 8 | Muchos modelos falsos lo igualan y no supera la mezcla de grupos enteros |

«Grupos cercanos»: grupos del modelo cuya proporción queda a 5 puntos o menos de la de Huánuco. «Ataques superados»: de las 8 pruebas de la matriz de robustez. Cuerdas, valores, colores y datos faltantes de cada candidato: `results/fichas/`.

**KH0008, curiosidad de color.** Estaba en el top 5 y salió tras la revisión arqueológica: no tiene procedencia, sus grupos no vienen del espaciado y lo sostiene solo el color.

## Uso del corpus

- **Fuente:** Open Quipu, edición **Medium** (basada en Open Khipu Repository 2.1.0, MIT), fijada en el commit `00f56d7` de github.com/open-quipu/quipus. La edición **Large** se usó para la tabla de colores Ascher y para los largos y nudos de la sala 3D. La ficha **QU1001** es la referencia, no parte del corpus. **Small** no se usó: tiene las mismas colgantes de nivel 1, y Medium suma las subsidiarias.
- **Embudo:** 600 quipus en el catálogo → 580 con cuerdas → **584 registros KH** (algunos quipus tienen dos fichas). Se excluyen 1.028 cuerdas que no son colgantes (por ejemplo, las T) y 103 sin grupo asignado.
- **Evaluados:** la regla necesita 6 grupos seguidos con sus sumas completas. La firma v2 puntúa **103**; quedan fuera 277 por tener menos de 6 grupos y 204 por vacíos. La v3 preregistrada evalúa 242 y su corrección posterior (v3.1), 328.
- **Vacíos:** una cuerda sin nudos se trata como **dato desconocido**, no como cero (bases). Como la organización respondió que sin nudos vale 0, corrimos esa lectura como sensibilidad declarada: se evalúan 294 registros, el exceso baja (15 frente a 10,6, p 0,086), pero la señal pasa a ser propia de Huánuco (1.º de 21). Los cinco candidatos superan sus mezclas en las dos lecturas.
- **Grupos:** los del espaciado registrado (`okr_group_id`), como la ficha (`model_group_spacing`) y la guía oficial. El nivel de las 12 categorías del protocolo se exploró aparte: en el corpus no aparece como en la ficha (`results/categorias_protocolo.md`).
- **Duplicados y procedencia:** no hay fichas con secuencias de valores idénticas que afecten el ranking. La procedencia es la atribuida por el museo; el contexto de excavación no está documentado en el corpus; 225 fichas no tienen procedencia y 19 son de Huaquerones, con saqueo documentado.
- **Nada externo como dato:** el material del evento (bootcamp del autor del modelo, guía de reconstrucción, visita de Canta) y la literatura (`docs/estado-del-arte.md`) se usaron como contexto, no como datos. El corpus crudo no está en el repositorio (bases §8): se genera con `scripts/export_cords.py`.

## Lo que construimos (según las bases)

Las bases proponen tres productos, uno por nivel. Construimos los tres:

| Producto de las bases | Qué piden mostrar en la demo | Dónde está |
|---|---|---|
| **I · Buscador visual** | Abrir un quipu y mostrar qué cuerdas coinciden y qué datos faltan | `/sala/KH0494` → «Saber más»: cada grupo del modelo con ✔/✘ y sus cuerdas, «Calidad del registro» y los vacíos marcados con «?». `/clasico`: las cuerdas en el orden registrado con valores y colores. `/corpus`: buscar cualquiera de los 584 registros |
| **II · Ranking de cinco quipus** | Comparar el quinto y el sexto puesto y señalar qué evidencia cambió el orden | Top 5 con puntaje desglosado (estructura, patrones, color) y punto débil de cada uno; desempate entre el 5.º y el 6.º en `results/fichas/comparacion_5_6.md`; la revisión arqueológica sacó a KH0008 y entró KH0321 (motivo declarado) |
| **III · Notebook de validación** | Graficar cuántas coincidencias aparecen con el orden original y cuántas al mezclarlo | `/validacion`: histograma del corpus real frente a sus mezclas, 20 modelos falsos y matriz de 8 ataques. El histograma dibuja la media con el conteo anterior (3,8); la cifra corregida (4,3) está en la nota de la página y en `results/umbral_condicionado.md` |

## Dónde verlo

- **Video:** https://youtu.be/DaD4LkGnLZI
- **Demo:** https://buscador-huanuco-345224281492.us-central1.run.app
-   Usuario: visitante
-   Contraseña quipuhack2026**
- **Pitch de 3 minutos:** `/exposicion?ruta=pitch`. Versión completa con notas del orador: `/exposicion` (tecla N).
- **Método y límites:** página Método de la demo y `docs/ANALISIS.md`. Reproducción: `README.md`.
- **Uso de IA:** Claude Code (Anthropic), declarado en el README y en Método.

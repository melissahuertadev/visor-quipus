# Los tres métodos de Loren con nuestro formato y nuestra validación

Hackatón Global del Quipu 2026. Objetivo: encontrar en el corpus fichas KH parecidas al modelo de Huánuco 1549 (QU1001).

El código de comparación es de Loren (equipo Binary Warmis): `src/patternMatcher.js` del repositorio `visor-quipus`, rama `binary-warmis`, commit `84d84d4`. Lo copiamos sin cambios en `adapters/loren/patternMatcher.js`. Lo nuestro es el adaptador: carga del corpus, filtros, puntaje del método posicional, mezclas, modelos permutados y consenso.

- Datos: nuestra copia de Open Quipu Medium (`quipus.sqlite`): 588 fichas KH. QU1001 no entra como registro.
- Modelo: `huanuco_reference.json` de Loren. Al cargarlo, el adaptador comprueba que sus 26 colgantes coinciden en orden, valor y color con `quipu/huanuco.py`, y que sus bloques coinciden con nuestros grupos.
- Bloques de Loren → grupos del modelo: E1 → 1, E2 → 2, L1 → 3, L2 → 4, E3 → 6, L3 → 7. Las cuerdas 22 a 24 van al grupo 5.
- v3: se leyó `v3/resultados/ranking_v3.csv` tal como estaba a las 14:56 UTC del 28-nov. La validación v3.1 que corre en paralelo puede reescribirlo.

## Qué mide cada método

Los tres métodos comparan los colgantes principales del modelo (26) con los del registro. Usan el mismo costo para cada pareja de cuerdas:

- color distinto = 1 (el código tiene que ser idéntico);
- diferencia de valor = |a − b| / max(|a|, |b|, 1);
- se promedia lo que se pueda comparar. Un valor vacío no cuenta como cero: esa dimensión se salta.

| Método | Qué hace | Puntaje en el formato común |
|---|---|---|
| **Global** | Alinea las dos secuencias en orden (Needleman-Wunsch). Un hueco cuesta 0,65. | `normalizedCost` = costo total / largo mayor. **Menor es mejor.** |
| **Atributos** | Empareja cuerdas uno a uno, de la pareja más barata a la más cara, sin importar el orden. Solo acepta parejas con costo ≤ 0,65. | `bilateralCoverage` = 2 × parejas / (26 + cuerdas del registro). Mayor es mejor. |
| **Posicional** | Compara la cuerda i del modelo con la cuerda i del registro. | La cobertura de Loren para este método solo depende del largo. El adaptador usa **1 − costo medio por posición**, sobre el largo mayor: un hueco o una pareja sin nada comparable cuesta 1. Mayor es mejor. |

Cada método sale en dos variantes:

- **original**: la selección de Loren tal cual, todas las cuerdas sin padre con |okr_level| = 1. Incluye cuerdas superiores (T), marcadores (M), nudos (K) y las de nivel −1.
- **filtrado**: solo colgantes principales con nuestros filtros. Se quitan T, TPA, M, K, PA, X, A a F, okr_level < 0 y el grupo 0.

Las fichas evaluables son las que tienen al menos una cuerda principal con valor o color: 581 en la variante original y 577 en la filtrada.

## Top 10 de cada método (variante filtrada)

En las tablas:

- p: mezclas dentro del registro, 100 por registro. El mínimo posible es 0,0099.
- p_esp: los 179 modelos permutados.
- q: el q de BH es 1 en todo el top 10 del método global y del de atributos. En el posicional va de 0,39 a 1.

**Global** (costo, menor es mejor)

| Puesto | KH | Costo | Cuerdas | p mezcla | p_esp |
|---|---|---|---|---|---|
| 1 | KH0272 | 0,444 | 33 | 0,505 | 0,246 |
| 2 | KH0490 | 0,447 | 16 | 0,950 | 0,966 |
| 3 | KH0314 | 0,455 | 12 | 0,743 | 0,341 |
| 4 | KH0116 | 0,461 | 18 | 0,059 | 0,134 |
| 5 | KH0119 | 0,475 | 12 | 0,941 | 0,721 |
| 6 | KH0564 | 0,475 | 15 | 0,901 | 0,972 |
| 7 | KH0132 | 0,480 | 15 | 0,673 | 0,531 |
| 8 | KH0250 | 0,489 | 20 | 0,386 | 0,492 |
| 9 | KH0173 | 0,502 | 18 | 0,931 | 0,955 |
| 10 | KH0074 | 0,511 | 9 | 0,317 | 0,156 |

**Atributos** (cobertura, mayor es mejor; hay un empate triple en el puesto 10)

| Puesto | KH | Cobertura | Cuerdas | p mezcla | p_esp |
|---|---|---|---|---|---|
| 1 | KH0166 | 0,792 | 27 | 1 | 0,324 |
| 2 | KH0256 | 0,792 | 22 | 1 | 0,073 |
| 3 | KH0534 | 0,786 | 30 | 1 | 0,112 |
| 4 | KH0154 | 0,754 | 35 | 1 | 1 |
| 5 | KH0463 | 0,742 | 36 | 1 | 0,631 |
| 6 | KH0351 | 0,741 | 28 | 1 | 1 |
| 7 | KH0250 | 0,739 | 20 | 1 | 1 |
| 8 | KH0385 | 0,724 | 32 | 1 | 0,693 |
| 9 | KH0040 | 0,723 | 21 | 1 | 1 |
| 10 | KH0292, KH0405, KH0565 | 0,720 | 24 | 1 | 1; 0,754; 1 |

**Posicional** (1 − costo medio, mayor es mejor)

| Puesto | KH | Puntaje | Cuerdas | p mezcla | p_esp |
|---|---|---|---|---|---|
| 1 | KH0454 | 0,406 | 32 | 0,624 | 1 |
| 2 | KH0550 | 0,369 | 28 | 0,050 | 0,039 |
| 3 | KH0307 | 0,346 | 26 | 0,208 | 1 |
| 4 | KH0249 | 0,339 | 22 | 0,089 | 0,961 |
| 5 | KH0075 | 0,336 | 24 | 0,218 | 0,067 |
| 6 | KH0551 | 0,331 | 22 | 0,030 | 0,994 |
| 7 | KH0157 | 0,329 | 20 | 0,198 | 0,670 |
| 8 | KH0051 | 0,324 | 27 | 0,168 | 0,883 |
| 9 | KH0032 | 0,318 | 21 | 0,386 | 0,927 |
| 10 | KH0116 | 0,310 | 18 | 0,178 | 0,732 |

## Efecto de filtrar las cuerdas que no son colgantes

- El filtro le quita cuerdas a 142 de las 588 fichas.
- Los rankings casi no cambian: la correlación de Spearman entre original y filtrado es de 0,995 o más en los tres métodos.

| Método | Sale del top 10 | Entra al top 10 |
|---|---|---|
| Global | KH0365 | KH0250 |
| Atributos | ninguno | KH0250 y KH0405 (por el empate triple del puesto 10) |
| Posicional | KH0479 | KH0249 |

En la variante original, KH0250 tiene 3 cuerdas más que no son colgantes (23 en vez de 20), y en el global queda 58.º. Quitarlas lo sube al top 10 del global y del de atributos.

## Mezclas dentro del registro

Cada mezcla cambia de lugar el valor y el color (con sus estados) entre las cuerdas principales del registro. El orden registrado y los cord_id no se tocan. Hay 100 mezclas por registro, p = (1 + h) / (1 + n), y el q de BH se calcula por método.

Variante filtrada, 571 registros con p:

| Método | p < 0,05 | Esperado por azar | q < 0,10 |
|---|---|---|---|
| Global | 25 | ≈ 29 | 0 |
| Atributos | 0 | ≈ 29 | 0 |
| Posicional | 56 | ≈ 29 | 0 (el q mínimo es 0,39) |

En la variante original salen 28, 0 y 55, también sin ningún q < 0,10.

- **Global:** no supera a sus mezclas más de lo que daría el azar.
- **Atributos:** la prueba no aplica. El método no mira el orden, así que el 99 % de las mezclas da exactamente el mismo puntaje y p queda en 1.
- **Posicional:** hay un exceso leve de p bajos, pero ningún registro sobrevive a la corrección por comparaciones múltiples.

## Especificidad con modelos permutados

Se armaron 179 modelos distintos, permutando al azar los 26 valores de QU1001 (los colores quedan en su lugar; semilla 1549). Para el top 20 de cada método, p_esp = fracción de modelos permutados que puntúan igual o mejor que el modelo verdadero.

| Método (filtrado) | p_esp < 0,05 | Supera la mediana de los permutados | Mediana de p_esp |
|---|---|---|---|
| Global | 2 de 20 (KH0198 0,034; KH0103 0) | 9 de 20 | 0,54 |
| Atributos | 0 de 20 | 4 de 20 | 1,00 |
| Posicional | 3 de 20 (KH0550 0,039; KH0479 0,028; KH0064 0,039) | 8 de 20 | 0,73 |

Para casi todos los registros del top, un modelo con las mismas cantidades en otro orden funciona igual de bien o mejor. Los métodos premian valores redondos repetidos (40, 60, 120, 400…) y colores frecuentes (W, AB), no la estructura de Huánuco.

KH0550 es el único registro con p de mezcla ≤ 0,05 y p_esp < 0,05 a la vez, y solo en el posicional (q 0,50).

## Correlaciones de Spearman

Se calculan con orientación mayor = mejor: el método global va con el signo cambiado. n es el número de registros en común.

| | Global | Atributos | Posicional | Firma v2 (n = 90) | LR v3 (n = 242) |
|---|---|---|---|---|---|
| Global | 1 | 0,46 | 0,27 | −0,06 | 0,14 |
| Atributos | 0,46 | 1 | 0,83 | −0,17 | −0,19 |
| Posicional | 0,27 | 0,83 | 1 | −0,11 | −0,23 |

v2 y v3 se correlacionan entre sí con 0,38. Los métodos de Loren no se parecen a nuestras firmas, y el de atributos y el posicional van algo en contra.

Correlación con la distancia entre el largo del registro y 26:

| Método | Spearman |
|---|---|
| Atributos | −0,35 |
| Posicional | −0,56 |
| v3 | 0,31 |
| Global | 0,42 |

Los métodos de atributos y posicional premian sobre todo tener cerca de 26 cuerdas. En el global, la mitad del top 50 tiene 20 cuerdas o menos, mientras que la mediana del corpus es 32.

## Consenso

La regla: top 10 en al menos 3 de 4 familias (loren_global_filtrado, loren_atributos_filtrado, v2 con su puesto oficial y v3). Los empates en el puesto 10 cuentan.

**Ningún registro cumple.** Tres quedan en el top 10 de dos familias:

| KH | Familias | Valores |
|---|---|---|
| KH0250 (QU0243) | Loren global (8.º) y Loren atributos (7.º) | Global: p mezcla 0,386, p_esp 0,49. Atributos: p 1, p_esp 1. v2 no lo evalúa (grupos con valores vacíos). En v3 es el 216.º (p 0,23). |
| KH0480 (QU0465, Pachacamac) | v2 (5.º) y v3 (8.º) | v2: p 0,0017, q 0,034, p_esp 0,05 (matriz de robustez). v3: p 0,020, q 0,19, p_esp 0,94. En Loren es el 388.º en global y el 274.º en atributos. |
| KH0168 (QU0164, Ica) | v2 (6.º) y v3 (7.º) | v2: p 0,026, q 0,32. v3: p 0,025, q 0,21, p_esp 0,006. En Loren es el 196.º en global y el 173.º en atributos. |

Los dos candidatos que comparten v2 y v3 no aparecen en los métodos de Loren. El único que comparten los dos métodos de Loren no pasa ni sus mezclas ni los modelos permutados.

## Advertencias

1. **Valores absolutos, sin escala.** Los métodos comparan 400 con 400, no proporciones. Un quipu que registre lo mismo en otra unidad o escala no se parece, y uno con muchas cuerdas de 40 o 60 se parece por casualidad. Nuestras firmas comparan proporciones de las sumas por grupo.
2. **Emparejamiento voraz.** El método de atributos toma la pareja más barata primero, sin buscar el emparejamiento óptimo, y no mira el orden. Por eso las mezclas no pueden validarlo y hay empates frecuentes (triple en el puesto 10).
3. **La cobertura posicional de Loren solo mide el largo.** Por eso el adaptador usa otro puntaje (1 − costo medio por posición). Aun así, ese puntaje depende mucho de tener cerca de 26 cuerdas.
4. **El método global favorece registros cortos:** la mediana del top 50 es de 20 cuerdas. El costo se divide por el largo mayor y una sustitución mala se reemplaza por dos huecos baratos (0,65 cada uno).
5. **El color se compara por igualdad exacta del código** («W:KB» ≠ «W»), sin agrupar colores parecidos.
6. **Mezclas:** solo 100 por registro, así que el p mínimo es 0,0099. Con unos 570 registros, BH exige p muy bajos. Hacen falta más mezclas para afirmar algo sobre el método posicional.
7. **Bloques de Loren:** su E3 (cuerda 25) y L3 (cuerda 26) son nuestros grupos 6 y 7. La correspondencia se comprueba al cargar el modelo.

## Archivos

- `adapters/loren/patternMatcher.js`: código de Loren sin cambios, con un encabezado de crédito.
- `adapters/loren/huanuco_reference.json`: el modelo de Loren.
- `adapters/loren/comun.mjs`: carga, filtros, puntajes y grupos del modelo.
- `adapters/loren/export_metodos.mjs`: escribe `adapters/loren/metodos/loren_{global,atributos,posicional}_{original,filtrado}.json` con el formato común. Tarda unos 2,4 s.
- `adapters/loren/validar_loren.mjs`: mezclas, especificidad, correlaciones y consenso. Tarda unos 137 s con 2 hilos.
- `results/loren/validacion.json`, `results/loren/correlaciones.json`, `results/loren/consenso.json` y `results/loren/ranking_loren.csv` (todas las fichas).

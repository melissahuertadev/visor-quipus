# Fase 6 · Estructura de sumas y quipus en conjunto

Script: `v3/sumas.py` (semilla 1549). Solo corpus Open Quipu. Tiempo: 268 s (parte 1 69 s, parte 2 13 s, LR 186 s).

## Pruebas declaradas

**Parte 1 · grafo de relaciones de suma (por registro).**
- Unidad: registro KH. Colgantes = cuerdas de nivel 1 de `quipu/load.py` (sin no colgantes ni grupo 0), en orden registrado.
- Objetivos: toda cuerda del registro con valor ≥ 10 (cualquier nivel: colgantes, subsidiarias, nivel < 0, cuerdas superiores T, TPA, M…, grupo 0).
- Relación: el valor del objetivo es igual (exacto; ±2 % como sensibilidad) a la suma de una corrida contigua de ≥ 2 colgantes, sin vacíos, con ≥ 2 valores distintos de cero, que no contiene al objetivo. Un grupo registrado completo es una corrida; se informa aparte cuántas relaciones caen sobre grupos completos.
- Profundidad: un objetivo explicado tiene profundidad 1 + la mayor profundidad de los colgantes de su corrida (los colgantes no explicados valen 0). 1 = suma simple, 2 = suma de subtotales, 3 = subtotal → bloque → total. Como los sumandos son menores que el total, el grafo no tiene ciclos.
- Estadísticos: R = número de objetivos explicados (exacto); D = profundidad máxima. Jerarquía: estadístico lexicográfico (D, R).
- Nulo: 200 mezclas dentro del registro de los valores de los colgantes de nivel 1 (las demás cuerdas, incluidas las superiores, quedan fijas). p = (1 + mezclas ≥ real) / 201.
- Registros evaluados: ≥ 4 colgantes con valor. BH sobre p_jerarquía y sobre p_R; significativo si q < 0,1.
- Corpus: suma de R, registros con D ≥ 2 y con D ≥ 3, real frente a la distribución de las 200 réplicas conjuntas.

**Parte 2 · conjuntos que el corpus vincula.**
- Vínculos (siempre mismo museo en Medium): (a) mismo número de museo normalizado (sin sufijo de una letra: 31.37.2.a = 31.37.2.b) o la misma ficha QU; (b) mismo lote: número con puntos de ≥ 3 partes sin la última (64.19.1.2 ~ 64.19.1.3), o mismas letras de catálogo, misma procedencia y números a ≤ 25 (VA47069 ~ VA47092); (c) nota explícita: una frase de las notas que nombra a otro quipu (AS/UR) junto a attach/tied/joined/linked/connected/associated/match/wrapped/rolled together/same museum number/part of a set/stored with. Números de museo vacíos, «unnumbered», «s/n» o «none» no vinculan.
- Conjuntos: pares vinculados directamente y tríos conexos (≥ 2 vínculos entre los tres).
- Total de un quipu: suma de sus colgantes de nivel 1 con valor; se usa solo con ≥ 3 valores y ≤ 30 % de vacíos.
- S1 (pares): mayor/menor = 2000/1880 ± 2 %.
- S2 (pares): mayor/menor = una razón de bloques del modelo ± 2 %: 2000:1880, 1500:1380, 1500:500, 1380:500.
- S3 (pares y tríos): la suma de los totales = 1, 2 o 4 × 10^k ± 2 % (1000, 2000, 4000 a cualquier escala).
- S4 (tríos): el total de un miembro = suma de los otros dos ± 2 % (total = bloque + bloque entre quipus).
- S5 (tríos): algún par del trío cumple S1.
- Nulo: conjuntos al azar del mismo tamaño del mismo museo (corpus entero si el museo tiene < 10 quipus con total), 1000 sorteos; p de un conjunto que encaja = (1 + sorteos que encajan) / 1001. Corpus: número de conjuntos que encajan frente a 1000 réplicas conjuntas.
- LR: LR v3 (variante original, universo principal κ = 150 con color, K = 4) de cada miembro; LR del conjunto concatenado en orden KH (grupos separados) solo para los conjuntos que encajan, los lotes citados en FINDINGS y los que tienen un miembro del top 10 (por tiempo).

## Parte 1 · relaciones de suma

Registros evaluados: 534.

| Medida | Real | Mezclas (media) | Mezclas p95 | p |
|---|---|---|---|---|
| R_total | 7966 | 6946,2 | 7103,2 | 0,005 |
| R_total_2pct | 10865 | 9752,5 | 9919,1 | 0,005 |
| registros_D>=2 | 259 | 235,0 | 245,0 | 0,005 |
| registros_D>=3 | 180 | 151,3 | 160,0 | 0,005 |

Registros con jerarquía significativa (BH q < 0,1 sobre p_jerarquía): **0**. Con más relaciones que sus mezclas (q_R < 0,1): **0**.

Con p ≤ 0,05: 52 registros en jerarquía y 71 en R (esperado por azar ≈ 26,7). Con el p mínimo posible (1/201) en jerarquía: 13. Con 200 mezclas, BH sobre 534 registros solo da q < 0,1 si al menos 27 registros tienen ese p mínimo.

Los 15 registros con menor p de jerarquía (ninguno pasa BH si q ≥ 0,1):

| KH | Procedencia | Colgantes | R (mezclas) | D (mezclas) | Grupo completo | p_jer | q_jer | p_R | q_R | R ±2 % (mezclas) |
|---|---|---|---|---|---|---|---|---|---|---|
| KH0065 | Hacienda Ullujalla y Callengo | 21 | 8 (1,9) | 3 (1,0) | 0 | 0,005 | 0,204 | 0,005 | 0,116 | 14 (6,0) |
| KH0080 | — | 140 | 20 (3,6) | 4 (1,3) | 1 | 0,005 | 0,204 | 0,005 | 0,116 | 22 (5,0) |
| KH0093 | — | 16 | 12 (5,5) | 4 (1,7) | 0 | 0,005 | 0,204 | 0,005 | 0,116 | 14 (7,1) |
| KH0193 | Nazca | 219 | 66 (23,1) | 6 (2,7) | 0 | 0,005 | 0,204 | 0,005 | 0,116 | 71 (33,5) |
| KH0379 | Valle de Ica Hacienda Callango Ocucaje | 102 | 2 (0,1) | 1 (0,1) | 0 | 0,005 | 0,204 | 0,005 | 0,116 | 4 (0,2) |
| KH0468 | Ica/Pisco | 864 | 149 (40,5) | 7 (3,0) | 0 | 0,005 | 0,204 | 0,005 | 0,116 | 191 (82,0) |
| KH0506 | Incahuasi | 273 | 39 (15,1) | 5 (1,8) | 0 | 0,005 | 0,204 | 0,005 | 0,116 | 134 (111,0) |
| KH0566 | Ullujaya, Ocucaje, Ica | 82 | 7 (1,6) | 3 (0,9) | 0 | 0,005 | 0,204 | 0,005 | 0,116 | 14 (15,6) |
| KH0013 | — | 85 | 4 (0,7) | 3 (0,5) | 0 | 0,005 | 0,204 | 0,010 | 0,166 | 4 (0,7) |
| KH0137 | Ica | 70 | 18 (8,4) | 6 (2,0) | 0 | 0,005 | 0,204 | 0,010 | 0,166 | 41 (28,4) |
| KH0250 | Leymebamba | 20 | 5 (1,6) | 2 (0,8) | 0 | 0,005 | 0,204 | 0,015 | 0,210 | 5 (1,9) |
| KH0503 | Incahuasi | 79 | 28 (21,4) | 7 (3,6) | 1 | 0,005 | 0,204 | 0,025 | 0,275 | 43 (38,2) |
| KH0087 | — | 93 | 2 (0,9) | 2 (0,8) | 1 | 0,005 | 0,204 | 0,100 | 0,542 | 3 (1,4) |
| KH0161 | Pachacamac | 88 | 18 (9,9) | 5 (2,8) | 2 | 0,010 | 0,313 | 0,005 | 0,116 | 32 (24,0) |
| KH0306 | Huaquerones | 32 | 7 (1,9) | 3 (1,2) | 0 | 0,010 | 0,313 | 0,010 | 0,166 | 7 (2,3) |

## Parte 2 · conjuntos vinculados por el corpus

Vínculos: 875 pares (mismo museo). Conjuntos evaluables (todos con total): 617 pares y 3483 tríos.

| Prueba | Conjuntos | Encajan (real) | Nulo (media) | Nulo p95 | p |
|---|---|---|---|---|---|
| S1 | 617 | 11 | 6,53 | 11,0 | 0,062 |
| S2 | 617 | 26 | 22,40 | 30,0 | 0,255 |
| S3 | 4100 | 155 | 185,64 | 207,0 | 0,990 |
| S4 | 3483 | 58 | 47,97 | 60,0 | 0,094 |
| S5 | 3483 | 133 | 98,02 | 114,0 | 0,001 |

Conjuntos que encajan en al menos una prueba: 358; con q < 0,1 en alguna: 0 (BH dentro de cada prueba).

| Miembros | Totales | Pruebas que cumple (p; q) | Motivo del vínculo | LR v3 miembros (puesto) | LR conjunto |
|---|---|---|---|---|---|
| KH0147 + KH0451 | 6646 + 6301 = 12947 | S1 (0,006; 0,890), S2 (0,029; 1,000) | mismo lote (rango de catálogo) | KH0147: -23,14 (165), KH0451: -152,61 (239) | -22,65 |
| KH0177 + KH0458 | 200 + 187 = 387 | S1 (0,006; 0,890), S2 (0,043; 1,000) | mismo lote (rango de catálogo) | KH0177: — (—), KH0458: — (—) | — |
| KH0124 + KH0480 | 424 + 401 = 825 | S1 (0,007; 0,890), S2 (0,040; 1,000) | mismo lote (rango de catálogo) | KH0124: — (—), KH0480: 0,41 (8) | 0,33 |
| KH0130 + KH0157 + KH0158 | 556 + 440 + 127 = 1123 | S4 (0,007; 1,000) | mismo lote (rango de catálogo); mismo número de museo | KH0130: — (—), KH0157: -13,58 (102), KH0158: — (—) | -8,26 |
| KH0072 + KH0074 + KH0075 | 28 + 484 + 453 = 965 | S4 (0,008; 1,000), S5 (0,032; 1,000) | misma ficha QU; mismo número de museo; nota explícita | KH0072: — (—), KH0074: — (—), KH0075: — (—) | -24,86 |
| KH0113 + KH0141 + KH0166 | 787 + 2875 + 2118 = 5780 | S4 (0,009; 1,000) | mismo lote (rango de catálogo) | KH0113: -9,95 (72), KH0141: -12,40 (90), KH0166: — (—) | -5,01 |
| KH0070 + KH0071 + KH0073 | 81 + 53 + 134 = 268 | S4 (0,010; 1,000) | nota explícita | KH0070: — (—), KH0071: — (—), KH0073: -17,67 (129) | -10,32 |
| KH0147 + KH0167 + KH0450 | 6646 + 146 + 6511 = 13303 | S4 (0,010; 1,000) | mismo lote (rango de catálogo) | KH0147: -23,14 (165), KH0167: — (—), KH0450: -20,63 (153) | -8,76 |
| KH0151 + KH0166 + KH0177 | 1961 + 2118 + 200 = 4279 | S4 (0,010; 1,000), S5 (0,032; 1,000) | mismo lote (rango de catálogo) | KH0151: — (—), KH0166: — (—), KH0177: — (—) | -7,92 |
| KH0074 + KH0075 | 484 + 453 = 937 | S1 (0,011; 0,890), S2 (0,033; 1,000) | misma ficha QU; mismo número de museo; nota explícita | KH0074: — (—), KH0075: — (—) | -29,28 |
| KH0157 + KH0179 | 440 + 419 = 859 | S1 (0,011; 0,890), S2 (0,048; 1,000) | mismo lote (rango de catálogo) | KH0157: -13,58 (102), KH0179: — (—) | -14,02 |
| KH0117 + KH0129 + KH0141 | 15196 + 12045 + 2875 = 30116 | S4 (0,011; 1,000) | mismo lote (rango de catálogo) | KH0117: — (—), KH0129: -4,48 (30), KH0141: -12,40 (90) | -5,91 |
| KH0117 + KH0137 + KH0162 | 15196 + 15647 + 624 = 31467 | S4 (0,011; 1,000) | mismo lote (rango de catálogo) | KH0117: — (—), KH0137: -61,32 (221), KH0162: — (—) | -14,01 |
| KH0117 + KH0137 + KH0188 | 15196 + 15647 + 400 = 31243 | S4 (0,011; 1,000) | mismo lote (rango de catálogo) | KH0117: — (—), KH0137: -61,32 (221), KH0188: -4,89 (33) | -5,81 |
| KH0123 + KH0129 + KH0137 | 27754 + 12045 + 15647 = 55446 | S4 (0,011; 1,000) | mismo lote (rango de catálogo) | KH0123: -13,99 (108), KH0129: -4,48 (30), KH0137: -61,32 (221) | -7,10 |
| KH0179 + KH0461 + KH0474 | 419 + 1667 + 1269 = 3355 | S4 (0,011; 1,000) | mismo lote (rango de catálogo) | KH0179: — (—), KH0461: -19,72 (144), KH0474: -135,95 (238) | -14,63 |
| KH0151 + KH0166 | 1961 + 2118 = 4079 | S1 (0,012; 0,890), S2 (0,039; 1,000), S3 (0,049; 1,000) | mismo lote (rango de catálogo) | KH0151: — (—), KH0166: — (—) | -13,15 |
| KH0036 + KH0039 + KH0040 | 107 + 83 + 188 = 378 | S4 (0,012; 1,000) | mismo número de museo; nota explícita | KH0036: -5,01 (36), KH0039: — (—), KH0040: — (—) | -9,34 |
| KH0037 + KH0038 + KH0040 | 22 + 212 + 188 = 422 | S4 (0,012; 1,000) | mismo número de museo; nota explícita | KH0037: -19,10 (139), KH0038: -17,74 (130), KH0040: — (—) | -17,14 |
| KH0070 + KH0071 + KH0072 | 81 + 53 + 28 = 162 | S4 (0,012; 1,000) | nota explícita | KH0070: — (—), KH0071: — (—), KH0072: — (—) | -13,83 |
| KH0129 + KH0168 + KH0179 | 12045 + 12286 + 419 = 24750 | S4 (0,012; 1,000) | mismo lote (rango de catálogo) | KH0129: -4,48 (30), KH0168: 0,74 (5), KH0179: — (—) | -5,63 |
| KH0131 + KH0154 + KH0188 | 4793 + 4354 + 400 = 9547 | S4 (0,012; 1,000) | mismo lote (rango de catálogo) | KH0131: -37,51 (196), KH0154: — (—), KH0188: -4,89 (33) | -6,45 |
| KH0188 + KH0461 + KH0474 | 400 + 1667 + 1269 = 3336 | S4 (0,012; 1,000) | mismo lote (rango de catálogo) | KH0188: -4,89 (33), KH0461: -19,72 (144), KH0474: -135,95 (238) | -6,62 |
| KH0121 + KH0149 | 2287 + 2438 = 4725 | S1 (0,013; 0,890), S2 (0,041; 1,000) | mismo lote (rango de catálogo) | KH0121: — (—), KH0149: -41,89 (203) | -9,80 |
| KH0160 + KH0456 | 8148 + 8810 = 16958 | S1 (0,013; 0,890), S2 (0,032; 1,000) | mismo lote (rango de catálogo) | KH0160: -24,08 (170), KH0456: — (—) | -21,96 |
| KH0179 + KH0188 | 419 + 400 = 819 | S1 (0,013; 0,890), S2 (0,043; 1,000) | mismo lote (rango de catálogo) | KH0179: — (—), KH0188: -4,89 (33) | -5,16 |
| KH0117 + KH0123 + KH0168 | 15196 + 27754 + 12286 = 55236 | S4 (0,013; 1,000) | mismo lote (rango de catálogo) | KH0117: — (—), KH0123: -13,99 (108), KH0168: 0,74 (5) | -7,95 |
| KH0130 + KH0162 + KH0178 | 556 + 624 + 73 = 1253 | S4 (0,013; 1,000) | mismo lote (rango de catálogo) | KH0130: — (—), KH0162: — (—), KH0178: — (—) | -50,08 |
| KH0131 + KH0154 + KH0157 | 4793 + 4354 + 440 = 9587 | S4 (0,013; 1,000) | mismo lote (rango de catálogo) | KH0131: -37,51 (196), KH0154: — (—), KH0157: -13,58 (102) | -15,77 |
| KH0117 + KH0137 + KH0177 | 15196 + 15647 + 200 = 31043 | S4 (0,014; 1,000) | mismo lote (rango de catálogo) | KH0117: — (—), KH0137: -61,32 (221), KH0177: — (—) | -18,55 |

(Se muestran los 30 de menor p de 358; la lista completa está en `sumas.json`.) Atención: los tríos comparten pares, así que S4 y S5 no son independientes entre conjuntos; el nulo sortea cada trío por separado y subestima la varianza del conteo del corpus (su p es optimista). S5 hereda los pares que cumplen S1.


### Lotes citados en FINDINGS (F9, F16)

| Conjunto | Totales | Vinculado | S1 | S2 | S3 | LR conjunto |
|---|---|---|---|---|---|---|
| KH0123 + KH0168 | 27754 / 12286 | mismo lote (rango de catálogo) | no | no | sí | -9,47 |
| KH0358 + KH0359 | 12487 / 10908 | mismo lote (catálogo); mismo número de museo | no | no | no | -8,65 |
| KH0358 + KH0365 | 12487 / 201 | mismo lote (catálogo); mismo número de museo | no | no | no | -10,18 |
| KH0359 + KH0365 | 10908 / 201 | mismo lote (catálogo); mismo número de museo | no | no | no | -5,53 |
| KH0479 + KH0480 | 439 / 401 | mismo número de museo; nota explícita | no | sí | no | 0,41 |
| KH0479 + KH0481 | 439 / 36 | mismo número de museo | no | no | no | -10,76 |
| KH0479 + KH0482 | 439 / 1104 | mismo número de museo | no | no | no | -10,95 |
| KH0480 + KH0481 | 401 / 36 | mismo número de museo; nota explícita | no | no | no | 0,52 |
| KH0480 + KH0482 | 401 / 1104 | mismo número de museo; nota explícita | no | sí | no | -0,77 |
| KH0481 + KH0482 | 36 / 1104 | mismo número de museo | no | no | no | -82,48 |
| KH0123 + KH0466 | — | sin total utilizable | | | | |
| KH0168 + KH0466 | — | sin total utilizable | | | | |

## Solape con los candidatos v3

Top 10 v3 (LR variante original, universo principal): KH0433, KH0246, KH0424, KH0042, KH0168, KH0568, KH0581, KH0480, KH0104, KH0502.

- Con jerarquía de sumas (q < 0,1): ninguno.
- En algún conjunto vinculado: KH0168, KH0581, KH0480.
- En algún conjunto que encaja: KH0168, KH0480.

Conjuntos con mayor LR combinado (concatenado). Ojo: el orden de concatenación (KH) es arbitrario y la alineación puede cruzar la unión entre quipus; un LR combinado alto con miembros bajos indica una ventana que cruza la unión, no un encaje de totales.

| Miembros | LR conjunto | LR máx. de un miembro | Encaja |
|---|---|---|---|
| KH0159 + KH0162 + KH0168 | 16,84 | 0,74 | no |
| KH0129 + KH0162 + KH0168 | 15,98 | 0,74 | no |
| KH0113 + KH0162 + KH0168 | 15,94 | 0,74 | no |
| KH0137 + KH0162 + KH0168 | 13,67 | 0,74 | no |
| KH0141 + KH0162 + KH0168 | 13,66 | 0,74 | no |

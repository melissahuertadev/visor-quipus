# Criterios preregistrados · firma v3.1 (color corregido + divisiones; corrección posterior al preregistro)

Corrida del 2026-11-28 15:19 con `python3 v3/validar.py` (semilla 1549, 42,3 min). Universo principal: κ = 150, cierres 0,9 / 0,8, con color, 24 variantes; el puesto sale de la variante original. El fondo de cada registro se ajusta con los museos del otro pliegue.

| # | Criterio | Umbral | Resultado | |
|---|---|---|---|---|
| 1 | Cobertura | ≥ 300 registros evaluables | 328 de 584 | **Cumple** |
| 2 | Estabilidad | top 5 comparte ≥ 4 en ≥ 80 % de los universos | 30,6 % de 288 | **No cumple** |
| 3 | Sensibilidad | ≥ 80 % de plantados con ≤ 20 % de vacíos | 53,4 % de 296 | **No cumple** |
| 4 | Especificidad | LR original > mediana de las permutadas en el top 5 | 4 de 5 | **No cumple** |
| 5 | Color | top 5 sigue en el top 10 sin color | 5 de 5 | **Cumple** |

## Qué dice cada uno

**1. Cobertura.** Se pudieron evaluar 328 registros. 217 tienen menos de 6 grupos registrados, y la gramática necesita al menos uno por segmento; 39 tienen más del 30 % de cuerdas vacías en todas sus ventanas.

**2. Estabilidad.** En 30,6 % de los 288 universos (κ 50/150/400 × color sí/no × cierres 0,7/0,6 y 0,9/0,8 × 24 variantes) el top 5 comparte al menos 4 registros con el del universo principal. Por combinación de parámetros (las 24 variantes juntas):

- k50_color_0.7/0.6: 0,0 %
- k50_color_0.9/0.8: 0,0 %
- k50_sincolor_0.7/0.6: 0,0 %
- k50_sincolor_0.9/0.8: 0,0 %
- k150_color_0.7/0.6: 50,0 %
- k150_color_0.9/0.8: 100,0 %
- k150_sincolor_0.7/0.6: 0,0 %
- k150_sincolor_0.9/0.8: 0,0 %
- k400_color_0.7/0.6: 75,0 %
- k400_color_0.9/0.8: 100,0 %
- k400_sincolor_0.7/0.6: 0,0 %
- k400_sincolor_0.9/0.8: 41,7 %

**3. Sensibilidad.** Se plantaron 300 Huánucos dañados (escala ×0,05 a ×1, ruido ±10 %, 0 a 20 % de vacíos, 0 a 2 fusiones o divisiones) dentro de registros reales. Recuperado = el registro queda en el 5 % superior del LR real (LR ≥ -4,07) y su p de mezclas (100) es menor que 0,05. Se recuperó el 53,4 %; solo por el LR, el 61,0 %.

| Vacíos | Plantados | Recuperados |
|---|---|---|
| 0-5% | 92 | 60,9 % |
| 5-10% | 77 | 58,4 % |
| 10-15% | 57 | 49,1 % |
| 15-20% | 70 | 41,4 % |

| Fusiones o divisiones | Plantados | Recuperados |
|---|---|---|
| 0 | 101 | 60,4 % |
| 1 | 100 | 55,0 % |
| 2 | 99 | 44,4 % |

| Escala | Plantados | Recuperados |
|---|---|---|
| 0.05-0.25 | 67 | 56,7 % |
| 0.25-0.5 | 77 | 51,9 % |
| 0.5-1.0 | 156 | 52,6 % |

**4. Especificidad.** Para cada candidato del top 5 se comparó el LR de la variante original con el de las 179 variantes con las mismas sumas en otro orden. p_esp = fracción de permutadas con LR igual o mayor.

| Registro | LR original | Mediana permutadas | p_esp | ¿Supera la mediana? |
|---|---|---|---|---|
| KH0246 | 2,19 | 1,72 | 0,385 | sí |
| KH0104 | 1,80 | -0,73 | 0,061 | sí |
| KH0583 | 0,28 | -2,72 | 0,006 | sí |
| KH0501 | -0,14 | -2,27 | 0,106 | sí |
| KH0433 | -1,22 | -0,82 | 0,648 | no |

En el top 10, 9 de 10 superan la mediana; en todos los evaluables, 192 de 328.

**5. Color.** Puesto de cada candidato del top 5 en el universo principal sin color:

- KH0246: puesto 1
- KH0104: puesto 3
- KH0583: puesto 6
- KH0501: puesto 5
- KH0433: puesto 9

## Top 10 del universo principal

| # | KH | Procedencia | Cuerdas | LR | Mediana 24 var. | Var. > 0 | p | q | p_esp | % universos top 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | KH0246 | Leymebamba | 157 | 2,19 | 2,53 | 24 | 0,005 | 0,143 | 0,386 | 100,0 |
| 2 | KH0104 | — | 89 | 1,80 | 1,98 | 24 | 0,005 | 0,143 | 0,061 | 99,0 |
| 3 | KH0583 | — | 40 | 0,28 | 0,62 | 24 | 0,060 | 0,342 | 0,006 | 77,1 |
| 4 | KH0501 | Incahuasi | 14 | -0,14 | -0,23 | 0 | 0,030 | 0,278 | 0,106 | 82,6 |
| 5 | KH0433 | Huacho | 133 | -1,22 | -3,61 | 0 | 0,035 | 0,307 | 0,648 | 33,0 |
| 6 | KH0568 | — | 30 | -1,41 | -1,27 | 0 | — | — | 0,302 | 47,9 |
| 7 | KH0581 | — | 32 | -1,70 | -0,31 | 12 | 0,030 | 0,278 | 0,346 | 95,8 |
| 8 | KH0502 | Incahuasi | 129 | -2,03 | -4,35 | 0 | 0,127 | 0,456 | 0,022 | 23,6 |
| 9 | KH0290 | — | 28 | -2,21 | -2,39 | 0 | 0,015 | 0,215 | 0,486 | 23,3 |
| 10 | KH0465 | Pisco | 73 | -2,31 | -2,93 | 0 | 0,161 | 0,492 | 0,268 | 36,8 |

## Otras pruebas

- **Mezclas dentro del registro** (200, K = 2, mínimo 20 evaluables): 317 registros con p; 49 con p < 0,05; 0 con q < 0,10 y 0 con q < 0,05 (BH sobre todos los registros con p). Para que la corrida quepa en el tiempo se usó parada secuencial (Besag y Clifford, 1991): una mezcla se corta al llegar a 20 réplicas con LR igual o mayor que el observado y p = 20 / n. Es un p válido y solo toca a los registros con p grande (242 cortados; 75 con las 200 completas). En los plantados se corta al llegar a 5 de 100, que ya da p ≥ 0,05: la decisión «recuperado» es la misma que con las 100.
- **Nulo sintético** (200 quipus generados con los tamaños, valores y colores del fondo, con el número de grupos de un registro real al azar; 184 evaluables): percentil 95 del LR sintético = -10,93, máximo = -3,50. El 29,6 % de los registros reales (97) queda por encima del percentil 95 sintético (se esperaría ~5 % si los reales fueran como el fondo).

Si un criterio no se cumple, se informa como resultado (preregistro).

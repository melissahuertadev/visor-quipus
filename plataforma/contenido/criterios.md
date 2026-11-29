# Criterios preregistrados · firma v3

Corrida del 2026-11-28 14:56 con `python3 v3/validar.py` (semilla 1549, 21,9 min). Universo principal: κ = 150, cierres 0,9 / 0,8, con color, 24 variantes; el puesto sale de la variante original. El fondo de cada registro se ajusta con los museos del otro pliegue.

| # | Criterio | Umbral | Resultado | |
|---|---|---|---|---|
| 1 | Cobertura | ≥ 300 registros evaluables | 242 de 584 | **No cumple** |
| 2 | Estabilidad | top 5 comparte ≥ 4 en ≥ 80 % de los universos | 13,5 % de 288 | **No cumple** |
| 3 | Sensibilidad | ≥ 80 % de plantados con ≤ 20 % de vacíos | 45,6 % de 296 | **No cumple** |
| 4 | Especificidad | LR original > mediana de las permutadas en el top 5 | 4 de 5 | **No cumple** |
| 5 | Color | top 5 sigue en el top 10 sin color | 3 de 5 | **No cumple** |

## Qué dice cada uno

**1. Cobertura.** Se pudieron evaluar 242 registros. 277 tienen menos de 6 grupos registrados, y la gramática necesita al menos uno por segmento; 65 tienen más del 30 % de cuerdas vacías en todas sus ventanas.

**2. Estabilidad.** En 13,5 % de los 288 universos (κ 50/150/400 × color sí/no × cierres 0,7/0,6 y 0,9/0,8 × 24 variantes) el top 5 comparte al menos 4 registros con el del universo principal. Por combinación de parámetros (las 24 variantes juntas):

- k50_color_0.7/0.6: 0,0 %
- k50_color_0.9/0.8: 0,0 %
- k50_sincolor_0.7/0.6: 0,0 %
- k50_sincolor_0.9/0.8: 0,0 %
- k150_color_0.7/0.6: 50,0 %
- k150_color_0.9/0.8: 50,0 %
- k150_sincolor_0.7/0.6: 0,0 %
- k150_sincolor_0.9/0.8: 0,0 %
- k400_color_0.7/0.6: 25,0 %
- k400_color_0.9/0.8: 37,5 %
- k400_sincolor_0.7/0.6: 0,0 %
- k400_sincolor_0.9/0.8: 0,0 %

**3. Sensibilidad.** Se plantaron 300 Huánucos dañados (escala ×0,05 a ×1, ruido ±10 %, 0 a 20 % de vacíos, 0 a 2 fusiones o divisiones) dentro de registros reales. Recuperado = el registro queda en el 5 % superior del LR real (LR ≥ -1,15) y su p de mezclas (100) es menor que 0,05. Se recuperó el 45,6 %; solo por el LR, el 52,3 %.

| Vacíos | Plantados | Recuperados |
|---|---|---|
| 0-5% | 92 | 54,3 % |
| 5-10% | 77 | 51,9 % |
| 10-15% | 57 | 40,4 % |
| 15-20% | 70 | 31,4 % |

| Fusiones o divisiones | Plantados | Recuperados |
|---|---|---|
| 0 | 101 | 51,5 % |
| 1 | 100 | 45,0 % |
| 2 | 99 | 39,4 % |

| Escala | Plantados | Recuperados |
|---|---|---|
| 0.05-0.25 | 67 | 50,7 % |
| 0.25-0.5 | 77 | 45,5 % |
| 0.5-1.0 | 156 | 42,9 % |

**4. Especificidad.** Para cada candidato del top 5 se comparó el LR de la variante original con el de las 179 variantes con las mismas sumas en otro orden. p_esp = fracción de permutadas con LR igual o mayor.

| Registro | LR original | Mediana permutadas | p_esp | ¿Supera la mediana? |
|---|---|---|---|---|
| KH0246 | 4,31 | 3,19 | 0,352 | sí |
| KH0433 | 2,80 | 3,66 | 0,737 | no |
| KH0581 | 1,57 | 0,73 | 0,324 | sí |
| KH0042 | 1,43 | 1,29 | 0,453 | sí |
| KH0104 | 0,62 | -0,39 | 0,190 | sí |

En el top 10, 8 de 10 superan la mediana; en todos los evaluables, 139 de 242.

**5. Color.** Puesto de cada candidato del top 5 en el universo principal sin color:

- KH0246: puesto 1
- KH0433: puesto 8
- KH0581: puesto 12
- KH0042: puesto 23
- KH0104: puesto 3

## Top 10 del universo principal

| # | KH | Procedencia | Cuerdas | LR | Mediana 24 var. | Var. > 0 | p | q | p_esp | % universos top 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | KH0246 | Leymebamba | 157 | 4,31 | 4,52 | 24 | 0,005 | 0,109 | 0,352 | 100,0 |
| 2 | KH0433 | Huacho | 133 | 2,80 | 0,39 | 12 | 0,025 | 0,208 | 0,737 | 41,7 |
| 3 | KH0581 | — | 32 | 1,57 | 3,05 | 24 | 0,015 | 0,159 | 0,324 | 95,8 |
| 4 | KH0042 | Pachacamac | 108 | 1,43 | -1,14 | 12 | 0,010 | 0,137 | 0,453 | 20,8 |
| 5 | KH0104 | — | 89 | 0,62 | 0,92 | 24 | 0,005 | 0,109 | 0,190 | 85,4 |
| 6 | KH0449 | Ica/Pisco | 95 | 0,25 | 0,61 | 24 | 0,040 | 0,266 | 0,045 | 36,5 |
| 7 | KH0168 | Ica | 80 | 0,17 | -0,99 | 12 | 0,025 | 0,208 | 0,006 | 21,5 |
| 8 | KH0480 | Pachacamac | 72 | 0,00 | 0,45 | 18 | 0,020 | 0,186 | 0,939 | 47,6 |
| 9 | KH0424 | Hda. Huando, Chancay | 51 | -0,10 | -0,20 | 6 | 0,183 | 0,517 | 0,212 | 20,1 |
| 10 | KH0568 | — | 30 | -0,12 | -0,00 | 11 | — | — | 0,290 | 58,3 |

## Otras pruebas

- **Mezclas dentro del registro** (200, K = 2, mínimo 20 evaluables): 234 registros con p; 40 con p < 0,05; 0 con q < 0,10 y 0 con q < 0,05 (BH sobre todos los registros con p). Para que la corrida quepa en el tiempo se usó parada secuencial (Besag y Clifford, 1991): una mezcla se corta al llegar a 20 réplicas con LR igual o mayor que el observado y p = 20 / n. Es un p válido y solo toca a los registros con p grande (173 cortados; 61 con las 200 completas). En los plantados se corta al llegar a 5 de 100, que ya da p ≥ 0,05: la decisión «recuperado» es la misma que con las 100.
- **Nulo sintético** (200 quipus generados con los tamaños, valores y colores del fondo, con el número de grupos de un registro real al azar; 159 evaluables): percentil 95 del LR sintético = -9,08, máximo = 0,59. El 28,1 % de los registros reales (68) queda por encima del percentil 95 sintético (se esperaría ~5 % si los reales fueran como el fondo).

Si un criterio no se cumple, se informa como resultado (preregistro).

# Coincidencias por umbral, condicionadas a las mezclas evaluables

Generado por `analysis/explore/umbral_condicionado.py` (500 mezclas, semilla 1549, 103 registros evaluables; 26 s).

El conteo de `run.py` cuenta como «no alcanza» las mezclas que no se pueden puntuar (el 35 % de las mezclas de los
registros evaluables), lo que baja la media de las mezclas e infla el exceso. Aquí se usa la misma regla que el p por
registro: para cada registro, la parte de sus mezclas evaluables que alcanza el umbral; el p sale de la suma de esas
probabilidades (Poisson-binomial). La columna «anterior» repite la convención de `run.py` y `results/top.md`.

| Umbral | Reales | Media de mezclas (anterior) | p (anterior) | Media de mezclas (condicionada) | p (condicionado) |
|---|---|---|---|---|---|
| 5.º puesto (0.667) | 9 | 3.8 | 0.004 | 4.3 | 0.0082 |
| 0,55 | 75 | 47.9 | 0.002 | 62.2 | 0.0002 |
| 0,60 | 40 | 25.8 | 0.002 | 30.7 | 0.0053 |
| 0,65 | 12 | 6.9 | 0.006 | 7.7 | 0.0435 |
| 0,70 | 1 | 1.4 | 0.872 | 1.4 | 0.8788 |

El control negativo (Huánuco 12.º de 21 frente a modelos falsos) usa la misma convención para Huánuco y para los
falsos, así que su lectura no cambia. El umbral del 5.º puesto sale de los propios datos: su p no es una prueba
independiente.

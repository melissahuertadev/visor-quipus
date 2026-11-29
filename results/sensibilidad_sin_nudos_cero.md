# Sensibilidad: una cuerda sin nudos vale 0

Variante **declarada**, no reemplaza el resultado oficial. Las bases piden no contar una cuerda vacía como cero, y así está hecho el análisis oficial: una cuerda sin nudos (`value_status = no_knots`) es un dato que falta. La organización respondió en el canal del evento que «sin nudos = 0». Como las dos fuentes no coinciden, corrimos la misma regla (firma v2, 500 mezclas por registro, 20 modelos falsos) con las dos lecturas. `omitted_knots` e `invalid_contribution` siguen siendo vacíos en las dos.

En el corpus, 12.724 de las 37.526 colgantes de nivel 1 de Medium no tienen valor; ninguna tiene valor 0.

## Cifras

| | Oficial (sin nudos = vacío) | Variante (sin nudos = 0) |
|---|---|---|
| Registros evaluados | 103 de 584 | 294 de 584 |
| No evaluados | 277 (menos de 6 grupos) + 204 (vacíos) | 277 + 13 |
| Coincidencias reales frente a la media de las mezclas (umbral del 5.º puesto) | 9 frente a 3,8 · p 0,004 | 15 frente a 10,6 · p 0,086 |
| Umbral fijo 0,60 | 40 frente a 25,8 · p 0,002 | 106 frente a 116,2 · p 0,98 |
| Registros con p < 0,05 / q < 0,1 | 13 / 3 | 21 / 0 |
| Huánuco frente a 20 modelos falsos | 12.º de 21 | 1.º de 21 (exceso 5,7; falsos −6,3 a 3,1) |

Lectura: contando las cuerdas sin nudos como 0 entran casi el triple de registros, el exceso general sobre las mezclas deja de ser significativo, y el que queda es más propio de Huánuco que de cualquier receta falsa. En la variante ningún registro llega a q < 0,1 (en la oficial, 3).

## Candidatos

Los cinco candidatos siguen superando a sus propias mezclas con las dos lecturas:

| Registro | Oficial: puesto · p | Variante: puesto · p |
|---|---|---|
| KH0008 | 1 · 0,007 | 2 · 0,006 |
| KH0480 (Pachacamac) | 5 · 0,007 | 8 · 0,032 |
| KH0408 | 8 · 0,002 | 12 · 0,002 |
| KH0494 (Incahuasi) | 10 · 0,002 | 15 · 0,002 |
| KH0131 (Ica) | 11 · 0,002 | 16 · 0,006 |

Primeros diez de la variante (p de la mezcla): KH0246 Leymebamba 0,002 · KH0008 0,006 · KH0568 0,010 · KH0049 Costa Sur 0,038 · KH0243 Leymebamba 0,012 · KH0536 Pachacamac 0,044 · KH0006 0,018 · KH0480 Pachacamac 0,032 · KH0321 0,038 · KH0424 Hda. Huando, Chancay 0,008.

El primero pasa a ser KH0246, de Leymebamba, uno de los pocos lugares de la sierra del corpus; la organización señala que los pares tipo 400 + 400 son propios de un plan serrano.

Archivos: `results/sensibilidad_sin_nudos_cero/` (`top.md`, `ranking.csv`, `validacion.json`).

## Cómo correrlo

```sh
cd analysis
python3 run.py --data data/open-quipu --reps 500 --sin-nudos-cero --out ../results/sensibilidad_sin_nudos_cero
```

Sin `--sin-nudos-cero` la regla es la oficial (verificado: mismos 103 registros, 9 frente a 3,8 y 12.º de 21). Con `--out` no se toca `analysis/viewer/data.json`. La variante tarda unos 15 minutos (500 mezclas sobre 294 registros).

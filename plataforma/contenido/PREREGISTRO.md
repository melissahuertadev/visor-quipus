# Preregistro · firma v3

Escrito el sábado 28-nov-2026 antes de correr la v3 sobre el corpus. Plan completo: `docs/PLAN_FIRMA_V3.md`.

## Datos
Solo Open Quipu (Medium para estructura; Large para la tabla de colores) y la ficha QU1001 con sus variantes documentales (extracto de la visita de 1549 y presentación de Rojas). Mismos filtros que v2: colgantes de nivel 1, sin no colgantes (T, TPA, M, K, PA, X, A–F), sin grupo 0. Un vacío nunca es cero.

## Modelo
- **Unidades:** grupos registrados (`okr_group_id`).
- **Alineación:** cada segmento del modelo toma 1, 2 o 3 grupos contiguos. Prior bajo H: 0,7 / 0,2 / 0,1.
- **Disposiciones:** la de la ficha [1 2][3 4](otros)[6][7] y la contigua [1 2 6][3 4 7], con prior 0,5 cada una.
- **Variantes de sumas (12):** plata 60 | 120 (grupo 3: 800 | 860) × sal 40 | 60 | 50 (grupo 4: 580 | 600 | 590) × oro 120 | 116 (grupo 3 −4).
- **Grupo 5:** presente (hueco de 1 a 3 grupos entre 4 y 6) o ausente (hueco 0). Cruzado con las 12 variantes da 24.
- **Puntaje:** razón de verosimilitud (log) contra un modelo de fondo ajustado al corpus. Cinco términos:
  1. proporciones de las sumas: Dirichlet H con concentración κ frente a Dirichlet de fondo;
  2. proporciones de tamaños: κ_s = 20 frente al fondo;
  3. cierres de una cuerda con valores iguales: P_H 0,9 / 0,8 frente a las tasas del fondo;
  4. pares iguales dentro de segmentos: P_H = tasa en QU1001 frente a la del fondo;
  5. color: relación «mismo color dominante» entre segmentos, con P_H = 0,65 frente al fondo; se omite en la variante sin color.
- **Puntaje del registro:** media log-exp sobre todas las alineaciones permitidas (castiga solo a los quipus grandes con muchas alineaciones) y sobre los dos sentidos de lectura (prior 0,5).
- **Vacíos:** imputación por Monte Carlo desde la distribución de valores del fondo (K = 8) y media log-exp. Una alineación con más del 30 % de cuerdas vacías en la ventana no se evalúa.
- **Fondo:** se ajusta en validación cruzada por museo (dos pliegues). El fondo de un registro nunca incluye su propio museo.

## Multiverso (todas las combinaciones)
κ ∈ {50, 150, 400} × color {con, sin} × variante {24} × P_H de cierres {0,7 / 0,6 ; 0,9 / 0,8}.

## Pruebas
- **p por registro:** mezcla dentro del registro (200), condicional, con mínimo 20 mezclas evaluables.
- **p_esp:** frente a variantes con las sumas permutadas (179 permutaciones de la variante original).
- **Nulo sintético:** 200 quipus generados por el fondo, del mismo número de grupos.
- **Huánucos plantados:** 300 inserciones de una variante al azar, con escala al azar (×0,05 a ×1), ruido de ±10 % en los valores, 0 a 20 % de vacíos y 0 a 2 fusiones o divisiones de grupos, dentro de registros reales al azar.
- **BH** sobre todos los registros evaluados.

## Criterios de éxito
1. Cobertura: al menos 300 registros evaluables.
2. Estabilidad: el top 5 comparte al menos 4 miembros en el 80 % de los universos del multiverso.
3. Sensibilidad: se recupera al menos el 80 % de los plantados con hasta 20 % de vacíos (recuperado = el registro con el plantado queda en el 5 % superior de su LR y supera a sus mezclas).
4. Especificidad: en los candidatos, Huánuco tiene un LR mayor que la mediana de las variantes con sumas permutadas.
5. Ningún candidato del top 5 depende solo del color (sigue en el top 10 sin color).

Si un criterio falla, se reporta como resultado.

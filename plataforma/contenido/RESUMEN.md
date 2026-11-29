# Resumen del loop de investigación

Viernes 27-nov 23:57 → sábado 28-nov 08:15 (America/Lima). 9 iteraciones, ~30 subagentes, 30 hallazgos (`FINDINGS.md`, F0–F30), un script reproducible por hallazgo en `explore/`. Solo se usó el corpus oficial Open Quipu (edición Medium, 600 fichas) y la ficha QU1001.

## Qué es QU1001

La ficha de referencia de la organización: la reconstrucción moderna, de Alejo Rojas, del quipu que los chupaychu de Huánuco leyeron en la visita de 1549 (Juan de Mori y Hernando Alonso Malpartida; publicada por Helmer). 26 cuerdas colgantes y 2 subsidiarias en 7 grupos; servicios estatales (800 + 700) + 500 = 2.000 y locales (800 + 580) + 500 = 1.880. No es un quipu arqueológico ni tiene código KH. Su espaciado es ilustrativo (bases) y sus colores son elecciones de la reconstrucción: el testimonio de 1549 no registra colores.

## Hallazgos confirmados

1. **Hay estructura, pero no es propia de Huánuco.** El corpus da más coincidencias que sus mezclas (umbral del 5.º puesto: 9 vs 3,8, p 0,004 [F25]; umbral 0,60: 40 vs 25,8, p 0,002 [F13]), y 20 modelos falsos con las mismas sumas en otro orden dan un exceso parecido (Huánuco 12.º de 21 [F10]).
2. **Cuatro candidatos condicionales, ninguno resiste los 8 ataques** [F23]:
   - KH0494 (Incahuasi): supera 2.000 mezclas (q 0,034) y es específico (p_esp 0,033); sin color pierde la especificidad (0,139); al límite con la mezcla por grupos (0,045). Es el único de su lote que valida [F19].
   - KH0008 (sin procedencia): específico (0,017) aun sin color, pero sin color pierde la ventaja sobre sus mezclas (p 0,535); coincide en 1 de 6 proporciones.
   - KH0480 (Pachacamac, objeto VA 42607): resiste color grueso y mezcla por grupos; especificidad en el límite (0,050).
   - KH0131 (Ica): resiste color grueso; especificidad en el límite; 11 colgantes.
3. **La especificidad descansa en el color** del modelo, que no viene de la fuente documental [F25, F27, F28].
4. **El control positivo falla**: los quipus administrativos conocidos (Puruchuco, Incahuasi, Santa) no puntúan ni validan más que el resto [F11].

## Rechazado (útil para el pitch)

Duplicados en el top [F1]; cuerdas que suman un bloque [F6]; co-ocurrencia de motivos de Huánuco [F15]; subsidiarias pequeñas como motivo propio [F21]; efecto Incahuasi [F18]; sesgo del registrador [F20]; dependencia de nudos dudosos [F16]; pistas sin color (KH0164, KH0507, KH0104) [F29].

## Errores encontrados y corregidos

Cuerdas superiores contadas como colgantes [F2]; mezclas no evaluables contadas a favor (35 → 13 validados) [F8]; grupo 0 [F7]; conteo global del top 5 [F25]; registros sin p mostrados como validados en el visor [F22]; afirmaciones falsas en textos («no hay exceso global», «colores ilustrativos», «4 específicos», autor de la visita) [F4, F13, F22, F27, F28].

## Límites

277 registros no evaluables (sin posición medida para re-agrupar) [F12]; faltan KH0608–KH0630 de Incahuasi [F18]; los pesos de la firma son una decisión del equipo (por eso se publica la matriz completa).

## Tres frases para las slides

1. «Encontramos estructuras compatibles con Huánuco que superan al azar, y las mostramos con su punto débil: ninguna resiste los ocho ataques.»
2. «La regularidad es real pero general de los quipus: modelos falsos con las mismas sumas en otro orden la reproducen.»
3. «Lo poco que parece propio de Huánuco depende de colores que no están en el testimonio de 1549; eso es lo que habría que decidir con nuevos datos.»

## Entregables

Visor 3D con matriz de ataques · `results/matriz_robustez.md` · `results/fichas/` · `loop/pitch_v3.md` (5 y 3 minutos) · `README.md`.

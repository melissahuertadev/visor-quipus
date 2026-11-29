# Buscador de Huánuco

Hackatón Global del Quipu 2026 · Pregunta principal: **nivel 2** (los cinco quipus que mejor representan el género del modelo), con evidencia de **nivel 3** (pruebas de mezcla y control negativo).

Busca en el corpus Open Quipu (edición Medium, 600 fichas) la firma del quipu de Huánuco de 1549 según la ficha de referencia QU1001 de Alejo Rojas, y dibuja cada quipu en 3D para mostrar qué cuerdas coinciden y qué datos faltan.

## Cómo correrlo

```bash
git clone --depth 1 https://github.com/open-quipu/quipus.git data/open-quipu
python3 run.py --data data/open-quipu --reps 500      # ~2 min, solo librería estándar
cd viewer && python3 -m http.server 8000              # abrir http://localhost:8000/#KH0008
```

Salidas: `results/top.md` (ranking por puntaje entre los validados, con el 6.º para comparar y las categorías; la respuesta final del nivel 2 son los finalistas por robustez de la sección Resultados), `results/ranking.csv` (todos los registros), `results/validacion.json` (mezclas y controles), `viewer/data.json` (visor).

## El modelo

Ficha QU1001 (hackatonquipu.com/bases#modelo): 26 colgantes y 2 subsidiarias, en 7 grupos de espaciado.
- Servicios estatales: (800 + 700) + 500 = 2.000 → grupos 1, 2 y 6.
- Servicios locales: (800 + 580) + 500 = 1.880 → grupos 3, 4 y 7.
- El grupo 5 (68, 40, 40) queda fuera de las sumas.

## La regla (definida antes de recorrer el corpus)

Un registro es una ficha KH; se respeta `recorded_order` (convención: el orden registrado; el invertido se reporta como sensibilidad) y los grupos `okr_group_id > 0`. Se excluyen del nivel 1 las cuerdas que no son colgantes (`okr_classification` T, TPA, M, K, PA, X, A–F): la guía de Open Quipu dibuja las T hacia arriba, y en los candidatos repetían la suma del grupo vecino, lo que inflaba el puntaje. Se prueban todas las ventanas de grupos contiguos en dos disposiciones: la del modelo `[1 2][3 4](otros)[6][7]` y dos bloques contiguos `[1 2 6][3 4 7]`. Cada ventana recibe un puntaje entre 0 y 1:

| Componente | Peso | Qué mide |
|---|---|---|
| Estructura | 0,50 | proporciones de las sumas de grupo frente a 800:700:800:580:500:500; tamaño de los grupos; cierres de una cuerda con el mismo valor; sumas exactas |
| Patrones | 0,25 | pares iguales, series de tres colores, alternancia a-b-a-b, números redondos, subsidiarias pequeñas, cuerdas de color mezclado en los extremos |
| Color | 0,25 | qué grupos comparten color dominante y cuáles contrastan (relacional: no supone que un color es un servicio) |

**Un valor vacío no es cero:** una ventana con un grupo sin suma completa no se evalúa, y el registro se reporta como no evaluado si no tiene ninguna ventana completa.

Una **categoría coincide** si la proporción de su grupo queda a ±5 puntos de la del modelo.

## Validación (nivel 3)

1. **Mezcla por registro:** 500 veces se reordenan las cuerdas de nivel 1 dentro de cada ficha, conservando juntos su valor, color y subsidiarias; los grupos y su espaciado quedan en su lugar. p = parte de las mezclas **evaluables** que igualan o superan el puntaje real. Una mezcla que deja un vacío en un grupo de suma no se puede puntuar y no cuenta; si un registro tiene menos de 20 mezclas evaluables, no tiene p («mezclas insuficientes»). q con Benjamini-Hochberg.
2. **Ranking:** `run.py` ordena por puntaje los registros con p < 0,05. El loop agrega ataques (orden invertido, pesos, mezcla por grupos, tamaño, semillas, especificidad) y de ahí salen los finalistas: ese es el ranking por robustez que responde al nivel 2.
3. **Coincidencias reales vs mezcladas** en todo el corpus, por umbral.
4. **Control negativo:** el mismo método con 20 modelos falsos (las mismas sumas de grupo en otro orden). Si los falsos superan a las mezclas igual que Huánuco, la señal es una regularidad general de los quipus.
5. **Canal secundario:** alineamiento local de la secuencia (Smith-Waterman) contra los valores y colores del modelo, en escalas 1, 1/10 y 10.

Las pruebas del loop de investigación (duplicados, orden invertido, grilla de pesos, mezcla por grupos, tamaño, nulo específico, cuerdas de bloque) están en `loop/FINDINGS.md` con sus scripts en `explore/`.

## Resultados (v2, después de 9 iteraciones del loop; resumen en `loop/RESUMEN.md`)

La firma v2 es exploratoria: se afinó a lo largo del loop mirando los datos. La prueba confirmatoria fue la **firma v3, preregistrada** (`analysis/v3/PREREGISTRO.md`): no cumplió ninguno de sus 5 criterios, y ese es el resultado oficial. La corrección v3.1, posterior y declarada, cumple 2 de 5 (cobertura y color).

- 103 registros evaluables de 584; p calculable en 90; 13 superan a sus propias mezclas (p < 0,05); 3 tienen q < 0,1 (KH0408, KH0494, KH0131).
- Hay más coincidencias que en las mezclas. Contando solo las mezclas que se pueden puntuar (`results/umbral_condicionado.md`): con el umbral del 5.º puesto, 9 frente a 4,3 (p 0,008); con 0,60, 40 frente a 30,7 (p 0,005). La convención anterior de `run.py`, que contaba las mezclas no evaluables como «no alcanza», daba 9 frente a 3,8 y 40 frente a 25,8 e inflaba el exceso. Pero 20 modelos falsos con las mismas sumas en otro orden dan un exceso parecido: **la regularidad es de los quipus en general, no propia de Huánuco**.
- **Ranking por robustez** (`loop/robustez_iter3.md`): seis ataques por candidato (orden invertido, pesos, mezcla por grupos, ajuste por tamaño, tres semillas, especificidad frente a las 179 permutaciones de sumas). Orden original: KH0494, KH0008, KH0480, KH0131, KH0408; 6.º KH0321. **Top 5 condicional tras la revisión arqueológica: KH0494, KH0480, KH0131, KH0408 y KH0321.** KH0008 queda como curiosidad de color (ver abajo).
- Solo 3 de los 13 son específicos de Huánuco frente a las permutaciones (p_esp < 0,05): KH0507, KH0008 y KH0494; KH0480 y KH0131 quedan en el límite (p_esp 0,050).
- **Candidatos condicionales** (`loop/FINDINGS.md`, síntesis tras la iter 5). Ninguno resiste todos los ataques; cada uno se presenta con su punto débil:
  - **KH0494** (Incahuasi): supera 2.000 mezclas (q 0,034) y es específico (p_esp 0,033); depende del color fino y queda al límite con la mezcla por grupos (p 0,045). Su grupo 7 es una sola cuerda, la última (250), que puede ser una cuerda de cierre; Incahuasi fue un centro de almacenes estatales, no una visita de servicios por pueblo.
  - **KH0408** (cerca de Callango, AMNH): grupos cercanos 5 de 6; ataques superados 6 de 8; no es específico (p_esp 0,289) y todas las cuerdas de su ventana son del mismo color, así que el color no informa.
  - **KH0321** (sin procedencia, Museo Temple Radicati): ataques superados 4 de 8; no resiste la mezcla por grupos enteros (p 0,213) ni es específico (p_esp 0,689). Entra como 6.º por robustez al salir KH0008.
  - **Curiosidad de color, fuera del top 5: KH0008** (NMAI, sin procedencia, posible mercado de antigüedades): q 0,034, p_esp 0,017, pero lo distingue solo el color y cae con familias de color gruesas (p 0,45). Sus grupos no vienen del espaciado (21 de sus 32 primeras cuerdas tienen espaciado 0) y sus cuerdas superiores repiten sumas al estilo de una contabilidad jerárquica, otro tipo de registro. Se sacó del top 5 después de la revisión arqueológica.
  - **KH0480** (Pachacamac, objeto VA 42607): resiste el color grueso y la mezcla por grupos; especificidad en el límite (0,050). Es uno de cuatro registros consecutivos del mismo museo y procedencia (KH0479–KH0482): no son evidencias independientes.
  - **KH0131** (Ica): resiste el color grueso; especificidad en el límite; solo 11 colgantes, y los de su ventana valen de 1 a 6, así que casi cualquier reparto encaja; la ventana deja fuera las tres primeras cuerdas, que suman 4.769.
  - Matriz completa de 8 ataques: `results/matriz_robustez.md`. Fichas cuerda por cuerda: `results/fichas/`.
- **Sin color** (los colores de QU1001 vienen de la reconstrucción moderna, no del testimonio de 1549, que no registra colores): KH0494 y KH0480 dejan de ser específicos de Huánuco (p_esp 0,139 y 0,133) y KH0008 deja de superar a sus mezclas (p 0,535); KH0131 resiste, con la especificidad en el límite (0,050). Solo KH0507 supera sus mezclas y es específico sin color, y no resiste la corrección por comparaciones múltiples (F25).
- Con 2.000 mezclas, 6 registros tienen q < 0,1 (KH0008, KH0131, KH0321, KH0408, KH0480, KH0494); con 500, 3.
- Los motivos propios del modelo (cierres gemelos, subsidiarias pequeñas en par igual, alternancia) nunca aparecen juntos en el corpus.
- Ninguna cuerda de las ventanas del top 6 por robustez depende de nudos dudosos (F16), y leer el objeto de Berlín VA 42607 completo no cambia KH0480.
- **Control positivo:** los quipus administrativos conocidos (Puruchuco, Incahuasi, Santa) no puntúan ni validan más que el resto (Fisher p 0,60; permutación p 0,75). La firma no captura por sí sola el género administrativo.
- No se pueden re-agrupar los 277 registros con menos de 6 grupos: el punto de unión de nivel 1 no se midió (vale 0 en 36.394 de 36.396 colgantes).

## Sobre el modelo

QU1001 es la reconstrucción de Alejo Rojas del testimonio de 1549 (visita de Juan de Mori y Hernando Alonso Malpartida, publicada por Marie Helmer, *Travaux de l'IFEA* 5, 1955–56). Varias cifras son elecciones del autor, no lecturas directas: la plata «60 y 60» queda en una cuerda de 60, el oro «3 de cada 100» en 120, la sal «60, 40 o 50» en 40; las subsidiarias 10 y 20 y el grupo 5 no están en las 23 cuerdas del testimonio. El total de 4.000 (cuatro waranqas de los chupaychu) no aparece en el testimonio, aunque la reconstrucción lo usa: el oro en 120 es el 3 % de 4.000. La división estatal/local, los rótulos de cada categoría y la idea de «plan» son lecturas del autor del modelo.

## Uso del corpus

- Fuente: [open-quipu/quipus](https://github.com/open-quipu/quipus), edición Medium (`medium/quipus.sqlite`), basada en OKR 2.1.0 (MIT). Tabla de colores Ascher: `large/csv/okr_ascher_color_dc.csv` (copiada en `data/`).
- Filtro: cuerdas colgantes de nivel 1 por ficha KH (584 registros KH con cuerdas, de 580 fichas QU); se excluyen 1.028 cuerdas no colgantes y 103 con `okr_group_id = 0`; subsidiarias desde `parent_cord_id`.
- Valores: solo `value_status = available`; `no_knots`, `omitted_knots` e `invalid_contribution` cuentan como vacíos.
- Registros no evaluados con la firma: los que tienen menos de 6 grupos y los que no tienen ninguna ventana con sumas completas (ver `results/top.md`).
- Procedencia: la atribuida por cada museo; el corpus no documenta el contexto de excavación. 225 fichas no tienen procedencia; 19 son de Huaquerones (saqueo documentado). No se excluyó ninguna por procedencia: se reporta en cada ficha.
- Fichas repetidas: ningún par de registros comparte la secuencia de valores (con 10 o más valores); QU0294/QU0295 y QU0402/QU0579 coinciden solo porque no tienen ningún valor registrado, y no se evalúan.
- Registrador: los cinco candidatos son registros de Urton (KH0131 también de Ascher); los vocabularios de color difieren entre registradores y la firma no los normaliza.
- No se usaron datos fuera del corpus oficial.

## Uso de herramientas de IA

Claude Code (Anthropic) se usó en todo el proyecto: investigación, análisis (`quipu/`, `run.py`, `v3/`, `explore/`), plataforma y textos. Declaración completa en el README. El equipo revisó la regla, los resultados y los textos, y puede explicar cada módulo.

## Límites

- Los quipus KH0608–KH0630 de Incahuasi no están en el corpus; la posible concentración de casos específicos en Incahuasi no se puede confirmar (Fisher 0,072, post hoc).
- A KH0008 lo distingue de sus mezclas el color de los grupos, no las sumas; por eso quedó como curiosidad de color.
- El umbral del 5.º puesto sale de los propios datos: el p de «9 frente a 4,3» no es una prueba independiente.
- Las mezclas tienen algo menos de ventanas completas que el registro real (los vacíos reales están agrupados y al mezclar se reparten): el p por registro es algo anti-conservador; el efecto es probablemente pequeño (mediana de la razón de ventanas, 1,0).
- Desvíos del preregistro, declarados: los Huánucos plantados usaron 100 mezclas por registro en vez de 200; el p usa parada secuencial; el universo principal (κ = 150) no estaba fijado en el preregistro; y la v3.1 cambió el término de color (multiplicador COLOR_LIFT 0,30 en lugar de P_H fijo de 0,65).
- Los cinco candidatos son registros de un mismo registrador (Urton) y la parte de color no se normaliza por registrador.

- Una coincidencia es evidencia de una estructura compatible, no una traducción ni prueba de que el quipu registraba lo mismo.
- Los pesos de la firma son una decisión del equipo; cambiarlos cambia el orden. Por eso se reportan los componentes por separado.
- La ficha QU1001 es una reconstrucción moderna: su espaciado es ilustrativo según las bases, y sus colores son elecciones de la reconstrucción (el testimonio de 1549 no registra colores).

## Licencia

MIT.

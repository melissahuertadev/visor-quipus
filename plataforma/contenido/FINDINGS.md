# Hallazgos

Formato: `### F<n> · <título>` con hipótesis, criterio (declarado antes), nulo, cifras real vs nula, KH afectados, no evaluados, estado, script, hora (Lima).

### F0 · Línea base
- Firma de dos bloques; top 5 validado: KH0008, KH0359, KH0007, KH0358, KH0123.
- Control negativo: 20 modelos con las sumas permutadas superan a las mezclas igual que Huánuco (puesto 14 de 21).
- Estado: CONFIRMADO como resultado de nivel 3 (la señal de orden es general, no específica). Script: `run.py`. Hora: 23:45.

### F1 · H01 Duplicados y quipus hermanos · iter 1 · 00:20
- Criterio: ≥80 % de valores no nulos de nivel 1 iguales con el mejor desfase (directo o invertido), o mismo museo y número; hermanos = mismo museo y procedencia y una corrida idéntica ≥10.
- Nulo: 3000 pares al azar de tamaño similar → 0 con solape ≥80 % y 0 con corrida ≥10.
- Real: 25 pares ≥80 % (casi todos triviales, p. ej. KH0374, 11 valores todos 1); hermanos con contenido: KH0140~KH0483 y KH0303~KH0304, fuera del top 10.
- Top 5: sin duplicados. KH0358 y KH0359 son del mismo lote de Gotemburgo (31.37.2.a/.b) pero con contenido independiente (solape 0,03). KH0480 y KH0482 son partes del mismo objeto compuesto (VA42607).
- No evaluados: 142 registros con menos de 10 valores no nulos.
- Estado: RECHAZADO («el top 5 cuenta dos veces un patrón»). Script: `explore/h01_duplicados.py`.

### F2 · H02 Cuerdas que no son colgantes · iter 1 · 00:20
- Criterio: excluir T, TPA, M, K, PA, X, A–F del nivel 1 y recalcular; el top 5 se mantiene si ≥4/5 siguen con p<0,05 y en el top 10.
- Cifras: 1.028 cuerdas excluidas en 124 registros. Evaluables 102 → 103; p<0,05: 35 → 33.
- Top 5 no se mantiene (2/5): quedan KH0008 y KH0123. KH0359 (p 0,21) y KH0007 (p 0,24) caen: sus grupos de una cuerda eran cuerdas superiores que repiten la suma del grupo vecino (relaciones de suma de Ascher). KH0358 queda en p 0,055 por ruido de semilla.
- Nuevo top 10: KH0008, KH0123, KH0243, KH0536 (p 0,050), KH0480, KH0275, KH0168, KH0466, KH0321, KH0408.
- Ninguna cuerda superior iguala un bloque estatal, local ni el total.
- Estado: PROPUESTO (fuerte: es un error de datos, no de estadística). El Escéptico de la iter 2 debe repetir todos sus ataques sobre la versión sin no colgantes antes de cambiar `quipu/`. Script: `explore/h02_sin_no_colgantes.py`.

### F3 · Escéptico iter 1 sobre el top 5 de la línea base · 00:25
- H03 orden invertido: 20 registros validados puntúan más al revés. KH0007 (0,753) y KH0359 (0,723) suben; KH0008, KH0358 y KH0123 caen. KH0583 al revés: 0,790, p 0,03.
- H16 pesos (16 combinaciones): estabilidad en el top 5 KH0008 94 %, KH0359 81 %, KH0007 69 %, KH0123 56 %, KH0358 31 %. KH0536 es 1.º cuando estructura ≥ 0,6.
- H17a mezcla por grupos: p KH0359 0,010, KH0123 0,020, KH0358 0,030, KH0008 0,104, KH0007 0,572.
- H17b entre registros: ninguno <0,05 (poca potencia).
- H18 tamaño: Spearman 0,53 entre puntaje y número de ventanas. Por z frente a sus mezclas: KH0408, KH0494, KH0131, KH0359, KH0480, KH0008.
- H19: 35 validados vs 5,1 esperados, pero 3 modelos de control dan 33, 34 y 33 validados y también validan el top 5 de Huánuco. Con Bonferroni no sobrevive ninguno (p mínimo 0,005 con 200 mezclas).
- Veredictos: KH0359 CONFIRMADO (4/5), KH0008 DÉBIL (2/5), KH0007 DÉBIL (2/5), KH0123 RECHAZADO (1/5), KH0358 RECHAZADO (1/5).
- Conclusión: las mezclas dentro del registro no separan Huánuco de un modelo sin sentido. Hace falta un nulo específico (puntaje Huánuco frente a puntaje de los modelos de control, por registro).
- Script: `explore/esceptico_iter1.py`.
- Choque con F2: KH0359 está CONFIRMADO con cuerdas superiores, pero cae sin ellas. Se resuelve en la iter 2.

### F4 · Verificación iter 1 · 00:25
- 50 afirmaciones: 37 verificadas, 8 falsas, 2 sin fuente, 3 no verificables. Modelo QU1001 y cifras del corpus sin errores.
- Falsas (en el informe de estado del arte y en las notas): bloque «Local (otros)» es 148, no 188; el modelo tiene 26 colgantes + 2 subsidiarias (no 27 a 29); cuerdas 7–10 son AB, no blancas; inscripción cerró el 25-nov; horarios del domingo; ya se leyó hackatonquipu.com y el esquema del corpus es conocido.
- Sin fuente: Rapaz como «constitución» atribuido a Hyland et al. 2021 (ese artículo es de San Pedro de Casta; citar a Salomon); «~1.000 quipus en el mundo» (usar 702 registros KH).
- Atribuir «619 quipus, 54.403 cuerdas, 110.677 nudos» al preprint arXiv 2607.00185.
- Tabla: `loop/verificacion_iter1.md`. Estado: CONFIRMADO (erratas añadidas al informe).

### F5 · H23 Nulo específico de Huánuco · iter 2 · 01:20
- Criterio: p_esp por registro frente a 200 modelos de control (100 permutaciones de las sumas, 100 Dirichlet escalados a 3880); específico si p_esp < 0,05.
- Global: 12/102 (línea base) y 14/103 (sin no colgantes) frente a 5 esperados, pero el exceso sale del control Dirichlet: contra permutaciones solo 7 y 8 (p 0,25 y 0,14). Mediana p_esp 0,27 / 0,22.
- Específicos (versión sin no colgantes) en el top 10: KH0008 (0,010), KH0480 (0,030), KH0275 (0,030).
- Estado: DÉBIL global; KH0008 y KH0480 por registro pasan al Escéptico de la iter 3 (con las 179 permutaciones completas). Script: `explore/h23_nulo_especifico.py`.

### F6 · H07 Cuerdas de bloque · iter 2 · 01:20
- Criterio: una cuerda del registro (incluidas superiores y de nivel < 0) a ±2 % de la suma estatal, local, total, g1+g2 o g3+g4, sin las cuerdas del bloque. Nulo: 200 mezclas.
- Real 20/103 registros vs 16,1 en mezclas (p 0,139). Bloques completos: estatal 4 vs 3,6; local 4 vs 3,3; total 1 vs 1,1. g3+g4 11 vs 6,2 (exploratorio, no declarado).
- Estado: RECHAZADO como evidencia propia de Huánuco. Script: `explore/h07_cuerdas_de_bloque.py`.

### F7 · H29 Grupo 0 · iter 2 · 01:20
- 103 cuerdas en 5 registros (KH0384, KH0489, KH0530, KH0574, KH0578); ninguno evaluado ni en el top 10.
- Estado: CONFIRMADO sin efecto; se incorporó la regla de la guía (agrupar solo con > 0). Script: `explore/h29_grupo_cero.py`.

### F8 · Escéptico iter 2: versión sin no colgantes y sentido de lectura · 01:25
- F2 CONFIRMADO: la versión filtrada resiste mejor (8 de 10 confirmados frente a 1 de 5 en la línea base). Se incorporó a `quipu/load.py`.
- Fallo de la mezcla: una mezcla no evaluable contaba como «no alcanza». De 33 validados, 25 tenían < 100 de 200 mezclas evaluables (KH0243 1/200, KH0275 1/200, KH0466 0/200). Con p condicional validan 8 a 11 según la semilla. CONFIRMADO; se incorporó a `run.py` (p condicional, mínimo 20 mezclas evaluables, 500 mezclas).
- H24: se adopta la opción 1 (orden registrado; invertido como sensibilidad). KH0008, KH0480, KH0275 y KH0168 no dependen del sentido. KH0443 es 1.º al revés (sensibilidad).
- Script: `explore/esceptico_iter2.py`.

### F9 · Etnohistoria iter 2 · 01:25
- Sin fechas directas en el corpus para ningún candidato. Ninguno se descarta por cronología; «Paracas» e «Ica» son lugares de hallazgo.
- KH0480/KH0482/KH0479/KH0481 son un solo objeto (Berlín VA 42607, fechado 1450–1550 por el museo): contarlos como un candidato.
- KH0583: el registrador dice que los nudos no se leen en decimal; su puntaje no es interpretable.
- KH0321 no es de Santa (corregido). Lotes: KH0358/KH0359/KH0365 y KH0123/KH0168/KH0466.
- Fuente del modelo: visita de 1549 = Juan de Mori y Hernando Alonso Malpartida; Ortiz de Zúñiga es de 1562 (verificar en H22).
- Control positivo propuesto: Puruchuco/Huaquerones (KH0297–KH0319, KH0404), Incahuasi (KH0491–KH0519, KH0608–KH0630), Santa (KH0323–KH0328).
- Archivo: `loop/etnohistoria_iter2.md`.

### F10 · Solución v2 (después de la iter 2) · 01:35
- Cambios: sin no colgantes, sin grupo 0, p condicional, 500 mezclas.
- Evaluados 103 de 584; p calculable en 90; mezclas insuficientes 13; p < 0,05 en 13; q < 0,1 en 3.
- Top 5: KH0008 (p 0,007), KH0358 (0,042), KH0123 (0,034), KH0536 (0,038), KH0480 (0,007); 6.º KH0168 (0,026).
- Global: con el umbral del 5.º puesto, 5 reales frente a 3,8 mezcladas (p 0,307): no hay exceso global. Control negativo: Huánuco 12.º de 21.
- Lectura para el pitch: hay candidatos individuales que superan sus mezclas, pero el corpus en conjunto no muestra más estructuras tipo Huánuco que el azar, y Huánuco no se distingue de modelos falsos.

### F11 · H30 Control positivo · iter 3 · 02:20
- Criterio: A = Puruchuco/Huaquerones, Incahuasi, Santa (59 registros presentes; KH0608–KH0630 no están en el corpus) frente a R (525). La firma captura el género si A supera a R con p < 0,05 en (i) validados o (ii) puntaje medio.
- (iv) Evaluables 15/59 vs 88/525 (p 0,074). (i) Validados 2/15 vs 11/88 (Fisher p 0,60). (ii) Puntaje 0,572 vs 0,583 (permutación p 0,75).
- (iii, fuera del criterio) Específicos frente a 179 permutaciones: 4/15 vs 6/88 (p 0,037), 3 de Incahuasi. Exploratorio.
- Exploratorio: los lotes «Ica»/«Paracas» puntúan más que A (0,610 vs 0,572, p 0,046): la firma premia la costa sur, no lo administrativo.
- Estado: RECHAZADO («la firma captura el género administrativo»). Script: `explore/h30_control_positivo.py`.

### F12 · H06 Re-agrupar por posición medida · iter 3 · 02:20
- ATTACH_POS de nivel 1 vale 0 en 36.394 de 36.396 colgantes: es un valor por defecto, no una medida. 0 registros rescatados; la regla no reproduce los grupos del registrador.
- Estado: RECHAZADO (la medida no existe). Límite declarado: los 277 registros con menos de 6 grupos no se pueden evaluar sin inventar posiciones. Script: `explore/h06_reagrupar.py`.

### F13 · Verificación iter 3 · 02:25
- H22: el testimonio es de la visita de 1549 de Juan de Mori y Hernando Alonso Malpartida (Helmer, Travaux de l'IFEA 5, 1955–56; reimpreso en Ortiz de Zúñiga 1562, t. I, 1967). Murra 1982, «The Mit'a Obligations of Ethnic Groups to the Inka State».
- El total de 4.000 no está en el testimonio (SIN FUENTE). Elecciones del modelo: plata 60 (testimonio «60 y 60»), oro 120 (testimonio «3 de cada 100»), sal 40 (testimonio «60, 40 o 50»); subsidiarias y grupo 5 no están en las 23 cuerdas.
- Errores corregidos: 580 fichas QU (no 583); README con 500 mezclas; la frase «no hay exceso global» era falsa: con umbrales fijos hay exceso (0,60: 40 vs 25,8, p 0,002), solo que los modelos falsos dan uno parecido. F10 queda corregido por esta entrada.
- Estado: CONFIRMADO, correcciones aplicadas en README, `quipu/huanuco.py`, `results/top.md` y el visor. Tabla: `loop/verificacion_iter3.md`.

### F14 · Escéptico iter 3: ranking por robustez · 02:30
- Seis ataques por validado (invertido, pesos, mezcla por grupos, z por tamaño, 3 semillas, p_esp con 179 permutaciones).
- CONFIRMADOS (≥4/6): KH0494 6/6, KH0008 5/6, KH0480 4/6, KH0131 4/6 (diminuto: 11 colgantes), KH0408 4/6, KH0321 4/6, KH0123 4/6. DÉBILES: KH0507, KH0168, KH0536 (diminuto), KH0081. RECHAZADOS: KH0358, KH0443.
- Ranking por robustez: KH0494 (Incahuasi), KH0008, KH0480 (VA 42607), KH0131, KH0408; 6.º KH0321.
- Específicos de Huánuco (p_esp < 0,05): solo KH0507, KH0008, KH0494, KH0480 (los dos últimos en el límite: 0,033 y 0,050).
- KH0494 y KH0008 superan a sus mezclas y a casi todos los modelos falsos: son los candidatos más defendibles.
- Archivos: `explore/esceptico_iter3.py`, `loop/robustez_iter3.md`.

### F15 · H08/H09/H10 Motivos de Huánuco · iter 4 · 03:25
- Cinco motivos en los 584 registros, 500 mezclas, Bonferroni 0,01. El detector encuentra los cinco en QU1001.
- M1 cierres gemelos 19 vs 19,5 (p 0,63); M2 con color mezclado 8 vs 9,9 (p 0,93); M3 subsidiarias pequeñas en par igual 22 vs 9,4 (p 0,002); M4 series de tres colores 393 vs 388,8 (p 0,31); M5 alternancia 64 vs 44,3 (p 0,004).
- M3 y M5 superan a las mezclas, pero el corpus repite valores contiguos en general (378 vs 334,9 registros con par igual) y no son más frecuentes en el conjunto administrativo.
- Co-ocurrencia M1+M3+M5: 0 registros (0,04 en mezclas).
- Estado: RECHAZADO como firma específica; M3 y M5 DÉBILES (pendiente nulo que conserve pares iguales). Script: `explore/h08_motivos.py`.

### F16 · H27 objeto VA 42607 y H05 nudos dudosos · iter 4 · 03:25
- H27: leer KH0479–KH0482 juntos no cambia el puntaje (0,6667); la mejor ventana queda dentro de KH0480. KH0481 no duplica a KH0482 (0,14). La p baja (0,008 → 0,002) solo porque hay más mezclas evaluables. CONFIRMADO «mantiene»: el objeto cuenta como un candidato.
- H05: ninguna cuerda de las ventanas del top 6 depende de nudos rechazados, ajustados, largos de una vuelta o tipos raros; los ochos son la forma normal del 1. Sin cambios: los 6 siguen con p < 0,05. CONFIRMADO.
- Scripts: `explore/h27_va42607.py`, `explore/h05_nudos_dudosos.py`.

### F17 · Etnohistoria iter 4 · 03:25
- KH0494 (UR258): excavado en Incahuasi, «khipu pile» del Sector C; Horizonte Tardío por contexto; lote KH0491–KH0497. Incahuasi cuenta bienes de almacén (maní, ají, frijol; Urton y Chu 2015, 2019), no turnos de trabajo.
- Lectura prudente: el parecido con Huánuco es de formato contable inca (decenas y centenas, pares, sumas por bloque), no de contenido.
- KH0408 tiene muchos hermanos de Callango (AS190–197, KH0425): sirve para probar si el patrón es del sitio.
- Frases para el jurado en `loop/etnohistoria_iter4.md`.

### F18 · Escéptico iter 4: nulos profundos y H31 · 03:30
- 2.000 mezclas en los 103 evaluables; BH sobre 90.
- Candidatos fuertes (q < 0,1 y p_esp por permutación < 0,05): **KH0494** (p 0,0015, q 0,034, p_esp 0,033; la señal está en la estructura) y **KH0008** (p 0,0022, q 0,034, p_esp 0,017; con reparo: frente a sus mezclas lo distingue el color, no la estructura).
- En el límite: KH0480 (p_esp 0,050; solo 577 de 2.000 mezclas evaluables) y KH0131 (p_esp 0,050; 11 colgantes).
- Superan sus mezclas pero no son propios de Huánuco: KH0408 (único que pasa Bonferroni; p_esp 0,289) y KH0321.
- El control Dirichlet no discrimina (57 de 103 «específicos»); solo cuenta el de permutaciones (10 de 103).
- H31 (Incahuasi): 3/11 vs 7/92, Fisher 0,072; no resiste quitar un registro; corregido por 5 procedencias p 0,17. RECHAZADO, anotado como límite (faltan KH0608–KH0630 en el corpus).
- Script: `explore/esceptico_iter4.py`.

### F19 · H32 Hermanos de sitio · iter 5 · 04:20
- Incahuasi (KH0491–KH0497, KH0503, KH0504): solo valida KH0494 (1 de 5 evaluables); 4 del lote no son evaluables. «Rasgo del cordón»: el patrón no es del archivo ni del registrador. Los pares «match» (UR255↔UR267A, UR256↔UR267B) son copias parciales (77 % de valores iguales) pero su mejor ventana no cae en cuerdas correspondientes.
- Callango (KH0408 y 9 hermanos): solo KH0408 es evaluable; no decidible.
- Estado: CONFIRMADO (L1), SIN MEDIDA (L2). Script: `explore/h32_hermanos.py`.

### F20 · H13 Color y observador · iter 5 · 04:25
- Con familias gruesas (claro / oscuro / color) validan 9 en vez de 12. KH0008 cae (p 0,0016 → 0,453) y KH0494 también (0,0035 → 0,278); KH0321 cae; KH0480 se mantiene (0,024); KH0131 y KH0408 suben (0,0005).
- Causa: en grueso el grupo 3 del modelo (AB) se iguala al blanco; el modelo pierde contraste. Los colores de QU1001 son ilustrativos según la propia ficha.
- KH0008 resiste fusionar solo los marrones (p 0,0021), pero no el criterio declarado.
- Observador: el componente de color no difiere por registrador (Kruskal-Wallis p 0,57); sí difieren los vocabularios de códigos (AS usa B, LB, DB; UR usa AB, MB, KB).
- Estado: KH0008 pasa a DÉBIL como finalista; KH0494 queda condicionado al color fino; efecto del observador RECHAZADO. Script: `explore/h13_color_observador.py`.

### F21 · Escéptico iter 5 · 04:30
- H33: con un nulo que conserva las corridas de valores iguales, M3 desaparece (24,7 vs 22 real, p 0,97): RECHAZADO. M5 (alternancia) sobrevive (21,9 vs 64, p 0,002), pero no es específico de Huánuco.
- Finalistas a 2.000 mezclas: con grupos enteros KH0494 0,046 (al límite; 0,042–0,051 según semilla), KH0008 0,0045, KH0480 0,011, KH0131 0,013; con el nulo por corridas los cuatro < 0,004.
- Dejar una cuerda fuera: como vacío, ambos pierden su única ventana completa (efecto de la regla «vacío no es cero»); quitada, KH0494 sigue en 40/41 y KH0008 en 26/26 (con la cuerda 14 quitada, p 0,049).
- Script: `explore/esceptico_iter5.py`.

### F22 · Verificación iter 5 · 04:30
- 38 afirmaciones: 20 verificadas, 4 falsas, 5 sobreafirman, 3 desactualizadas, 4 inconsistentes. Corregido: «3 específicos, no 4»; registros sin p mostrados como validados en el visor (error de `null < 0,05`); frases del jurado; límites del README; el top 5 por puntaje ya no se presenta como respuesta final. Tabla: `loop/verificacion_iter5.md`.

### Síntesis tras la iter 5 · 04:35
Ningún candidato resiste todos los ataques. Cada uno tiene un punto débil declarado:
- KH0494 (Incahuasi): específico y supera mezclas, pero depende del color fino y está al límite con la mezcla por grupos.
- KH0008: específico y supera mezclas, pero solo por el color y cae con familias gruesas.
- KH0480 (Pachacamac, VA 42607): resiste color grueso y mezcla por grupos; especificidad en el límite (0,050) y pocas mezclas evaluables.
- KH0131: resiste color grueso; especificidad en el límite; solo 11 colgantes.
Se presentan como **candidatos condicionales** con una matriz de ataques, no como un top 5 cerrado.

### F23 · Matriz de ataques (entregable) · iter 6 · 05:25
- Una corrida reproducible (`explore/matriz_robustez.py`, 155 s) de 8 ataques para 8 candidatos: `results/matriz_robustez.md` y `.json`.
- Ninguno supera los 8. KH0494, KH0008, KH0480, KH0131 y KH0408 pasan 6 de 8, cada uno con un punto débil distinto; KH0123 5/8; KH0321 y KH0507 4/8.
- Con 2.000 mezclas, 6 registros tienen q < 0,1 (KH0008, KH0131, KH0321, KH0408, KH0480, KH0494); la cifra de 3 del README es de la corrida a 500.
- Diferencias de semilla con F14 en el orden invertido de KH0408 (0,0499 vs 0,076) y KH0131 (0,004 vs 0,018).

### F24 · Fichas cuerda por cuerda (entregable) · iter 6 · 05:25
- `results/fichas/` para KH0494, KH0008, KH0480, KH0131, KH0408, KH0321, QU1001 y la comparación 5.º/6.º (KH0408 vs KH0321: desempata la especificidad, 0,289 vs 0,689).
- Proporciones del modelo que coinciden a ±5 puntos: KH0408 5/6, KH0494 4/6, KH0480 4/6, KH0321 3/6, KH0131 2/6, KH0008 1/6.
- KH0321 tiene grupos que empiezan con una cuerda grande (3.670, 1.498, 2.026) que no es la suma del resto: posible cuerda de total no marcada (sin verificar).

### F25 · H34 Variante sin color · iter 6 · 05:30
- Sin color (estructura 0,67, patrones 0,33) y sin color estricto (sin rasgos que usan color).
- Validados: 13 (v2), 17 y 19. KH0008 pierde sus mezclas (p 0,535); KH0494 sigue superándolas (0,041 / 0,007) pero deja de ser específico (p_esp 0,139); KH0480 pierde ambas; KH0131 resiste (p 0,0005; p_esp 0,050).
- «No depende del color» (p < 0,05 y p_esp < 0,05): solo KH0507 (q 0,24 / 0,14).
- Nuevos validados sin color: KH0101, KH0582 (sumas planas, p_esp 1,0), KH0165, KH0160, KH0164, KH0104, KH0191, entre otros; específicos entre ellos solo KH0164 (0,022) y KH0104 (0,011).
- Fallo en `run.py`: la prueba global con el umbral del 5.º contaba 5 reales fijos; son 9 frente a 3,8 (p 0,004). Corregido.
- Estado: CONFIRMADO. La especificidad de los candidatos condicionales depende del color fino del modelo, que la ficha declara ilustrativo. Script: `explore/esceptico_iter6.py`.

### F26 · Borrador del pitch · iter 6 · 05:30
- `loop/pitch_borrador.md`: guion de 5 minutos con fuente de cada cifra, 10 preguntas del jurado y palabras a evitar. Debe actualizarse con F25 (dependencia del color) antes de presentarse.

### F27 · Corrección: los colores no son «ilustrativos» · iter 7 · 06:30
- Las bases declaran ilustrativo solo el espaciado («El espaciado de 2 a 6 cm es ilustrativo»). Sobre el color dicen que la ficha «conserva los valores y códigos de color Ascher» de la reconstrucción.
- Formulación correcta: los colores de QU1001 son elecciones de la reconstrucción moderna; el testimonio de 1549 no registra colores. Corrige F20, F25, README y visor. La conclusión de F25 se mantiene: la especificidad depende de colores que no vienen de la fuente documental.
- Estado: CONFIRMADO (texto de las bases citado en `scratchpad/mht/page.txt`).

### F28 · Verificación iter 7 · 06:35
- Matriz y fichas reproducen (p_esp, invertido, grupos, corridas idénticos al recalcular). `validacion.json` ahora: con el umbral del 5.º, 9 reales vs 3,8 (p 0,004); corrige F10.
- Corrección a F25: sin color, KH0494 y KH0480 pierden la especificidad (p_esp 0,139 y 0,133); KH0008 conserva p_esp 0,017 pero deja de superar a sus mezclas (p 0,535). «La especificidad depende del color» vale para KH0494 y KH0480.
- Nota a F14: son 3 específicos, no 4 (F22). Nota a F18: lo matizan F20, F25 y F28.
- Pendiente para la iteración final: texto de «Lectura» de `results/matriz_robustez.md` (fijo en `explore/matriz_robustez.py`: los específicos son KH0494, KH0008 y KH0507); fichas de KH0494 («la señal está en la estructura» queda contradicha) y KH0008 (agregar F25); p invertido de KH0480 con solo 99 mezclas evaluables; KH0494 en el top 5 en 0 % de los pesos (top 10 en 94 %). Tabla: `loop/verificacion_iter7.md`.

### F29 · Pistas sin color (KH0507, KH0164, KH0104) · iter 7 · 06:40
- Matriz de 8 ataques en la variante sin color estricta: KH0164 6/8 (q 0,110; 20 colgantes, ventana de 12 cuerdas; disposición contigua; con color cae a 1/8), KH0507 4/8 (648 de 2.000 mezclas evaluables), KH0104 3/8 (cuerdas con dos valores en las notas: sumas dudosas).
- Criterio (≥ 6/8 y q < 0,1): ninguno lo cumple. Estado: DÉBIL (sensibilidad). Frase para el pitch: «sin color aparecen pistas nuevas (KH0164), pero ninguna resiste la corrección por comparaciones múltiples».
- Script: `explore/pistas_sin_color.py`; fichas `results/fichas/sin_color_*.md`.

### F30 · Entregables corregidos · iter 8 · 07:25
- Matriz y fichas con textos consistentes con F25/F27/F28 (cifras idénticas byte a byte al recalcular). Pitch v3 con guiones de 5 y 3 minutos (`loop/pitch_v3.md`); v2 queda como historial.

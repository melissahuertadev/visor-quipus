# Pitch v3 · Escéptico iter 8 (versión final)

Parte de `loop/pitch_v2.md` y aplica F27 (los colores de QU1001 son elecciones de la reconstrucción moderna; el testimonio de 1549 no registra colores; las bases solo marcan como ilustrativo el espaciado), F28 (verificación: sin color, KH0494 y KH0480 pierden la especificidad; KH0008 conserva p_esp 0,017 pero deja de superar a sus mezclas, p 0,535) y F29 (pistas sin color: ninguna pasa la corrección por comparaciones múltiples).

Fuentes: `loop/FINDINGS.md` F0–F29, `results/matriz_robustez.md`, `results/fichas/comparacion_5_6.md`, `results/fichas/sin_color_*.md`, `README.md`, `loop/verificacion_iter7.md` y el texto de las bases. Etiquetas: [F#] = hallazgo de FINDINGS; [bases] = texto oficial; [matriz] = `results/matriz_robustez.md`; [5v6] = `results/fichas/comparacion_5_6.md`; [README]. **Quitar etiquetas e indicaciones de pantalla antes de presentar.**

## Duración: hay que tener las dos

Las bases se contradicen: la tabla de entregables y la sección de presentaciones dicen **5 minutos de exposición + 3 de preguntas**; el cronograma del domingo dice **«Slot: 3 min exposición + 2 min preguntas»** (~7 min por equipo con transición). Se ensayan las dos versiones; la de 3 minutos es la de 5 recortada, mismas pantallas y mismo orden, para poder cambiar en la sala sin improvisar. Si el moderador no lo aclara antes, abrir con la de 3 y usar el tiempo sobrante en preguntas.

## Estado del material de apoyo (comprobado en esta iteración)

- `viewer/data.json` (11:11) ya tiene la clave `matriz` y la prueba global corregida (9 reales frente a 3,8). El aviso 2 de v2 queda resuelto. El visor sigue mostrando «q < 0,1: 3» porque corre a 500 mezclas; la cifra del guion (6) es la de 2.000 [F23].
- README y visor ya usan la redacción de F27 («los colores vienen de la reconstrucción moderna, no del testimonio de 1549»). F20 y F25 en FINDINGS conservan la frase vieja («ilustrativos según la ficha»), corregida por F27: no citarlas en voz alta.

---

## 1. Guion de 5 minutos (~700 palabras sin etiquetas ni indicaciones)

### (a) El modelo · 0:00–0:40

> **Pantalla:** visor, pestaña «Quipus», `#QU1001`, con «Grupos del modelo» activado.

En 1549, en la visita de Juan de Mori y Hernando Alonso Malpartida a Huánuco, un escribano anotó lo que los khipukamayuq leían en sus quipus: los servicios que daban al Inca [F13]. Alejo Rojas lo reconstruyó como la ficha QU1001: servicios estatales, ochocientos más setecientos más quinientos, dos mil; servicios locales, ochocientos más quinientos ochenta más quinientos, mil ochocientos ochenta [bases]. Las bases advierten que no es simétrica y piden no forzar los datos [bases].

La tomamos como lo que es: una reconstrucción moderna. Algunas cifras son elecciones del autor, como la plata o la sal [F13]; el espaciado es ilustrativo [bases]; y los colores también son elecciones de la reconstrucción, porque el testimonio de 1549 no registra colores [F27]. Ese detalle va a importar.

### (b) El método · 0:40–1:15

Recorrimos el corpus oficial Open Quipu, seiscientas fichas, sin datos de fuera [README]. Fijamos la regla antes de mirar: una firma de dos bloques que compara proporciones, patrones y relaciones de color, sin suponer que un color es un servicio [README]. Un vacío no es un cero: un bloque incompleto no se evalúa [README]. Quitamos mil veintiocho cuerdas no colgantes que inflaban el puntaje [F2] [F8]. Quedan ciento tres registros evaluables de quinientos ochenta y cuatro [F10].

### (c) Nivel 2: cinco en orden, cuatro condicionales · 1:15–2:55

> **Pantalla:** «Validación», tarjeta «Matriz de ataques». Después `#KH0494` con «Huánuco debajo».

Esta es nuestra evidencia: ocho ataques por candidato, entre ellos sus mezclas, comparaciones múltiples, especificidad frente a las mismas sumas en otro orden y color grueso [F23]. Ninguno supera los ocho; los mejores llegan a seis [F23]. Por eso damos cinco en orden, cada uno con su punto débil.

**KH0494**, excavado en Incahuasi, un centro de almacenaje inca [F17]. Supera dos mil mezclas, q 0,034, y a casi todos los órdenes alternativos de sus sumas, p 0,033 [F23]. Punto débil: el color. Con color grueso deja de validar, p 0,28 [F23]; sin color deja de ser específico, p 0,139 [F28].

**KH0008**, sin procedencia [F9]. Específico, p 0,017, también sin color [F28]; pero sin color ya no supera a sus propias mezclas, p 0,535 [F28], y leído al revés no valida, p 0,99 [F23].

**KH0480**, de Pachacamac, parte del objeto de Berlín VA 42607, contado una vez [F9] [F16]. Resiste el color grueso y los grupos enteros [F23]; su especificidad queda en 0,050, justo en el límite [F23], y sin color sube a 0,133 [F28].

**KH0131**, de un lote rotulado «Ica»: resiste el color grueso y no cambia sin color [F23] [F28], pero tiene once colgantes y especificidad en el límite, 0,050 [F23].

> **Pantalla:** filas 5 y 6 de la matriz.

Las bases piden comparar el quinto y el sexto. Quinto, KH0408; sexto, KH0321 [F14]. Por puntaje se invertirían: 0,641 frente a 0,638 [5v6]. Lo decide la evidencia: KH0408 resiste mover grupos enteros, p 0,012, y KH0321 no, p 0,21; KH0408 resiste el color grueso y KH0321 no [F23]; KH0408 coincide en cinco de seis proporciones, KH0321 en tres [F24]. Pero ninguno es propio de Huánuco: especificidad 0,29 y 0,69 [F23]. Son estructuras regulares, no del género.

### (d) Nivel 3: no es azar, no es Huánuco, y depende del color · 2:55–4:20

> **Pantalla:** «¿Es casualidad?»: histograma del umbral del 5.º puesto y control negativo.

No es azar: con el umbral del quinto puesto hay nueve coincidencias reales frente a 3,8 en las mezclas, p 0,004 [F25] [F28]; con un umbral fijo de 0,60, cuarenta frente a 25,8, p 0,002 [F13]. Con dos mil mezclas, seis registros pasan Benjamini-Hochberg con q menor que 0,1 [F23].

Pero no es Huánuco: veinte modelos falsos, las mismas sumas en otro orden, dan un exceso parecido; Huánuco queda duodécimo de veintiuno [F10] [F13]. Los quipus administrativos conocidos tampoco puntúan más, p 0,60 [F11].

Y lo que parece propio de Huánuco se apoya en el color. Sin color en la firma, KH0494 y KH0480 dejan de ser específicos, 0,139 y 0,133; KH0008 sigue específico pero ya no supera a sus mezclas, 0,535 [F28]. Sin color aparecen pistas nuevas, como KH0164, pero ninguna resiste la corrección por comparaciones múltiples [F29]. Y esos colores son justo lo que el testimonio no registra [F27].

Conclusión: la firma mide una regularidad general de los quipus. Según Urton y Chu, Incahuasi contaba bienes de almacén, no turnos de trabajo [F17]: KH0494 es una coincidencia de estructura numérica, no un registro de mit'a.

### (e) Límites y siguiente paso · 4:20–5:00

Doscientos setenta y siete registros no se evalúan sin inventar posiciones [F12]. Faltan en el corpus los quipus de Incahuasi KH0608 a KH0630 [F11].

Lo decidirían una fuente para los colores, posiciones medidas y esos quipus. La regla ya es reproducible: con esos datos diría si queda algo propio de Huánuco.

> **Cierre en pantalla:** la matriz de ataques.

---

## 2. Guion de 3 minutos (~420 palabras sin etiquetas ni indicaciones)

Mismas pantallas, en el mismo orden. Se cortan: el método en detalle, la cifra del umbral fijo y de Benjamini-Hochberg, los p de grupos enteros del 5.º y el 6.º, y KH0131 y KH0480 por separado (quedan en una frase).

### (a) Modelo · 0:00–0:30

> **Pantalla:** `#QU1001` con «Grupos del modelo».

En 1549, en la visita de Mori y Malpartida a Huánuco, se anotó lo que los khipukamayuq leían: los servicios dados al Inca [F13]. Alejo Rojas lo reconstruyó como QU1001: dos mil en servicios estatales, mil ochocientos ochenta en locales [bases]. Es una reconstrucción moderna: el espaciado es ilustrativo [bases] y los colores son elecciones de la reconstrucción; el testimonio no registra colores [F27].

### (b) Método · 0:30–0:50

Recorrimos las seiscientas fichas de Open Quipu con una regla fijada antes: proporciones, patrones y color de dos bloques, sin tratar un vacío como cero [README]. Quitamos las cuerdas que no cuelgan, porque inflaban el puntaje [F2] [F8]. Quedan ciento tres registros evaluables de quinientos ochenta y cuatro [F10].

### (c) Nivel 2 · 0:50–1:55

> **Pantalla:** tarjeta «Matriz de ataques».

A cada candidato le aplicamos ocho ataques; ninguno los supera, los mejores llegan a seis [F23]. Damos cinco en orden, cada uno con su punto débil. KH0494, de Incahuasi, supera dos mil mezclas y casi todos los órdenes alternativos de sus sumas, p 0,033, pero sin color deja de ser específico, 0,139 [F23] [F28]. KH0008, sin procedencia, sigue específico sin color, 0,017, pero ya no supera a sus mezclas, 0,535 [F28], y leído al revés no valida [F23]. KH0480, de Pachacamac, y KH0131, de un lote rotulado «Ica», resisten el color grueso, pero su especificidad queda en el límite, 0,050 [F23].

> **Pantalla:** filas 5 y 6.

Quinto, KH0408; sexto, KH0321 [F14]. Por puntaje se invertirían, 0,641 frente a 0,638 [5v6]; los ordena la evidencia: KH0408 resiste mover grupos enteros y el color grueso, y KH0321 no [F23]; KH0408 coincide en cinco de seis proporciones, KH0321 en tres [F24]. Ninguno es propio de Huánuco: especificidad 0,29 y 0,69 [F23].

### (d) Nivel 3 · 1:55–2:40

> **Pantalla:** «¿Es casualidad?».

No es azar: nueve coincidencias reales frente a 3,8 en las mezclas, p 0,004 [F25] [F28]. Pero no es Huánuco: veinte modelos falsos con las mismas sumas en otro orden dan un exceso parecido, y Huánuco queda duodécimo de veintiuno [F10] [F13]. Los quipus administrativos conocidos tampoco puntúan más que el resto, p 0,60 [F11]. Lo que parece propio de Huánuco se apoya en colores que el testimonio no registra [F27] [F28]; sin color hay pistas nuevas, pero ninguna resiste la corrección por comparaciones múltiples [F29].

### (e) Cierre · 2:40–3:00

> **Pantalla:** la matriz de ataques.

La firma mide una regularidad general de los quipus: KH0494 coincide en estructura numérica, no en contenido, porque Incahuasi contaba bienes de almacén, no turnos de trabajo [F17]. Doscientos setenta y siete registros no se pueden evaluar sin inventar posiciones [F12]. Lo decidirían una fuente para los colores, posiciones medidas y los quipus de Incahuasi que faltan [F11]; la regla ya es reproducible.

---

## 3. Mensaje central (exactamente 3 frases)

Mostramos cinco quipus en orden (KH0494, KH0008, KH0480, KH0131 y KH0408) cuya estructura numérica supera al azar, cada uno con su punto débil a la vista, porque ninguno resiste los ocho ataques. La regularidad que capta la firma es general de los quipus: modelos falsos con las mismas sumas en otro orden la reproducen, y los dos que parecen propios de Huánuco, KH0494 y KH0008, pierden la especificidad o la ventaja sobre sus mezclas sin los colores del modelo, que son elecciones de la reconstrucción moderna y no del testimonio de 1549. El avance verificable es una regla reproducible que dice qué basta y qué no basta para atribuir un quipu al género de Huánuco, y qué datos lo decidirían.

---

## 4. Preguntas probables del jurado (10)

Con el slot de 2 minutos de preguntas caben dos o tres: tener a mano 1, 2, 4 y 8 en versión de una frase (la primera frase de cada respuesta).

**1. «¿Y si los colores no son de la fuente?»**
No lo son, y lo decimos: las bases marcan como ilustrativo solo el espaciado; los colores son elecciones de la reconstrucción y el testimonio de 1549 no los registra [F27] [bases]. Por eso probamos sin ellos. Con familias gruesas (claro, oscuro, color), KH0494 y KH0008 dejan de validar (0,278 y 0,453) y KH0480, KH0131 y KH0408 se mantienen [F20] [F23]. Sin color en la firma, KH0494 y KH0480 dejan de ser específicos (p_esp 0,139 y 0,133), KH0008 sigue específico (0,017) pero deja de superar a sus mezclas (0,535), y KH0131 queda igual (p 0,0005, p_esp 0,050 en el límite) [F25] [F28]. Las pistas que aparecen sin color tampoco alcanzan: KH0164 pasa 6 de 8 ataques pero su q es 0,110; KH0507, 4 de 8; KH0104, 3 de 8 y con sumas dudosas [F29]. Respuesta corta: sin color, la respuesta de nivel 2 se debilita, y por eso está en el pitch.

**2. «¿Por qué no presentan un top 5 cerrado?»**
Presentamos cinco, en orden: KH0494, KH0008, KH0480, KH0131 y KH0408 [F14]. No les damos la misma confianza, porque ninguno supera los ocho ataques y cada uno falla uno distinto [F23]. Un top 5 por puntaje sería frágil: el de la primera corrida incluía a KH0358, que después cayó [F14], y KH0494 queda en el top 5 en 0 de 16 combinaciones de pesos, aunque en el top 10 en el 94 % [matriz]. El orden sale de los ataques, no del puntaje.

**3. «¿KH0494 registra impuestos como los de Incahuasi?»**
No lo afirmamos. Urton y Chu proponen que algunos quipus de Incahuasi registran un impuesto sobre los depósitos [F17]. Nuestro método no busca ese esquema y no lo probamos en KH0494. Sabemos que es de excavación, de la pila de quipus del Sector C, Horizonte Tardío por contexto [F17], y que de su lote solo él valida [F19]. Coincide en estructura numérica con el modelo; de su contenido no decimos nada.

**4. «¿Entonces no encontraron nada?»**
Dos cosas verificables. Hay más coincidencias que en las mezclas (9 frente a 3,8, p 0,004 [F25] [F28]; 40 frente a 25,8, p 0,002 [F13]) y seis registros pasan Benjamini-Hochberg a 2.000 mezclas [F23]. Y mostramos que esa estructura también aparece con modelos falsos [F10] [F13] y que la especificidad de los mejores candidatos se apoya en colores que no vienen del testimonio [F27] [F28]. Para un arqueólogo, saber que esta firma no basta para atribuir un quipu al género evita atribuciones falsas.

**5. «¿Por qué confiar en sus pesos?»**
No pedimos confiar: son una decisión del equipo y lo decimos [README]. Probamos 16 combinaciones de pesos como ataque [F3] [matriz]: de los cinco, solo KH0008 y KH0480 quedan en el top 5 en al menos la mitad (75 % y 56 %) [matriz]. Y corrimos la firma sin color, que es el cambio de pesos más fuerte [F25] [F28].

**6. «¿Por qué excluyen las cuerdas superiores?»**
La guía de Open Quipu las dibuja hacia arriba; no son colgantes [README]. Repetían la suma del grupo vecino y formaban grupos falsos de una cuerda: KH0359 y KH0007 caían a p 0,21 y 0,24 sin ellas [F2]. Es una corrección de lectura del dato, no un ajuste a favor: bajó el número de validados [F2] [F8].

**7. «¿Qué pasa si un vacío es cero?»**
Estaríamos inventando una suma; las bases lo prohíben [bases]. Una ventana con un grupo incompleto no se evalúa, una mezcla que deja un vacío no cuenta y con menos de 20 mezclas evaluables no damos p [README]. Esa corrección quitó validados falsos: de 33, 25 tenían menos de la mitad de las mezclas evaluables [F8]. Por eso marcamos que KH0480 tiene solo 577 de 2.000 mezclas evaluables [F23].

**8. «¿Qué evidencia cambió el orden entre el 5.º y el 6.º?»**
Por puntaje, KH0321 iría delante (0,641 frente a 0,638) [5v6]. En la matriz de ocho, KH0408 pasa 6 y KH0321 4: KH0408 resiste mover grupos enteros (0,012 frente a 0,213) y el color grueso (0,0005 frente a 0,097) [F23], y coincide en 5 de 6 proporciones frente a 3 [F24]. Leído al revés, KH0408 es un empate: 0,0499 con esta semilla y 0,076 con otra [F23]. Ninguno de los dos es propio de Huánuco (p_esp 0,289 y 0,689) [F23].

**9. «¿No cuentan dos veces el mismo quipu?»**
En el top no hay duplicados [F1]. Las cuatro fichas del objeto de Berlín VA 42607 cuentan como un candidato, y leer el objeto completo no cambia KH0480 [F9] [F16]. Tampoco hay efecto del registrador en el color (Kruskal-Wallis p 0,57) [F20].

**10. «¿Usaron IA?»**
Sí, declarado en el README como piden las bases: Claude Code ayudó a buscar literatura, leer las bases y escribir el código del buscador, del ranking y del visor [README]. El equipo fijó la regla antes de recorrer el corpus, revisó resultados y textos, y puede explicar cada módulo [README]. Cada afirmación pasó por verificación contra los resultados [F4] [F13] [F22] [F28].

---

## 5. Checklist de afirmaciones

Estado de la afirmación: CONFIRMADO = el hallazgo la sostiene (si el hallazgo rechaza una hipótesis, la afirmación es ese rechazo). DÉBIL = la cifra se reproduce pero el hallazgo no tiene línea de estado, no se re-corrió, o necesita matiz. RECHAZADO = no se puede decir. **⚠ = no CONFIRMADO o con riesgo: revisar.**

| # | Afirmación (guion 5 o 3 min) | Fuente | Estado en FINDINGS / verificación | Estado | ⚠ |
|---|---|---|---|---|---|
| 1 | Visita de 1549, Mori y Malpartida | F13 | CONFIRMADO | CONFIRMADO | |
| 2 | QU1001: 800 + 700 + 500 = 2.000; 800 + 580 + 500 = 1.880 | bases | texto oficial | CONFIRMADO | |
| 3 | No es simétrica; no forzar los datos | bases | texto oficial | CONFIRMADO | |
| 4 | Plata y sal son elecciones del autor | F13 | CONFIRMADO | CONFIRMADO | |
| 5 | El espaciado es ilustrativo | bases, F27 | texto oficial | CONFIRMADO | |
| 6 | Los colores son elecciones de la reconstrucción; el testimonio de 1549 no registra colores | F27 | F27 sin línea de estado; las bases sí dicen que la ficha «conserva los códigos de color Ascher» de la reconstrucción; F13 enumera el testimonio sin colores | DÉBIL formal | ⚠ es la frase que sostiene todo el nivel 3: confirmar con el PDF de Rojas que sus diapositivas no atribuyen colores al testimonio; nunca decir «la ficha dice que los colores son ilustrativos» |
| 7 | 600 fichas, corpus oficial, sin datos de fuera | README | verif. 5 VERIFICADO | CONFIRMADO | |
| 8 | Regla fijada antes; vacío no es cero | README, F8 | F8 CONFIRMADO | CONFIRMADO | |
| 9 | 1.028 cuerdas no colgantes excluidas | F2, F8 | F8 CONFIRMADO | CONFIRMADO | |
| 10 | 103 evaluables de 584 | F10 | verif. 5 y 7 VERIFICADO | CONFIRMADO | |
| 11 | Ocho ataques; ninguno los supera; los mejores 6 de 8 | F23 | F23 sin línea de estado; F28 re-corrió la matriz: reproduce | CONFIRMADO | |
| 12 | KH0494: q 0,034, p_esp 0,033 | F23, F18 | p_esp re-corrido (F28); q no re-corrido (verif. 7 n.º 9) | CONFIRMADO (p_esp); DÉBIL (q) | ⚠ q 0,034 «NO VERIFICADO» en la iter 7; coincide con F18 |
| 13 | KH0494 de Incahuasi, centro de almacenaje | F17 | verif. 5 VERIFICADO | CONFIRMADO | |
| 14 | KH0494 con color grueso: p 0,28 | F20, F23 | F28: 0,255 con otra semilla, mismo lado | CONFIRMADO | |
| 15 | KH0494 sin color: p_esp 0,139 | F28 | re-corrido en F28 | CONFIRMADO | |
| 16 | KH0008: p_esp 0,017, también sin color | F18, F28 | re-corrido en F28 | CONFIRMADO | |
| 17 | KH0008 sin color: no supera sus mezclas, p 0,535 | F25, F28 | F25 CONFIRMADO; F28 lo recoge | CONFIRMADO | |
| 18 | KH0008 al revés p 0,99 | F23 | re-corrido (F28) | CONFIRMADO; candidato DÉBIL (F20) | ⚠ presentar siempre con su punto débil |
| 19 | KH0480 parte de VA 42607, contado una vez | F9, F16 | F16 CONFIRMADO | CONFIRMADO | |
| 20 | KH0480 resiste color grueso y grupos enteros; p_esp 0,050 | F23 | re-corrido (F28) | CONFIRMADO; 0,050 **no** es < 0,05 | ⚠ decir «en el límite», nunca «específico» |
| 21 | KH0480 sin color: p_esp 0,133 | F28 | re-corrido | CONFIRMADO | |
| 22 | KH0480: 577 de 2.000 mezclas evaluables | F18, F23 | matriz | CONFIRMADO | |
| 23 | KH0131: once colgantes, p_esp 0,050; igual sin color | F23, F25, F28 | F28: 0,050 sin cambio | CONFIRMADO | ⚠ «en el límite», no «específico» |
| 24 | 5.º KH0408, 6.º KH0321; puntaje 0,641 frente a 0,638 | F14, 5v6 | F14 CONFIRMADO; verif. 7 n.º 23–24 | CONFIRMADO | |
| 25 | Grupos enteros 0,012 frente a 0,21; color grueso KH0408 sí, KH0321 no | F23 | re-corrido (F28) | CONFIRMADO | |
| 26 | Cinco de seis proporciones frente a tres | F24 | verif. 7 n.º 24 VERIFICADO | CONFIRMADO | |
| 27 | Especificidad 0,29 y 0,69 | F23 | re-corrido (F28) | CONFIRMADO | |
| 28 | Umbral del 5.º: 9 frente a 3,8, p 0,004 | F25, F28 | CONFIRMADO; `validacion.json` y visor | CONFIRMADO | |
| 29 | Umbral fijo 0,60: 40 frente a 25,8, p 0,002 | F13 | CONFIRMADO | CONFIRMADO | |
| 30 | Seis registros con q < 0,1 a 2.000 mezclas | F23 | sin estado; q no re-corrido (verif. 7 n.º 9) | DÉBIL | ⚠ el visor dice 3 (corrida a 500): si el jurado mira la pantalla, explicar la diferencia; en el guion de 3 min no se dice |
| 31 | 20 modelos falsos; Huánuco 12.º de 21 | F10, F13 | F0, F13 CONFIRMADO | CONFIRMADO | |
| 32 | Los administrativos no puntúan más, p 0,60 | F11 | hipótesis RECHAZADA | CONFIRMADO (es el rechazo) | |
| 33 | Sin color aparecen pistas nuevas (KH0164) y ninguna resiste la corrección por comparaciones múltiples | F29 | F29: DÉBIL (sensibilidad); criterio ≥ 6/8 y q < 0,1: nadie lo cumple | CONFIRMADO como negativo; el hallazgo es DÉBIL | ⚠ KH0164 queda cerca (6/8, q 0,110): no decir «no hay nada», decir «no alcanza» |
| 34 | Lo que parece propio de Huánuco se apoya en colores que el testimonio no registra | F27, F28 | interpretación de dos hallazgos; vale para KH0494 y KH0008 (KH0480 y KH0131 no son específicos ni con color) | DÉBIL (lectura, no medida) | ⚠ decirlo como lectura; no generalizar a «toda la especificidad» (error de F25 que corrigió F28) |
| 35 | Incahuasi contaba bienes de almacén, no turnos | F17 | verif. 5 VERIFICADO | CONFIRMADO | |
| 36 | 277 registros con menos de 6 grupos | F12 | límite CONFIRMADO | CONFIRMADO | |
| 37 | Faltan KH0608–KH0630 | F11, F18 | CONFIRMADO como límite | CONFIRMADO | |

**Ninguna afirmación del guion es RECHAZADO.** No CONFIRMADO: n.º 6 (F27 sin estado; es la más importante), n.º 12 y 30 (q de BH no re-corrido en la iter 7), n.º 33 (F29 DÉBIL, se usa solo como negativo) y n.º 34 (interpretación). Riesgo de forma: n.º 18, 20 y 23.

**Frases prohibidas:** «la ficha dice que los colores son ilustrativos»; «sin color, ninguno es específico» (KH0008 sigue en 0,017); «KH0480 / KH0131 son específicos»; «KH0494 registra impuestos»; «la señal de KH0494 está en la estructura» (contradicha por F20 y F28); «top 5» sin «en orden, condicionales».

---

## 6. Diapositivas (7)

1. **Título y pregunta.** «Buscador de Huánuco». Pregunta principal: nivel 2 (cinco quipus que mejor representan el género), con evidencia de nivel 3 [bases]. Una línea: «Cinco en orden, ninguno a prueba de todo; la regularidad es de los quipus, y lo propio de Huánuco se apoya en colores que el testimonio no registra».
2. **El modelo.** `#QU1001` con «Grupos del modelo». Tabla grupo · categoría · suma (2.000 / 1.880) de `results/fichas/QU1001.md`. Tres notas al pie: elecciones del autor (plata 60, oro 120, sal 40) [F13]; espaciado ilustrativo [bases]; colores: elecciones de la reconstrucción, el testimonio de 1549 no registra colores [F27].
3. **La regla.** Componentes del README (estructura 0,50 · patrones 0,25 · color 0,25). Embudo: 600 fichas → 584 registros KH → 103 evaluables [F10]. Tres reglas de cuidado: vacío no es cero; sin cuerdas no colgantes (1.028) [F2]; p solo con ≥ 20 mezclas evaluables [F8].
4. **La matriz.** «Validación», tarjeta «Matriz de ataques» (filas 1–6 de `results/matriz_robustez.md`), resaltando «Punto débil». Añadir una columna a mano «Sin color» (p_esp / p mezclas): KH0494 0,139 / 0,041; KH0008 0,017 / 0,535; KH0480 0,133 / —; KH0131 0,050 / 0,0005 [F25] [F28]. Luego `#KH0494` con «Huánuco debajo»: 4 de 6 categorías [F24].
5. **5.º frente a 6.º.** Tabla de proporciones de `comparacion_5_6.md` y filas 5 y 6 de la matriz (6/8 frente a 4/8). Título: «El puntaje los invertía; los grupos enteros y el color grueso los ordenan; ninguno es Huánuco».
6. **Nivel 3.** «¿Es casualidad?»: histograma del umbral del 5.º (9 frente a 3,8, p 0,004) [F25] [F28] y control negativo (Huánuco 12.º de 21) [F10]. Debajo, «con color → sin color» de p_esp: KH0494 0,033 → 0,139; KH0480 0,050 → 0,133; KH0008 0,017 → 0,017 (pero p mezclas 0,535); KH0131 0,050 → 0,050 [F28]. Nota: pistas sin color (KH0164 6/8, q 0,110): ninguna pasa BH [F29].
7. **Límites y siguiente paso.** 277 registros sin evaluar [F12]; KH0608–KH0630 fuera del corpus [F11]; colores del modelo sin fuente documental [F27]. Qué lo decidiría: una fuente para los colores, posiciones medidas, los quipus que faltan. Cerrar con la matriz en pantalla.

En la diapositiva 4, la celda «p mezclas sin color» de KH0480 queda en blanco: F25 dice que las pierde, pero F28 solo re-corrió p_esp y no da la cifra; no inventarla.

---

## 7. Cambios respecto a `pitch_v2.md`

### Cifras cambiadas o añadidas

| En v2 | En v3 | Por qué |
|---|---|---|
| Sin color: KH0494 p_esp «0,14» | 0,139 | Misma cifra sin redondear, la que re-corrió F28 |
| Sin color: «KH0480 pierde ambas cosas» (mezclas y especificidad), sin cifra | p_esp 0,133 | F28 re-corrió solo p_esp; la pérdida de mezclas viene de F25 sin cifra en FINDINGS ni en el README: no se dice en voz alta |
| Sin color: «KH0008 pierde sus mezclas» y, en la diapositiva 6, «0,017 → pierde mezclas» | p_esp 0,017 también sin color; p mezclas 0,535 | F28: KH0008 conserva la especificidad; lo que pierde es la ventaja sobre sus mezclas |
| «la poca especificidad que queda depende del color» | solo KH0494 y KH0480 pierden la especificidad; KH0008 pierde las mezclas | F28 corrige la generalización de F25 |
| Pregunta 1: «KH0164 y KH0104 son específicos, y no los hemos pasado por la matriz» | KH0164 6/8, q 0,110; KH0507 4/8; KH0104 3/8; ninguno cumple ≥ 6/8 y q < 0,1 | F29 los pasó por la matriz |
| KH0008 «con color grueso cae a 0,45» en el guion | se mantiene en la pregunta 1 (0,453), sale del guion de 5 min | Para meter la cifra sin color sin pasar de 700 palabras; la cifra no cambia |
| Checklist n.º 24: «el visor aún muestra 5 y p 0,31» | quitado el aviso | `viewer/data.json` (11:11) ya da 9 frente a 3,8 y tiene la matriz |
| Tiempos de bloque (0:45, 1:25, 3:05) | 0:40, 1:15, 2:55 | Guion recortado a ~700 palabras; se añade la versión de 3 minutos |

### Frases cambiadas (sin cifras)

- «los colores no vienen de un quipu observado, sino de la reconstrucción» → «los colores también son elecciones de la reconstrucción, porque el testimonio de 1549 no registra colores» (F27). Igual en la pregunta 1, la diapositiva 2 y la 7.
- «Lo resolverían colores documentados» → «una fuente para los colores»: el testimonio no los tiene, así que «documentados» prometía algo que la fuente no puede dar.
- Mensaje central reescrito en 3 frases con la corrección de F28 (KH0494 y KH0008 nombrados, cada uno con lo que pierde).
- Pregunta 1 retitulada («¿Y si los colores no son de la fuente?»): ya no hace falta corregir al jurado sobre «ilustrativo».
- Checklist: filas nuevas 15, 16, 17, 21, 33 y 34; la fila 11 pasa de DÉBIL formal a CONFIRMADO (F28 re-corrió la matriz); las filas 12 y 30 quedan DÉBIL porque la q de BH no se re-corrió en la iter 7.
- Quitados los dos avisos iniciales de v2 (README y visor ya corregidos); queda la nota de que F20 y F25 conservan la frase vieja.

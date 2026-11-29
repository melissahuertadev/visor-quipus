# Guion del pitch · Buscador de Huánuco

**Formato:** 3 minutos de exposición y 2 de preguntas. **Pantalla:** `/exposicion?ruta=pitch` (8 láminas; flecha o clic para avanzar; tecla F para pantalla completa; tecla N para ver las notas).
**Regla de oro:** decir la respuesta primero y no prometer más de lo que probamos.

---

## Parte 1 · Lo mínimo para entender (léelo una vez)

**Qué es un quipu.** Un registro inca hecho con cuerdas. Hay una cuerda principal horizontal y de ella cuelgan otras (las **colgantes**). Cada colgante guarda **un número** con nudos, en base 10: un grupo de nudos simples arriba son las centenas, más abajo las decenas, y abajo un nudo largo con tantas vueltas como unidades. Si una cuerda no tiene nudos, no sabemos con certeza si vale cero o si falta el dato. Es como una hoja de cálculo hecha de cuerdas: cada cuerda es una celda con un número.

**Grupos.** Las colgantes no cuelgan parejas: van en **racimos separados por espacios vacíos**. Cada racimo es un **grupo**. Los grupos son la unidad que se suma, como las filas de un subtotal.

**La visita de Huánuco de 1549.** Los españoles inspeccionaron a los **chupaychu** (en Huánuco, sierra central del Perú) y les preguntaron qué servicios le daban al Inca. Los jefes locales respondieron con una lista leída de un quipu: «400 personas para hacer paredes en el Cuzco, 400 para sembrar, 150…». El escribano anotó 23 líneas. Los visitadores fueron Juan de Mori y Hernando Alonso Malpartida.

**El modelo (ficha QU1001).** Alejo Rojas, el autor del modelo, reconstruyó cómo sería ese quipu: **26 colgantes y 2 subsidiarias en 7 grupos**. Seis grupos se suman y forman dos bloques:
- **Estatal:** (800 + 700) + 500 = **2.000**
- **Local:** (800 + 580) + 500 = **1.880**
- El grupo 5 (68, 40, 40) queda fuera de las sumas.

Es una **reconstrucción moderna**: los colores y los espacios los eligió el autor, porque el documento de 1549 no los registra.

**El corpus.** La base de datos oficial del reto: unos **600 quipus arqueológicos** de museos de todo el mundo (Open Quipu, edición Medium), con cada cuerda, su valor, su color y su grupo. Cada ficha se identifica con un código **KH** (por ejemplo, KH0494).

**El reto.** Buscar en el corpus quipus «del mismo género» que el de Huánuco: no copias exactas, sino quipus que repartan sus cantidades de forma parecida. Nosotros respondimos el **nivel 2** (los 5 más representativos) con respaldo del **nivel 3** (mostrar que no es casualidad).

---

## Parte 2 · Nuestro método en cuatro ideas

1. **Una regla fija para todos los quipus.** Para cada quipu buscamos 6 grupos seguidos cuyas sumas se repartan como 800 / 700 / 800 / 580 / 500 / 500 (en proporción, no en cantidad: un quipu puede tener 80 / 70 / 80…). Cada ventana recibe un puntaje de 0 a 1: la mitad por la estructura (el reparto), un cuarto por patrones (pares iguales, números redondos) y un cuarto por el color. Un quipu «pasa la vara» si su puntaje llega a 0,667.
2. **Mezclas: ¿es azar?** Desordenamos las cuerdas dentro de cada quipu 500 veces y volvemos a medir. Si el quipu real puntúa mejor que sus propias mezclas, su orden no es casual.
3. **Modelos falsos: ¿es Huánuco?** Hacemos lo mismo con 20 «modelos falsos», que tienen las mismas sumas en otro orden. Si Huánuco fuera especial, le ganaría a todos.
4. **Preregistro: ¿no hicimos trampa?** Escribimos una segunda prueba y sus 5 criterios de éxito **antes** de correrla. Git guarda la fecha.

---

## Parte 3 · El guion, lámina por lámina (≈ 3 minutos)

> Lo que va en cursiva es **lo que dices** (unas 400 palabras en total, ~20 segundos por lámina). Debajo, **para ti**: qué significa, por si te preguntan.

### 1 · La pregunta (0:00 – 0:15)
*«Somos Binary Warmis. En 1549, los chupaychu de Huánuco declararon ante los españoles los servicios que daban al Inca, leyendo un quipu. Nuestra pregunta: ¿hay, entre los 600 quipus del corpus oficial, quipus de ese mismo género? Y si los hay, ¿es casualidad?»*

**Para ti:** «género» quiere decir «un tipo de registro que reparte cantidades como el de Huánuco», no una copia.

### 2 · La respuesta (0:15 – 0:35)
*«La respuesta primero. Hay estructura en el corpus que no es azar, pero no es propia de Huánuco. Por eso no damos un ganador: damos cinco candidatos condicionales, cada uno con su punto débil.»*

**Para ti:** «condicional» = es candidato *si* aceptamos ciertas condiciones (por ejemplo, el color); ninguno pasa todas las pruebas.

### 3 · El modelo (0:35 – 0:55)
*«Este es el modelo: la reconstrucción de Alejo Rojas. Veintiséis cuerdas en siete grupos. Los servicios para el Estado suman dos mil; los locales, mil ochocientos ochenta. Lo que buscamos no son esas cantidades, sino ese reparto: qué parte del total aporta cada grupo.»*

**Para ti:** comparamos **proporciones** porque cada pueblo tiene otra población: un quipu chico puede tener el mismo reparto con números más pequeños. Que las proporciones se conserven es una premisa del reto, no un hecho probado.

### 4 · 9 frente a 4,3 (0:55 – 1:20)
*«Pusimos una vara: 0,667 puntos sobre 1. Nueve quipus del corpus la pasan. Cuando desordenamos sus cuerdas quinientas veces, en promedio solo 4,3 la pasan. Si fuera azar, veríamos esto menos de una vez en cien: hay estructura real.»*

**Para ti:** la **vara** (el umbral) es **0,667 sobre 1** y sale de dos listas distintas:

*Lista 1, de dónde sale la vara:* los quipus que superan a sus propias mezclas, ordenados por puntaje. La vara es el puntaje del 5.º (se define en `analysis/run.py`, línea 114).

| Puesto | Quipu | Puntaje |
|---|---|---|
| 1 | KH0008 | 0,696 |
| 2 | KH0358 | 0,688 |
| 3 | KH0123 | 0,678 |
| 4 | KH0536 | 0,674 |
| **5** | **KH0480** | **0,667** ← la vara |

*Lista 2, quiénes la pasan:* entre **todos** los quipus evaluados, los que tienen 0,667 o más. Son 9: los 5 de arriba y 4 que puntúan alto pero no pasaron la prueba del azar.

| Quipu | Puntaje | ¿Supera a sus mezclas? |
|---|---|---|
| KH0583 | 0,733 | No |
| KH0008 | 0,696 | Sí |
| KH0358 | 0,688 | Sí |
| KH0580 | 0,681 | No |
| KH0123 | 0,678 | Sí |
| KH0267 | 0,676 | No |
| KH0243 | 0,675 | Sin mezclas suficientes para saberlo |
| KH0536 | 0,674 | Sí |
| KH0480 | 0,667 | Sí |

Con la misma vara, en cada una de las 500 versiones desordenadas del corpus la pasan en promedio 4,3. Un quipu pasa la vara si su mejor ventana de 6 grupos puntúa 0,667 o más; el puntaje es 50 % estructura (el reparto de sumas frente a 800 / 700 / 800 / 580 / 500 / 500, tamaños, cierres y sumas exactas), 25 % patrones (pares iguales, números redondos) y 25 % color (qué grupos comparten o contrastan color). Estas listas miden el corpus entero, no los candidatos: por eso aparecen quipus como KH0008 (hoy curiosidad de color) o KH0583, que no supera a sus mezclas.

Como la vara sale de los datos, este resultado no es la prueba definitiva: la prueba escrita antes de mirar es la de la lámina «0 de 5». Lo respalda que con una vara fija de 0,60 también hay más coincidencias que en las mezclas: **40 frente a 30,7 (p 0,005)**. «p 0,008» = si todo fuera azar, veríamos esto menos de 1 vez en 100. Antes decíamos 3,8: lo corregimos cuando una revisión técnica encontró que contábamos como «no alcanza» las mezclas que no se podían puntuar.

### 5 · 12.º de 21 (1:20 – 1:45)
*«Luego hicimos la prueba que podía tumbarnos. Desordenamos los números del modelo para crear veinte recetas falsas y las buscamos igual. Si lo que encontramos fuera de Huánuco, la receta verdadera ganaría. Quedó a la mitad: duodécima de veintiuno. O sea, lo que hay en el corpus se parece a cualquier receta con esos números, no específicamente a Huánuco.»*

**Para ti:** el modelo es una **receta**: 800 · 700 · 800 · 580 · 500 · 500, en ese orden. Una receta falsa usa los mismos números en otro orden (por ejemplo 500 · 800 · 580 · 700 · 500 · 800) y no significa nada. Si en el corpus hubiera quipus del género de Huánuco, la receta verdadera encontraría muchos más parecidos que las falsas y quedaría primera; quedó a la mitad. Lo que encontramos son rasgos que tienen muchos quipus (números redondos, grupos con sumas parecidas), no el orden de Huánuco. Es como una llave que abre 20 puertas, pero llaves falsas con los mismos dientes en otro orden también abren unas 20: las puertas no son de esa llave. Es la prueba más honesta del proyecto. Muchos equipos encuentran parecidos; pocos prueban si son específicos.

### 6 · Candidatos (1:45 – 2:20)
*«Estos son los cinco, reconstruidos en 3D desde sus datos: KH0494 de Incahuasi, el más robusto; KH0480 de Pachacamac; KH0131 de Ica; KH0408, cerca de Callango; y KH0321. Cada uno muestra su punto débil: por ejemplo, KH0480 comparte inventario con otras tres fichas, y KH0131 tiene números tan pequeños que casi cualquier reparto encaja. Un sexto, KH0008, lo sacamos tras una revisión arqueológica: no tiene procedencia y lo sostiene solo el color.»*

**Para ti:** la procedencia es la que **atribuye el museo**, no un lugar de excavación documentado.

### 7 · 0 de 5 (2:20 – 2:40)
*«Para no engañarnos, antes de correr la prueba final escribimos cinco condiciones que tendría que cumplir. No cumplió ninguna, y lo decimos tal cual. Por eso presentamos candidatos para revisar, no hallazgos.»*

**Para ti:** tuvimos dos momentos. Primero **exploramos** (la firma v2): probamos ideas mirando los datos y así encontramos la señal; pero cuando ajustas mientras miras, puedes terminar viendo lo que quieres ver. Después hicimos **la prueba de verdad** (la firma v3): escribimos *antes* de correrla qué tendría que pasar para decir «encontramos algo», y git guarda la fecha. Es como un estudiante que deja escrito antes del examen «apruebo con 4 o más» y saca 2,5: lo honesto es decir «no aprobé», no mover la nota de corte.

Las cinco condiciones (están en la lámina):

| Condición | Pedíamos | Salió |
|---|---|---|
| **Cobertura**: poder evaluar suficientes quipus | 300 o más | 242 |
| **Estabilidad**: que el top 5 no cambie al mover los parámetros | en el 80 % de los casos | 13,5 % |
| **Sensibilidad**: encontrar un Huánuco escondido a propósito en quipus reales | en el 80 % de los casos | 45,6 % |
| **Especificidad**: que Huánuco gane a sus versiones desordenadas | en los 5 candidatos | en 4 |
| **Color**: que los candidatos no dependan solo del color | los 5 siguen en el top 10 sin color | siguen 3 |

**Si preguntan por qué es bueno algo que falló:** *«Porque muestra que no acomodamos el método al resultado. Un resultado negativo honesto vale más que uno positivo forzado.»*

### 8 · Cierre (2:40 – 3:00)
*«Una coincidencia es una estructura compatible, no una lectura del quipu. Construimos los tres productos que proponen las bases: un buscador visual, el ranking de cinco y la validación contra el azar. Todo está en la plataforma: la sala 3D, cada cuerda, cada prueba y el código abierto. Con más datos y una regla preregistrada nueva, este método podría decir si queda algo propio de Huánuco. Gracias.»*

---

## Parte 4 · Preguntas probables del jurado

**Sobre el método**

- **¿Por qué comparan por grupos?** — Porque así viene la ficha oficial (`model_group_spacing`), así lo pide la guía de reconstrucción del reto, y el autor del modelo dijo que los grupos y sus espacios son lo más importante.
- **¿Y las 12 categorías del protocolo?** — Viven *dentro* de los grupos y en la ficha se distinguen por el color. Lo probamos: solo 45 de 103 quipus alcanzan, y en los candidatos los cortes casi no coinciden con cambios de color (en la ficha, 5 de 6). Confirmarlo pide un estudio nuevo, preregistrado.
- **¿Por qué no usaron clustering o machine learning?** — Porque la literatura reciente muestra que el agrupamiento automático junta los quipus por tamaño, no por función. Comparamos contra el modelo con una regla fija y la probamos contra el azar.
- **¿Cómo tratan una cuerda sin nudos?** — Como dato desconocido, como piden las bases. La organización respondió que vale cero, así que corrimos las dos lecturas: con «cero» entran 294 quipus en vez de 103; el exceso frente al azar baja, pero la señal pasa a parecerse más a Huánuco que a cualquier modelo falso. Los cinco candidatos superan sus mezclas en las dos.
- **¿Por qué solo 103 de 584?** — La regla necesita 6 grupos seguidos con sus sumas completas. 277 quipus tienen menos de 6 grupos y 204 tienen vacíos. Los reportamos todos con su motivo.
- **¿De dónde sale el 0,667?** — Es el puntaje del quinto quipu que supera a sus propias mezclas. Como sale de los datos, lo comprobamos también con una vara fija de 0,60, y el resultado se mantiene: 40 frente a 30,7 (p 0,005). La prueba fijada de antemano es la preregistrada, y no la pasó.
- **¿Qué hicieron con el orden de los grupos?** — También lo mezclamos: cuatro de los cinco candidatos superan esa mezcla. La organización dijo que el orden de los grupos es lo más determinante.
- **¿Por qué otros equipos tienen otros candidatos?** — Midieron otras cosas: el orden de los grupos, o valores sueltos. Ningún método encuentra una coincidencia que sobreviva a todas las pruebas, y eso es consistente con lo nuestro.

**Sobre arqueología y etnohistoria**

- **¿Son quipus del mismo período?** — No lo sabemos para todos: el corpus no trae fechas. Incahuasi es inca por contexto; otros vienen de colecciones de museo sin contexto de excavación.
- **¿Estos quipus registran servicios al Inca?** — No lo afirmamos. Una coincidencia es una estructura compatible, no una lectura. Incahuasi, por ejemplo, es un archivo de almacenes.
- **¿Plan o ejecución?** — La organización espera que la mayoría del corpus sean quipus de ejecución de la costa, y el de Huánuco parece un plan de la sierra. Por eso es esperable que ningún quipu costeño lo calque.
- **¿Qué es una waranqa?** — Una unidad administrativa inca de unas mil unidades domésticas (hogares), no mil trabajadores. Los chupaychu tenían cuatro.
- **¿El color significa algo?** — No lo leemos como servicio. Los colores de la ficha son elecciones de la reconstrucción y, según la organización, el color cambia de una localidad a otra. Solo miramos si los grupos comparten o contrastan color.
- **¿Por qué sacaron KH0008?** — Por la revisión arqueológica: no tiene procedencia (posible mercado de antigüedades), sus grupos no vienen del espaciado registrado y lo sostiene solo el color. Lo dejamos como curiosidad de color, declarado.
- **¿KH0321 tampoco tiene procedencia?** — Correcto, y lo declaramos. Entró porque es el sexto por robustez; a KH0008 lo sacamos además por los grupos y el color.
- **¿Ética y comunidades?** — Usamos solo el corpus autorizado, no redistribuimos los datos crudos, y la procedencia la tratamos como atribuida. Antes de publicar sobre piezas concretas habría que consultar a las instituciones custodias y a las comunidades.

**Sobre la herramienta**

- **¿Dónde está el buscador visual?** — En la sala: `/sala/KH0494` y «Saber más» muestran cada grupo del modelo con ✔ o ✘, sus cuerdas y los datos faltantes (marcados con «?»). La vista esquemática (`/clasico`) dibuja las cuerdas en el orden registrado, y `/corpus` busca cualquiera de los 584 registros.
- **¿Qué evidencia cambió el orden entre el quinto y el sexto?** — Dos cosas. El desempate original (KH0408 frente a KH0321: 51 contra 123 de 179 modelos falsos los igualan) y la revisión arqueológica, que sacó a KH0008 (sin procedencia, grupos que no vienen del espaciado, solo color) y subió a KH0321.
- **¿Dónde está el gráfico de la validación?** — En `/validacion`: el corpus real frente a sus mezclas. El histograma dibuja la media con el conteo anterior (3,8); la corregida es 4,3, y está en la nota de la página.

- **¿Qué es dato y qué es diseño en la sala 3D?** — Largos, nudos, torsión y colores salen de los datos; la curva, el abanico, el grosor y la luz son decisiones visuales.
- **¿Usaron IA?** — Sí, Claude Code, declarado en el README y en Método. El equipo revisó la regla, los resultados y los textos.
- **¿Es reproducible?** — Sí: el código es abierto (MIT), los datos se descargan del repositorio oficial y cada cifra sale de un script.

**Si no sabes la respuesta:** *«Buena pregunta; no lo evaluamos. Está anotado como límite en la página de Método.»* Es mejor que improvisar.

---

## Parte 5 · Cifras de bolsillo

| Qué | Cifra |
|---|---|
| Quipus en el corpus / registros KH | 600 / 584 |
| Evaluados por la regla | 103 (277 con menos de 6 grupos, 204 con vacíos) |
| Coincidencias reales vs mezclas | 9 frente a 4,3 · p 0,008 |
| Huánuco frente a modelos falsos | 12.º de 21 |
| Prueba preregistrada | 0 de 5 criterios |
| Sensibilidad «sin nudos = 0» | 294 evaluados · 15 frente a 10,6 (p 0,086) · Huánuco 1.º de 21 |
| Modelo | 26 colgantes + 2 subsidiarias, 7 grupos · estatal 2.000 · local 1.880 |
| Candidatos | KH0494, KH0480, KH0131, KH0408, KH0321 · curiosidad: KH0008 |

---

## Parte 6 · Qué no decir

- ❌ «Encontramos el quipu de Huánuco» → ✅ «encontramos estructuras compatibles».
- ❌ «Leímos / tradujimos el quipu» → ✅ «comparamos su reparto de cantidades».
- ❌ «Fue hallado en Ica» → ✅ «el museo lo atribuye a Ica».
- ❌ «Probamos que…» → ✅ «la evidencia sugiere… con estos límites».
- ❌ Dar los p como certezas → ✅ «menos de una vez en cien si fuera azar».

## Parte 7 · Si te trabas

Vuelve a la frase central: **«Hay estructura que no es azar, pero no es propia de Huánuco; por eso damos cinco candidatos condicionales, cada uno con su punto débil.»**

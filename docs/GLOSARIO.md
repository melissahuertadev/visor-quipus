# Glosario del quipu y del proyecto

Para quien viene de la arqueología pero no ha trabajado con quipus. Va de lo material a lo estadístico. Cada término dice qué es y por qué importa en este reto.

> **Contexto desde Colombia.** No hay quipus arqueológicos conocidos en territorio colombiano. El Tawantinsuyu (el Estado inca) llegó por el norte hasta la frontera de Pasto, en el actual Nariño, y su archivo de quipus está en Perú, Bolivia, Chile y en museos de Europa y Estados Unidos. Lo más cercano en tu práctica es pensar el quipu como un **artefacto textil con información codificada**: se registra como un textil (fibra, torsión, color) y se lee como un documento contable.

---

## 1. El objeto

**Quipu (khipu).** Dispositivo andino de registro hecho de cuerdas anudadas. Guardaba sobre todo cuentas (censos, tributo, almacenes) y, según las crónicas, también relatos. No se ha descifrado como escritura. Se conocen unos 700 con datos publicados (registro KH).

**Cuerda principal.** La cuerda horizontal de la que cuelga todo. Casi nunca lleva nudos de valor. A veces termina en un remate o en una borla.

**Cuerda colgante (pendant).** Cuerda que cuelga de la principal hacia abajo. Es la unidad básica de lectura: cada una suele llevar un número. En los datos es el **nivel 1**.

**Cuerda subsidiaria.** Cuerda atada a otra cuerda, no a la principal. Puede haber subsidiarias de subsidiarias (niveles 2, 3, …). Suelen precisar o desglosar el valor de su madre. En Huánuco hay dos: 10 y 20, colgadas de las cuerdas de 150.

**Cuerda superior (top cord).** Sale de la principal **hacia arriba**, en sentido contrario a las colgantes. Muchas veces vale la **suma** de un grupo de colgantes. Código **T** en los datos. En el reto las sacamos de la firma porque repetían sumas y la inflaban (hallazgo F2).

**Grupo (cluster).** Conjunto de colgantes contiguas separadas de las demás por un espacio vacío en la cuerda principal. Es la unidad de organización y de suma. En la ficha de Huánuco hay 7 grupos, y dentro de ellos el autor del modelo distingue 12 categorías de servicio (por ejemplo, el grupo 3 reúne a extractores y tejedores). En los datos: `okr_group_id`.

**Espaciado.** Distancia en centímetros entre grupos (`group_spacing_cm`). En la ficha de Huánuco es ilustrativo: el testimonio de 1549 no da medidas.

**Marcador, lazo, extensión.** Elementos atados a la principal que no son colgantes normales: borlas o marcadores (M), nudos de unión (K), colgantes atadas por los dos extremos (PA), extensiones (X). También los excluimos de la firma.

**Recto / verso.** Cara por la que la colgante se ata a la principal (el nudo de unión mira hacia adelante o hacia atrás). Algunos investigadores creen que codifica una distinción binaria, como mitades (*hanan* / *hurin*).

**Canuto.** Pequeño tubo o envoltura que agrupa varias cuerdas. Es raro.

---

## 2. Cómo se leen los números

**Sistema decimal posicional.** Cada cuerda lleva su número en grupos de nudos a distintas alturas. Lo más cerca de la principal son las potencias mayores: millares, luego centenas, luego decenas. Las unidades van abajo, cerca del extremo libre.

**Nudo simple (S).** Nudo de una vuelta. Se usa para decenas, centenas y millares: tres nudos simples a la altura de las centenas = 300.

**Nudo largo (L).** Nudo con varias vueltas. Solo va en las unidades: un nudo largo de 7 vueltas = 7.

**Nudo en ocho (E).** Forma normal de escribir el 1 en las unidades, porque un nudo largo de una sola vuelta no se distingue de uno simple.

**Cero.** Es un espacio vacío en la posición que correspondía. Ojo: una cuerda **sin ningún nudo** no es necesariamente un cero. Puede ser un dato perdido o una cuerda que no llevaba número. Por eso en todo el proyecto **un vacío no es cero**.

**Dirección del nudo (S / Z).** Hacia qué lado se inclina el eje del nudo. Se registra y algunos piensan que significa algo; no está claro.

**Relaciones de suma.** Una cuerda (o un grupo) cuyo valor es la suma de otras del mismo quipu o de otro quipu. Marcia y Robert Ascher las documentaron en detalle. Son el indicio más claro de contabilidad.

**Quipus pareados o «match».** Dos quipus que repiten casi los mismos datos, como copias de control. En Incahuasi hay varios pares.

---

## 3. Color y manufactura

**Código de color Ascher.** Abreviaturas de dos letras con que se registra el color a ojo: W (blanco), AB (marrón claro), MB (marrón medio), KB (marrón oscuro), BL (azul pálido), GG (verde grisáceo), etc. Hay unos 60 códigos. Dependen de quien registra: dos investigadores pueden llamar distinto al mismo color.

**Familia de color.** Agrupación de códigos parecidos (claros, marrones oscuros, azules…). La usamos para probar si un resultado depende de matices finos de color (hallazgo F20).

**Jaspeado (`:`) y torcido (`-`).** Cuerdas con dos colores. Jaspeado: las fibras se hilaron mezcladas (W:KB). Torcido o «barber pole»: dos cabos de distinto color torcidos juntos (W-KB).

**Fibra.** Algodón o camélido (alpaca, llama; vicuña y guanaco son más raros). Se identifica a ojo o al microscopio. Distinguir especies de camélido exige proteómica, que destruye muestra.

**Hilado y torsión (S / Z).** Dirección en que se tuercen las fibras al hilar y luego al plegar los cabos. Lo típico andino es hilado en Z y plegado en S. Se registra en la mayoría de quipus; un 20 % no tiene ese dato.

**Teñido.** Los colores pueden ser naturales del camélido o tintes: cochinilla (rojos), índigo (azules), *Relbunium* (rojizos). Para saberlo hace falta análisis químico (HPLC). Solo hay un estudio reciente de tintes en quipus (Milillo et al. 2023, sobre dos quipus wari).

**Degradación.** Decoloración, suciedad y tratamientos de conservación cambian el color observado. Los códigos registran el aspecto actual, no el original.

---

## 4. Contexto andino

**Quipucamayoc.** Especialista que hacía y leía quipus. En la visita de 1549 fueron ellos quienes «leyeron» el quipu ante los españoles.

**Visita.** Inspección colonial de una provincia para contar población y tributo. Las respuestas se tomaban a menudo de los quipus locales.

**Visita de Huánuco (1549).** La hicieron Juan de Mori y Hernando Alonso Malpartida. Los señores chupaychu declararon, ante escribano e intérprete, los servicios que daban al Inca; el testimonio tiene 23 entradas. Que cada entrada corresponda a una cuerda es la lectura del autor del modelo. La transcribió Marie Helmer (1955–56). No confundir con la visita de Íñigo Ortiz de Zúñiga (1562), que es casa por casa.

**Chupaychu (chupachos).** Grupo étnico de la provincia inca de Huánuco, en la sierra central del Perú.

**Mit'a.** Trabajo debido al Estado inca. El testimonio de Huánuco habla de contingentes fijos («a la continua»; «si se moría alguno daban otro»), no de turnos rotativos, así que conviene usar el término con cautela.

**Waranqa.** Agrupación nominal de mil unidades domésticas (hogares, no trabajadores) en la administración inca. Los chupaychu tenían cuatro. La idea de un total de 4.000 viene de ahí: el testimonio no lo da, pero la reconstrucción lo usa (el oro, «3 de cada 100», se fija en 120, que es el 3 % de 4.000).

**Yanacona, mitmaq (mitimaes).** Yanacona: servidor permanente, sacado de su comunidad. Mitmaq: colono trasladado por el Estado a otra región. En el testimonio de Huánuco solo los 150 «para yanaconas de Guaynacaba» se nombran así; las guardias del cuerpo de Topa Inca y de Chachapoyas y Quito se rotulan «yanaconas» y «mitmas» en la lectura del autor del modelo.

**Género (del modelo).** Término de las bases del reto: la clase hipotética de quipus que se parecerían al de Huánuco en su organización. No es un género documentado por la arqueología; es lo que se pone a prueba.

**Cumbi.** Tejido fino, de prestigio, producido para el Estado. En Huánuco hay 400 personas «para hacer cumbi».

**Tambo.** Posada y depósito estatal en los caminos incas.

**Incahuasi.** Centro administrativo inca en el valle de Cañete, con depósitos. Sus quipus, hallados entre maní, ají y frijol, son cuentas de almacén (Urton y Chu). De ahí sale KH0494, uno de nuestros candidatos.

**Puruchuco, Pachacamac, Santa.** Otros conjuntos importantes. Puruchuco: jerarquía contable (Urton y Brezine). Pachacamac: santuario costero con muchos quipus. Santa: quipus coloniales ligados a documentos de tributo (Medrano y Urton).

**Horizonte Tardío.** Período del dominio inca, entre c. 1450 y 1532.

---

## 5. Los datos

**Open Khipu Repository (OKR).** Base de datos abierta de quipus, heredera de la base de Harvard (Urton y Brezine). Registra cuerda por cuerda y nudo por nudo.

**Open Quipu.** Versión curada del OKR que dio la organización: el corpus oficial del reto. Tres ediciones: Small (una tabla simple), Medium (600 fichas y 52.706 cuerdas, la que usamos) y Large (todas las tablas originales y las medidas).

**Ficha.** Registro de un quipu. Un mismo quipu físico puede tener varias fichas.

**Código QU.** Identificador de inventario de Open Quipu (QU0001…).

**Código KH.** Identificador estable del OKR (KH0001…). Un QU puede reunir varios KH; por eso trabajamos por KH.

**QU1001.** La ficha de referencia del reto: la reconstrucción moderna de Alejo Rojas del quipu de Huánuco de 1549. No es un quipu arqueológico. Tiene 26 colgantes y 2 subsidiarias en 7 grupos. Estatal (800 + 700) + 500 = 2.000; local (800 + 580) + 500 = 1.880. Sus colores son elecciones de la reconstrucción.

**Registrador.** Quien documentó el quipu (prefijo del alias: AS = Ascher, UR = Urton/base de Harvard). Cada uno usó su propio vocabulario de colores.

**`value_status`.** Si el valor de una cuerda se pudo calcular: «available» (disponible), «no_knots» (sin nudos) y otros. Solo «available» cuenta como número.

---

## 6. El método del proyecto

**Firma.** La regla con que medimos cuánto se parece un quipu a Huánuco. Busca seis grupos seguidos cuyas sumas tengan las proporciones del modelo (800 : 700 : 800 : 580 : 500 : 500) y suma rasgos de patrón y de color. Da un **puntaje** de 0 a 1.

**Ventana.** El tramo de grupos contiguos del quipu donde la firma encaja mejor.

**Categoría.** En la firma, cada uno de los 6 grupos del modelo que se suman, con su rótulo (albañiles y agricultores, yanaconas y mitmas, extractores y tejedores…); los rótulos y la división estatal/local son del autor del modelo. Un grupo «coincide» si su proporción queda a ±5 puntos de la del modelo. El protocolo distingue además 12 categorías dentro de los grupos, que la firma no compara.

**Registro evaluable.** Ficha que tiene al menos una ventana completa: 6 grupos o más, sin valores vacíos en los grupos que se suman. En la firma v2, solo 103 de 584 lo son; en v3, 242, y en v3.1, 328, porque la alineación flexible y la imputación de vacíos dejan entrar más registros.

**Candidato condicional.** Quipu que supera varias pruebas pero no todas. Lo presentamos con su punto débil a la vista.

---

## 7. Estadística, en palabras simples

**Mezcla (permutación).** Reordenar al azar las cuerdas dentro del mismo quipu, sin cambiar sus valores ni colores. Si el puntaje real casi nunca lo alcanzan las mezclas, el orden importa.

**p.** De cada 100 mezclas, cuántas igualan o superan el puntaje real. p = 0,01 significa que el azar del propio quipu lo alcanza 1 de cada 100 veces. Por convención, menos de 0,05 se toma como «no es casualidad».

**p condicional.** El mismo p, pero contando solo las mezclas que se pueden puntuar. Corregir esto bajó los validados de 35 a 13.

**Comparaciones múltiples (BH, q).** Si pruebas 90 quipus, unos 4 o 5 saldrán con p < 0,05 por pura suerte. La corrección de Benjamini-Hochberg da un **q** que tiene eso en cuenta. Usamos q < 0,1.

**Modelo nulo.** Lo que esperaríamos si no hubiera nada: aquí, las mezclas.

**Control negativo (modelos falsos).** Correr el mismo método con modelos inventados, con las mismas sumas en otro orden. Si los falsos rinden igual que Huánuco, la coincidencia no es propia de Huánuco.

**p_esp (especificidad).** De los 179 modelos falsos, qué parte iguala o supera a Huánuco en ese quipu. Menos de 0,05 significa que Huánuco encaja mejor que casi cualquier reordenamiento.

**Control positivo.** Probar el método con casos donde ya sabemos la respuesta: los quipus administrativos conocidos deberían puntuar más. No pasó.

**Ataque.** Una prueba que intenta romper un resultado: leer el quipu al revés, cambiar los pesos, agrupar los colores, mezclar grupos enteros. La matriz de ataques junta 8.

**Escéptico (en el loop).** El rol de subagente que intentaba romper cada hallazgo antes de aceptarlo.

---

## 8. Palabras que conviene evitar ante el jurado

- «Desciframos» o «traducimos»: no se descifró nada.
- «Registra lo mismo que Huánuco»: solo hay estructuras numéricas compatibles.
- «Prueba»: hablamos de evidencia y de pruebas estadísticas, con sus límites.

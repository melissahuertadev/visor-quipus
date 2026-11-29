# Plan de mejora de la firma (v3)

**Restricción.** Solo se usan:

- el corpus oficial Open Quipu, en sus ediciones Small, Medium y Large;
- la ficha QU1001;
- los materiales que publicó la organización: bases, guía del modelo, presentación de Alejo Rojas, extracto de la visita de 1549, estudio de Murra que enlazan las bases y la guía «Cómo reconstruir un quipu».

Ningún quipu, transcripción ni etiqueta de fuera. La literatura solo sirve para explicar, nunca como dato ni como etiqueta.

**Objetivo.** Una firma que:

1. no dependa de pesos puestos a mano;
2. no deje fuera quipus enteros por un vacío;
3. tolere las diferencias de criterio entre registradores;
4. dé a cada candidato un intervalo de confianza, no un puesto fijo;
5. distinga «parecido a Huánuco» de «parecido a cualquier quipu contable».

---

## Diagnóstico de la firma v2

| Causa de inestabilidad | Evidencia |
|---|---|
| Pesos 50/25/25 elegidos a mano | KH0494: top 5 en 0 % de las combinaciones de pesos, top 10 en 94 % (F23) |
| Un solo modelo, reconstruido | Cifras con interpretación del autor: plata, oro, sal (F13) |
| Alineación rígida, un grupo del modelo = un grupo registrado | 277 registros con menos de 6 grupos quedan fuera (F12) |
| Un vacío anula la ventana | Solo 103 de 584 evaluables; 13 sin mezclas suficientes (F8) |
| Color comparado por código exacto | KH0494 y KH0008 caen con familias gruesas (F20); los vocabularios cambian según el registrador (F20) |
| Rasgos genéricos premiados igual que los raros | Pares iguales y alternancia también abundan fuera de Huánuco (F15, F21) |

---

## Fase 1 · Modelo de fondo aprendido del corpus

Es la base de todo lo demás. Describe cómo es un quipu típico **del propio corpus**.

- **Valores:** distribución de valores por cuerda, por magnitud (unidades, decenas, centenas). Probabilidad de que una cuerda repita la anterior, de que alterne, de que sea redonda.
- **Grupos:** distribución del número de cuerdas por grupo, de la razón entre sumas de grupos vecinos y de los grupos de una sola cuerda.
- **Color:** probabilidad de que una cuerda repita el color de la vecina, dentro y entre grupos, **condicionada al registrador** (prefijo AS, UR, etc.).
- **Vacíos:** tasa de vacíos por registrador y por posición.
- **Datos:** todo sale de Medium; Large aporta la tabla de colores.
- **Validación:** se ajusta con la mitad de las colecciones y se mide la verosimilitud en la otra mitad. Un buen fondo predice quipus que no vio.

**Entregable:** `analysis/fondo.py` y un informe de qué rasgos son comunes y cuáles raros en el corpus.

## Fase 2 · Modelo de Huánuco como gramática, con sus variantes documentales

- **Gramática:** QU1001 se escribe como una gramática, no como una lista de valores:
  - dos bloques;
  - cada bloque con dos subtotales y un cierre de una sola cuerda;
  - pares iguales dentro de los subtotales;
  - un tramo «otros» opcional.
- **Variantes:** solo las que permite el material oficial (extracto de la visita de 1549 y presentación de Rojas):
  - plata: 60 o 60 + 60;
  - sal: 60, 40 o 50;
  - oro: «3 de cada 100», con el total que lo hace entero;
  - grupo 5: presente o ausente;
  - colores: con los de la reconstrucción o sin color, ya que el testimonio no los registra.
- **Resultado:** unas 24 variantes, cada una con su gramática. La original de QU1001 es una más.
- **Escala:** queda como dato desconocido (×1, ×1/10, ×10 u otra) y se estima en cada quipu.

**Entregable:** `analysis/modelo_huanuco.py` con las variantes y una tabla que documenta de qué frase del testimonio sale cada una.

## Fase 3 · Alineación flexible (perfil con huecos)

Reemplaza la ventana rígida.

- **Fusiones y divisiones:** un grupo del modelo puede caer en uno, dos o tres grupos registrados contiguos, y viceversa. Cada fusión tiene un costo aprendido del fondo: qué tan seguido un registrador parte o une grupos.
- **Huecos:** se admiten cuerdas faltantes o rotas con un costo. Un vacío se trata como valor desconocido y se integra con la distribución del fondo, sin anular nada.
- **Orden de lectura:** registrado o invertido, como variable del modelo. El resultado reporta la probabilidad de cada sentido.
- **Algoritmo:** programación dinámica, como los perfiles HMM usados para buscar motivos en secuencias.

**Entregable:** `analysis/alineacion.py`. Primera prueba: QU1001 contra sí mismo y contra versiones dañadas de sí mismo (cuerdas borradas, grupos fusionados) debe seguir dando la mejor alineación.

## Fase 4 · Puntaje como razón de verosimilitud

`LR = log P(quipu | gramática de Huánuco) − log P(quipu | fondo)`

- **Sin pesos:** cada rasgo aporta según lo raro que es en el fondo. Un par igual aporta poco; un cierre gemelo de valores altos con subtotales en proporción aporta mucho.
- **Por variante:** se calcula el LR con cada variante del modelo. Se reportan el máximo, la mediana y en cuántas variantes el LR es positivo.
- **Contribución por categoría:** se descompone el LR por grupo del modelo. Esto responde «qué categorías coincidieron» con un número por categoría, no con el umbral de ±5 puntos.

**Entregable:** `analysis/firma_v3.py` y un `run_v3.py` que escribe el mismo tipo de salidas que hoy: ranking, fichas y JSON para el visor.

## Fase 5 · Color robusto, solo con el corpus

- **Espacio perceptual:** cada código Ascher pasa a CIELAB con los RGB de la tabla del OKR (Large, `okr_ascher_color_dc`). Se compara por distancia perceptual (CIEDE2000), no por igualdad de letras.
- **Calibración entre registradores:** se buscan en Large los quipus que aparecen en las dos fuentes, `okr_*` y `as1_as9_*`. Con ellos se aprende la equivalencia entre vocabularios: qué llama UR a lo que AS llama «B». Si no hay suficientes, se declara y el color queda con incertidumbre alta.
- **Peso del color en el modelo de Huánuco:** como el testimonio de 1549 no registra colores, el color entra con una varianza amplia. La firma deja de depender de él sin que haya que quitarlo a mano.

**Entregable:** `analysis/color.py` y un informe de la calibración entre AS y UR.

## Fase 6 · Estructura de sumas y quipus en conjunto

Todo dentro del corpus.

- **Grafo de relaciones de suma:** para cada quipu se calculan qué cuerdas o grupos suman a otros. Se mide si existe una jerarquía de totales coherente, como subtotal → bloque → total.
- **Conjuntos:** se buscan pares o tríos de quipus de la misma procedencia y museo del corpus cuyos totales encajen entre sí. Huánuco eran cuatro waranqas: el registro pudo repartirse en varios quipus. Para no buscar entre todas las combinaciones posibles, solo se combinan quipus que el corpus vincula: mismo lote, objeto compuesto o mismo número de museo.

**Entregable:** `analysis/sumas.py`, con una lista de conjuntos candidatos y su LR combinado.

## Fase 7 · Protocolo de validación

1. **Preregistro:** las fases 1 a 6 y los criterios de éxito se escriben y se suben al repositorio **antes** de correr sobre el corpus de prueba.
2. **Desarrollo y prueba separados por colección:** se ajusta con la mitad de los museos y se evalúa con la otra mitad. Se repite cambiando los papeles para validación cruzada.
3. **Familia de nulos:**
   - mezcla dentro del registro;
   - mezcla por grupos;
   - corridas de valores iguales;
   - quipus sintéticos generados por el modelo de fondo, que es el nulo más exigente;
   - modelos falsos: variantes de Huánuco con las sumas permutadas.
4. **Control positivo interno:** sin etiquetas de fuera. Se usan quipus sintéticos de Huánuco «plantados» dentro de quipus reales: se dañan con vacíos, fusiones y cambio de escala y se mezclan con el corpus. El método debe encontrarlos. Así se mide la sensibilidad, es decir, qué tan dañado puede estar un Huánuco real antes de que se nos escape.
5. **Análisis multiverso y bootstrap:** se recorren todas las variantes del modelo, nulos y decisiones razonables, y se remuestrean cuerdas y grupos. Cada candidato recibe un intervalo de puesto y un porcentaje de universos en que aparece.
6. **Corrección por comparaciones múltiples:** Benjamini-Hochberg sobre todos los registros evaluados.

## Criterios de éxito (fijados antes)

- **Cobertura:** se evalúan al menos 300 de los 584 registros, contra 103 hoy.
- **Estabilidad:** el top 5 comparte al menos 4 miembros en el 80 % de los universos del multiverso.
- **Sensibilidad:** se recupera al menos el 80 % de los Huánuco plantados con hasta 20 % de cuerdas vacías.
- **Especificidad:** los modelos falsos dan un LR medio menor que Huánuco en los candidatos. Si no pasa, se reporta como hoy: hay estructura, pero no es propia de Huánuco.
- Con el color en varianza amplia, ningún candidato debe depender solo del color.

Si no se cumplen, el resultado sigue siendo válido para el nivel 3: se informa qué criterio falla y por qué.

## Orden y dependencias

| Fase | Depende de | Aporta sobre todo |
|---|---|---|
| 1 Fondo | — | quita los pesos; distingue lo raro de lo común |
| 2 Gramática y variantes | — | ya no depende de una sola lectura del modelo |
| 3 Alineación flexible | 1 | cobertura; tolera criterios de registro; integra los vacíos |
| 4 Razón de verosimilitud | 1, 2, 3 | puntaje sin pesos, con contribución por categoría |
| 5 Color perceptual | 1 | quita la dependencia de los códigos exactos |
| 6 Sumas y conjuntos | 4 | evidencia propia de planificación |
| 7 Validación | 1–6 | estabilidad e intervalos |

**Ruta mínima con más impacto:** fases 1, 2, 3 y 4 junto con los controles plantados de la fase 7. Las fases 5 y 6 refinan.

## Qué no se hace (por la restricción)

- Usar otros quipus con correspondencia documental (por ejemplo, transcripciones de Santa) como ejemplos o como entrenamiento.
- Usar etiquetas de la literatura («administrativo», «censo») como verdad. Solo valen como contexto en el texto.
- Usar imágenes externas de los quipus.
- Usar datos de quipus que no estén en Open Quipu, como KH0608–KH0630.

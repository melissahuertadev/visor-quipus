# Nivel de las 12 categorías del protocolo (diagnóstico exploratorio)

Generado por `analysis/explore/categorias_protocolo.py`. No cambia la regla v2 ni los candidatos: mira, dentro de los grupos
de la mejor ventana de cada registro evaluable, si se pueden leer las categorías del protocolo.

- Registros evaluables por la firma v2: **103**. Con cuerdas suficientes para partir todos sus grupos en categorías: **45**.
- Ajuste interno con cortes libres por orden (0 a 1): QU1001 1.00; corpus mediana **0.90**, percentil 90 0.97.
  Con cortes libres casi cualquier grupo se ajusta: este ajuste no distingue por sí solo.
- Cortes que caen en un cambio de color: QU1001 **5 de 6**; corpus 198 de 428 (46 %),
  frente a una tasa base de 38 % de vecinas con distinto color dentro de los mismos grupos.

| Candidato | Puntaje v2 | Ajuste interno | Grupos sin cuerdas suficientes | Cortes en cambio de color |
|---|---|---|---|---|
| KH0494 | 0.618 | 0.94 | 0 | 0 de 6 |
| KH0008 | 0.696 | 0.80 | 0 | 1 de 6 |
| KH0480 | 0.667 | 0.74 | 0 | 1 de 6 |
| KH0131 | 0.611 | 0.62 | 2 | 2 de 2 |
| KH0408 | 0.638 | 0.86 | 0 | 0 de 6 |

**Lectura.** En la ficha, el color marca las categorías dentro de los grupos. En el corpus, los cortes que mejor
reproducen las proporciones del protocolo caen en un cambio de color algo más que cualquier par de vecinas, pero muy
lejos de la ficha, y en los candidatos casi nunca. El nivel de categorías, tal como lo marca la ficha, no aparece:
confirmarlo o descartarlo exige un estudio preregistrado con datos no vistos (Método, «Siguiente paso: v4»).

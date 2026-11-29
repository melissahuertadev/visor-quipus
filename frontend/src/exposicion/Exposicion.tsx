import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import Deck, { Cuenta, type Lamina } from "./Deck";
import ModeloQU1001 from "./ModeloQU1001";
import { HuanucoShareChart } from "../huanuco/HuanucoReference";
import { MatchRadarChart } from "../huanuco/Coincidencias";
import { bestHuanucoTrial, HuanucoDistribution, HuanucoLayoutCards, HuanucoPairingsTable, HuanucoTrialsTable } from "../huanuco/ComoFunciona";
import { coincidencias, cuerdasCrudas, referencia } from "../huanuco/datos";
import { compareQuipus } from "../comparador/patternMatcher";
import type { Coincidencia } from "../huanuco/tipos";
import "./hallazgos.css";

// La exposición del proyecto: el deck de la presentación (narrativa y resultados de la validación) unido a
// las láminas del método (contado con KH0408) y enriquecido con datos vivos: el reparto de Huánuco,
// el radar de las seis coincidencias, la auditoría del corpus y la comparación cuerda a cuerda sobre KH0494.

const ejemplo: Coincidencia = coincidencias.find(({ kh }) => kh === "KH0408")!;
const pct = new Intl.NumberFormat("es", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });
const miles = new Intl.NumberFormat("es-ES", { useGrouping: "always" } as unknown as Intl.NumberFormatOptions);
const serie = ["#78c7a8", "#81b5ee", "#e79d86", "#c4a3ed", "#e3cb78", "#82c8d4"];

// Top 5 condicional, después de la revisión arqueológica: KH0008 sale (curiosidad de color) y entra KH0321 (6.º por robustez).
// Grupos cercanos (de 6, ±5 puntos) en results/fichas; ataques superados (de 8) en plataforma/datos/matriz_robustez.json.
const CANDIDATOS: [kh: string, lugar: string, grupos: number, ataques: number, debil: string][] = [
  ["KH0494", "Incahuasi (archivo de almacenes)", 4, 6, "Su grupo 7 es una sola cuerda (250). Su sitio, Incahuasi, es un archivo de almacenes: contexto estatal, no una visita de servicios."],
  ["KH0480", "Pachacamac (atribuida)", 4, 6, "Comparte el número de inventario VA42607 con KH0479, KH0481 y KH0482: probablemente un mismo objeto; no son evidencias independientes."],
  ["KH0131", "Ica (atribuida)", 2, 6, "11 cuerdas; en la ventana, valores de 1 a 6: casi cualquier proporción encaja."],
  ["KH0408", "cerca de Callango (atribuida)", 5, 6, "Todas sus cuerdas son de un solo color: el color no aporta."],
  ["KH0321", "sin procedencia registrada", 3, 4, "123 de 179 modelos falsos lo igualan; el orden de sus grupos no aporta."],
];

/** Render 3D de una pieza (frontend/public/img/piezas). Si la imagen no existe, no deja un hueco roto. */
const Pieza = ({ kh, chica = false, pie = true }: { kh: string; chica?: boolean; pie?: boolean }) => (
  <figure className={`pieza-3d${chica ? " chica" : ""}`}>
    <img src={`/img/piezas/${kh.toLowerCase()}.jpg`} alt={`Reconstrucción 3D de ${kh}`}
         onError={(e) => { (e.currentTarget.parentElement as HTMLElement).style.display = "none"; }} />
    {pie && <figcaption>{kh}</figcaption>}
  </figure>
);
const Franja = () => (
  <div className="franja" aria-label="Los cinco candidatos, reconstruidos">
    {CANDIDATOS.map(([kh]) => <Pieza key={kh} kh={kh} />)}
  </div>
);

/** Escala los componentes de las páginas (pensados para ~1000 px) al escenario de 1920. */
const Fig = ({ z = 1.6, children, ancho }: { z?: number; children: ReactNode; ancho?: number }) =>
  <div className="fig" style={{ zoom: z, width: ancho } as CSSProperties}>{children}</div>;

interface Auditoria { totalCords: number; colorsMissing: number; valuesMissing: number; valueStatus: Record<string, number>; recordsAudited: number }
function useAuditoria() {
  const [a, setA] = useState<Auditoria | null>(null);
  useEffect(() => {
    let vivo = true;
    fetch("/api/datos/attributes_audit.json").then((r) => r.ok ? r.json() : null).then((d) => { if (vivo && d) setA(d.totals); }).catch(() => {});
    return () => { vivo = false; };
  }, []);
  return a;
}

type Comparacion = ReturnType<typeof compareQuipus>;
function useComparador(kh: string) {
  const [r, setR] = useState<Comparacion | null>(null);
  useEffect(() => {
    let vivo = true;
    cuerdasCrudas(kh).then(({ cords }) => { if (vivo) setR(compareQuipus(referencia.cords, cords, { referenceBlocks: referencia.blocks })); }).catch(() => {});
    return () => { vivo = false; };
  }, [kh]);
  return r;
}

interface Secuencia { referenceCount: number; coverage: { alignedPairs: number; colorMatchRate: number | null; meanValueDifference: number | null } }
function Metodo({ nombre, s, que }: { nombre: string; que: string; s: Secuencia }) {
  return (
    <div className="metodo">
      <h3>{nombre}</h3>
      <p className="que">{que}</p>
      <dl>
        <div><dt>Parejas de cuerdas</dt><dd>{s.coverage.alignedPairs} <small>de {s.referenceCount}</small></dd></div>
        <div><dt>Color igual</dt><dd>{s.coverage.colorMatchRate == null ? "—" : pct.format(s.coverage.colorMatchRate)}</dd></div>
        <div><dt>Diferencia media de valor</dt><dd>{s.coverage.meanValueDifference == null ? "—" : pct.format(s.coverage.meanValueDifference)}</dd></div>
      </dl>
    </div>
  );
}

export default function Exposicion() {
  const ref = referencia;
  const totalModelo = ref.service_totals.State! + ref.service_totals.Local!;
  const g1 = ejemplo.grupos.find(({ grupo_modelo }) => grupo_modelo === 1)!;
  const totalEjemplo = ejemplo.grupos.reduce((s, g) => s + g.suma, 0);
  const g1Modelo = ref.blocks.find(({ start_order }) => start_order === 1)!.calculated_total;
  const cercanos = ejemplo.grupos.filter(({ coincide }) => coincide).length;
  const aud = useAuditoria();
  const cuerdas = useComparador("KH0494");
  const radar = coincidencias.map((c, k) => ({ ...c, color: serie[k]!, n: c.grupos.filter(({ coincide }) => coincide).length }))
    .sort((a, b) => b.n - a.n);

  const laminas: Lamina[] = [
    {
      id: "portada", clase: "portada",
      cuerpo: <>
        <svg className="tejido" role="img" aria-label="Emblema: la K de khipu, un cordón anudado a una cuerda colgante"><title>Buscador de Huánuco</title></svg>
        <p className="marca-txt">Buscador de Huánuco</p>
        <p className="pie">Binary Warmis · Hackatón Global del Quipu 2026</p>
      </>,
      notas: <>Somos Binary Warmis. <span className="cue">(El emblema: la K de khipu. El palo es una cuerda colgante y el cordón se anuda a ella, como los nudos que guardan los números.)</span> N abre y cierra estas notas; F, pantalla completa.</>,
    },
    {
      id: "pregunta", capitulo: "La pregunta",
      cuerpo: <>
        <p className="frase">¿Hay quipus del género de Huánuco?</p>
        <p className="dato">En las 600 fichas del corpus oficial Open Quipu. Y si los hay: ¿es casualidad?</p>
      </>,
      notas: <>Nuestra pregunta: ¿hay en el corpus oficial Open Quipu khipus del género del modelo de Huánuco de 1549, y podemos mostrar que no es casualidad? La respuesta corta: hay estructura que no es azar, pero no es propia de Huánuco.</>,
    },
    {
      id: "respuesta", capitulo: "La respuesta", clase: "con-franja",
      cuerpo: <>
        <p className="frase media">Hay estructura que no es azar,<br /><span className="acento">pero no es propia de Huánuco.</span></p>
        <p className="dato">Proponemos cinco candidatos condicionales, cada uno con su punto débil. Ninguno resiste todas las pruebas.</p>
        <Franja />
      </>,
      notas: <>La respuesta primero, la evidencia después. Uno: en el corpus hay más parecidos con el modelo de los que da el azar, nueve frente a 4,3 en las mezclas. Dos: no es propio de Huánuco, porque las mismas sumas en otro orden encuentran un exceso parecido. Tres: por eso no damos un ganador sino cinco candidatos condicionales: KH0494, KH0480, KH0131, KH0408 y KH0321, cada uno con su punto débil. Y la prueba que escribimos antes de correrla no cumplió sus criterios: lo decimos de frente. <span className="cue">Pregunta principal declarada: nivel 2 (top 5), con respaldo de nivel 3 (no es casualidad).</span></>,
    },
    {
      id: "modelo", capitulo: "El modelo",
      cuerpo: <>
        <div className="modelo-svg"><ModeloQU1001 /></div>
        <div className="modelo-pie">
          <p className="t">QU1001 · Huánuco, 1549</p>
          <p className="sumas"><span className="est">Estatal (800 + 700) + 500 = 2.000</span><br />Local (800 + 580) + 500 = 1.880</p>
        </div>
        <p className="dato chico">Reconstrucción moderna de Alejo Rojas: espaciado ilustrativo; los colores son de la reconstrucción, el testimonio no los registra.</p>
      </>,
      notas: <>En 1549, en la visita de Juan de Mori y Hernando Alonso Malpartida, se anotaron los servicios que los chupaychu de Huánuco daban al Inca. Alejo Rojas lo reconstruyó como la ficha QU1001: veintiséis colgantes y dos subsidiarias en siete grupos; servicios estatales, dos mil; locales, mil ochocientos ochenta. No es simétrica, y las bases piden no forzar los datos. Plata, oro y sal son elecciones del autor, el espaciado es ilustrativo y los colores también, porque el testimonio no registra colores.</>,
    },
    {
      id: "reconstruccion", capitulo: "El modelo", clase: "reconstruccion",
      cuerpo: <>
        <p className="titulo">La ficha, reconstruida cuerda por cuerda.</p>
        <Pieza kh="QU1001" pie={false} />
        <p className="dato chico">Largos, nudos, torsión y colores salen de la ficha; la curva, el abanico, el grosor y la luz son convenciones del visor.</p>
      </>,
      notas: <>Así se ve la ficha QU1001 en nuestra sala 3D. Todo lo que es dato (cuántas cuerdas, sus valores en nudos, sus colores) sale de la ficha; la forma en que cuelgan, el grosor y la luz son decisiones visuales nuestras. Recordar que QU1001 es una reconstrucción moderna, no un quipu arqueológico. <span className="cue">Plataforma: /sala/QU1001.</span></>,
    },
    {
      id: "reparto-modelo", capitulo: "El modelo",
      cuerpo: <>
        <p className="titulo">Dos bloques, seis grupos que se pueden comparar.</p>
        <Fig z={1.75} ancho={900}><HuanucoShareChart reference={ref} labelledBy="l-reparto-modelo" /></Fig>
        <p className="dato chico">Total de los seis grupos: <b><Cuenta v={totalModelo} /></b>. El grupo 5 registra otros servicios y queda fuera de la suma.</p>
      </>,
      notas: <>Partimos de una premisa del reto: lo que se conserva de un quipu a otro del mismo género no son las cantidades sino el reparto, es decir, cuánto aporta cada grupo al total. En la lectura del autor del modelo, los grupos 1, 2 y 6 son servicios estatales y los 3, 4 y 7, locales (todos son servicios al Inca; la división es suya). El grupo 5, «otros servicios», queda fuera. Esa huella de seis porcentajes es la que comparamos con cada quipu.</>,
    },
    {
      id: "vacios", capitulo: "Los datos",
      cuerpo: <>
        <p className="titulo">Un dato vacío no se inventa.</p>
        <div className="cifras">
          <div><b>{aud ? <Cuenta v={aud.totalCords} /> : "52.706"}</b><span>cuerdas auditadas en {aud ? miles.format(aud.recordsAudited) : "588"} registros</span></div>
          <div><b>{aud ? <Cuenta v={aud.valuesMissing} delay={350} /> : "16.945"}</b><span>sin valor: casi todas sin nudos</span></div>
          <div><b>{aud ? <Cuenta v={aud.valuesMissing / aud.totalCords} pct dec={1} delay={500} /> : "32,1 %"}</b><span>de las cuerdas no suman</span></div>
          <div><b>{aud ? <Cuenta v={aud.colorsMissing} delay={650} /> : "1.305"}</b><span>sin color registrado</span></div>
        </div>
        <p className="dato chico">Las bases piden no contar una cuerda sin nudos como cero; la organización respondió que vale cero. Probamos las dos lecturas: como vacío se evalúan 103 registros; como cero, 294. Los cinco candidatos superan sus mezclas en las dos.</p>
      </>,
      notas: <>La auditoría del corpus Medium: de casi cincuenta y tres mil cuerdas, un tercio no tiene valor que sumar, casi siempre porque no tiene nudos, y mil trescientas no tienen color. Las bases piden no contar esas cuerdas como cero, y así está el resultado oficial: un grupo con una cuerda sin valor no se evalúa. La organización respondió después que sin nudos es cero. Corrimos las dos lecturas con la misma regla. Como vacío: 103 registros evaluados, nueve coincidencias frente a 4,3 de las mezclas, p 0,008, y Huánuco duodécimo entre veintiún modelos. Como cero: 294 registros, quince frente a 10,6, p 0,086, y Huánuco primero entre los veintiuno. Los cinco candidatos superan sus propias mezclas en las dos lecturas, y en la segunda sube al primer puesto KH0246, de Leymebamba. <span className="cue">Detalle: results/sensibilidad_sin_nudos_cero.md.</span></>,
    },
    {
      id: "disposiciones", capitulo: "El método",
      cuerpo: <>
        <p className="titulo">Dos formas de colocar el modelo sobre un quipu.</p>
        <Fig z={1.7} ancho={940}><HuanucoLayoutCards /></Fig>
      </>,
      notas: <>No sabemos en qué orden aparecerían los grupos en otro quipu, así que probamos dos disposiciones: el orden del dibujo de Huánuco, que permite dejar hasta tres grupos fuera en el lugar de «otros servicios», y los bloques seguidos, primero los tres estatales y luego los tres locales. Siempre respetando el orden registrado de las cuerdas.</>,
    },
    {
      id: "tramos", capitulo: "El método",
      cuerpo: <>
        <p className="titulo">Buscamos el mejor tramo: {ejemplo.kh}.</p>
        <Fig z={1.45} ancho={1080}><HuanucoTrialsTable /></Fig>
        <p className="dato chico">{ejemplo.tramo.evaluados} pruebas. Gana el tramo {bestHuanucoTrial.inicio}–{bestHuanucoTrial.fin} con {bestHuanucoTrial.puntaje.toLocaleString("es", { minimumFractionDigits: 3, maximumFractionDigits: 3 })}.</p>
      </>,
      notas: <>Con KH0408 como ejemplo: recorremos tramos de cuerdas y, para cada uno, las dos disposiciones. El puntaje de cada prueba es nuestra regla de parecido. Nos quedamos con el tramo de mayor puntaje; los demás quedan registrados para quien quiera revisarlos.</>,
    },
    {
      id: "emparejamientos", capitulo: "El método",
      cuerpo: <>
        <p className="titulo">Qué cuerdas se comparan en cada grupo.</p>
        <Fig z={1.4} ancho={1100}><HuanucoPairingsTable reference={ref} highlightGroup={1} /></Fig>
      </>,
      notas: <>En el tramo ganador, cada grupo de Huánuco queda emparejado con un grupo registrado de KH0408. La tabla muestra qué cuerdas caen en cada uno y cuánto suman.</>,
    },
    {
      id: "porcentaje", capitulo: "El método",
      cuerpo: <>
        <p className="titulo">Un porcentaje: el grupo 1.</p>
        <div className="par-num">
          <div><span className="et">Huánuco · cuerdas 1–2</span><b><Cuenta v={g1.proporcion_modelo} pct dec={1} /></b><span>{miles.format(g1Modelo)} ÷ {miles.format(totalModelo)}</span></div>
          <div className="local"><span className="et">{ejemplo.kh} · su grupo 1</span><b><Cuenta v={g1.proporcion} pct dec={1} delay={400} /></b><span>{g1.suma} ÷ {totalEjemplo}</span></div>
        </div>
        <p className="bajo">Diferencia: <Cuenta v={Math.abs(g1.proporcion - g1.proporcion_modelo) * 100} dec={1} delay={700} /> puntos.</p>
      </>,
      notas: <>Así se calcula cada porcentaje: la suma del grupo entre el total de los seis. En Huánuco el grupo 1 aporta el veinte por ciento; en KH0408, lo que muestra la lámina. Si la diferencia es de cinco puntos o menos, el grupo cuenta como cercano.</>,
    },
    {
      id: "reparto-ejemplo", capitulo: "El método",
      cuerpo: <>
        <p className="titulo">{cercanos} de {ejemplo.grupos.length} grupos cercanos a Huánuco.</p>
        <Fig z={1.5} ancho={1060}><HuanucoDistribution /></Fig>
      </>,
      notas: <>El radar pone los seis porcentajes juntos: la línea discontinua es Huánuco, la de color es KH0408. Sumamos las seis diferencias y las dividimos entre dos, porque lo que sobra en un grupo falta en otro. Eso da el parecido del reparto.</>,
    },
    {
      id: "puntaje", capitulo: "El método",
      cuerpo: <>
        <p className="titulo">Nuestra regla reparte 100 puntos.</p>
        <div className="puntos">
          {([["estructura", "Estructura", "Reparto, cuerdas por grupo, cierres y sumas exactas"], ["patrones", "Patrones", "Repeticiones y alternancias"], ["color", "Color", "Relaciones entre colores dominantes"]] as const).map(([k, et, d], n) => {
            const v = ejemplo.aportes[k] * 100, max = ejemplo.pesos[k] * 100;
            return (
              <div key={k}>
                <span className="et">{et}</span>
                <b><Cuenta v={v} dec={1} delay={200 + n * 150} /><small> / {max}</small></b>
                <div className="barra"><i style={{ width: `${(v / max) * 100}%` }} /></div>
                <span>{d}</span>
              </div>
            );
          })}
        </div>
        <p className="bajo">{ejemplo.kh}: <Cuenta v={bestHuanucoTrial.puntaje * 100} dec={1} delay={700} /> de 100.</p>
      </>,
      notas: <>La regla da hasta cien puntos: la mayor parte por estructura (el reparto de cantidades, cuántas cuerdas tiene cada grupo, los cierres y las sumas exactas), y el resto por patrones y color. El color nunca se lee como un servicio: solo se mira si los colores se relacionan como en Huánuco.</>,
    },
    {
      id: "pruebas", capitulo: "La evidencia",
      cuerpo: <>
        <p className="frase media">Cada parecido, contra lo que podía tumbarlo.</p>
        <div className="cifras cinco">
          <div><b><Cuenta v={2000} /></b><span>mezclas por candidato</span></div>
          <div><b><Cuenta v={179} delay={300} /></b><span>modelos falsos</span></div>
          <div><b><Cuenta v={300} delay={400} /></b><span>Huánucos plantados</span></div>
          <div><b><Cuenta v={288} delay={500} /></b><span>universos de parámetros</span></div>
          <div><b><Cuenta v={5} delay={600} /></b><span>criterios escritos antes de correr</span></div>
        </div>
        <p className="dato chico">Y el orden de los grupos completos: cuatro de los cinco candidatos superan también la mezcla de grupos enteros.</p>
      </>,
      notas: <>Fijamos antes de mirar qué contaría como parecido. La organización respondió que el orden de los grupos es el más determinante, y eso también lo probamos: reordenamos los grupos completos de cada ficha; la superan KH0480 (p 0,011), KH0131 (0,013), KH0408 (0,016) y KH0494 (0,046, al límite); KH0321 no (0,186), y KH0008, que quedó como curiosidad, la superaba (0,0045). Cada coincidencia pasó por controles que podían tumbarla: mezclas de las cuerdas dentro de cada ficha; ciento setenta y nueve modelos falsos con las mismas sumas en otro orden; trescientos Huánucos dañados plantados en quipus reales; doscientos ochenta y ocho universos de parámetros; y cinco criterios de éxito escritos antes de correr la versión 3. <span className="cue">Si preguntan por clustering:</span> no agrupamos porque la literatura reciente muestra que el agrupamiento junta los quipus por tamaño (un reanálisis de 650 quipus: el tamaño explica entre el 42 y el 70 % de la variación). Comparamos contra el modelo con una regla fija y la probamos contra mezclas del mismo tamaño.</>,
    },
    {
      id: "si-hay", capitulo: "La evidencia", clase: "acento con-franja",
      cuerpo: <>
        <p className="grande"><Cuenta v={9} /> frente a <Cuenta v={4.3} dec={1} delay={300} /></p>
        <p className="bajo">Hay estructura que no es azar.</p>
        <p className="dato">9 quipus pasan la vara (0,667 sobre 1) · en sus versiones desordenadas, 4,3 en promedio · p 0,008.</p>
        <Franja />
      </>,
      notas: <>Pusimos una vara: 0,667 puntos sobre 1. Nueve quipus del corpus la pasan. Cuando desordenamos sus cuerdas quinientas veces, en promedio solo 4,3 la pasan. Si fuera azar, veríamos esto menos de una vez en cien: hay estructura real. <span className="cue">De dónde sale la vara:</span> es el puntaje del quinto quipu que supera a sus propias mezclas (KH0480, 0,667). La pasan 9 porque se cuentan todos los evaluados: esos 5 y otros 4 que puntúan alto pero no pasan la prueba del azar (KH0583, KH0580, KH0267 y KH0243). Como sale de los datos, no es la prueba definitiva (esa es la preregistrada). Con un umbral fijo de 0,60 también hay exceso: 40 frente a 30,7 (p 0,005). <span className="cue">Detalle:</span> con el umbral del quinto puesto, el corpus da nueve coincidencias; sus mezclas, 4,3 de media contando solo las mezclas que se pueden puntuar, p 0,008; con un umbral fijo de 0,60, cuarenta frente a 30,7 (p 0,005). <span className="cue">Corrección declarada:</span> antes contábamos como «no alcanza» las mezclas que no se pueden puntuar y dábamos 3,8 y 25,8; la revisión técnica lo detectó y lo corregimos. <span className="cue">Si preguntan:</span> con la corrección posterior (v3.1), el 29,6 % de los registros queda por encima del percentil 95 de doscientos quipus sintéticos, donde se esperaría un cinco por ciento. <span className="cue">Anexo B si preguntan por el histograma.</span> <span className="cue">Si preguntan por la sensibilidad:</span> con «sin nudos = 0» entran 294 registros; el exceso baja a 15 frente a 10,6 (p 0,086), pero la señal pasa a ser propia de Huánuco: queda 1.º de 21 frente a los modelos falsos. Los cinco candidatos superan sus mezclas en las dos lecturas.</>,
    },
    {
      id: "no-hay", capitulo: "La evidencia", clase: "con-franja",
      cuerpo: <>
        <p className="grande xl"><Cuenta v={12} />.º de 21</p>
        <p className="bajo">Huánuco, frente a 20 recetas falsas (los mismos números en otro orden).</p>
        <p className="dato">Las falsas encuentran tantos parecidos como la verdadera: lo encontrado no es propio de Huánuco.</p>
        <Franja />
      </>,
      notas: <>Luego hicimos la prueba que podía tumbarnos. Desordenamos los números del modelo para crear veinte recetas falsas y las buscamos igual. Si lo que encontramos fuera de Huánuco, la receta verdadera ganaría. Quedó a la mitad: duodécima de veintiuno. O sea, lo que hay en el corpus se parece a cualquier receta con esos números, no específicamente a Huánuco. <span className="cue">Para ti:</span> una receta falsa usa los mismos números del modelo en otro orden; si la verdadera no gana, lo que hay en el corpus son rasgos comunes a muchos quipus, no el orden de Huánuco. Y el control positivo falla: los quipus administrativos conocidos, de Puruchuco, Incahuasi y Santa, no puntúan más que el resto, p 0,60.</>,
    },
    {
      id: "mensaje", capitulo: "La evidencia",
      cuerpo: <p className="frase media">Estructura, sí.<br /><span className="acento">Propia de Huánuco, no.</span></p>,
      notas: <>La conclusión en una frase: en el corpus hay estructura numérica que no se explica por azar, pero no es propia de Huánuco. Por eso no damos un ganador: damos candidatos condicionales.</>,
    },
    {
      id: "radar", capitulo: "Los candidatos",
      cuerpo: <>
        <p className="titulo">Seis repartos frente al de Huánuco.</p>
        <div className="radar">
          <Fig z={1.55}><MatchRadarChart selectedId={null} /></Fig>
          <ul>
            {radar.map((c) => (
              <li key={c.kh} style={{ "--c": c.color } as CSSProperties}>
                <b>{c.kh}</b><span>{c.provenance || "sin procedencia"}</span><em>{c.n} de 6</em>
              </li>
            ))}
          </ul>
        </div>
      </>,
      notas: <>Las seis coincidencias altas del corpus Medium por reparto de grupos (no es el top 5: el top 5 se ordena por robustez frente a los ataques, y KH0008, que aparece aquí, quedó como curiosidad de color), cada una con su color; la línea discontinua es Huánuco. A la derecha, cuántos de los seis grupos quedan a cinco puntos o menos del modelo. Ninguna calca a Huánuco: se parecen en algunos grupos y se apartan en otros. <span className="cue">Página /coincidencias para verlas una a una.</span></>,
    },
    {
      id: "candidatos", capitulo: "Los candidatos", clase: "cand-hallazgos",
      cuerpo: <>
        <p className="titulo">Candidatos, con su punto débil.</p>
        <div className="piezas-deck">
          {CANDIDATOS.map(([kh, lugar, grupos, ataques, debil]) => (
            <figure key={kh}>
              <img src={`/img/piezas/${kh.toLowerCase()}.jpg`} alt={`Reconstrucción 3D de ${kh}`} />
              <figcaption>{kh}<i>{lugar}</i><span className="pr">Grupos cercanos {grupos} de 6 · ataques {ataques} de 8</span><span className="db">{debil}</span></figcaption>
            </figure>
          ))}
        </div>
        <div className="curiosidad"><Pieza kh="KH0008" chica pie={false} /><p><b>KH0008 · curiosidad de color.</b> Salió del top 5 tras la revisión arqueológica: sin procedencia y sostenido solo por el color.</p></div>
      </>,
      notas: <><span className="cue">Plataforma (opcional, 20 s): /sala/KH0494, «Saber más» y «Comparar con Huánuco».</span> Cinco candidatos condicionales, cada uno con su punto débil. KH0494, excavado en Incahuasi: supera dos mil mezclas y casi todos los modelos falsos, pero sin color deja de ser específico; su grupo 7 es una sola cuerda, e Incahuasi es un archivo de almacenes: contexto estatal, no una visita de servicios. KH0480, de Pachacamac (procedencia atribuida por el museo): es una de cuatro fichas con el mismo número de inventario, KH0479 a KH0482, así que no cuenta como evidencia independiente; leído al revés no supera sus mezclas. KH0131: once cuerdas con valores de 1 a 6; casi cualquier proporción encaja y la ventana deja fuera tres cuerdas grandes. KH0408: todas sus cuerdas son del mismo color, así que el color no aporta; 51 de 179 modelos falsos lo igualan. KH0321, que entra sexto: supera sus mezclas, pero 123 de 179 modelos falsos lo igualan y el orden de sus grupos no aporta. <span className="cue">Si preguntan por KH0008:</span> estaba entre los cinco; lo sacamos después de la revisión arqueológica porque no tiene procedencia (puede venir del mercado de antigüedades), sus grupos no salen del espaciado registrado, cuerdas superiores repiten sumas como en una contabilidad jerárquica y lo sostiene solo el color. Lo dejamos como curiosidad de color. <span className="cue">Si preguntan:</span> con la corrección posterior (v3.1) suben KH0246 y KH0104, pero muchos modelos falsos puntúan igual. <span className="cue">Si preguntan por las 12 categorías del protocolo:</span> comparamos bloques y grupos. Bajamos al nivel de categorías como exploración: solo 45 de 103 fichas alcanzan y en los candidatos los cortes casi no coinciden con cambios de color (en la ficha, 5 de 6). Confirmarlo exige un estudio nuevo, preregistrado, con datos no vistos. <span className="cue">Si preguntan por qué otros equipos tienen otros candidatos:</span> midieron otras cosas (el orden de los grupos, valores sueltos); ningún método encuentra una coincidencia que sobreviva a todas las pruebas.</>,
    },
    {
      id: "cuerda-a-cuerda", capitulo: "Los candidatos",
      cuerpo: <>
        <p className="titulo">Otra mirada: KH0494 cuerda a cuerda.</p>
        {cuerdas ? (
          <>
            <div className="metodos">
              <Metodo nombre="Alineamiento global" que="Empareja en orden, con huecos" s={cuerdas.sequenceGlobal} />
              <Metodo nombre="Por posición" que="Compara la misma posición relativa" s={cuerdas.sequencePositional} />
              <Metodo nombre="Por atributos" que="Busca la pareja más parecida" s={cuerdas.sequenceAttributes} />
            </div>
            <p className="dato chico">Topología: {cuerdas.topology.candidate.mainCords} colgantes y {cuerdas.topology.candidate.totalDescendants} subsidiarias, frente a {cuerdas.topology.reference.mainCords} y {cuerdas.topology.reference.totalDescendants} de Huánuco.</p>
          </>
        ) : <p className="dato">Cargando el comparador…</p>}
      </>,
      notas: <>Aquí comparamos cuerda a cuerda en lugar de grupo a grupo, con tres métodos: alineamiento global, por posición y por atributos. Con KH0494, el mejor de nuestra regla, los colores casi nunca coinciden y los valores se apartan bastante: su parecido con Huánuco está en el reparto, no en las cuerdas. Por eso los métodos no se ponen de acuerdo, que es la lámina siguiente. <span className="cue">Calculado en vivo con patternMatcher.</span></>,
    },
    {
      id: "consenso", capitulo: "Los límites", clase: "acento",
      cuerpo: <>
        <p className="grande xl"><Cuenta v={0} /></p>
        <p className="bajo">consensos entre 4 métodos.</p>
        <p className="dato">Nuestra regla, la prueba escrita antes de correr y dos métodos cuerda a cuerda. Ningún khipu queda entre los 10 primeros de 3 de los 4.</p>
      </>,
      notas: <>Comparamos cuatro formas de medir el parecido: nuestra regla, la prueba que escribimos antes de correr y dos métodos que comparan cuerda a cuerda (alineamiento global y por atributos). Pedimos estar entre los diez primeros en tres de las cuatro. Ningún khipu lo cumple. <span className="cue">Detalle técnico: firma v2, v3 preregistrada y los dos métodos filtrados; con la v3.1 solo KH0250 queda en dos.</span></>,
    },
    {
      id: "preregistro", capitulo: "Los límites",
      cuerpo: <>
        <p className="grande"><Cuenta v={0} /> de 5</p>
        <p className="bajo">condiciones cumplidas por la prueba que escribimos antes de correrla.</p>
        <ul className="condiciones">
          <li><b>Cobertura</b><span>evaluar 300 quipus o más</span><em>242</em></li>
          <li><b>Estabilidad</b><span>que el top 5 no cambie al mover los parámetros, en el 80 % de los casos</span><em>13,5 %</em></li>
          <li><b>Sensibilidad</b><span>encontrar un Huánuco escondido a propósito, en el 80 % de los casos</span><em>45,6 %</em></li>
          <li><b>Especificidad</b><span>que Huánuco gane a sus versiones desordenadas en los 5 candidatos</span><em>4 de 5</em></li>
          <li><b>Color</b><span>que los 5 sigan en el top 10 sin usar el color</span><em>3 de 5</em></li>
        </ul>
      </>,
      notas: <>Para no engañarnos, antes de correr la prueba final escribimos cinco condiciones que tendría que cumplir, y git guarda la fecha. No cumplió ninguna, y lo decimos tal cual. Por eso presentamos candidatos para revisar, no hallazgos. <span className="cue">Las cinco, si preguntan:</span> cobertura (evaluar 300 quipus o más: salieron 242), estabilidad (que el top 5 no cambie al mover los parámetros en el 80 % de los casos: 13,5 %), sensibilidad (encontrar un Huánuco escondido a propósito en el 80 % de los casos: 45,6 %), especificidad (que Huánuco gane a sus versiones desordenadas en los cinco candidatos: ganó en 4) y color (que los cinco sigan en el top 10 sin usar el color: siguieron 3). <span className="cue">Si preguntan por qué es bueno algo que falló:</span> porque muestra que no acomodamos el método al resultado; un resultado negativo honesto vale más que uno positivo forzado. <span className="cue">Si preguntan por la corrección:</span> encontramos después un error en el término de color; la versión corregida (v3.1) cumple 2 de 5, cobertura y color, pero no reemplaza a la preregistrada. Plataforma: /validacion#v3.</>,
    },
    {
      id: "no-afirmamos", capitulo: "Los límites",
      cuerpo: <>
        <p className="kicker">Lo que no afirmamos</p>
        <p className="frase media">Una coincidencia es una estructura compatible, no una lectura.</p>
        <p className="dato">Ningún khipu es «el quipu de Huánuco». Nuestra prueba encuentra cerca de la mitad de los Huánucos que plantamos: no encontrarlo no muestra que no exista. Cerca de la mitad de los registros no se pudo evaluar, y faltan en el corpus KH0608–KH0630, de Incahuasi.</p>
      </>,
      notas: <>No afirmamos que algún khipu sea el quipu de Huánuco ni que diga lo que dice el testimonio. Con una sensibilidad cercana a la mitad, no encontrar un Huánuco no es mostrar que no existe. <span className="cue">Cifras exactas:</span> sensibilidad de 45,6 % en la prueba preregistrada y 53,4 % en la corrección. Con la corrección quedan doscientos cincuenta y seis de quinientos ochenta y cuatro registros sin evaluar: doscientos diecisiete porque tienen menos de seis grupos y treinta y nueve por vacíos. La v3 preregistrada, que es el resultado oficial, deja fuera trescientos cuarenta y dos. Y faltan en el corpus los quipus de Incahuasi KH0608 a KH0630.</>,
    },
    {
      id: "cierre", clase: "portada cierre",
      cuerpo: <>
        <svg className="tejido" role="img" aria-label="Emblema: la K de khipu, un cordón anudado a una cuerda colgante"><title>Buscador de Huánuco</title></svg>
        <p className="kicker">Una coincidencia es una estructura compatible, no una lectura.</p>
        <p className="frase media" style={{ maxWidth: "none" }}>Todo se puede revisar.</p>
        <nav className="paginas" aria-label="Páginas de la plataforma">
          <a href="/sala/KH0494">Sala 3D</a>
          <a href="/coincidencias">Coincidencias</a>
          <a href="/como-funciona">Cómo funciona</a>
          <a href="/validacion">¿Es casualidad?</a>
          <a href="/metodo">Método y datos</a>
          <a href="/procedencia">Procedencia y ética</a>
        </nav>
        <p className="pie">Datos: solo Open Quipu (OKR 2.1.0, MIT) y la ficha QU1001 · github.com/estparcae/buscador-huanuco</p>
      </>,
      notas: <>Construimos los tres productos que proponen las bases: el buscador visual (la sala y la vista esquemática), el ranking de cinco y la validación contra el azar. Todo está en la plataforma: la sala, las coincidencias, cómo funciona, la validación con lo que salió y lo que no, y el código. Lo decidirían una fuente para los colores, posiciones medidas y esos quipus que faltan. La regla ya es reproducible: con esos datos diría si queda algo propio de Huánuco.</>,
    },
    {
      id: "anexo-matriz", capitulo: "Anexo", clase: "anexo",
      cuerpo: <>
        <h2>Ninguno resiste los 8 ataques.</h2>
        <img className="ancha" src="/img/validacion-matriz.jpg" alt="Matriz de ataques: 8 candidatos, 8 pruebas y el punto débil de cada uno." />
      </>,
      notas: <><span className="cue">Pregunta «¿por qué no un top 5?» · /validacion#matriz.</span> Damos cinco en orden por robustez, pero como candidatos condicionales: ninguno resiste los ocho ataques; los mejores pasan seis.</>,
    },
    {
      id: "anexo-azar", capitulo: "Anexo", clase: "anexo",
      cuerpo: <>
        <h2>Azar y modelos falsos.</h2>
        <div className="par">
          <img src="/img/validacion-histograma.jpg" alt="Histograma: las mezclas dan 3,8 coincidencias de media con el conteo anterior (4,3 con el corregido); el corpus real, 9." />
          <img src="/img/validacion-modelos-falsos.jpg" alt="Exceso de coincidencias de 20 modelos falsos y de Huánuco, que queda 12.º de 21." />
        </div>
      </>,
      notas: <>Si preguntan por el azar: 500 mezclas dentro de cada ficha; con el conteo corregido, p 0,008 (el histograma es del conteo anterior, 3,8 de media). Pero 20 modelos falsos dan un exceso parecido y Huánuco queda 12.º de 21.</>,
    },
  ];

  // Recorrido del pitch (3 minutos de exposición): ocho láminas, unos 20 segundos cada una; la respuesta va segunda. El resto queda para las preguntas.
  const pitch = new URLSearchParams(location.search).get("ruta") === "pitch";
  const PITCH = ["pregunta", "respuesta", "modelo", "si-hay", "no-hay", "candidatos", "preregistro", "cierre"];
  const visibles = pitch ? PITCH.map((id) => laminas.find((l) => l.id === id)!).filter(Boolean) : laminas;
  return <Deck key={pitch ? "pitch" : "completa"} laminas={visibles}
               alternar={pitch ? { href: "/exposicion", texto: "Versión completa" } : { href: "/exposicion?ruta=pitch", texto: "Pitch · 3 min" }} />;
}

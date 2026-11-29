import type { ReactNode } from "react";
import { cordOrders, MatchRadarChart } from "./Coincidencias";
import type { Coincidencia, PruebaTramo, ReferenciaHuanuco } from "./tipos";

// «Cómo funciona»: el método contado con el ejemplo de KH0408, paso a paso.
import QuipuReconstruction from "./QuipuReconstruction";
import { coincidencias } from "./datos";
import "./como-funciona.css";

const integer = new Intl.NumberFormat("es-ES", { useGrouping: "always" } as unknown as Intl.NumberFormatOptions); // «always»: también agrupa miles de 4 cifras (2.000)
const decimal = new Intl.NumberFormat("es", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const totalScore = new Intl.NumberFormat("es", { maximumFractionDigits: 1 });
const share = new Intl.NumberFormat("es", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });
const score = new Intl.NumberFormat("es", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const example: Coincidencia = coincidencias.find(({ kh }) => kh === "KH0408")!;
const mostRobust: Coincidencia = coincidencias[0]!;
const layouts = [
  { key: "modelo", label: "Orden del dibujo de Huánuco", order: [1, 2, 3, 4, "0–3 intermedios", 6, 7] },
  { key: "contigua", label: "Bloques de Huánuco seguidos", order: [1, 2, 6, "|", 3, 4, 7] },
];
export const walkthroughSections = [
  ["pregunta", "La pregunta"],
  ["modelo", "El modelo"],
  ["algoritmo", "El algoritmo"],
  ["pruebas", "Ejemplo de búsqueda"],
  ["emparejamientos", "Los seis grupos"],
  ["grupo", "Un porcentaje"],
  ["reparto", "El reparto"],
  ["puntaje", "El puntaje"],
  ["resultados", "Resultados"],
];

export function Slide({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="walkthrough-step" id={id} aria-labelledby={`${id}-title`}>
      <div className="walkthrough-content">
        {id === "pregunta"
          ? <h1 id={`${id}-title`}>{title}</h1>
          : <h2 id={`${id}-title`}>{title}</h2>}
        {children}
      </div>
    </section>
  );
}

export function HuanucoLayoutCards() {
  return (
    <div className="walkthrough-grid walkthrough-layouts">
      {layouts.map(({ key, label, order }) => (
        <div className="walkthrough-card" key={key}>
          <h3>{label}</h3>
          <div className="walkthrough-chips walkthrough-layout-order">
            {order.map((group) => (
              <span key={group} data-service={[1, 2, 6].includes(group as number) ? "state" : [3, 4, 7].includes(group as number) ? "local" : undefined}>
                {group}
              </span>
            ))}
          </div>
          <p>{key === "modelo"
            ? "Entre el 4 y el 6 permite dejar hasta tres grupos del candidato fuera de la suma, en el lugar de «otros servicios»."
            : "Primero van los tres grupos estatales y luego los tres locales, todos seguidos."}</p>
        </div>
      ))}
    </div>
  );
}

function Contribution({ label, amount, total, proportion, tone }: { label: string; amount: number; total: number; proportion: number; tone: string }) {
  return (
    <div className="walkthrough-card" data-tone={tone}>
      <span>{label}</span>
      <strong>{share.format(proportion)}</strong>
      <div className="walkthrough-track" aria-hidden="true">
        <span style={{ width: `${proportion * 100}%` }} />
      </div>
      <small>{integer.format(amount)} de {integer.format(total)}</small>
    </div>
  );
}

const attempts: PruebaTramo[] = example.tramo.pruebas ?? [];
export const bestHuanucoTrial = attempts.reduce((best: PruebaTramo, attempt: PruebaTramo) => attempt.puntaje > best.puntaje ? attempt : best);
const trialsByRange = new Map<string, Record<string, PruebaTramo>>();
for (const attempt of attempts) {
  const range = `${attempt.inicio}–${attempt.fin}`;
  if (!trialsByRange.has(range)) trialsByRange.set(range, {});
  trialsByRange.get(range)![attempt.disposicion] = attempt;
}

export function HuanucoTrialsTable() {
  return (
    <div className="huanuco-group-table-scroll" role="region" aria-label="Pruebas de KH0408" tabIndex={0}>
      <table className="huanuco-group-table walkthrough-attempts" aria-label="Rangos de KH0408 y puntaje por disposición">
        <thead>
          <tr>
            <th scope="col">Rango de cuerdas de {example.kh}</th>
            {layouts.map(({ key, label }) => <th scope="col" key={key}>{label}</th>)}
            <th scope="col">Cuerdas fuera de la suma en el orden del dibujo</th>
          </tr>
        </thead>
        <tbody>
          {[...trialsByRange].map(([range, trials]) => (
            <tr key={range}>
              <th scope="row">{range}</th>
              {layouts.map(({ key }) => {
                const trial = trials[key];
                return <td key={key} className={trial === bestHuanucoTrial ? "walkthrough-best" : undefined}>
                  {trial ? score.format(trial.puntaje) : "Sin prueba"}
                  {trial === bestHuanucoTrial && <strong> · Mayor puntaje</strong>}
                </td>;
              })}
              <td>{trials.modelo.intermedios.length
                ? trials.modelo.intermedios.map(({ inicio, fin }) => inicio === fin ? inicio : `${inicio}–${fin}`).join(", ")
                : "Ninguna"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function HuanucoPairingsTable({ reference, highlightGroup }: { reference: ReferenciaHuanuco; highlightGroup?: number }) {
  const totalModel = reference.service_totals.State! + reference.service_totals.Local!;
  const totalExample = example.grupos.reduce((sum, group) => sum + group.suma, 0);
  return (
    <div className="huanuco-group-table-scroll" role="region" aria-label="Los seis grupos emparejados" tabIndex={0}>
      <table className="huanuco-group-table walkthrough-attempts">
        <thead>
          <tr>
            <th scope="col">Grupo de Huánuco</th>
            <th scope="col">Cuerdas de Huánuco</th>
            <th scope="col">Suma en Huánuco</th>
            <th scope="col">Cuerdas de {example.kh}</th>
            <th scope="col">Suma en {example.kh}</th>
          </tr>
        </thead>
        <tbody>
          {example.grupos.map(({ grupo_modelo, cuerdas, suma }) => {
            const { first_order, last_order } = reference.model_group_spacing.find(({ model_group }) => model_group === grupo_modelo)!;
            const modelSum = reference.blocks.find(({ start_order }) => start_order === first_order)!.calculated_total;
            return <tr key={grupo_modelo} className={grupo_modelo === highlightGroup ? "walkthrough-best" : undefined}>
              <th scope="row">{grupo_modelo}</th>
              <td>{first_order === last_order ? first_order : `${first_order}–${last_order}`}</td>
              <td>{integer.format(modelSum)}</td>
              <td>{cordOrders(cuerdas)}</td>
              <td>{integer.format(suma)}</td>
            </tr>;
          })}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={2}>Total de los seis grupos</th>
            <td>{integer.format(totalModel)}</td>
            <td />
            <td>{integer.format(totalExample)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

const absoluteDifference = example.grupos.reduce(
  (sum, group) => sum + Math.abs(group.proporcion - group.proporcion_modelo) * 100, 0,
);
const distributionDifference = absoluteDifference / 2;

export function HuanucoDistribution({ brief = false }) {
  return (
    <div className="walkthrough-grid walkthrough-radar">
      <MatchRadarChart selectedId={example.kh} onlySelected />
      <div>
        <p className="walkthrough-caption"><span className="walkthrough-reference-mark" aria-hidden="true" /> Huánuco · <span className="walkthrough-candidate-mark" aria-hidden="true" /> {example.kh}</p>
        <dl className="walkthrough-calculation">
          <div><dt>Suma de las seis diferencias</dt><dd>{decimal.format(absoluteDifference)} pp</dd></div>
          <div><dt>Diferencia del reparto</dt><dd>{decimal.format(absoluteDifference)} ÷ 2 ≈ {decimal.format(distributionDifference)} pp</dd></div>
          <div><dt>Parecido del reparto</dt><dd>100 % − {decimal.format(distributionDifference)} pp ≈ {decimal.format(100 - distributionDifference)} %</dd></div>
        </dl>
        {!brief && <p className="note">Se divide entre dos porque lo que sobra en unos grupos equivale a lo que falta en otros. pp significa puntos porcentuales.</p>}
      </div>
    </div>
  );
}

export function HuanucoStructureBreakdown() {
  const structureParts = [
    ["proporcion", "Reparto de cantidades"],
    ["tamanos", "Reparto de cuerdas"],
    ["cierres", "Cierres de los grupos 6 y 7"],
    ["exactos", "Sumas de grupo iguales a Huánuco"],
  ].map(([key, label]) => {
    const { peso, similitud } = example.estructura[key as keyof Coincidencia["estructura"]];
    const maximum = example.pesos.estructura * peso * 100;
    return { label, maximum, value: similitud * maximum };
  });

  return (
    <details className="huanuco-details">
      <summary>Ver el desglose de estructura</summary>
      <dl className="walkthrough-calculation">
        {structureParts.map(({ label, maximum, value }) => (
          <div key={label}><dt>{label}</dt><dd>{decimal.format(value)} de {decimal.format(maximum)} puntos</dd></div>
        ))}
      </dl>
      <p className="note">
        El parecido del reparto de cantidades, {decimal.format(100 - distributionDifference)} %, se aplica
        a sus {decimal.format(structureParts[0].maximum)} puntos posibles.
      </p>
    </details>
  );
}

export default function ComoFunciona({ reference }: { reference: ReferenciaHuanuco }) {
  const referenceId = reference.source_quipu_id ?? reference.reference_id;
  const totalModel = reference.service_totals.State! + reference.service_totals.Local!;
  const totalExample = example.grupos.reduce((sum, group) => sum + group.suma, 0);
  const firstGroup = example.grupos.find(({ grupo_modelo }) => grupo_modelo === 1)!;
  const firstReferenceGroup = reference.blocks.find(({ start_order }) => start_order === 1)!;
  const closeCount = example.grupos.filter(({ coincide }) => coincide).length;
  const bestAttempt = bestHuanucoTrial;
  const scoreParts = [
    ["estructura", "Estructura", "Proporciones, cantidad de cuerdas, cierres y sumas exactas"],
    ["patrones", "Patrones", "Repeticiones, alternancias y otros rasgos de las cuerdas"],
    ["color", "Color", "Relaciones entre colores dominantes y uniformidad dentro de los grupos"],
  ].map(([key, label, description]) => ({
    label,
    description,
    value: example.aportes[key as keyof Coincidencia["aportes"]] * 100,
    maximum: example.pesos[key as keyof Coincidencia["pesos"]] * 100,
  }));

  return (
    <div className="walkthrough">
      <header className="walkthrough-header">
        <nav aria-label="Secciones de la presentación">
          {walkthroughSections.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
        </nav>
      </header>

      <main>
        <Slide id="pregunta" title="¿Qué quipus se parecen al de Huánuco?">
          <p className="walkthrough-lead">Comparamos cómo se reparten las cantidades entre los grupos de cuerdas.</p>
          <div className="walkthrough-artifact">
            <QuipuReconstruction khId={referenceId} cords={reference.cords} modelGroups={reference.model_group_spacing} />
          </div>
          <a className="walkthrough-link" href="#modelo">Empezar por el modelo ↓</a>
        </Slide>

        <Slide id="modelo" title="Dos bloques, seis grupos comparables">
          <div className="walkthrough-grid">
            {[
              ["State", "Servicios estatales", "state"],
              ["Local", "Servicios locales", "local"],
            ].map(([classification, label, tone]) => (
              <div className="walkthrough-card" key={classification} data-tone={tone}>
                <span>{label}</span>
                <strong>{integer.format(reference.service_totals[classification])}</strong>
                <div className="walkthrough-chips">
                  {reference.blocks.filter((block) => block.classification === classification).map((block) => {
                    const group = reference.model_group_spacing.find(({ first_order }) => first_order === block.start_order);
                    return <span key={block.id}>Grupo {group?.model_group} · {integer.format(block.calculated_total)}</span>;
                  })}
                </div>
              </div>
            ))}
          </div>
          <p className="walkthrough-caption">Total comparado · <strong>{integer.format(totalModel)}</strong>. El grupo 5 registra otros servicios.</p>
        </Slide>

        <Slide id="algoritmo" title="Dos formas de aplicar el modelo de Huánuco">
          <p className="walkthrough-lead">
            Los números identifican grupos de Huánuco. Probamos cómo encajan con los grupos del quipu
            candidato, respetando el orden registrado de sus cuerdas.
          </p>
          <HuanucoLayoutCards />
          <p className="walkthrough-caption">
            <span className="walkthrough-service" data-service="state">Estatal · 1, 2 y 6</span>
            <span className="walkthrough-service" data-service="local">Local · 3, 4 y 7</span>
          </p>
          <p className="note">Un tramo se puede puntuar si conocemos los valores de las cuerdas de sus seis grupos comparados.</p>
        </Slide>

        <Slide id="pruebas" title={`Cómo encontramos el mejor tramo de ${example.kh}`}>
          <p className="walkthrough-lead">
            El parecido con Huánuco puede empezar en distintos lugares del quipu. Por eso el algoritmo
            cambia el grupo de inicio y prueba las dos disposiciones donde caben.
          </p>
          <div className="walkthrough-card">
            <h3>¿Qué es un rango y qué es un grupo?</h3>
            <p>El rango <strong>1–31</strong> abarca todas las cuerdas desde la primera hasta la 31. Dentro de ese rango, el corpus registra seis grupos de KH0408.</p>
            <ul className="walkthrough-range-groups" aria-label="Seis grupos de KH0408 dentro del rango 1 a 31">
              {["1–6", "7–11", "12–16", "17–21", "22–26", "27–31"].map((group) => <li key={group}>{group}</li>)}
            </ul>
          </div>
          <p className="walkthrough-caption">
            Hay <strong>{trialsByRange.size} rangos</strong>, uno por fila. Cada celda con un puntaje es una prueba.
            En total hay <strong>{attempts.length} pruebas</strong>.
          </p>
          <HuanucoTrialsTable />
          <p className="note">La disposición de bloques seguidos usa seis grupos consecutivos. Los rangos con un grupo intermedio o más se probaron en el orden del dibujo.</p>
        </Slide>

        <Slide id="emparejamientos" title="Qué cuerdas se comparan en cada grupo">
          <p className="walkthrough-lead">
            La prueba con mayor puntaje usó las cuerdas <strong>{bestAttempt.inicio}–{bestAttempt.fin} de {example.kh}</strong> en el
            orden del dibujo de Huánuco. Así quedaron emparejados sus seis grupos.
          </p>
          <HuanucoPairingsTable reference={reference} />
        </Slide>

        <Slide id="grupo" title="Cómo calculamos el porcentaje del grupo 1">
          <p className="walkthrough-lead">De la primera fila tomamos la suma de cada grupo y la dividimos entre el total de su propio quipu.</p>
          <div className="walkthrough-grid">
            <Contribution label="Huánuco · cuerdas 1–2" amount={firstReferenceGroup.calculated_total}
                          total={totalModel} proportion={firstGroup.proporcion_modelo} tone="state" />
            <Contribution label={`${example.kh} · cuerdas ${cordOrders(firstGroup.cuerdas)}`} amount={firstGroup.suma}
                          total={totalExample} proportion={firstGroup.proporcion} tone="local" />
          </div>
          <p className="walkthrough-caption">
            Diferencia · <strong>{decimal.format(Math.abs(firstGroup.proporcion - firstGroup.proporcion_modelo) * 100)} puntos porcentuales</strong>
          </p>
        </Slide>

        <Slide id="reparto" title={`${closeCount} de ${example.grupos.length} grupos cercanos a Huánuco`}>
          <HuanucoDistribution />
        </Slide>

        <Slide id="puntaje" title="Cómo repartimos los 100 puntos de la firma v2">
          <div className="walkthrough-grid walkthrough-score">
            {scoreParts.map(({ label, description, value, maximum }) => (
              <div className="walkthrough-card" key={label}>
                <h3>{label}</h3>
                <p>{description}</p>
                <strong>{decimal.format(value)} <small>de {maximum} puntos</small></strong>
                <div className="walkthrough-track" aria-hidden="true">
                  <span style={{ width: `${value * 100 / maximum}%` }} />
                </div>
              </div>
            ))}
          </div>
          <HuanucoStructureBreakdown />
          <p className="walkthrough-caption">
            <strong>{example.kh} · {totalScore.format(scoreParts.reduce((sum, { value }) => sum + value, 0))} de 100</strong>
            {" "}equivalen a <strong>{score.format(example.puntaje)}</strong> en el visor.
          </p>
        </Slide>

        <Slide id="resultados" title="Dos resultados de la comparación">
          <div className="walkthrough-grid">
            <div className="walkthrough-card" data-tone="local">
              <span>Más grupos cercanos entre los mostrados</span>
              <strong>{example.kh}</strong>
              <small>{closeCount} de {example.grupos.length} grupos cercanos</small>
            </div>
            <div className="walkthrough-card" data-tone="state">
              <span>Primer puesto en las pruebas de robustez</span>
              <strong>{mostRobust.kh}</strong>
              <small>{mostRobust.provenance}</small>
            </div>
          </div>
          <a className="walkthrough-link" href="/coincidencias">Ver coincidencias →</a>
        </Slide>
      </main>
    </div>
  );
}

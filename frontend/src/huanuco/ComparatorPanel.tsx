
import { useMemo, useState } from "react";
import type { CuerdaCruda, ReferenciaHuanuco } from "./tipos";
import { compareQuipus } from "../comparador/patternMatcher";

export default function ComparatorPanel({
  reference,
  candidateCords,
  khId,
}: { reference: ReferenciaHuanuco | null; candidateCords: CuerdaCruda[] | null; khId: string }) {
  const [activeTab, setActiveTab] = useState("sequence");

  const result = useMemo(() => {
    if (!reference?.cords || !candidateCords?.length) return null;

    return compareQuipus(
      reference.cords,
      candidateCords,
      {
        referenceBlocks: reference.blocks,
      }
    );
  }, [reference, candidateCords]);

  if (!candidateCords?.length) {
    return (
      <section className="card comparator-panel">
        <p className="note">
          Selecciona una ficha KH para realizar la comparación.
        </p>
      </section>
    );
  }

  if (!result) {
    return (
      <section className="card comparator-panel">
        <p className="note">Cargando comparación...</p>
      </section>
    );
  }

  const sequence = result.sequenceGlobal;
  const topology = result.topology;
  const groups = result.groups;

  const formatNumber = (value: number | null | undefined, digits = 3) =>
    value == null ? "No disponible" : Number(value).toFixed(digits);

  const formatPercent = (value: number | null | undefined) =>
    value == null ? "No disponible" : `${(value * 100).toFixed(1)}%`;

  return (
    <section className="card comparator-panel">
      <header className="diagram-header">
        <div>
          <h2>Comparador de quipus</h2>
          <p className="note">
            Huánuco vs. {khId}
          </p>
        </div>
        <span className="cord-count">Análisis experimental</span>
      </header>

      <nav className="comparator-tabs" aria-label="Metodologías">
        <button
          type="button"
          className={activeTab === "sequence" ? "active" : ""}
          onClick={() => setActiveTab("sequence")}
        >
          Secuencia global
        </button>

        <button
          type="button"
          className={activeTab === "topology" ? "active" : ""}
          onClick={() => setActiveTab("topology")}
        >
          Topología
        </button>

        <button
          type="button"
          className={activeTab === "groups" ? "active" : ""}
          onClick={() => setActiveTab("groups")}
        >
          Grupos
        </button>
      </nav>

      {activeTab === "sequence" && (
        <div className="comparison-content">
          <h3>Comparación de secuencias</h3>

          <div className="comparison-grid">
            <div>
              <span>Cuerdas principales Huánuco</span>
              <strong>{sequence.referenceCount}</strong>
            </div>
            <div>
              <span>Cuerdas principales KH</span>
              <strong>{sequence.candidateCount}</strong>
            </div>
            <div>
              <span>Parejas alineadas</span>
              <strong>{sequence.coverage.alignedPairs}</strong>
            </div>
            <div>
              <span>Espacios</span>
              <strong>{sequence.coverage.gaps}</strong>
            </div>
          </div>

          <h3>Métricas</h3>

          <ul className="comparison-list">
            <li>
              Coste normalizado:
              <strong>{formatNumber(sequence.normalizedCost)}</strong>
            </li>
            <li>
              Coincidencia de colores:
              <strong>
                {sequence.coverage.colorMatches} / {sequence.coverage.colorPairs}
              </strong>
            </li>
            <li>
              Tasa de coincidencia de colores:
              <strong>{formatPercent(sequence.coverage.colorMatchRate)}</strong>
            </li>
            <li>
              Diferencia relativa media de valores:
              <strong>{formatNumber(sequence.coverage.meanValueDifference)}</strong>
            </li>
            <li>
              Cobertura de atributos comparables:
              <strong>{formatPercent(sequence.coverage.alignmentCoverage)}</strong>
            </li>

<li>
  Cobertura de Huánuco:
  <strong>
    {formatPercent(sequence.coverage.referenceCoverage)}
  </strong>
</li>

<li>
  Cobertura del registro KH:
  <strong>
    {formatPercent(sequence.coverage.candidateCoverage)}
  </strong>
</li>

<li>
  Cobertura bilateral:
  <strong>
    {formatPercent(sequence.coverage.bilateralCoverage)}
  </strong>
</li>

<li>
  Relación de tamaños:
  <strong>
    {formatPercent(sequence.coverage.sizeRatio)}
  </strong>
</li>

            <li>
              Parejas no comparables:
              <strong>{sequence.coverage.uncomparablePairs}</strong>
            </li>
          </ul>

{sequence.coverage.sizeImbalanceWarning && (
  <div className="methodology-warning">
    <strong>Advertencia:</strong> las secuencias tienen tamaños muy
    diferentes. La cobertura de cada una debe interpretarse por
    separado. El alineamiento no demuestra equivalencia histórica
    ni semántica.
  </div>
)}

          <h3>Correspondencias entre cuerdas</h3>

          <p className="note">
            Parejas y cuerdas sin correspondencia según el alineamiento.
          </p>

          <div className="alignment-table-wrapper">
            <table className="alignment-table">
              <thead>
                <tr>
                  <th>Estado</th>
                  <th>Orden Huánuco</th>
                  <th>Color</th>
                  <th>Valor</th>
                  <th>Orden KH</th>
                  <th>Color</th>
                  <th>Valor</th>
                </tr>
              </thead>

              <tbody>
                {sequence.alignment.map((pair, index) => {
                  const status =
                    pair.type === "reference-only"
                      ? "Sin pareja KH"
                      : pair.type === "candidate-only"
                        ? "Sin pareja Huánuco"
                        : pair.colorComparable && pair.colorMatch
                          ? "Color coincidente"
                          : pair.colorComparable
                            ? "Color diferente"
                            : "Color no comparable";

                  return (
                    <tr
                      key={`${pair.referenceCordId ?? "none"}-${pair.candidateCordId ?? "none"}-${index}`}
                    >
                      <td>
                        <span className={`alignment-status ${
                          pair.type === "reference-only" ||
                          pair.type === "candidate-only"
                            ? "missing"
                            : pair.colorMatch
                              ? "match"
                              : "different"
                        }`}>
                          {status}
                        </span>
                      </td>

                      <td>{pair.referenceOrder ?? "—"}</td>
                      <td>{pair.referenceColor ?? "—"}</td>
                      <td>{pair.referenceValue ?? "—"}</td>

                      <td>{pair.candidateOrder ?? "—"}</td>
                      <td>{pair.candidateColor ?? "—"}</td>
                      <td>{pair.candidateValue ?? "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

        </div>
      )}

      {activeTab === "topology" && (
        <div className="comparison-content">
          <h3>Comparación topológica</h3>

          <table>
            <thead>
              <tr>
                <th>Indicador</th>
                <th>Huánuco</th>
                <th>{khId}</th>
                <th>Diferencia</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Cuerdas principales</td>
                <td>{topology.reference.mainCords}</td>
                <td>{topology.candidate.mainCords}</td>
                <td>{topology.differences.mainCords}</td>
              </tr>
              <tr>
                <td>Subsidiarias</td>
                <td>{topology.reference.totalDescendants}</td>
                <td>{topology.candidate.totalDescendants}</td>
                <td>{topology.differences.totalDescendants}</td>
              </tr>
              <tr>
                <td>Profundidad máxima</td>
                <td>{topology.reference.maxDepth}</td>
                <td>{topology.candidate.maxDepth}</td>
                <td>{topology.differences.maxDepth}</td>
              </tr>
              <tr>
                <td>Ciclos detectados</td>
                <td>{topology.reference.cyclesDetected}</td>
                <td>{topology.candidate.cyclesDetected}</td>
                <td>
                  {topology.candidate.cyclesDetected -
                    topology.reference.cyclesDetected}
                </td>
              </tr>
            </tbody>
          </table>

          <h3>Distribución de descendientes directos</h3>
          <p>
            Huánuco:{" "}
            {JSON.stringify(topology.reference.directChildrenDistribution)}
          </p>
          <p>
            {khId}:{" "}
            {JSON.stringify(topology.candidate.directChildrenDistribution)}
          </p>
        </div>
      )}

      {activeTab === "groups" && (
        <div className="comparison-content">
          <h3>Comparación de grupos</h3>

          {groups.available ? (
            <>
              <div className="comparison-grid">
                <div>
                  <span>Bloques Huánuco</span>
                  <strong>{groups.referenceGroupCount}</strong>
                </div>
                <div>
                  <span>Grupos KH</span>
                  <strong>{groups.candidateGroupCount}</strong>
                </div>
                <div>
                  <span>Coste normalizado</span>
                  <strong>
                    {formatNumber(groups.sizeComparison!.normalizedCost)}
                  </strong>
                </div>
              </div>

              <h3>Distribución de tamaños</h3>

              <table>
                <thead>
                  <tr>
                    <th>Referencia Huánuco</th>
                    <th>Grupos KH</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      {groups.sizeComparison!.referenceSizes.join(", ")}
                    </td>
                    <td>
                      {groups.sizeComparison!.candidateSizes.join(", ")}
                    </td>
                  </tr>
                </tbody>
              </table>

              <p className="note">
                En Huánuco, cada bloque se define por un rango de cuerdas
                de la referencia. En la ficha KH, el <code>okr_group_id</code>{" "}
                de Medium identifica cada grupo. Aquí se compara cuántas
                cuerdas principales hay en cada agrupación.
              </p>
            </>
          ) : (
            <p className="note">{groups.reason}</p>
          )}
        </div>
      )}

      <p className="note methodology-warning">
        Los resultados son métricas exploratorias. No representan
        porcentajes validados de similitud ni equivalencia semántica.
      </p>
    </section>
  );
}

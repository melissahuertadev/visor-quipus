import { useState, type CSSProperties } from "react";
import { coincidencias } from "./datos";
import type { Coincidencia } from "./tipos";

// Las seis coincidencias altas en un radar frente a Huánuco y su detalle por grupo.

const formatShare = new Intl.NumberFormat("es", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const formatScore = new Intl.NumberFormat("es", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const formatPoints = new Intl.NumberFormat("es", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const seriesColors = ["#78c7a8", "#81b5ee", "#e79d86", "#c4a3ed", "#e3cb78", "#82c8d4"];
const series = coincidencias.map((match, index) => ({
  ...match,
  robustnessRank: index + 1,
  color: seriesColors[index],
  matchedGroups: match.grupos.filter(({ coincide }) => coincide).length,
})).sort((a, b) => b.matchedGroups - a.matchedGroups || a.robustnessRank - b.robustnessRank);
const referenceGroups = coincidencias[0]!.grupos;
const gridStep = 0.1;
const maxShare = Math.ceil(
  Math.max(...coincidencias.flatMap(({ grupos }) =>
    grupos.flatMap(({ proporcion, proporcion_modelo }) => [proporcion, proporcion_modelo]),
  )) / gridStep,
) * gridStep;
const gridLevels = Array.from({ length: Math.round(maxShare / gridStep) }, (_, i) => (i + 1) * gridStep);
const radius = 151;

function radarPoint(index: number, distance: number): [number, number] {
  const angle = index * 2 * Math.PI / referenceGroups.length - Math.PI / 2;
  return [260 + Math.cos(angle) * distance, 190 + Math.sin(angle) * distance];
}

function radarPolygon(proportions: number[]) {
  return proportions.map((share, index) => radarPoint(index, radius * share / maxShare).join(",")).join(" ");
}

export function MatchRadarChart({ selectedId, onlySelected = false }: { selectedId: string | null; onlySelected?: boolean }) {
  const selectedSeries = series.find(({ kh }) => kh === selectedId);
  const otherSeries = onlySelected ? [] : series.filter(({ kh }) => kh !== selectedId);
  const drawOrder = selectedSeries ? [...otherSeries, selectedSeries] : series;

  return (
      <svg className="match-radar-chart" viewBox="0 0 520 380" role="img" aria-labelledby="radar-title radar-desc">
        <title id="radar-title">Proporciones de los seis grupos frente a Huánuco</title>
        <desc id="radar-desc">
          Cada eje representa un grupo. La distancia al centro indica qué porcentaje aporta ese grupo
          al total de los seis. La línea discontinua representa a Huánuco.
        </desc>
        <g className="match-radar-grid" aria-hidden="true">
          {gridLevels.map((level) => (
            <polygon key={level} points={radarPolygon(referenceGroups.map(() => level))} />
          ))}
          {referenceGroups.map(({ grupo_modelo }, index) => {
            const [x, y] = radarPoint(index, radius);
            return <line key={grupo_modelo} x1="260" y1="190" x2={x} y2={y} />;
          })}
        </g>
        {drawOrder.map(({ kh, grupos, color }) => (
          <polygon key={kh} className="match-radar-series"
                   data-active={selectedId === kh} data-muted={Boolean(selectedId && selectedId !== kh)}
                   style={{ "--series-color": color } as CSSProperties} points={radarPolygon(grupos.map(({ proporcion }) => proporcion))}>
            <title>{kh}</title>
          </polygon>
        ))}
        <polygon className="match-radar-reference"
                 points={radarPolygon(referenceGroups.map(({ proporcion_modelo }) => proporcion_modelo))}>
          <title>Modelo de Huánuco</title>
        </polygon>
        <g className="match-radar-labels" aria-hidden="true">
          {referenceGroups.map(({ grupo_modelo }, index) => {
            const [x, y] = radarPoint(index, radius + 25);
            const anchor = index % 3 === 0 ? "middle" : index < 3 ? "start" : "end";
            return <text key={grupo_modelo} x={x} y={y} textAnchor={anchor} dominantBaseline="middle">Grupo {grupo_modelo}</text>;
          })}
          {gridLevels.map((level) => {
            const [, y] = radarPoint(0, radius * level / maxShare);
            return <text key={level} className="match-radar-tick" x="269" y={y + 4}>{Math.round(level * 100)} %</text>;
          })}
        </g>
      </svg>
  );
}

function MatchRadar({ selectedId, onSelect }: { selectedId: string | null; onSelect: (kh: string | null) => void }) {
  return (
    <div className="match-radar">
      <MatchRadarChart selectedId={selectedId} />
      <div className="match-radar-legend" aria-label="Series del gráfico">
        <p className="match-radar-key"><span className="match-radar-swatch reference" aria-hidden="true" /> Huánuco · referencia</p>
        <ul>
          {series.map(({ kh, provenance, color, grupos, robustnessRank, matchedGroups }) => (
            <li key={kh}>
              <button type="button" className="match-select" aria-pressed={selectedId === kh}
                      onClick={() => onSelect(selectedId === kh ? null : kh)}>
                <span className="match-radar-key">
                  <span className="match-radar-swatch" style={{ "--series-color": color } as CSSProperties} aria-hidden="true" />
                  <strong>{kh}</strong>
                  <span className="match-radar-count">{matchedGroups} de {grupos.length} grupos cercanos</span>
                </span>
                <small>{robustnessRank}.º en robustez · {provenance || "sin procedencia"}</small>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function cordOrders(orders: number[]) {
  if (orders.length > 1 && orders.every((order, index) => order === orders[0]! + index)) {
    return `${orders[0]}–${orders[orders.length - 1]}`;
  }
  return orders.join(", ");
}

function MatchDetails({ match, onExplore }: { match: Coincidencia; onExplore: (quipuId: string, kh: string) => void }) {
  const groups = match.grupos.map((group) => ({
    ...group,
    difference: Math.abs(group.proporcion - group.proporcion_modelo) * 100,
  }));
  const totalDifference = groups.reduce((total, group) => total + group.difference, 0);
  const distributionDifference = totalDifference / 2;

  return (
    <section className="match-details" aria-labelledby="match-detail-title">
      <h3 id="match-detail-title">Detalle de {match.kh}</h3>
      <div className="match-actions">
        <p className="note">Puntaje de la firma v2: {formatScore.format(match.puntaje)}</p>
        <button type="button" className="reconstruction-toggle" onClick={() => onExplore(match.quipu_id, match.kh)}>
          Abrir {match.quipu_id} en el visor
        </button>
      </div>
      <div className="huanuco-group-table-scroll">
        <table className="huanuco-group-table" aria-label={`Grupos de ${match.kh} frente al modelo de Huánuco`}>
          <thead>
            <tr>
              <th scope="col">Grupo del modelo</th>
              <th scope="col">Cuerdas de {match.kh}</th>
              <th scope="col">Suma</th>
              <th scope="col">Huánuco</th>
              <th scope="col">{match.kh}</th>
              <th scope="col">Diferencia (pp)</th>
              <th scope="col">Proporción cercana</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => (
              <tr key={group.grupo_modelo}>
                <th scope="row">{group.grupo_modelo}</th>
                <td>{cordOrders(group.cuerdas)}</td>
                <td>{group.suma}</td>
                <td>{formatShare.format(group.proporcion_modelo)}</td>
                <td>{formatShare.format(group.proporcion)}</td>
                <td>{formatPoints.format(group.difference)}</td>
                <td className={group.coincide ? "match-yes" : "note"}>{group.coincide ? "Sí" : "No"}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={5}>Suma de las diferencias</th>
              <td colSpan={2}>{formatPoints.format(totalDifference)} pp</td>
            </tr>
            <tr>
              <th scope="row" colSpan={5}>Diferencia del reparto</th>
              <td colSpan={2}>{formatPoints.format(totalDifference)} ÷ 2 ≈ {formatPoints.format(distributionDifference)} pp</td>
            </tr>
            <tr>
              <th scope="row" colSpan={5}>Parecido del reparto</th>
              <td colSpan={2}>100 % − {formatPoints.format(distributionDifference)} pp ≈ {formatPoints.format(100 - distributionDifference)} %</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="note">
        pp significa puntos porcentuales. Dividimos entre dos porque lo que sobra en unos grupos
        equivale a lo que falta en otros. Los cálculos usan las proporciones completas.
      </p>
    </section>
  );
}

export default function Coincidencias({ onExplore }: { onExplore: (quipuId: string, kh: string) => void }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = coincidencias.find(({ kh }) => kh === selectedId);

  return (
    <section className="huanuco-panel" aria-labelledby="matches-title">
      <header className="diagram-header">
        <div>
          <h2 id="matches-title">Coincidencias encontradas</h2>
          <p className="note">Seis quipus del corpus (edición Medium de Open Quipu) · ordenados por grupos cercanos a Huánuco. KH0008 queda fuera de los cinco candidatos, como curiosidad de color: se parece por el color de sus grupos, no por sus sumas.</p>
        </div>
      </header>
      <p className="huanuco-intro huanuco-wide-intro">
        Cada eje muestra el porcentaje que un grupo aporta al total de los seis. La línea
        discontinua es el modelo de Huánuco. Selecciona un quipu para destacar su perfil y
        ver las cuerdas comparadas.
      </p>
      <MatchRadar selectedId={selectedId} onSelect={setSelectedId} />
      <p className="note">Los recuentos indican cuántos grupos están a 5 puntos porcentuales o menos del modelo.</p>
      {selected && <MatchDetails match={selected} onExplore={onExplore} />}
    </section>
  );
}

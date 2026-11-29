import type { CSSProperties } from "react";
import QuipuReconstruction from "./QuipuReconstruction";
import type { Bloque, EspaciadoGrupo, ReferenciaHuanuco } from "./tipos";

// Modelo de Huánuco por bloques y grupos , desde huanuco_reference.json.
type GrupoModelo = EspaciadoGrupo & { block?: Bloque };

const formatNumber = new Intl.NumberFormat("es-ES", { useGrouping: "always" } as unknown as Intl.NumberFormatOptions);
const formatShare = new Intl.NumberFormat("es", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const serviceTypes = [
  { key: "State", label: "Servicios estatales" },
  { key: "Local", label: "Servicios locales" },
];

function getModelGroups(reference: ReferenciaHuanuco): GrupoModelo[] {
  return (reference.model_group_spacing ?? []).map((group) => ({
    ...group,
    block: reference.blocks.find(({ start_order, end_order }) =>
      start_order === group.first_order && end_order === group.last_order,
    ),
  }));
}

export function HuanucoShareChart({ reference, labelledBy, renderShare = (v: number) => formatShare.format(v) }: { reference: ReferenciaHuanuco; labelledBy: string; renderShare?: (v: number, orden: number) => string }) {
  const modelGroups = getModelGroups(reference);
  const total = reference.service_totals.State! + reference.service_totals.Local!;

  return (
    <div className="huanuco-chart" aria-labelledby={labelledBy}>
      {serviceTypes.map(({ key, label }) => {
        const subtotal = reference.service_totals[key]!;
        return (
          <div className="huanuco-chart-block" key={key} data-block={key}
               style={{ "--block-share": subtotal / total } as CSSProperties}>
            <div className="huanuco-chart-label">
              <span>{label}</span>
              <strong>{formatNumber.format(subtotal)} <small>· {renderShare(subtotal / total, 0)}</small></strong>
            </div>
            {modelGroups.length > 0 && (
              <ul className="huanuco-chart-bar" aria-label={label}>
                {modelGroups.filter(({ block }) => block?.classification === key).map(({ model_group, block }, index) => (
                  <li key={model_group} style={{ "--group-share": block!.calculated_total / subtotal, "--group-index": index } as CSSProperties}>
                    <span>Grupo {model_group}</span>
                    <strong>{renderShare(block!.calculated_total / total, index + (key === "Local" ? 3 : 0) + 1)}</strong>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function HuanucoReference({ reference }: { reference: ReferenciaHuanuco | null }) {
  if (!reference) {
    return <p className="note">Cargando modelo de Huánuco...</p>;
  }

  const referenceId = reference.source_quipu_id ?? reference.reference_id;
  const modelGroups = getModelGroups(reference);
  const total = reference.service_totals.State! + reference.service_totals.Local!;

  return (
    <section className="huanuco-panel">
      <header className="diagram-header">
        <div>
          <h2>Modelo de Huánuco</h2>
          <p className="note">Referencia {referenceId} · 26 colgantes y 2 subsidiarias</p>
        </div>
      </header>

      <p className="huanuco-intro huanuco-wide-intro">
        Esta reconstrucción muestra cómo se organizaban los servicios prestados al Inca en Huánuco.
        La usamos como referencia para encontrar quipus con un reparto parecido, aunque sus cantidades sean distintas.
      </p>

      <h3 id="huanuco-share">Dos bloques, seis grupos</h3>
      <p className="note">
        Cada porcentaje indica cuánto aporta un grupo al total de {formatNumber.format(total)}.
      </p>
      <HuanucoShareChart reference={reference} labelledBy="huanuco-share" />

      {modelGroups.length > 0 ? (
        <>
          <p className="note huanuco-other-group">El grupo 5 registra otros servicios y queda fuera de este total.</p>
          <details className="huanuco-details">
            <summary id="huanuco-groups">Ver tabla de los siete grupos</summary>
            <p className="note">
              La tabla <code>model_group_spacing</code> de QU1001 indica qué cuerdas
              pertenecen a cada grupo. Las separaciones son ilustrativas.
            </p>
            <div className="huanuco-group-table-scroll">
              <table className="huanuco-group-table" aria-labelledby="huanuco-groups">
                <thead>
                  <tr>
                    <th scope="col">Grupo</th>
                    <th scope="col">Cuerdas principales</th>
                    <th scope="col">Bloque</th>
                    <th scope="col">Suma</th>
                    <th scope="col">% del total</th>
                    <th scope="col">Separación hasta el siguiente</th>
                  </tr>
                </thead>
                <tbody>
                  {modelGroups.map(({ model_group, first_order, last_order, group_spacing_cm, block }) => (
                    <tr key={model_group}>
                      <th scope="row">{model_group}</th>
                      <td>{first_order === last_order ? first_order : `${first_order}–${last_order}`}</td>
                      <td>{block?.name ?? "Otros servicios"}</td>
                      <td>{block ? formatNumber.format(block.calculated_total) : "Fuera de los totales"}</td>
                      <td>{block ? formatShare.format(block.calculated_total / total) : "—"}</td>
                      <td>{group_spacing_cm == null ? "—" : `${formatNumber.format(group_spacing_cm)} cm`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      ) : (
        <details className="huanuco-details">
          <summary>Ver bloques de referencia</summary>
          <ul>
            {reference.blocks.map((block) => (
              <li key={block.id}>{block.name} · {formatNumber.format(block.calculated_total)}</li>
            ))}
          </ul>
        </details>
      )}

      <details className="huanuco-details">
        <summary>Ver reconstrucción del quipu</summary>
        <QuipuReconstruction khId={referenceId} cords={reference.cords} modelGroups={modelGroups} />
      </details>
    </section>
  );
}

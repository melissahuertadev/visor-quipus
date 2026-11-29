import { useMemo, type CSSProperties } from "react";
import type { CuerdaCruda, EspaciadoGrupo } from "./tipos";

// Esquema 2D de la reconstrucción: cuerda principal, colgantes y ramas subsidiarias.
interface Nodo { cord: CuerdaCruda; x: number; startY: number; endY: number; direction: number; path: string; orderPath: string }

const formatSpacing = new Intl.NumberFormat("es", { maximumFractionDigits: 2 });
const columnWidth = 46;
const baseline = 132;

function isRoot(cord: CuerdaCruda) {
  return Math.abs(Number(cord.okr_level)) === 1;
}

function layoutCords(cords: CuerdaCruda[], modelGroups?: EspaciadoGrupo[]) {
  const children = new Map<string | null, CuerdaCruda[]>();
  const roots: CuerdaCruda[] = [];
  for (const cord of cords) {
    if (isRoot(cord)) {
      roots.push(cord);
    } else {
      const siblings = children.get(cord.parent_cord_id) ?? [];
      siblings.push(cord);
      children.set(cord.parent_cord_id, siblings);
    }
  }

  const nodes: Nodo[] = [];
  const visited = new Set<string>();
  const gaps: { x: number; spacing: number }[] = [];
  let x = 32;

  function place(cord: CuerdaCruda, parent: Nodo | null, direction: number, index = 0, siblingCount = 1) {
    if (visited.has(cord.cord_id)) return;
    visited.add(cord.cord_id);
    const startY = parent
      ? parent.startY + (parent.endY - parent.startY) * (0.36 + (index + 1) / (siblingCount + 1) * 0.32)
      : baseline;
    const endY = parent ? parent.endY + direction * 50 : baseline + direction * 51;
    const order = cord.recorded_order ?? "?";
    const path = parent
      ? `M${parent.x} ${startY} C${parent.x + 14} ${startY} ${x} ${startY} ${x} ${startY + direction * 15} V${endY}`
      : `M${x} ${baseline} V${endY}`;
    const node: Nodo = { cord, x, startY, endY, direction, path, orderPath: parent ? `${parent.orderPath} › #${order}` : `#${order}` };
    nodes.push(node);
    x += columnWidth;
    const branches = children.get(cord.cord_id) ?? [];
    branches.forEach((branch, index) => place(branch, node, direction, index, branches.length));
  }

  let previousGroup: number | null | undefined;
  let lastSpacing: number | null | undefined;
  roots.forEach((cord) => {
    const modelGroup = modelGroups?.find(({ first_order, last_order }) =>
      Number(cord.recorded_order) >= first_order && Number(cord.recorded_order) <= last_order,
    );
    const group = modelGroup?.model_group ?? cord.okr_group_id;
    if (previousGroup !== group && lastSpacing != null) {
      const extra = lastSpacing > 0 ? 36 : 0;
      gaps.push({ x: x + (extra - columnWidth) / 2, spacing: lastSpacing });
      x += extra;
    }
    place(cord, null, Number(cord.okr_level) < 0 || cord.okr_classification === "T" ? -1 : 1);
    previousGroup = group;
    lastSpacing = modelGroup ? modelGroup.group_spacing_cm : cord.group_spacing_cm;
  });

  const minY = Math.min(0, ...nodes.map((node) => node.endY - 34));
  const maxY = Math.max(baseline + 32, ...nodes.map((node) => node.endY + 44));
  const mainEnd = x - 18;
  const width = mainEnd + (lastSpacing == null ? 10 : 104);
  return { nodes, gaps, minY, height: maxY - minY, width, mainEnd, lastSpacing };
}

export default function QuipuReconstruction({ khId, cords, modelGroups, draw = false }: { khId: string; cords: CuerdaCruda[]; modelGroups?: EspaciadoGrupo[]; draw?: boolean }) {
  const { nodes, gaps, minY, height, width, mainEnd, lastSpacing } = useMemo(
    () => layoutCords(cords, modelGroups), [cords, modelGroups],
  );
  const unplaced = cords.length - nodes.length;

  return (
    <figure className="reconstruction">
      <div className="cord-scroll reconstruction-scroll" tabIndex={0} aria-label={`Esquema de ${khId}`}>
        <svg width={Math.ceil(width * 0.76)} viewBox={`0 ${minY} ${width} ${height}`}
             role="img" aria-labelledby="reconstruction-title reconstruction-desc">
          <title id="reconstruction-title">{`Reconstrucción de ${khId}`}</title>
          <desc id="reconstruction-desc">
            Cuerda principal horizontal, cuerdas de nivel 1 y ramas subsidiarias. Cada etiqueta indica el orden local, el valor y el código de color.
          </desc>
          <path className="reconstruction-main" d={`M10 ${baseline} H${mainEnd}`} pathLength={draw ? 1 : undefined} />
          {gaps.map(({ x, spacing }) => (
            <g key={x}>
              <text className="reconstruction-gap" x={x} y={baseline - 14}>{formatSpacing.format(spacing)} cm</text>
              <path className="reconstruction-tick" d={`M${x} ${baseline - 9} v8`} />
            </g>
          ))}
          {lastSpacing != null && (
            <g className="reconstruction-end">
              <path className="reconstruction-tick" d={`M${mainEnd} ${baseline - 9} v8`} />
              <text x={mainEnd + 12} y={baseline - 5}>{formatSpacing.format(lastSpacing)} cm · fin</text>
            </g>
          )}
          {nodes.map(({ cord, endY, x, direction, path, orderPath }, index) => (
            <g key={cord.cord_id} style={draw ? ({ "--cord-delay": `${250 + index * 22}ms` } as CSSProperties) : undefined}>
              <title>{`${orderPath} · nivel ${cord.okr_level} · valor ${cord.total_value ?? "sin dato"} · color ${cord.color_pattern ?? "sin dato"}`}</title>
              <path className={isRoot(cord) ? "reconstruction-root" : "reconstruction-branch"} d={path} pathLength={draw ? 1 : undefined} />
              <text x={x} y={endY + (direction < 0 ? -20 : 16)}>
                <tspan className="reconstruction-order">#{cord.recorded_order ?? "?"}</tspan>
                <tspan className="reconstruction-value"> {cord.total_value ?? "—"}</tspan>
              </text>
              <text className="reconstruction-color" x={x} y={endY + (direction < 0 ? -7 : 30)}>
                {(cord.color_pattern?.length ?? 0) > 7 ? `${cord.color_pattern!.slice(0, 6)}…` : cord.color_pattern ?? "—"}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <figcaption className="note">
        Esquema sin escala. Las etiquetas muestran orden local, valor y código de color.
        {lastSpacing != null && " La marca de fin indica la separación registrada del último grupo, que cierra la ficha."}
        {unplaced > 0 && ` Cuerdas sin conexión verificable en esta ficha: ${unplaced}.`}
      </figcaption>
    </figure>
  );
}

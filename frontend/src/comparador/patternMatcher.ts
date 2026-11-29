// Comparador de patrones cuerda a cuerda: alineamiento global, por posición y por atributos, topología y grupos.
// El algoritmo no cambia: solo se agregaron tipos. Compara las cuerdas crudas de un registro con la referencia de Huánuco
// por tres métodos de secuencia (global, posicional, por atributos), topología y distribución de grupos.
import type { Bloque, CuerdaCruda } from "../huanuco/tipos";

type C = CuerdaCruda;
export interface Opciones { gapCost?: number; attributeMatchThreshold?: number; referenceBlocks?: (Bloque & { block_id?: string })[] }
interface ComparacionAtributos { colorComparable: boolean; colorMatch: boolean | null; valueComparable: boolean; valueDifference: number | null }
interface Grupo { id: string; name?: string | null; count: number; cords: C[] }

function normalizeColor(color: unknown): string | null {
  if (typeof color !== "string" || !color.trim()) return null;

  return color
    .split("|")
    .map((part) => part.trim().toUpperCase())
    .filter(Boolean)
    .join("|");
}

// ========================================
// CUERDAS PRINCIPALES
// ========================================

export function getMainCords(cords: C[] = []): C[] {
  return cords
    .filter(
      (cord) =>
        cord.parent_cord_id == null &&
        Math.abs(Number(cord.okr_level)) === 1
    )
    .slice()
    .sort((a, b) => {
      const orderA = Number(a.recorded_order ?? 0);
      const orderB = Number(b.recorded_order ?? 0);

      return (
        orderA - orderB ||
        String(a.cord_id).localeCompare(String(b.cord_id))
      );
    });
}

// ========================================
// DISPONIBILIDAD DE ATRIBUTOS
// ========================================

function hasAvailableColor(cord: C) {
  const color = normalizeColor(cord.color_pattern);

  if (!color) return false;

  // En Huánuco, si no existe estado,
  // se considera utilizable un patrón explícito.
  if (cord.color_status == null) return true;

  return cord.color_status === "complete";
}

function hasAvailableValue(cord: C) {
  if (cord.total_value == null) return false;

  if (!Number.isFinite(Number(cord.total_value))) {
    return false;
  }

  // En Huánuco, si no existe estado,
  // se considera utilizable un valor numérico explícito.
  if (cord.value_status == null) return true;

  return cord.value_status === "available";
}

// ========================================
// COMPARACIÓN DE DOS CORDONES
// ========================================

function compareCordAttributes(a: C, b: C): ComparacionAtributos {
  const result: ComparacionAtributos = {
    colorComparable: false,
    colorMatch: null,
    valueComparable: false,
    valueDifference: null,
  };

  if (hasAvailableColor(a) && hasAvailableColor(b)) {
    result.colorComparable = true;

    result.colorMatch =
      normalizeColor(a.color_pattern) ===
      normalizeColor(b.color_pattern);
  }

  if (hasAvailableValue(a) && hasAvailableValue(b)) {
    const valueA = Number(a.total_value);
    const valueB = Number(b.total_value);

    const scale = Math.max(
      Math.abs(valueA),
      Math.abs(valueB),
      1
    );

    result.valueComparable = true;
    result.valueDifference =
      Math.abs(valueA - valueB) / scale;
  }

  return result;
}

// ========================================
// DISTANCIA DE SECUENCIAS
// ========================================

function compareSequences(reference: C[], candidate: C[], options: Opciones = {}) {
  const GAP_COST = options.gapCost ?? 0.65;

  const rows = reference.length + 1;
  const cols = candidate.length + 1;

  const dp = Array.from(
    { length: rows },
    () => Array(cols).fill(0)
  );

  const trace = Array.from(
    { length: rows },
    () => Array(cols).fill(null)
  );

  for (let i = 1; i < rows; i++) {
    dp[i][0] = i * GAP_COST;
    trace[i][0] = "deletion";
  }

  for (let j = 1; j < cols; j++) {
    dp[0][j] = j * GAP_COST;
    trace[0][j] = "insertion";
  }

 
function substitutionCost(a: C, b: C) {
  const comparison = compareCordAttributes(a, b);

  let cost = 0;
  let dimensions = 0;

  if (comparison.colorComparable) {
    cost += comparison.colorMatch ? 0 : 1;
    dimensions++;
  }

  if (comparison.valueComparable) {
    cost += (comparison.valueDifference ?? 0); // solo se suma si valueComparable (entonces no es null)
    dimensions++;
  }

  // Si no existe información comparable,
  // evitamos premiar una correspondencia sin evidencia.
  if (dimensions === 0) {
    return {
      cost: (2 * GAP_COST) + 0.000001,
      comparable: false,
    };
  }

  return {
    cost: cost / dimensions,
    comparable: true,
  };
}

  // Construcción de la matriz de alineamiento.
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const substitution = substitutionCost(
        reference[i - 1],
        candidate[j - 1]
      );

      const diagonal =
        dp[i - 1][j - 1] + substitution.cost;

      const deletion = dp[i - 1][j] + GAP_COST;
      const insertion = dp[i][j - 1] + GAP_COST;

      const minimum = Math.min(
        diagonal,
        deletion,
        insertion
      );

      dp[i][j] = minimum;

      // Desempate determinista:
      // primero diagonal, luego eliminación e inserción.
      if (diagonal === minimum) {
        trace[i][j] = "match";
      } else if (deletion === minimum) {
        trace[i][j] = "deletion";
      } else {
        trace[i][j] = "insertion";
      }
    }
  }

  // Recuperación del alineamiento elegido.
  // La cobertura se calcula solo sobre las parejas seleccionadas.
  const coverage = {
    alignedPairs: 0,
    colorPairs: 0,
    colorMatches: 0,
    valuePairs: 0,
    totalValueDifference: 0,
    comparablePairs: 0,
    uncomparablePairs: 0,
    gaps: 0,
  };
    const alignment = [];

  let i = reference.length;
  let j = candidate.length;

  while (i > 0 || j > 0) {
    const operation = trace[i][j];

    if (operation === "match") {
      const comparison = compareCordAttributes(
        reference[i - 1],
        candidate[j - 1]
      );

      coverage.alignedPairs++;
            alignment.push({
        referenceCordId: reference[i - 1].cord_id,
        candidateCordId: candidate[j - 1].cord_id,

        referenceOrder: reference[i - 1].recorded_order,
        candidateOrder: candidate[j - 1].recorded_order,

        referenceColor: reference[i - 1].color_pattern ?? null,
        candidateColor: candidate[j - 1].color_pattern ?? null,

        colorMatch: comparison.colorComparable
          ? comparison.colorMatch
          : null,

        referenceValue: reference[i - 1].total_value ?? null,
        candidateValue: candidate[j - 1].total_value ?? null,

        valueDifference: comparison.valueDifference,
        colorComparable: comparison.colorComparable,
        valueComparable: comparison.valueComparable,
      });

      if (comparison.colorComparable) {
        coverage.colorPairs++;

        if (comparison.colorMatch) {
          coverage.colorMatches++;
        }
      }

      if (comparison.valueComparable) {
        coverage.valuePairs++;

        coverage.totalValueDifference +=
          (comparison.valueDifference ?? 0); // solo se suma si valueComparable (entonces no es null)
      }

      if (
        comparison.colorComparable ||
        comparison.valueComparable
      ) {
        coverage.comparablePairs++;
      } else {
        coverage.uncomparablePairs++;
      }

      i--;
      j--;
       } else if (operation === "deletion") {
      coverage.gaps++;

      alignment.push({
        type: "reference-only",
        referenceCordId: reference[i - 1].cord_id,
        referenceOrder: reference[i - 1].recorded_order,
        referenceColor: reference[i - 1].color_pattern ?? null,
        referenceValue: reference[i - 1].total_value ?? null,
      });

      i--;
    } else if (operation === "insertion") {
      coverage.gaps++;

      alignment.push({
        type: "candidate-only",
        candidateCordId: candidate[j - 1].cord_id,
        candidateOrder: candidate[j - 1].recorded_order,
        candidateColor: candidate[j - 1].color_pattern ?? null,
        candidateValue: candidate[j - 1].total_value ?? null,
      });

      j--;
    } else {
      break;
    }
  }

  // ========================================
  // MÉTRICAS DE COBERTURA DEL ALINEAMIENTO
  // ========================================

  const referenceCoverage = reference.length
    ? coverage.alignedPairs / reference.length
    : null;

  const candidateCoverage = candidate.length
    ? coverage.alignedPairs / candidate.length
    : null;

  const totalLength = reference.length + candidate.length;

  // Coeficiente de Dice: cobertura bilateral.
  const bilateralCoverage = totalLength
    ? (2 * coverage.alignedPairs) / totalLength
    : null;

  const sizeRatio = Math.max(reference.length, candidate.length)
    ? Math.min(reference.length, candidate.length) /
      Math.max(reference.length, candidate.length)
    : null;

  const sizeImbalanceWarning =
    sizeRatio !== null && sizeRatio < 0.5;

  const maxLength = Math.max(
    reference.length,
    candidate.length
  );

  const finalCost = dp[rows - 1][cols - 1];

  return {
    cost: finalCost,

    normalizedCost: maxLength
      ? finalCost / maxLength
      : null,

    referenceCount: reference.length,
    candidateCount: candidate.length,
        alignment: alignment.reverse(),

    coverage: {
      ...coverage,

            referenceCoverage,
      candidateCoverage,
      bilateralCoverage,
      sizeRatio,
      sizeImbalanceWarning,

      alignmentCoverage: coverage.alignedPairs
        ? coverage.comparablePairs / coverage.alignedPairs
        : null,

      colorMatchRate: coverage.colorPairs
        ? coverage.colorMatches / coverage.colorPairs
        : null,

      meanValueDifference: coverage.valuePairs
        ? coverage.totalValueDifference / coverage.valuePairs
        : null,
    },

    parameters: {
      gapCost: GAP_COST,
      uncomparableSubstitutionCost: 0,
    },
  };
}

function compareByPosition(reference: C[], candidate: C[]) {
  const maxLength = Math.max(
    reference.length,
    candidate.length
  );

  const alignment = [];

  let colorPairs = 0;
  let colorMatches = 0;
  let valuePairs = 0;
  let totalValueDifference = 0;
  let comparablePairs = 0;
  let uncomparablePairs = 0;

  for (let index = 0; index < maxLength; index++) {
    const a = reference[index];
    const b = candidate[index];

    if (!a || !b) {
      alignment.push({
        type: a ? "reference-only" : "candidate-only",
        referenceCordId: a?.cord_id ?? null,
        candidateCordId: b?.cord_id ?? null,
        referenceOrder: a?.recorded_order ?? null,
        candidateOrder: b?.recorded_order ?? null,
        referenceColor: a?.color_pattern ?? null,
        candidateColor: b?.color_pattern ?? null,
        referenceValue: a?.total_value ?? null,
        candidateValue: b?.total_value ?? null,
      });

      continue;
    }

    const comparison = compareCordAttributes(a, b);

    if (comparison.colorComparable) {
      colorPairs++;

      if (comparison.colorMatch) {
        colorMatches++;
      }
    }

    if (comparison.valueComparable) {
      valuePairs++;
      totalValueDifference += (comparison.valueDifference ?? 0); // solo se suma si valueComparable (entonces no es null)
    }

    if (
      comparison.colorComparable ||
      comparison.valueComparable
    ) {
      comparablePairs++;
    } else {
      uncomparablePairs++;
    }

    alignment.push({
      type: "match",
      referenceCordId: a.cord_id,
      candidateCordId: b.cord_id,
      referenceOrder: a.recorded_order,
      candidateOrder: b.recorded_order,
      referenceColor: a.color_pattern ?? null,
      candidateColor: b.color_pattern ?? null,
      referenceValue: a.total_value ?? null,
      candidateValue: b.total_value ?? null,
      colorMatch: comparison.colorComparable
        ? comparison.colorMatch
        : null,
      colorComparable: comparison.colorComparable,
      valueComparable: comparison.valueComparable,
      valueDifference: comparison.valueDifference,
    });
  }

  const alignedPairs = Math.min(
    reference.length,
    candidate.length
  );

  const bilateralCoverage = reference.length + candidate.length
    ? (2 * alignedPairs) / (reference.length + candidate.length)
    : null;

  return {
    method: "positional",
    referenceCount: reference.length,
    candidateCount: candidate.length,
    alignment,
    coverage: {
      alignedPairs,
      gaps: Math.abs(reference.length - candidate.length),
      colorPairs,
      colorMatches,
      valuePairs,
      totalValueDifference,
      comparablePairs,
      uncomparablePairs,

      colorMatchRate: colorPairs
        ? colorMatches / colorPairs
        : null,

      meanValueDifference: valuePairs
        ? totalValueDifference / valuePairs
        : null,

      referenceCoverage: reference.length
        ? alignedPairs / reference.length
        : null,

      candidateCoverage: candidate.length
        ? alignedPairs / candidate.length
        : null,

      bilateralCoverage,
    },
  };
}

function compareByAttributes(reference: C[], candidate: C[], options: Opciones = {}) {
  const MAX_COST = options.attributeMatchThreshold ?? 0.65;

  const possiblePairs = [];

  // Generar parejas que tengan atributos comparables.
  for (let i = 0; i < reference.length; i++) {
    for (let j = 0; j < candidate.length; j++) {
      const comparison = compareCordAttributes(
        reference[i],
        candidate[j]
      );

      const dimensions =
        Number(comparison.colorComparable) +
        Number(comparison.valueComparable);

      // No emparejar cuerdas sin información comparable.
      if (dimensions === 0) continue;

      let cost = 0;

      if (comparison.colorComparable) {
        cost += comparison.colorMatch ? 0 : 1;
      }

      if (comparison.valueComparable) {
        cost += (comparison.valueDifference ?? 0); // solo se suma si valueComparable (entonces no es null)
      }

      cost /= dimensions;

      if (cost <= MAX_COST) {
        possiblePairs.push({
          referenceIndex: i,
          candidateIndex: j,
          cost,
          comparison,
        });
      }
    }
  }

  // Ordenar por menor coste.
  possiblePairs.sort(
    (a, b) =>
      a.cost - b.cost ||
      a.referenceIndex - b.referenceIndex ||
      a.candidateIndex - b.candidateIndex
  );

  const usedReference = new Set();
  const usedCandidate = new Set();
  const alignment = [];

  let colorPairs = 0;
  let colorMatches = 0;
  let valuePairs = 0;
  let totalValueDifference = 0;

  // Asignación voraz uno a uno.
  for (const pair of possiblePairs) {
    if (
      usedReference.has(pair.referenceIndex) ||
      usedCandidate.has(pair.candidateIndex)
    ) {
      continue;
    }

    usedReference.add(pair.referenceIndex);
    usedCandidate.add(pair.candidateIndex);

    const a = reference[pair.referenceIndex];
    const b = candidate[pair.candidateIndex];
    const comparison = pair.comparison;

    if (comparison.colorComparable) {
      colorPairs++;

      if (comparison.colorMatch) {
        colorMatches++;
      }
    }

    if (comparison.valueComparable) {
      valuePairs++;
      totalValueDifference += (comparison.valueDifference ?? 0); // solo se suma si valueComparable (entonces no es null)
    }

    alignment.push({
      type: "match",
      referenceCordId: a.cord_id,
      candidateCordId: b.cord_id,
      referenceOrder: a.recorded_order,
      candidateOrder: b.recorded_order,
      referenceColor: a.color_pattern ?? null,
      candidateColor: b.color_pattern ?? null,
      referenceValue: a.total_value ?? null,
      candidateValue: b.total_value ?? null,
      colorMatch: comparison.colorComparable
        ? comparison.colorMatch
        : null,
      colorComparable: comparison.colorComparable,
      valueComparable: comparison.valueComparable,
      valueDifference: comparison.valueDifference,
      attributeCost: pair.cost,
    });
  }

  // Cuerdas de referencia sin pareja.
  reference.forEach((cord, index) => {
    if (!usedReference.has(index)) {
      alignment.push({
        type: "reference-only",
        referenceCordId: cord.cord_id,
        referenceOrder: cord.recorded_order,
        referenceColor: cord.color_pattern ?? null,
        referenceValue: cord.total_value ?? null,
      });
    }
  });

  // Cuerdas candidatas sin pareja.
  candidate.forEach((cord, index) => {
    if (!usedCandidate.has(index)) {
      alignment.push({
        type: "candidate-only",
        candidateCordId: cord.cord_id,
        candidateOrder: cord.recorded_order,
        candidateColor: cord.color_pattern ?? null,
        candidateValue: cord.total_value ?? null,
      });
    }
  });

  const alignedPairs = usedReference.size;
  const totalLength = reference.length + candidate.length;

  return {
    method: "attributes",
    matchingStrategy: "greedy",
    threshold: MAX_COST,
    referenceCount: reference.length,
    candidateCount: candidate.length,
    alignment,

    coverage: {
      alignedPairs,
      gaps: reference.length + candidate.length - 2 * alignedPairs,
      colorPairs,
      colorMatches,
      valuePairs,
      totalValueDifference,

      referenceCoverage: reference.length
        ? alignedPairs / reference.length
        : null,

      candidateCoverage: candidate.length
        ? alignedPairs / candidate.length
        : null,

      bilateralCoverage: totalLength
        ? (2 * alignedPairs) / totalLength
        : null,

      colorMatchRate: colorPairs
        ? colorMatches / colorPairs
        : null,

      meanValueDifference: valuePairs
        ? totalValueDifference / valuePairs
        : null,
    },
  };
}

// ========================================
// TOPOLOGÍA
// ========================================

function buildTopology(cords: C[]) {
  const childrenByParent = new Map<string, C[]>();

  for (const cord of cords) {
    if (cord.parent_cord_id == null) continue;

    const parentId = String(cord.parent_cord_id);

    if (!childrenByParent.has(parentId)) {
      childrenByParent.set(parentId, []);
    }

    childrenByParent.get(parentId)!.push(cord);
  }

  const roots = getMainCords(cords);
  const distribution: Record<number, number> = {};

  let totalDescendants = 0;
  let maxDepth = 0;

  function visit(cord: C, depth: number, path = new Set<string>()): { descendants: number; cycle: boolean } {
    const id = String(cord.cord_id);

    if (path.has(id)) {
      return {
        descendants: 0,
        cycle: true,
      };
    }

    const nextPath = new Set(path);
    nextPath.add(id);

    const children = childrenByParent.get(id) ?? [];

    let descendants = children.length;
    let cycle = false;

    if (children.length) {
      maxDepth = Math.max(maxDepth, depth + 1);
    }

    for (const child of children) {
      const result = visit(child, depth + 1, nextPath);

      descendants += result.descendants;
      cycle ||= result.cycle;
    }

    return { descendants, cycle };
  }

  let cyclesDetected = 0;

  for (const root of roots) {
    const children =
      childrenByParent.get(String(root.cord_id)) ?? [];

    distribution[children.length] =
      (distribution[children.length] ?? 0) + 1;

    const result = visit(root, 0);

    totalDescendants += result.descendants;

    if (result.cycle) cyclesDetected++;
  }

  return {
    mainCords: roots.length,
    totalCords: cords.length,
    totalDescendants,
    directChildrenDistribution: distribution,
    maxDepth,
    cyclesDetected,
  };
}

function compareTopology(referenceCords: C[], candidateCords: C[]) {
  const reference = buildTopology(referenceCords);
  const candidate = buildTopology(candidateCords);

  return {
    reference,
    candidate,

    differences: {
      mainCords:
        candidate.mainCords - reference.mainCords,

      totalDescendants:
        candidate.totalDescendants - reference.totalDescendants,

      maxDepth:
        candidate.maxDepth - reference.maxDepth,
    },
  };
}

// ========================================
// COMPARACIÓN DE GRUPOS
// ========================================

// Huánuco utiliza bloques definidos mediante
// start_order y end_order.
// KH utiliza okr_group_id.
// Se comparan distribuciones, no significados.

function getReferenceGroups(referenceCords: C[], referenceBlocks: NonNullable<Opciones["referenceBlocks"]> = []): Grupo[] {
  return referenceBlocks.map((block) => {
    const cords = referenceCords.filter((cord) => {
      const order = Number(cord.recorded_order);

      return (
        order >= Number(block.start_order) &&
        order <= Number(block.end_order) &&
        cord.parent_cord_id == null
      );
    });

    return {
      id: block.block_id ?? block.id ?? block.name,
      name: block.name ?? null,
      count: cords.length,
      cords,
    };
  });
}

function getCandidateGroups(candidateCords: C[]): Grupo[] {
  const groups = new Map<string, C[]>();

  for (const cord of getMainCords(candidateCords)) {
    const groupId = cord.okr_group_id;

    if (groupId == null) continue;

    const key = String(groupId);

    if (!groups.has(key)) {
      groups.set(key, []);
    }

    groups.get(key)!.push(cord);
  }

  return [...groups.entries()].map(([id, cords]) => ({
    id,
    count: cords.length,
    cords,
  }));
}

function compareGroupSizes(referenceGroups: Grupo[], candidateGroups: Grupo[]) {
  const reference = referenceGroups
    .map((group) => group.count)
    .sort((a, b) => a - b);

  const candidate = candidateGroups
    .map((group) => group.count)
    .sort((a, b) => a - b);

  const rows = reference.length + 1;
  const cols = candidate.length + 1;

  const dp = Array.from(
    { length: rows },
    () => Array(cols).fill(0)
  );

  for (let i = 1; i < rows; i++) {
    dp[i][0] = dp[i - 1][0] + 1;
  }

  for (let j = 1; j < cols; j++) {
    dp[0][j] = dp[0][j - 1] + 1;
  }

  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const scale = Math.max(
        reference[i - 1],
        candidate[j - 1],
        1
      );

      const substitution =
        Math.abs(reference[i - 1] - candidate[j - 1]) /
        scale;

      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + substitution
      );
    }
  }

  const maxLength = Math.max(
    reference.length,
    candidate.length
  );

  return {
    referenceSizes: reference,
    candidateSizes: candidate,
    cost: dp[rows - 1][cols - 1],
    normalizedCost: maxLength
      ? dp[rows - 1][cols - 1] / maxLength
      : null,
  };
}

function compareGroups(
  referenceCords: C[],
  candidateCords: C[],
  referenceBlocks: NonNullable<Opciones["referenceBlocks"]> = []
) {
  const referenceGroups = getReferenceGroups(
    referenceCords,
    referenceBlocks
  );

  const candidateGroups = getCandidateGroups(
    candidateCords
  );

  if (!referenceBlocks.length) {
    return {
      available: false,
      reason: "No se proporcionaron bloques de referencia.",
    };
  }

  return {
    available: true,

    referenceGroupCount: referenceGroups.length,
    candidateGroupCount: candidateGroups.length,

    referenceGroups: referenceGroups.map((group) => ({
      id: group.id,
      name: group.name,
      count: group.count,
    })),

    candidateGroups: candidateGroups.map((group) => ({
      id: group.id,
      count: group.count,
    })),

    sizeComparison: compareGroupSizes(
      referenceGroups,
      candidateGroups
    ),
  };
}

// ========================================
// COMPARADOR PRINCIPAL
// ========================================


export function compareQuipus(
  referenceCords: C[],
  candidateCords: C[],
  options: Opciones = {}
) {
  const reference = getMainCords(referenceCords);
  const candidate = getMainCords(candidateCords);

  return {
    // MÉTODO 1: alineamiento global con inserciones y eliminaciones.
    sequenceGlobal: compareSequences(
      reference,
      candidate,
      options
    ),

    // MÉTODO 2: comparación por posición relativa.
    sequencePositional: compareByPosition(
      reference,
      candidate
    ),

    // MÉTODO 3: correspondencia experimental por atributos.
    sequenceAttributes: compareByAttributes(
      reference,
      candidate,
      options
    ),

    // ANÁLISIS ESTRUCTURAL INDEPENDIENTE.
    topology: compareTopology(
      referenceCords,
      candidateCords
    ),

    // ANÁLISIS DE DISTRIBUCIÓN DE GRUPOS INDEPENDIENTE.
    groups: compareGroups(
      referenceCords,
      candidateCords,
      options.referenceBlocks ?? []
    ),
  };
}


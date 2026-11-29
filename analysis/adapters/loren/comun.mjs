// Piezas comunes del adaptador: carga del corpus, filtros, puntajes y alineación a grupos del modelo.
// Solo lee nuestra copia de Open Quipu Medium (quipus.sqlite) y el modelo de Huánuco de Loren
// (huanuco_reference.json, que se comprueba contra quipu/huanuco.py al cargar).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { compareQuipus, getMainCords } from "./patternMatcher.js";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
export const RAIZ = path.resolve(AQUI, "../..");
export const DB_POR_DEFECTO =
  "/tmp/claude-0/-home-user-referentes/b5234765-46f2-5943-8594-f66c7a18e998/scratchpad/oq/quipus/medium/quipus.sqlite";
export const DB = process.env.QUIPUS_DB ?? DB_POR_DEFECTO;
export const VERSION = "2026-11-28";

// Nuestros filtros (quipu/load.py): cuerdas de nivel 1 que no son colgantes, y grupo 0.
export const NO_COLGANTE = new Set(["T", "TPA", "M", "K", "PA", "X", "A", "B", "C", "D", "E", "F"]);
export const EXCLUYE_FILTRADO = ["T", "TPA", "M", "K", "PA", "X", "A-F", "okr_level < 0", "grupo 0", "subsidiarias"];
export const EXCLUYE_ORIGINAL = ["subsidiarias (usa todas las cuerdas con |okr_level| = 1 y sin padre, incluidas T, M, K y nivel -1)"];

// Modelo QU1001 según quipu/huanuco.py: (orden, valor, color, grupo del modelo).
const MODELO = [
  [1, 400, "W", 1], [2, 400, "W:KB", 1],
  [3, 150, "KB", 2], [4, 150, "KB", 2], [5, 200, "W", 2], [6, 200, "W", 2],
  [7, 120, "AB", 3], [8, 60, "AB", 3], [9, 120, "AB", 3], [10, 60, "AB", 3], [11, 400, "W", 3], [12, 40, "W", 3],
  [13, 240, "AB", 4], [14, 40, "W", 4], [15, 40, "W", 4], [16, 40, "W", 4], [17, 60, "W", 4],
  [18, 40, "AB", 4], [19, 40, "W", 4], [20, 40, "W", 4], [21, 40, "W", 4],
  [22, 68, "BL", 5], [23, 40, "GG", 5], [24, 40, "GG", 5],
  [25, 500, "W", 6], [26, 500, "W:KB", 7],
];
export const GRUPO_POR_ORDEN = new Map(MODELO.map(([o, , , g]) => [o, g]));
// Bloques de Loren -> grupos del modelo.
export const BLOQUE_A_GRUPO = { E1: 1, E2: 2, E3: 6, L1: 3, L2: 4, L3: 7 };

export function cargarReferencia() {
  const ref = JSON.parse(fs.readFileSync(path.join(AQUI, "huanuco_reference.json"), "utf8"));
  const main = getMainCords(ref.cords);
  if (main.length !== 26) throw new Error(`la referencia tiene ${main.length} colgantes principales, no 26`);
  main.forEach((c, i) => {
    const [o, v, col] = MODELO[i];
    if (Number(c.recorded_order) !== o || Number(c.total_value) !== v || c.color_pattern !== col)
      throw new Error(`la referencia de Loren difiere del modelo en la cuerda ${o}`);
  });
  for (const b of ref.blocks) {
    for (let o = b.start_order; o <= b.end_order; o++)
      if (GRUPO_POR_ORDEN.get(o) !== BLOQUE_A_GRUPO[b.id]) throw new Error(`bloque ${b.id} no coincide con el grupo del orden ${o}`);
  }
  const ordenPorId = new Map(main.map((c) => [c.cord_id, Number(c.recorded_order)]));
  return { cords: ref.cords, main, blocks: ref.blocks, ordenPorId };
}

export function cargarRegistros(db = DB) {
  const con = new DatabaseSync(db, { readOnly: true });
  const quipus = new Map(con.prepare("select quipu_id, okr_ids, provenance, alias from quipu").all().map((q) => [q.quipu_id, q]));
  const filas = con.prepare(
    `select cord_id, quipu_id, record_index, recorded_order, total_value, color_pattern, value_status,
            color_status, okr_level, parent_cord_id, okr_classification, okr_group_id
       from cord where quipu_id <> 'QU1001' order by quipu_id, record_index, cord_id`).all();
  con.close();
  const regs = new Map();
  for (const f of filas) {
    const c = { ...f };
    const key = `${c.quipu_id}#${c.record_index}`;
    if (!regs.has(key)) {
      const q = quipus.get(c.quipu_id);
      const okr = JSON.parse(q?.okr_ids || "[]");
      regs.set(key, {
        key, quipu_id: c.quipu_id, record_index: c.record_index,
        kh: okr[c.record_index - 1] ?? null, procedencia: q?.provenance ?? null, alias: q?.alias ?? null, cords: [],
      });
    }
    regs.get(key).cords.push(c);
  }
  return [...regs.values()].sort((a, b) => a.key.localeCompare(b.key));
}

// Variante "original": la selección de Loren tal cual (getMainCords dentro de compareQuipus).
export function principalesOriginal(cords) {
  return getMainCords(cords);
}

// Variante "filtrado": solo colgantes principales según nuestros filtros.
export function principalesFiltrado(cords) {
  return getMainCords(cords.filter((c) =>
    c.parent_cord_id == null && c.okr_level === 1 &&
    !NO_COLGANTE.has(c.okr_classification ?? "") && c.okr_group_id !== 0));
}

export const VARIANTES = { original: principalesOriginal, filtrado: principalesFiltrado };

function tieneAtributo(c) {
  const col = c.color_status === "complete" && typeof c.color_pattern === "string" && c.color_pattern.trim();
  const val = c.value_status === "available" && c.total_value != null;
  return Boolean(col || val);
}

export function evaluabilidad(main) {
  if (!main.length) return { evaluable: false, motivo: "sin colgantes principales" };
  if (!main.some(tieneAtributo)) return { evaluable: false, motivo: "ninguna cuerda principal con valor o color disponible" };
  return { evaluable: true, motivo: null };
}

// Costo por posición del método posicional: el mismo costo de atributos que usa Loren
// (color distinto = 1, diferencia relativa de valor, promedio sobre lo comparable);
// un hueco o una pareja sin nada comparable cuenta 1.
function costoPosicion(a) {
  if (a.type !== "match") return 1;
  const dims = Number(a.colorComparable) + Number(a.valueComparable);
  if (!dims) return 1;
  return ((a.colorComparable ? (a.colorMatch ? 0 : 1) : 0) + (a.valueComparable ? a.valueDifference : 0)) / dims;
}

export function puntajes(res) {
  const pos = res.sequencePositional.alignment;
  const costoPos = pos.length ? pos.reduce((s, a) => s + costoPosicion(a), 0) / pos.length : 1;
  return {
    global: res.sequenceGlobal.normalizedCost,
    atributos: res.sequenceAttributes.coverage.bilateralCoverage,
    posicional: 1 - costoPos,
  };
}

export const METODOS = {
  global: {
    mayor_es_mejor: false, campo: "sequenceGlobal",
    descripcion: "Loren (Binary Warmis), método 1: alineamiento global Needleman-Wunsch entre los 26 colgantes del modelo y los del registro, hueco 0,65; costo de pareja = promedio de (color distinto = 1) y diferencia relativa de valor |a-b|/max(|a|,|b|,1). Puntaje = normalizedCost (costo total / largo mayor); menor es mejor.",
  },
  atributos: {
    mayor_es_mejor: true, campo: "sequenceAttributes",
    descripcion: "Loren (Binary Warmis), método 3: emparejamiento voraz uno a uno por atributos, sin orden, aceptando parejas con costo <= 0,65. Puntaje = bilateralCoverage = 2 x parejas / (26 + cuerdas del registro); mayor es mejor.",
  },
  posicional: {
    mayor_es_mejor: true, campo: "sequencePositional",
    descripcion: "Loren (Binary Warmis), método 2: comparación posición a posición (i con i). Puntaje propio del adaptador = 1 - costo medio por posición sobre el largo mayor, con el costo de atributos de Loren y costo 1 para huecos y parejas sin nada comparable (la bilateralCoverage de Loren para este método solo depende del largo). Mayor es mejor.",
  },
};

export function mejor(metodo) {
  return METODOS[metodo].mayor_es_mejor ? (a, b) => a >= b : (a, b) => a <= b;
}

export function comparar(ref, main) {
  return compareQuipus(ref.cords, main, { referenceBlocks: ref.blocks });
}

// Cuerdas del registro asignadas a cada grupo del modelo, según las parejas del método.
export function gruposModelo(ref, alignment) {
  const g = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [] };
  const det = { 1: [0, 0], 2: [0, 0], 3: [0, 0], 4: [0, 0], 5: [0, 0], 6: [0, 0], 7: [0, 0] };
  for (const a of alignment) {
    if (a.referenceCordId == null || a.candidateCordId == null) continue;
    if (a.type && a.type !== "match") continue;
    const grupo = GRUPO_POR_ORDEN.get(ref.ordenPorId.get(a.referenceCordId));
    if (!grupo) continue;
    g[grupo].push(a.candidateCordId);
    det[grupo][0]++;
    if (a.colorMatch) det[grupo][1]++;
  }
  const categorias = {};
  for (const k of Object.keys(g)) {
    const n = det[k][0];
    categorias[k] = { coincide: n > 0, detalle: `${n} pareja(s), ${det[k][1]} con el mismo color` };
  }
  return { grupos: g, categorias };
}

// Generador pseudoaleatorio con semilla (mulberry32) y semilla por texto (FNV-1a).
export function rngDe(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function semillaDe(txt) {
  let h = 0x811c9dc5;
  for (let i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
export function barajar(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function bh(ps) {
  const n = ps.length;
  const orden = ps.map((p, i) => i).sort((a, b) => ps[a] - ps[b]);
  const q = new Array(n);
  let prev = 1;
  for (let r = n; r >= 1; r--) {
    const i = orden[r - 1];
    prev = Math.min(prev, (ps[i] * n) / r);
    q[i] = prev;
  }
  return q;
}

export function clave(reg) {
  return reg.kh ?? reg.key;
}

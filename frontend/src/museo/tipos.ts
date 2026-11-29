// Tipos del dominio que comparte la sala: registros del corpus, cuerdas y resultados de la firma.
import type * as THREE from "three";

/** Nudo registrado: [tipo, dirección S|Z, valor por posición, vueltas, posición en cm desde el amarre]. */
export type Nudo = [tipo: string, dir: string, vt: number, vueltas: number, pos: number | null];

export interface Cuerda {
  o: number | null; v: number | null; c: string[]; cp: string | null; g: number; sp: number | null; cl: string | null; s: Cuerda[];
  tw?: "S" | "Z"; kn?: Nudo[]; ln?: number; th?: number; fb?: string; te?: string; at?: string; ap?: number;
}
export interface Categoria {
  grupo_modelo: number; bloque: string; categoria: string; cuerdas: number[]; n: number; n_modelo: number;
  suma: number; suma_modelo: number; proporcion: number; proporcion_modelo: number; color_dominante: string; coincide: boolean;
}
export interface Firma {
  score: number; st: number; pa: number; co: number; lay: string; roles: Record<string, [number, number]>; others: [number, number][];
  est: number; loc: number; p: number | null; q: number | null; cats: Categoria[];
}
export interface Principal { ln?: number; th?: number; fb?: string; tw?: "S" | "Z"; be?: string; te?: string }

interface Base { k: string; kh: string | null; qu: string | null; prov: string | null; mus: string | null; alias: string | null; rank: number | null; st: string | null }
/** Resumen (lista, grafo, sala): sin cuerdas. */
export interface Resumen extends Base { n: number; fb: string | null; color: string | null; m: { score: number; p: number | null; q: number | null } | null; final: string | null; valido: boolean; cords?: undefined }
/** Registro completo, con sus cuerdas. */
export interface Registro extends Base { cords: Cuerda[]; m?: Firma; pc?: Principal; seq?: unknown; n?: undefined; fb?: undefined }
export type Rec = Resumen | Registro;

export interface Candidato { kh: string; ataques_superados: number; ataques_total: number; punto_debil: string; [k: string]: unknown }
export interface Datos {
  colors: Record<string, [number, number, number]>; families: Record<string, string>;
  groups: Record<string, { bloque: string; categoria: string }>; validation: Record<string, unknown>;
  matriz: { candidatos?: Candidato[]; meta?: unknown }; records: Resumen[];
}
export interface Tween { p0: THREE.Vector3; t0: THREE.Vector3; p1: THREE.Vector3; t1: THREE.Vector3; start: number; dur: number; done?: () => void }
export type Vista = "sala" | "quipu" | "cosmos";
export type Calidad = "alto" | "medio" | "bajo";

// ---------------------------------------------------------------- física y geometría
export interface Empuje { o: THREE.Vector3; d: THREE.Vector3; v: THREE.Vector3; r: number; life: number }
/** Una fila de la simulación: los nodos de reposo de una cuerda y a quién está atada. */
export interface Fila { rest: THREE.Vector3[]; len: number; parent: number; parentU: number; top: boolean }
export interface Sim {
  rows: Fila[]; R: number; K: Int32Array; start: Int32Array; n: number;
  rest: Float32Array; pos: Float32Array; prv: Float32Array; seg: Float32Array; stiff: Float32Array; data: Float32Array;
  offset: THREE.Vector3; awake: number; t: number; push: Empuje | null;
}
/** Uniforms de la física que comparten los materiales de un quipu, más su plano de despliegue. */
export interface Rope { uRope: { value: THREE.DataTexture }; uRopeOn: { value: number }; clip: THREE.Plane; sim: Sim | null }
export interface InfoCuerda { idx: number; top: boolean; path: string; sub?: boolean; parent?: number | string }
export type ComoNudos = "registrados" | "desde el valor" | null;
export interface Entrada {
  cord: Cuerda; info: InfoCuerda; curve: THREE.Curve<THREE.Vector3>; len: number; top: THREE.Vector3; end: THREE.Vector3;
  lenKnown: boolean; knots: ComoNudos; row: number; nodes: number;
}
export interface Stats {
  len: number; lenKnown: number; fiber: Record<string, number>; term: Record<string, number>;
  knotsReg: number; knotsVal: number; missing: number; minY: number; maxAbsX: number;
}
export interface Quipu {
  rec: Registro; group: THREE.Group; entries: Entrada[]; pick: THREE.InstancedMesh; xs: number[]; lo: number; hi: number;
  width: number; stats: Stats; defLen: number; rows: Fila[]; box: THREE.Box3; meshes: THREE.Mesh[];
  pcurve: { curve: THREE.CatmullRomCurve3; y: (x: number) => number };
}

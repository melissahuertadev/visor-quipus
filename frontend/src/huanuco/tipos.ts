// Tipos de los datos de Huánuco: referencia, coincidencias por grupo y cuerdas crudas.

/** Cuerda cruda de la edición Medium de Open Quipu (scripts/export_cords.py). */
export interface CuerdaCruda {
  cord_id: string; quipu_id?: string; record_index: number; recorded_order: number | null; total_value: number | null;
  color_pattern: string | null; value_status: string | null; color_status: string | null; okr_level: number | string | null;
  parent_cord_id: string | null; okr_classification: string | null; okr_group_id: number | null; group_spacing_cm: number | null;
  [campo: string]: unknown;
}
export interface Bloque { id: string; name: string; classification: "State" | "Local" | string; start_order: number; end_order: number; expected_total: number; calculated_total: number }
export interface EspaciadoGrupo { model_group: number; first_order: number; last_order: number; group_spacing_cm: number }
/** QU1001 reconstruido con sus bloques estatales y locales (huanuco_reference.json). */
export interface ReferenciaHuanuco {
  reference_id: string; source_quipu_id: string; name: string; museum: string | null; provenance: string | null; description: string;
  cord_count: number; model_group_spacing: EspaciadoGrupo[]; blocks: Bloque[]; service_totals: Record<string, number>; cords: CuerdaCruda[];
}
/** Una ventana probada por la firma (solo en el ejemplo KH0408 de «Cómo funciona»). */
export interface PruebaTramo { inicio: number; fin: number; disposicion: "modelo" | "contigua" | string; intermedios: { inicio: number; fin: number }[]; puntaje: number }
export interface GrupoCoincidencia { grupo_modelo: number; cuerdas: number[]; suma: number; proporcion: number; proporcion_modelo: number; coincide: boolean }
/** Una de las coincidencias altas (analysis/explore/fichas.py → coincidencias.json). */
export interface Coincidencia {
  kh: string; quipu_id: string; provenance: string | null; puntaje: number;
  tramo: { inicio: number; fin: number; evaluados: number; pruebas?: PruebaTramo[] };
  pesos: { estructura: number; patrones: number; color: number };
  aportes: { estructura: number; patrones: number; color: number };
  estructura: Record<"proporcion" | "tamanos" | "cierres" | "exactos", { peso: number; similitud: number }>;
  grupos: GrupoCoincidencia[];
  [campo: string]: unknown;
}

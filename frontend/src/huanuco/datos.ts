// Datos de las páginas de Huánuco: se piden a la API antes de importar sus componentes
// (algunos calculan con las coincidencias al cargarse; ver App.tsx).
import type { Coincidencia, CuerdaCruda, ReferenciaHuanuco } from "./tipos";

export let coincidencias: Coincidencia[] = [];
export let referencia: ReferenciaHuanuco = null as unknown as ReferenciaHuanuco;
let cargando: Promise<void> | null = null;

async function json<T>(u: string): Promise<T> {
  const r = await fetch(u);
  if (!r.ok) throw new Error(`${u}: HTTP ${r.status}`);
  return r.json() as Promise<T>;
}
export function cargarDatosHuanuco(): Promise<void> {
  cargando ||= Promise.all([json<Coincidencia[]>("/api/datos/coincidencias.json"), json<ReferenciaHuanuco>("/api/datos/huanuco_reference.json")])
    .then(([c, r]) => { coincidencias = c; referencia = r; })
    .catch((e) => { cargando = null; throw e; });
  return cargando;
}
/** Cuerdas crudas de un registro (para el comparador cuerda a cuerda). */
export const cuerdasCrudas = (clave: string) => json<{ k: string; kh: string | null; qu: string; record_index: number; cords: CuerdaCruda[] }>(`/api/medium/${encodeURIComponent(clave)}`);

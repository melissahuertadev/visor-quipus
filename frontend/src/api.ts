// Cliente de la API del Buscador de Huánuco (backend FastAPI en /api).
export type Resumen = {
  k: string; kh: string | null; qu: string | null; prov: string | null; mus: string | null; alias: string | null;
  rank: number | null; st: string | null; n: number; fb: string | null; color: string | null;
  m: { score: number; p: number | null; q: number | null } | null; final: string | null; valido: boolean;
};
export type Cuerda = { o: number | null; v: number | null; c: string[]; cp: string | null; g: number; s: Cuerda[]; [k: string]: unknown };
export type Registro = Omit<Resumen, "n" | "fb" | "color" | "final" | "valido"> & { cords: Cuerda[]; m?: Record<string, unknown> | null };
export type Catalogo = { colors: Record<string, [number, number, number]>; families: Record<string, string>; groups: Record<string, { bloque: string; categoria: string }>; validation: Record<string, unknown> };

async function get<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.json() as Promise<T>;
}
export const api = {
  catalogo: () => get<Catalogo>("/api/catalogo"),
  registro: (clave: string) => get<Registro>(`/api/registros/${encodeURIComponent(clave)}`),
  registros: (filtro: "validados" | "evaluados" | "todos" = "todos", q = "") => get<Resumen[]>(`/api/registros?filtro=${filtro}&q=${encodeURIComponent(q)}`),
  sala: () => get<Resumen[]>("/api/sala"),
};

// Utilidades compartidas por los scripts de las páginas de lectura.
export type Fila = Record<string, string>;

/** CSV con comillas (los rankings que publica el análisis) → filas por nombre de columna. */
export function parseCSV(text: string): Fila[] {
  const rows: string[][] = []; let row: string[] = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
      else f += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { row.push(f); f = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(f); f = ""; if (row.length > 1 || row[0] !== "") rows.push(row); row = [];
    } else f += ch;
  }
  if (f !== "" || row.length) { row.push(f); rows.push(row); }
  const head = rows.shift() || [];
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}
export const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c as "&"]!);
/** Elemento del contenido de la página (se asume presente: el fragmento HTML ya está en el DOM). */
export const porId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export async function traer(u: string): Promise<unknown> {
  const r = await fetch(u);
  if (!r.ok) throw new Error(`${u} (${r.status})`);
  return u.endsWith(".csv") ? r.text() : r.json();
}

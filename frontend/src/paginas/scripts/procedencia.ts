// Procedencia: tabla de los quipus que importan (de qué métodos salen, quién los guarda) e instituciones.
import type { Resumen } from "../../api";
import { esc, porId, parseCSV, traer } from "./comun";

type Etiquetas = Record<string, { list: string[]; w: number }>;

const NOTAS: Record<string, string> = {
  KH0494: "Excavado en Incahuasi, «khipu pile» del Sector C; Horizonte Tardío por contexto. Incahuasi es un archivo de almacenes: contexto estatal, pero no una visita de servicios. Su grupo 7 es una sola cuerda. Único de su lote que valida.",
  KH0008: "Curiosidad de color, fuera del top 5 tras la revisión arqueológica: sin procedencia (puede venir del mercado de antigüedades), sus grupos no salen del espaciado registrado y lo distingue de sus mezclas el color, no las sumas.",
  KH0480: "Comparte el número de inventario VA42607 con KH0479, KH0481 y KH0482 (las letras A–D las asignó el registrador): probablemente un mismo objeto o lote, no son evidencias independientes. Procedencia atribuida por el museo.",
  KH0131: "Solo 11 colgantes, con valores de 1 a 6 en la ventana: casi cualquier proporción encaja.",
  KH0408: "Tiene nueve hermanos de Callango; solo él es evaluable. Todas sus cuerdas son del mismo color.",
  KH0321: "Entra al top 5 en lugar de KH0008. No es de Santa (corregido en el loop). 123 de 179 modelos falsos lo igualan.",
  KH0507: "Específico sin color, pero no resiste la corrección por comparaciones múltiples.",
  KH0583: "El registrador anota que los nudos no se leen en decimal: su puntaje no es interpretable.",
  KH0250: "Solo en los dos métodos cuerda a cuerda; no pasa sus mezclas ni los modelos permutados.",
  KH0168: "Del mismo lote que KH0123 y KH0466.",
  KH0550: "Único con p de mezcla ≤ 0,05 y p_esp < 0,05 a la vez, solo en el método posicional (q 0,50)."
  };
const V2 = ["KH0494", "KH0008", "KH0480", "KH0131", "KH0408", "KH0321", "KH0507"];
const CONS = ["KH0250", "KH0480", "KH0168"];


const who = (alias: string | null) => {
  if (!alias) return "";
  const set = new Set(alias.split(";").map((a) => (a.match(/^[A-Z]+/) || [""])[0]));
  return [...set].map((p) => (p === "AS" ? "Ascher" : p === "UR" ? "Harvard (Urton)" : p)).join(" · ");
};

export function iniciar() {
  let vivo = true;
  Promise.all([
    traer("/api/registros?filtro=todos") as Promise<Resumen[]>,
    traer("/api/datos/ranking_v3.csv") as Promise<string>, traer("/api/datos/ranking_v31.csv") as Promise<string>, traer("/api/datos/ranking_loren.csv") as Promise<string>,
  ]).then(([records, t3, t31, tl]) => {
    if (!vivo) return;
    const recs = records.filter((r) => r.kh);
    const byKh: Record<string, Resumen> = Object.fromEntries(recs.map((r) => [r.kh!, r]));
    const v3 = parseCSV(t3), v31 = parseCSV(t31), lo = parseCSV(tl);
    const tags: Etiquetas = {};
    const add = (kh: string, html: string, w: number) => { (tags[kh] = tags[kh] || { list: [], w: 0 }).list.push(html); tags[kh].w += w; };
    V2.forEach(k => add(k, '<span class="src v2">v2</span>', 2));
    v3.filter(r => r.puesto !== "" && +r.puesto <= 10).forEach(r => add(r.kh, `<span class="src">v3 ${r.puesto}.º</span>`, 1));
    v31.filter(r => r.puesto !== "" && +r.puesto <= 10).forEach(r => add(r.kh, `<span class="src">v3.1 ${r.puesto}.º</span>`, 1));
    const metodos: [string, string][] = [["global", "Alineamiento global"], ["atributos", "Por atributos"], ["posicional", "Por posición"]];
    metodos.forEach(([m, name]) => {
      lo.filter(r => r["puesto_" + m + "_filtrado"] !== "" && +r["puesto_" + m + "_filtrado"] <= 3)
        .forEach(r => add(r.kh, `<span class="src">${name} ${r["puesto_" + m + "_filtrado"]}.º</span>`, 1));
    });
    if (!tags.KH0550) add("KH0550", '<span class="src">Por posición 2.º</span>', 1);
    CONS.forEach(k => add(k, '<span class="src cons">2 familias</span>', 2));

    const khs = Object.keys(tags).sort((a, b) => tags[b].w - tags[a].w || a.localeCompare(b));
    porId("prov-body").innerHTML = khs.map(kh => {
      const r: Partial<Resumen> = byKh[kh] || {};
      return `<tr>
        <td class="kh">${esc(kh)}<small>${esc(r.qu || "")}</small></td>
        <td><span class="rec">${esc(r.alias || "—")}</span><span class="who">${esc(who(r.alias ?? null))}</span></td>
        <td>${esc(r.prov || "—")}</td>
        <td class="inst">${esc(r.mus || "—")}</td>
        <td>${tags[kh].list.join("")}</td>
        <td class="nota">${esc(NOTAS[kh] || "")}</td></tr>`;
    }).join("");

    // instituciones
    const inst: Record<string, string[]> = {};
    khs.forEach(kh => { const m = (byKh[kh] || {}).mus || "Sin institución en el corpus"; (inst[m] = inst[m] || []).push(kh); });
    const corpus: Record<string, number> = {};
    recs.forEach(r => { const m = r.mus || "Sin institución en el corpus"; corpus[m] = (corpus[m] || 0) + 1; });
    const rows = Object.entries(inst).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
    porId("inst-body").innerHTML = rows.map(([m, list]) =>
      `<tr><td>${esc(m)}</td><td class="n">${list.length}</td><td class="n">${corpus[m] || 0}</td><td class="mono" style="font-size:12px">${list.map(esc).join(", ")}</td></tr>`).join("");
  }).catch((err: Error) => {
    const msg = '<tr><td colspan="6" class="status">No se pudieron leer los datos (' + esc(err.message) + '). Abre la página desde un servidor, por ejemplo python3 -m http.server.</td></tr>';
    porId("prov-body").innerHTML = msg;
    porId("inst-body").innerHTML = msg;
  });
  return () => { vivo = false; };
}

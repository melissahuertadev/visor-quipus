// Interfaz del explorador: cartela de museo, cajón «Saber más», dock, pistas de uso, leyenda (ⓘ),
// buscador del corpus y visita guiada. Poco texto a la vista; el detalle se abre a pedido.
import * as THREE from "three";
import { S, $, esc, fmt, cm, RM, ROLE_COLORS, FINAL, CURIOSIDAD, FIBER, TERM, BEGIN, LONG, isValid, nameOf, byKey, colorText, cssOf, store, announce, req } from "./estado";
import { sala } from "./sala";
import { grafo } from "./grafo";
import type { Calidad, Cuerda, Entrada, Quipu, Rec, Registro, Vista } from "./tipos";

/** Acciones del motor que la interfaz puede pedir (las implementa main.ts). */
export interface ApiSala {
  openRecord(r: Rec, o?: { keepFocus?: boolean; direct?: boolean; fast?: boolean }): void;
  toSala(i?: number): void; toCosmos(o?: { pos?: THREE.Vector3; target?: THREE.Vector3 }): void; back(): void; rerender(): void;
  selectCord(Q: Quipu, e: Entrada, fly: boolean): void; clearCord(): void; salaGo(i: number, instant?: boolean): void; getQuipu(): unknown;
}
let API: ApiSala, roomTimer: ReturnType<typeof setTimeout> | undefined;
const pressed = (id: string) => $(id).getAttribute("aria-pressed") === "true";
const setPressed = (id: string, v: boolean) => $(id).setAttribute("aria-pressed", String(!!v));

// ---------------------------------------------------------------- calidad (C6)
export function initialQuality(): Calidad {
  const saved = store("q:calidad");
  if (saved && ["alto", "medio", "bajo"].includes(saved)) return saved as Calidad;
  const coarse = matchMedia("(pointer: coarse)").matches, small = Math.min(innerWidth, innerHeight) < 700;
  if (coarse && small) return "bajo";
  return (navigator.hardwareConcurrency || 4) >= 8 ? "alto" : "medio";
}
export function checkQuality(dts: number[]) {
  if (store("q:calidad")) return;
  const fps = dts.length / dts.reduce((a, b) => a + b, 0);
  const down = ({ alto: "medio", medio: "bajo" } as Record<string, Calidad>)[S.quality];
  if (fps < 32 && down) { S.quality = down; renderQualityPicker(); API.rerender(); }
}
function renderQualityPicker() {
  document.querySelectorAll<HTMLElement>("#calidad button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.q === S.quality)));
}

// ---------------------------------------------------------------- pistas de uso (se muestran una vez)
const HINTS: Record<string, string> = {
  sala: "Arrastra o usa ← → para recorrer la sala. Toca una pieza para acercarte.",
  quipu: matchMedia("(pointer: coarse)").matches ? "Arrastra para girar la pieza. Toca una cuerda para leerla." : "Arrastra para girar la pieza: las cuerdas la siguen. Toca una para leerla.",
  corpus: "Cada punto es un quipu. Pasa el cursor para ver sus vínculos; acércate con la rueda.",
};
let hintTimer: ReturnType<typeof setTimeout> | undefined;
export function hint(name: string) {
  if (name === "cuerdas") { if ($("#hint").dataset.k === "quipu") hideHint(); return; }
  if (store("q:hint:" + name)) return;
  const h = $("#hint");
  h.textContent = HINTS[name]; h.dataset.k = name; h.hidden = false;
  store("q:hint:" + name, "1");
  clearTimeout(hintTimer); hintTimer = setTimeout(hideHint, 7000);
}
function hideHint() { const h = $("#hint"); if (h) h.hidden = true; }

// ---------------------------------------------------------------- cartela
function verdict(rec: Rec) {
  if (rec.k === "QU1001") return "La firma que buscamos. Reconstrucción moderna del quipu leído en la visita de 1549.";
  if (FINAL[rec.kh || ""]) return "Candidato condicional: resiste la mayoría de las pruebas, no todas.";
  if (CURIOSIDAD[rec.kh || ""]) return "Curiosidad de color: se parece por el color de sus grupos, no por sus sumas. Salió del top 5: sus grupos no vienen del espaciado y no tiene procedencia.";
  if (!rec.m) return "Sin evaluar: le faltan grupos o valores para comparar.";
  return isValid(rec) ? "Supera a sus propias mezclas al azar." : "El parecido puede ser casualidad.";
}
function eyebrow(rec: Rec) {
  if (rec.k === "QU1001") return "Pieza de referencia";
  if (FINAL[rec.kh || ""]) return "Candidato condicional";
  if (CURIOSIDAD[rec.kh || ""]) return "Curiosidad de color";
  return isValid(rec) ? "Supera sus mezclas" : rec.m ? "Evaluado" : "Sin evaluar";
}
function topFiber(rec: Rec) {
  if (rec.fb !== undefined) return rec.fb ? FIBER[rec.fb] || rec.fb : null;
  const n: Record<string, number> = {}; rec.cords.forEach((c) => { if (c.fb) n[c.fb] = (n[c.fb] || 0) + 1; });
  const t = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
  return t ? FIBER[t[0]] || t[0] : null;
}
function cartela(rec: Rec, inSala: boolean) {
  const fb = topFiber(rec);
  const sub = rec.k === "QU1001" ? "Huánuco, 1549 — visita a los chupaychu" : [rec.prov || "Procedencia sin dato", rec.mus].filter(Boolean).join(" — ");
  return `<p class="c-eye">${esc(eyebrow(rec))}</p>
    <h2 class="c-name">${esc(rec.k === "QU1001" ? "Huánuco 1549" : nameOf(rec))}</h2>
    <p class="c-sub">${esc(sub)}</p>
    <p class="c-meta">${rec.n ?? rec.cords.length} cuerdas${fb ? " · " + esc(fb) : ""}${rec.m ? " · puntaje " + fmt(rec.m.score, 2) : ""}</p>
    <p class="c-verdict">${esc(verdict(rec))}</p>
    <div class="c-acts">${inSala ? `<button type="button" class="pill solid" data-act="abrir">Acercarse <span aria-hidden="true">↗</span></button>`
      : `<button type="button" class="pill" data-act="mas" aria-expanded="false" aria-controls="cajon">Saber más <span aria-hidden="true">↗</span></button>`}</div>`;
}
function showSalaCartela(i: number) {
  const c = $("#cartela");
  if (i >= sala.pieces.length) {
    c.innerHTML = `<p class="c-eye">Todo el corpus</p><h2 class="c-name">${S.DATA.records.length - 1} registros</h2>
      <p class="c-sub">Open Quipu — edición Large</p><p class="c-verdict">Cada quipu del corpus como una luz alrededor de Huánuco.</p>
      <div class="c-acts"><button type="button" class="pill solid" data-act="corpus">Entrar <span aria-hidden="true">↗</span></button></div>`;
  } else c.innerHTML = cartela(sala.pieces[i].rec, true);
  c.hidden = false;
  document.querySelectorAll("#dots button").forEach((b, j) => b.setAttribute("aria-current", String(j === i)));
}
export function showRecord(rec: Registro, A: Quipu, keep?: boolean) {
  $("#cartela").innerHTML = cartela(rec, false);
  $("#cartela").hidden = false;
  renderDrawer(rec, A);
  if (!keep) closeDrawer();
}

// ---------------------------------------------------------------- cajón «Saber más»
function matrixFor(rec: Rec) { const c = S.DATA.matriz && S.DATA.matriz.candidatos; return c ? c.find((x) => x.kh === rec.kh) : null; }
function propChart(rec: Registro) {
  const cats = rec.m!.cats, W = 340, H = 130, pad = 26, bw = (W - pad - 8) / cats.length;
  const max = Math.max(...cats.map((c) => Math.max(c.proporcion, c.proporcion_modelo)), 0.25);
  const y = (v: number) => H - 20 - (v / max) * (H - 34);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Proporción de cada grupo: registro frente al modelo">`;
  [0, 0.1, 0.2, 0.3].filter((t) => t <= max).forEach((t) => { s += `<line x1="${pad}" x2="${W - 4}" y1="${y(t)}" y2="${y(t)}" stroke="#262320"/><text x="0" y="${y(t) + 3}" fill="#7d766d" font-size="10" font-family="IBM Plex Mono">${Math.round(t * 100)}%</text>`; });
  cats.forEach((c, i) => {
    const x = pad + i * bw + 4;
    s += `<rect x="${x}" y="${y(c.proporcion_modelo)}" width="${bw / 2 - 4}" height="${H - 20 - y(c.proporcion_modelo)}" fill="#3a3530" rx="2"/>`;
    s += `<rect x="${x + bw / 2 - 3}" y="${y(c.proporcion)}" width="${bw / 2 - 4}" height="${H - 20 - y(c.proporcion)}" fill="${ROLE_COLORS[c.grupo_modelo]}" rx="2"/>`;
    s += `<text x="${x + bw / 2 - 8}" y="${H - 5}" fill="#9a9288" font-size="10" font-family="IBM Plex Mono">G${c.grupo_modelo}</text>`;
  });
  return s + `</svg><p class="note">Gris: Huánuco (800 : 700 : 800 : 580 : 500 : 500). Color: este registro.</p>`;
}
function physical(rec: Registro, A: Quipu) {
  const st = A.stats, n = A.entries.length, pc = rec.pc || {};
  const list = (o: Record<string, number>, dict: Record<string, string>) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${esc(dict[k] || k)} (${v})`).join(", ");
  return `<dl class="facts">
    <dt>Cuerdas</dt><dd>${n} (con subsidiarias)</dd>
    <dt>Largo</dt><dd>${st.lenKnown} de ${n} con largo registrado${st.lenKnown < n ? ` · las demás se dibujan de ${cm(Math.round(A.defLen))}` : ""}</dd>
    <dt>Nudos</dt><dd>${st.knotsReg} cuerdas con nudos registrados${st.knotsVal ? ` · ${st.knotsVal} dibujadas desde el valor` : ""}</dd>
    <dt>Fibra</dt><dd>${list(st.fiber, FIBER) || "sin registro"}</dd>
    <dt>Puntas</dt><dd>${list(st.term, TERM) || "sin registro"}</dd>
    <dt>Vacíos</dt><dd>${st.missing} cuerdas sin valor (translúcidas, con «?»)</dd>
    <dt>Principal</dt><dd>${pc.ln ? cm(pc.ln) : "largo sin registro"}${pc.fb ? " · " + esc(FIBER[pc.fb] || pc.fb) : ""}${pc.tw ? " · torsión " + pc.tw : ""}${pc.be ? " · comienzo " + esc(BEGIN[pc.be] || pc.be) : ""}${pc.te ? " · final " + esc(TERM[pc.te] || pc.te) : ""}</dd>
  </dl>
  <p class="note">Datos de Open Quipu (edición Large, OKR 2.1.0, MIT): largo, posición y tipo de cada nudo, torsión, fibra, punta, amarre y color Ascher. Convenciones del visor: grosor, la curva de la cuerda principal, el abanico, el movimiento, la pelusa y la luz.</p>`;
}
/** Lo que la página monta dentro del cajón con React (el comparador cuerda a cuerda; ver Sala.tsx). Devuelve cómo desmontarlo. */
export const extras: { comparador: ((el: HTMLElement, rec: Registro) => () => void) | null } = { comparador: null };
let desmontarExtras: (() => void) | null = null;

interface Auditoria {
  perfil?: { totalCords: number; mainCords: number; maxDepth: number; cyclesDetected: number; missingValues: number; availableValues: number };
  atributos?: { colorsAvailable: number; colorsMissing: number; valuesAvailable: number; valuesMissing: number; invalidValues: number; valueStatus: Record<string, number> };
  jerarquia?: { roots: number; duplicateIds: number; missingParents: number; cycles: number; unreachable: number };
}
const ESTADO_VALOR: Record<string, string> = { available: "con valor", no_knots: "sin nudos", omitted_knots: "nudos omitidos", invalid_contribution: "aporte inválido" };
function auditoriaHtml(a: Auditoria) {
  const p = a.perfil, t = a.atributos, j = a.jerarquia;
  const fallas = j ? j.duplicateIds + j.missingParents + j.cycles + j.unreachable : 0;
  return `<dl class="facts">
    ${p ? `<dt>Cuerdas</dt><dd>${p.totalCords} en total · ${p.mainCords} colgantes de la principal · profundidad ${p.maxDepth}</dd>` : ""}
    ${t ? `<dt>Color</dt><dd>${t.colorsAvailable} con color · ${t.colorsMissing} sin dato</dd>
    <dt>Valor</dt><dd>${Object.entries(t.valueStatus).map(([k, n]) => `${n} ${esc(ESTADO_VALOR[k] || k)}`).join(" · ")}</dd>` : ""}
    ${j ? `<dt>Jerarquía</dt><dd>${fallas === 0 ? "Sin problemas: todas las cuerdas cuelgan de una madre registrada." : `${j.missingParents} sin madre · ${j.duplicateIds} IDs repetidos · ${j.cycles} ciclos · ${j.unreachable} inalcanzables`}</dd>` : ""}
  </dl><p class="note">Auditoría del corpus Medium. Las cuerdas «sin nudos» no tienen valor que sumar; no son un error de transcripción.</p>`;
}
async function cargarAuditoria(el: HTMLElement, rec: Registro) {
  el.innerHTML = `<p class="note">Cargando…</p>`;
  try {
    const r = await fetch(`/api/auditoria/${encodeURIComponent(rec.k)}`);
    el.innerHTML = r.ok ? auditoriaHtml(await r.json() as Auditoria) : `<p class="note">Este registro no tiene auditoría (${r.status}).</p>`;
  } catch {
    el.innerHTML = `<p class="note">No se pudo cargar la auditoría.</p>`;
  }
}

function renderDrawer(rec: Registro, A: Quipu) {
  desmontarExtras?.(); desmontarExtras = null;
  const pre = (rec.alias || "").match(/^[A-Z]+/);
  const who = pre ? ({ AS: "Marcia y Robert Ascher", UR: "Gary Urton y base de Harvard" }[pre[0]] || pre[0]) : "sin dato";
  let h = `<header class="d-head"><p class="c-eye">${esc(eyebrow(rec))}</p><h2>${esc(rec.k === "QU1001" ? "Huánuco 1549" : nameOf(rec))}</h2>
    <button type="button" class="round" id="cajon-x" aria-label="Cerrar">✕</button></header><div class="cordcard" id="cordcard" hidden></div>`;
  if (rec.m) {
    const m = rec.m;
    h += `<div class="kv"><div><small>Puntaje</small><b>${fmt(m.score)}</b><div class="bar"><i style="width:${m.score * 100}%"></i></div></div>
      <div title="Parte de las mezclas al azar de sus propias cuerdas que igualan o superan su puntaje: menor que 0,05 = lo supera."><small>p contra mezcla</small><b>${m.p == null ? "—" : fmt(m.p)}</b><small>${rec.k === "QU1001" ? "modelo" : m.p == null ? "sin prueba" : m.p < 0.05 ? "supera" : "lo alcanzan"}</small></div>
      <div title="Suma del bloque estatal / suma del bloque local en su mejor ventana, frente a 2.000 / 1.880 en Huánuco."><small>Bloques estatal/local</small><b>${m.est}/${m.loc}</b><small>Huánuco 2.000/1.880</small></div></div>
      <p class="note">p contra mezcla: parte de las mezclas al azar de sus propias cuerdas que lo igualan; bloques: sumas estatal y local frente a 2.000 y 1.880.</p>`;
    const mx = matrixFor(rec);
    if (mx) h += `<p class="attk">Ataques superados: <b>${mx.ataques_superados} de ${mx.ataques_total}</b> (pruebas de robustez de la matriz). Punto débil: ${esc(mx.punto_debil)}. <a href="/validacion#matriz">Ver la matriz ↗</a></p>`;
    const ok = m.cats.filter((c) => c.coincide).length;
    h += `<details class="vit" open><summary>Grupos cercanos: ${ok} de 6</summary><table class="cats">` + m.cats.map((c) => `<tr>
      <td class="mk ${c.coincide ? "y" : "n"}">${c.coincide ? "✔" : "✘"}<span class="sr">${c.coincide ? "coincide" : "no coincide"}</span></td>
      <td><span class="sw" style="background:${ROLE_COLORS[c.grupo_modelo]}"></span>G${c.grupo_modelo} · ${esc(c.categoria.split(" (")[0])}<br><i>${esc(c.bloque)} · color ${esc(c.color_dominante)}</i></td>
      <td class="n">${c.suma}<br><i>${fmt(c.proporcion * 100, 1)} % · mod. ${fmt(c.proporcion_modelo * 100, 1)} %</i></td></tr>`).join("") +
      `</table><p class="note">Un grupo es cercano si su proporción queda a 5 puntos porcentuales o menos de la del grupo del modelo.</p></details>`;
    h += `<details class="vit"><summary>Proporciones</summary>${propChart(rec)}</details>`;
  } else if (rec.st) h += `<p class="c-verdict">${esc(verdict(rec))}</p>`;
  h += `<details class="vit"><summary>Cuerpo físico</summary>${physical(rec, A)}</details>`;
  if (rec.k !== "QU1001") h += `<details class="vit"><summary>Procedencia</summary><dl class="facts">
    <dt>Lugar</dt><dd>${esc(rec.prov || "sin dato en el corpus")}</dd><dt>Custodia</dt><dd>${esc(rec.mus || "sin dato")}</dd>
    <dt>Registro</dt><dd>${esc(rec.qu)}${rec.alias ? " · " + esc(rec.alias) : ""} · ${esc(who)}</dd>
    <dt>Comunidad</dt><dd>Sin dato. Las etiquetas de Local Contexts las asigna la comunidad; este espacio queda reservado.</dd></dl></details>`;
  if (rec.k !== "QU1001") {
    h += `<details class="vit" id="d-auditoria"><summary>Calidad del registro</summary><div></div></details>`;
    if (extras.comparador) h += `<details class="vit" id="d-comparador"><summary>Comparar con Huánuco · cuerda a cuerda</summary><div></div></details>`;
  }
  h += `<p class="note"><a href="/validacion">¿Puede ser casualidad? ↗</a> · <a href="/clasico#${esc(nameOf(rec))}">Vista clásica ↗</a></p>`;
  $("#cajon").innerHTML = h;
  $("#cajon-x").onclick = closeDrawer;
  // Se cargan al abrirlas: la auditoría pide una fila a la API; el comparador baja las cuerdas crudas.
  const aud = document.getElementById("d-auditoria") as HTMLDetailsElement | null;
  aud?.addEventListener("toggle", () => { if (aud.open && !aud.dataset.ok) { aud.dataset.ok = "1"; cargarAuditoria(aud.lastElementChild as HTMLElement, rec); } });
  const cmp = document.getElementById("d-comparador") as HTMLDetailsElement | null;
  cmp?.addEventListener("toggle", () => {
    if (cmp.open && !cmp.dataset.ok && extras.comparador) { cmp.dataset.ok = "1"; desmontarExtras = extras.comparador(cmp.lastElementChild as HTMLElement, rec); }
  });
}
export function openDrawer() { $("#cajon").hidden = false; document.body.classList.add("cajon-on"); const b = $("#cartela [data-act=mas]"); b && b.setAttribute("aria-expanded", "true"); }
export function closeDrawer() { $("#cajon").hidden = true; document.body.classList.remove("cajon-on"); const b = $("#cartela [data-act=mas]"); b && b.setAttribute("aria-expanded", "false"); }

// ---------------------------------------------------------------- cuerdas
function cordWhere(e: Entrada) { return e.info.sub ? `Subsidiaria de la cuerda ${esc(e.info.parent)}` : `${e.info.top ? "Cuerda superior" : "Cuerda"} ${esc(e.cord.o ?? e.info.idx + 1)}`; }
function knotList(c: Cuerda) {
  const groups: { lab: string; p: number | null; d: string; n: number }[] = [];
  (c.kn || []).forEach(([t, d, vt, n, p]) => {
    const lab = LONG.includes(t) ? `L${n || vt || ""}` : t === "E" || t === "EE" ? "E" : "S";
    const last = groups[groups.length - 1];
    if (last && last.lab === lab && last.p === p && last.d === d) last.n++; else groups.push({ lab, p, d, n: 1 });
  });
  return groups.map((g) => `<span>${g.n > 1 ? g.n + "×" : ""}${g.lab}${g.d && g.d !== "U" ? " " + g.d : ""}${g.p != null ? " · " + cm(g.p) : ""}</span>`).join("");
}
export function cordTip(_Q: Quipu, e: Entrada) {
  const c = e.cord;
  return `${(c.c || []).slice(0, 3).map((k) => `<span class="sw" style="background:${cssOf(k)}"></span>`).join("")}<b>${c.v == null ? "vacío" : c.v}</b><i>${esc(cordWhere(e))}${c.ln ? " · " + cm(c.ln) : ""}</i>`;
}
export function showCord(Q: Quipu, e: Entrada) {
  const c = e.cord, box = $("#cordcard");
  if (!box) return;
  box.hidden = false;
  box.innerHTML = `<header><b>${cordWhere(e)}</b><button class="round sm" type="button" aria-label="Cerrar cuerda" id="cord-x">✕</button></header>
    <dl class="facts">
      <dt>Valor</dt><dd>${c.v == null ? "vacío (no es cero)" : c.v}</dd>
      <dt>Color</dt><dd>${(c.c || []).map((k) => `<span class="sw" style="background:${cssOf(k)}"></span>`).join("")}${esc(colorText(c))}</dd>
      <dt>Largo</dt><dd>${c.ln ? cm(c.ln) : "sin registro · se dibuja de " + cm(Math.round(e.len))}</dd>
      <dt>Torsión</dt><dd>${c.tw || "sin registro"}</dd>
      <dt>Fibra</dt><dd>${esc((c.fb && FIBER[c.fb]) || c.fb || "sin registro")}</dd>
      <dt>Punta</dt><dd>${esc((c.te && TERM[c.te]) || c.te || "sin registro")}</dd>
      ${c.at ? `<dt>Amarre</dt><dd>${c.at === "V" ? "verso (por detrás)" : c.at === "R" ? "recto (por delante)" : esc(c.at)}</dd>` : ""}
      ${(c.s || []).length ? `<dt>Subsidiarias</dt><dd>${c.s.length}</dd>` : ""}
    </dl>
    ${e.knots === "registrados" ? `<p class="note">Nudos registrados (tipo, dirección y posición desde el amarre):</p><div class="knots">${knotList(c)}</div>`
      : e.knots ? `<p class="note">Sin nudos registrados: se dibujan desde el valor.</p>` : ""}
    <button type="button" class="pill" id="cord-zoom">Acercar a la cuerda <span aria-hidden="true">↗</span></button>`;
  $("#cord-x").onclick = () => { box.hidden = true; API.clearCord(); };
  $("#cord-zoom").onclick = () => API.selectCord(Q, e, true);
  openDrawer();
  $("#cajon").scrollTop = 0;
  announce(`${cordWhere(e)}: valor ${c.v == null ? "vacío" : c.v}, color ${colorText(c)}${c.ln ? ", " + c.ln + " centímetros" : ""}.`);
}

// ---------------------------------------------------------------- buscador del corpus
function renderList() {
  const q = $<HTMLInputElement>("#q").value.trim().toLowerCase(), f = grafo.filter;
  grafo.query = q; grafo.dirty = true;
  const items = S.DATA.records.filter((r) => {
    if (r.k !== "QU1001") { if (f === "validados" && !isValid(r)) return false; if (f === "evaluados" && !r.m) return false; }
    return !q || [r.k, r.kh, r.qu, r.prov, r.alias].some((v) => v && String(v).toLowerCase().includes(q));
  });
  $("#records").innerHTML = items.slice(0, 200).map((r) => `<li><button type="button" data-k="${esc(r.k)}">
      <span class="nm">${esc(r.k === "QU1001" ? "Huánuco 1549" : nameOf(r))}</span><span class="sc">${r.m ? fmt(r.m.score, 2) : ""}</span>
      <i>${FINAL[r.kh || ""] ? "candidato condicional · " : CURIOSIDAD[r.kh || ""] ? "curiosidad de color · " : ""}${esc(r.prov || (r.k === "QU1001" ? "pieza de referencia" : "sin procedencia"))}</i></button></li>`).join("")
    + (items.length > 200 ? `<li class="empty">${items.length - 200} más: escribe para buscar.</li>` : "") + (!items.length ? `<li class="empty">Sin resultados.</li>` : "");
}

// ---------------------------------------------------------------- visita guiada
const TOUR: { v: Vista; i?: number; k?: string; compare?: boolean; t: string; p: string; link?: [string, string] }[] = [
  { v: "sala", i: 0, t: "La pieza de referencia", p: "El quipu de Huánuco, leído en 1549 y reconstruido hoy. Buscamos su firma en todo el corpus." },
  { v: "sala", i: 1, t: "KH0494 · Incahuasi", p: "El candidato más firme: supera 2.000 mezclas al azar y se parece más a Huánuco que a sus variantes." },
  { v: "quipu", k: "KH0494", t: "Cada cuerda, como fue registrada", p: "Largo, nudos y torsión salen de los datos. Arrastra para girarlo: las cuerdas siguen el giro. Toca una para leerla." },
  { v: "quipu", k: "KH0480", compare: true, t: "Con Huánuco debajo", p: "KH0480, de Pachacamac, resiste la mezcla de grupos enteros; comparte el número de inventario VA42607 con otras tres fichas: no son evidencias independientes." },
  { v: "cosmos", t: "Todo el corpus", p: "Cada punto es un quipu, unido a su procedencia; los enlaces rojos llegan a Huánuco, más cortos cuanto más se parece. El patrón aparece en muchos." },
  { v: "cosmos", t: "Lo que no afirmamos", p: "Ninguno resiste todas las pruebas. Parecido no es traducción.", link: ["/validacion", "Ver las pruebas"] },
];
function showTour(i: number) {
  const box = $("#tour");
  if (i < 0 || i >= TOUR.length) { box.hidden = true; return; }
  const st = TOUR[i];
  if (st.v === "sala") { if (S.view !== "sala") API.toSala(st.i); else API.salaGo(st.i ?? 0); }
  else if (st.v === "quipu") { setPressed("#tg-compare", !!st.compare); S.busy = false; const r = byKey(st.k || ""); r && API.openRecord(r, { keepFocus: true, direct: S.view === "quipu" }); }
  else if (S.view !== "cosmos") API.toCosmos();
  box.innerHTML = `<div class="prog"><i style="width:${((i + 1) / TOUR.length) * 100}%"></i></div><h2 id="tour-h">${esc(st.t)}</h2><p>${esc(st.p)}${st.link ? ` <a href="${st.link[0]}">${esc(st.link[1])} ↗</a>` : ""}</p>
    <div class="row"><span class="n">${i + 1} / ${TOUR.length}</span>
    <button type="button" class="pill" id="tour-prev" ${i === 0 ? "disabled" : ""}>Anterior</button>
    <button type="button" class="pill solid" id="tour-next">${i === TOUR.length - 1 ? "Terminar" : "Siguiente"}</button>
    <button type="button" class="round sm" id="tour-x" aria-label="Cerrar la visita">✕</button></div>`;
  box.hidden = false;
  $("#tour-prev").onclick = () => showTour(i - 1);
  $("#tour-next").onclick = () => showTour(i + 1);
  $("#tour-x").onclick = () => { showTour(-1); $("#tour-btn").focus(); };
  $("#tour-next").focus({ preventScroll: true });
}

// ---------------------------------------------------------------- leyenda (ⓘ)
function legendHtml() {
  if (S.view === "cosmos") return `<p><i class="dot" style="background:#e0577a"></i>Huánuco 1549</p><p><i class="dot" style="background:#d9b36c"></i>Candidato condicional</p><p><i class="dot" style="background:#d8d3cb"></i>Supera sus mezclas</p><p><i class="dot" style="background:#7d7870"></i>Evaluado · <i class="dot" style="background:#4a4641"></i>Sin evaluar</p><p><i class="dot" style="border:1px solid #8f8a83"></i>Procedencia</p><p class="note">Enlaces rojos: a Huánuco, más cortos cuanto más se parece. Rueda para acercar, arrastra para mover; toca un nodo para abrirlo.</p>`;
  if (S.view === "quipu") return `<p><b>?</b> Cuerda sin valor (no es cero)</p><p><i class="dot" style="background:#e9e2d3"></i>Algodón · <i class="dot" style="background:#7a5a3c"></i>Camélido</p>
    <p class="note">Largo, nudos, torsión, fibra y puntas son datos; el abanico, la curva y el movimiento son convenciones.</p>`;
  return `<p class="note">Las piezas de esta sala son la de referencia, los cinco candidatos condicionales, una curiosidad de color (KH0008) y los demás registros que superan a sus mezclas.</p>`;
}

// ---------------------------------------------------------------- vistas
export function onView(v: Vista) {
  const names: Record<Vista, [string, string]> = { sala: ["Sala de quipus", "Buscador de Huánuco"], quipu: ["", ""], cosmos: ["Todo el corpus", `${S.DATA.records.length - 1} registros`] };
  $("#room").hidden = v === "quipu";
  $("#room").classList.remove("out"); clearTimeout(roomTimer); roomTimer = setTimeout(() => { const r = $("#room"); r && r.classList.add("out"); }, 4500);
  if (v !== "quipu") { $("#room-t").textContent = names[v][0]; $("#room-s").textContent = names[v][1]; }
  $("#back").hidden = v === "sala";
  $("#back").lastChild!.textContent = v === "cosmos" ? " Sala" : S.from === "cosmos" ? " Corpus" : " Sala";
  $("#finder").hidden = v !== "cosmos";
  $("#dots").hidden = v !== "sala";
  if (v !== "quipu") closeDrawer();
  if (v === "sala") showSalaCartela(Math.round(sala.target));
  else if (v === "cosmos") $("#cartela").hidden = true;
  $("#info-pop").hidden = true;
  hint(v === "cosmos" ? "corpus" : v);
}
export function closeTop() {
  if (!$("#info-pop").hidden) { $("#info-pop").hidden = true; return true; }
  if (!$("#tour").hidden) { showTour(-1); return true; }
  if (!$("#cajon").hidden) { closeDrawer(); return true; }
  return false;
}

export function init(api: ApiSala) {
  API = api;
  // puntos de la sala
  $("#dots").innerHTML = sala.pieces.map((p) => `<button type="button" aria-label="${esc(p.rec.k === "QU1001" ? "Huánuco 1549" : nameOf(p.rec))}" class="${p.kind}"></button>`).join("") + `<button type="button" aria-label="Todo el corpus" class="door"></button>`;
  $("#dots").addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>("button"); if (b) api.salaGo([...$("#dots").children].indexOf(b)); });
  document.addEventListener("sala:pieza", (e) => { if (S.view === "sala") showSalaCartela((e as CustomEvent<number>).detail); }, { signal: S.ctrl.signal });
  $("#cartela").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-act]"); if (!b) return;
    if (b.dataset.act === "abrir") api.openRecord(sala.pieces[Math.round(sala.target)].rec);
    else if (b.dataset.act === "corpus") api.toCosmos();
    else if (b.dataset.act === "mas") ($("#cajon").hidden ? openDrawer() : closeDrawer());
  });
  $("#back").addEventListener("click", () => (S.view === "cosmos" ? api.toSala() : api.back()));
  // dock
  const toggle = (id: string, fn: () => void) => $(id).addEventListener("click", () => { setPressed(id, !pressed(id)); fn(); });
  toggle("#tg-compare", api.rerender);
  toggle("#tg-groups", api.rerender);
  toggle("#tg-motion", () => req());
  $("#tg-corpus").addEventListener("click", () => (S.view === "cosmos" ? api.toSala() : api.toCosmos()));
  $("#tour-btn").addEventListener("click", () => showTour(0));
  $("#info").addEventListener("click", () => {
    const p = $("#info-pop"); p.hidden = !p.hidden;
    if (!p.hidden) { $("#info-legend").innerHTML = legendHtml(); renderQualityPicker(); }
    $("#info").setAttribute("aria-expanded", String(!p.hidden));
  });
  $("#calidad").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("button[data-q]"); if (!b) return;
    S.quality = b.dataset.q as Calidad; store("q:calidad", S.quality); renderQualityPicker(); api.rerender();
  });
  // buscador del corpus
  renderList();
  $("#q").addEventListener("input", renderList);
  document.querySelectorAll("#finder .chips .pill").forEach((b) => b.addEventListener("click", () => {
    grafo.filter = (b as HTMLElement).dataset.f || "validados"; grafo.dirty = true;
    document.querySelectorAll("#finder .chips .pill").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    renderList();
  }));
  $("#records").addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>("button[data-k]"); if (!b) return; const r = S.DATA.records.find((x) => x.k === b.dataset.k); r && api.openRecord(r); });
  if (RM.matches) setPressed("#tg-motion", false);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && document.activeElement !== S.renderer.domElement && closeTop()) e.preventDefault(); }, { signal: S.ctrl.signal });
}

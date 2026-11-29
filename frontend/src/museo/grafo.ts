// «Todo el corpus» como grafo, al modo de la vista de grafo de Obsidian: nodos pequeños, enlaces finos,
// acomodo por fuerzas que se asienta solo, vecinos iluminados al pasar el cursor y nombres que aparecen al acercarse.
// Nodos: cada registro (tamaño ∝ √cuerdas) y cada procedencia (anillo hueco, como una etiqueta).
// Enlaces: registro → su procedencia; registro evaluado → Huánuco, con largo ∝ 1 − puntaje (más cerca, más parecido).
import { S, $, esc, fmt, FINAL, isValid, nameOf, RM } from "./estado";
import type { Rec, Resumen } from "./tipos";

type Clase = "ref" | "fin" | "val" | "ev" | "no" | "tag";
interface Nodo { id: string; kind: Clase; x: number; y: number; vx: number; vy: number; r: number; label: string; nb: Nodo[]; rec?: Resumen; count?: number; fixed?: boolean }
interface Enlace { s: Nodo; t: Nodo; d: number; k: number; ref?: boolean }

export const grafo = { nodes: [] as Nodo[], links: [] as Enlace[], view: { x: 0, y: 0, k: 1 }, hover: null as Nodo | null, drag: null as Nodo | null, alpha: 0, filter: "validados", query: "", on: false, dirty: true, started: false };
let cv: HTMLCanvasElement, ctx: CanvasRenderingContext2D, dpr = 1, onOpen: (r: Resumen) => void = () => {};

const COL: Record<Clase, string> = { ref: "#e0577a", fin: "#d9b36c", val: "#d8d3cb", ev: "#7d7870", no: "#4a4641", tag: "#5f5a54" };

export function buildGrafo(open: (r: Resumen) => void) {
  onOpen = open;
  cv = $<HTMLCanvasElement>("#grafo"); ctx = cv.getContext("2d")!;
  const recs = S.DATA.records;
  const ev = recs.filter((r) => r.m && r.k !== "QU1001");
  const smin = Math.min(...ev.map((r) => r.m!.score)), smax = Math.max(...ev.map((r) => r.m!.score));
  const nodes: Nodo[] = [], links: Enlace[] = [], byProv: Record<string, Nodo> = {};
  const rnd = (i: number) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
  recs.forEach((r, i) => {
    const kind: Clase = r.k === "QU1001" ? "ref" : FINAL[r.kh || ""] ? "fin" : isValid(r) ? "val" : r.m ? "ev" : "no";
    const a = rnd(i) * Math.PI * 2, d = 80 + rnd(i + 999) * 420;
    nodes.push({ id: r.k, rec: r, kind, x: kind === "ref" ? 0 : Math.cos(a) * d, y: kind === "ref" ? 0 : Math.sin(a) * d, vx: 0, vy: 0,
      r: kind === "ref" ? 9 : 2.2 + Math.sqrt(r.n) * 0.32, label: r.k === "QU1001" ? "Huánuco 1549" : nameOf(r), nb: [] });
  });
  const ref = nodes[recs.findIndex((r) => r.k === "QU1001")];
  ref.fixed = true;
  nodes.slice().forEach((n) => {
    if (n.kind === "ref") return;
    const p = n.rec!.prov;
    if (p) {
      if (!byProv[p]) { const t: Nodo = { id: "prov:" + p, kind: "tag", x: n.x * 1.1, y: n.y * 1.1, vx: 0, vy: 0, r: 3.2, label: p, nb: [], count: 0 }; byProv[p] = t; nodes.push(t); }
      byProv[p]!.count!++;
      links.push({ s: n, t: byProv[p], d: 26, k: 0.08 });
    }
    if (n.rec!.m) {
      const sim = (n.rec!.m.score - smin) / (smax - smin);
      links.push({ s: n, t: ref, d: 70 + (1 - sim) * 260, k: n.kind === "ev" ? 0.012 : 0.04, ref: true });
    }
  });
  // procedencias de un solo registro: sin nodo propio (ruido visual)
  const keep = new Set(nodes.filter((n) => n.kind !== "tag" || (n.count || 0) > 1));
  grafo.links = links.filter((l) => keep.has(l.s) && keep.has(l.t));
  grafo.nodes = [...keep];
  grafo.links.forEach((l) => { l.s.nb.push(l.t); l.t.nb.push(l.s); });
  grafo.nodes.forEach((n) => { if (n.kind === "tag") n.r = 2.5 + Math.sqrt(n.count || 0) * 0.9; });
  bind();
}

// ---------------------------------------------------------------- simulación (O(n²) repulsión; ~700 nodos)
function tick() {
  const N = grafo.nodes, a = grafo.alpha;
  for (let i = 0; i < N.length; i++) {
    const p = N[i];
    for (let j = i + 1; j < N.length; j++) {
      const q = N[j];
      let dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy;
      if (d2 > 90000) continue;
      if (d2 < 1) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d2 = 1; }
      const f = (-38 * a) / d2;
      p.vx += dx * f; p.vy += dy * f; q.vx -= dx * f; q.vy -= dy * f;
    }
  }
  for (const l of grafo.links) {
    const dx = l.t.x - l.s.x, dy = l.t.y - l.s.y, d = Math.hypot(dx, dy) || 1, f = ((d - l.d) / d) * l.k * a;
    l.s.vx += dx * f; l.s.vy += dy * f; l.t.vx -= dx * f; l.t.vy -= dy * f;
  }
  for (const n of N) {
    n.vx -= n.x * 0.0009 * a; n.vy -= n.y * 0.0009 * a; // gravedad suave al centro
    if (n.fixed || n === grafo.drag) { n.vx = n.vy = 0; continue; }
    n.vx *= 0.6; n.vy *= 0.6; n.x += n.vx; n.y += n.vy;
  }
  grafo.alpha *= 0.985;
  if (grafo.alpha < 0.004) grafo.alpha = 0;
}
export function reheat(a = 0.6) { grafo.alpha = Math.max(grafo.alpha, a); }

// ---------------------------------------------------------------- dibujo
const visible = (n: Nodo) => {
  if (n.kind === "tag" || n.kind === "ref") return true;
  const f = grafo.filter;
  return f === "todos" || (f === "evaluados" && !!n.rec!.m) || (f === "validados" && isValid(n.rec!));
};
function resize() {
  dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr;
  grafo.dirty = true;
}
export function toScreen(n: Nodo) { const v = grafo.view; return [(n.x - v.x) * v.k + cv.clientWidth / 2, (n.y - v.y) * v.k + cv.clientHeight / 2]; }
function toWorld(x: number, y: number) { const v = grafo.view; return [(x - cv.clientWidth / 2) / v.k + v.x, (y - cv.clientHeight / 2) / v.k + v.y]; }
function draw() {
  const W = cv.clientWidth, H = cv.clientHeight, v = grafo.view, h = grafo.hover;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.translate(W / 2, H / 2); ctx.scale(v.k, v.k); ctx.translate(-v.x, -v.y);
  const q = grafo.query.toLowerCase();
  const match = (n: Nodo): boolean => !!q && ((n.label || "").toLowerCase().includes(q) || (!!n.rec && [n.rec.kh, n.rec.qu, n.rec.prov].some((x) => !!x && x.toLowerCase().includes(q))));
  const hl = h ? new Set([h, ...h.nb]) : null;
  // enlaces
  ctx.lineWidth = 1 / v.k;
  for (const l of grafo.links) {
    const vis = visible(l.s) && visible(l.t);
    const on = hl && hl.has(l.s) && hl.has(l.t) && (l.s === h || l.t === h);
    ctx.strokeStyle = on ? "rgba(242,239,233,.55)" : l.ref ? `rgba(224,87,122,${hl ? 0.04 : vis ? 0.12 : 0.03})` : `rgba(242,239,233,${hl ? 0.025 : vis ? 0.07 : 0.02})`;
    ctx.beginPath(); ctx.moveTo(l.s.x, l.s.y); ctx.lineTo(l.t.x, l.t.y); ctx.stroke();
  }
  // nodos
  for (const n of grafo.nodes) {
    const vis = visible(n), dim = (hl && !hl.has(n)) || (q && !match(n)) || !vis;
    ctx.globalAlpha = dim ? (vis ? 0.18 : 0.08) : 1;
    ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    if (n.kind === "tag") { ctx.strokeStyle = COL.tag; ctx.lineWidth = 1.2 / v.k; ctx.stroke(); }
    else { ctx.fillStyle = n === h ? "#ffffff" : COL[n.kind]; ctx.fill(); }
    if (match(n)) { ctx.strokeStyle = "#f2efe9"; ctx.lineWidth = 1.5 / v.k; ctx.beginPath(); ctx.arc(n.x, n.y, n.r + 3 / v.k, 0, Math.PI * 2); ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
  // nombres: siempre la referencia y los candidatos; el resto al acercarse o al iluminarse
  ctx.textAlign = "center"; ctx.textBaseline = "top";
  for (const n of grafo.nodes) {
    const vis = visible(n), lit = hl ? hl.has(n) : false;
    const always = n.kind === "ref" || n.kind === "fin" || (n.kind === "tag" && (n.count || 0) >= 6);
    const show = lit || match(n) || (vis && (always ? v.k > 0.45 : n.kind === "tag" ? v.k > 1.1 : v.k > 1.8));
    if (!show) continue;
    const fs = (n.kind === "tag" ? 11 : n.kind === "ref" ? 13 : 11) / v.k;
    ctx.font = n.kind === "tag" ? `italic 400 ${fs * 1.15}px "Instrument Serif", Georgia, serif` : `${n.kind === "ref" || n.kind === "fin" ? 600 : 400} ${fs}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = n.kind === "ref" ? COL.ref : n.kind === "fin" ? COL.fin : hl && !lit ? "rgba(242,239,233,.2)" : n.kind === "tag" ? "#8f8a83" : "#c9c3ba";
    ctx.fillText(n.label, n.x, n.y + n.r + 4 / v.k);
  }
}
export function frame() {
  if (!grafo.on) return;
  if (grafo.alpha > 0) { tick(); grafo.dirty = true; }
  if (grafo.dirty) { grafo.dirty = false; draw(); }
}

// ---------------------------------------------------------------- interacción
function pick(x: number, y: number): Nodo | null {
  const [wx, wy] = toWorld(x, y);
  let best = null, bd = Infinity;
  for (const n of grafo.nodes) {
    if (!visible(n) && n.kind !== "tag") continue;
    const d = Math.hypot(n.x - wx, n.y - wy), r = Math.max(n.r, 6 / grafo.view.k);
    if (d < r && d < bd) { bd = d; best = n; }
  }
  return best;
}
function bind() {
  new ResizeObserver(resize).observe(cv); resize();
  let pan: { x: number; y: number; vx: number; vy: number } | null = null, moved = false;
  cv.addEventListener("pointerdown", (e) => {
    cv.setPointerCapture(e.pointerId); moved = false;
    const n = pick(e.offsetX, e.offsetY);
    if (n && n.kind !== "ref") { grafo.drag = n; reheat(0.3); }
    else pan = { x: e.clientX, y: e.clientY, vx: grafo.view.x, vy: grafo.view.y };
  });
  cv.addEventListener("pointermove", (e) => {
    if (grafo.drag) { const [wx, wy] = toWorld(e.offsetX, e.offsetY); grafo.drag.x = wx; grafo.drag.y = wy; moved = true; reheat(0.25); grafo.dirty = true; return; }
    if (pan) { const k = grafo.view.k; grafo.view.x = pan.vx - (e.clientX - pan.x) / k; grafo.view.y = pan.vy - (e.clientY - pan.y) / k; moved = moved || Math.hypot(e.clientX - pan.x, e.clientY - pan.y) > 4; grafo.dirty = true; return; }
    const n = pick(e.offsetX, e.offsetY);
    if (n !== grafo.hover) { grafo.hover = n; grafo.dirty = true; cv.style.cursor = n ? "pointer" : "grab"; tip(e, n); }
    else if (n) tip(e, n);
  });
  cv.addEventListener("pointerup", (e) => {
    grafo.drag = null; pan = null;
    if (!moved) { const p = pick(e.offsetX, e.offsetY); if (p && p.rec) onOpen(p.rec); else if (p && p.kind === "tag") { grafo.query = p.label; grafo.dirty = true; $<HTMLInputElement>("#q").value = p.label; $("#q").dispatchEvent(new Event("input")); } }
  });
  cv.addEventListener("pointerleave", () => { grafo.hover = null; grafo.dirty = true; $("#tip").hidden = true; });
  cv.addEventListener("wheel", (e) => {
    e.preventDefault();
    const [wx, wy] = toWorld(e.offsetX, e.offsetY), v = grafo.view;
    const k = Math.min(6, Math.max(0.25, v.k * Math.exp(-e.deltaY * 0.0015)));
    v.x = wx - (e.offsetX - cv.clientWidth / 2) / k; v.y = wy - (e.offsetY - cv.clientHeight / 2) / k; v.k = k;
    grafo.dirty = true;
  }, { passive: false });
}
function tip(e: PointerEvent, n: Nodo | null) {
  const t = $("#tip");
  if (!n) { t.hidden = true; return; }
  t.innerHTML = n.kind === "tag" ? `<b>${esc(n.label)}</b><i>${n.count} registros · toca para filtrar</i>`
    : `<b>${esc(n.label)}</b><i>${esc(n.kind === "ref" ? "pieza de referencia" : n.rec!.prov || "sin procedencia")}${n.rec!.m ? " · puntaje " + fmt(n.rec!.m.score, 2) : ""}</i>`;
  t.hidden = false; t.style.left = Math.min(e.clientX, innerWidth - 300) + "px"; t.style.top = e.clientY + "px";
}

export function showGrafo(on: boolean) {
  grafo.on = on;
  cv.hidden = !on;
  if (on) {
    const fit = Math.min(cv.clientWidth, cv.clientHeight) / 900;
    grafo.view = { x: 0, y: 0, k: Math.max(0.45, fit) };
    if (!grafo.started) { grafo.started = true; grafo.alpha = RM.matches ? 0 : 1; if (RM.matches) for (let i = 0; i < 300; i++) { grafo.alpha = 1 - i / 300; tick(); } grafo.alpha = RM.matches ? 0 : 1; }
    grafo.dirty = true;
  }
}
export function focusNode(rec: Rec) {
  const n = grafo.nodes.find((x) => x.rec === rec); if (!n) return;
  grafo.view.x = n.x; grafo.view.y = n.y; grafo.view.k = Math.max(grafo.view.k, 1.6); grafo.hover = n; grafo.dirty = true;
}

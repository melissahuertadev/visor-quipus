// @ts-nocheck -- código de dibujo portado tal cual desde plataforma/index.html; se tipa en la etapa 1b.
// Dibujo 2D de QU1001 (el mismo de la plataforma): cuerdas, nudos por posición decimal, grupos y sumas.
import { useEffect, useRef, useState } from "react";
import { api } from "../api";

/* eslint-disable @typescript-eslint/no-explicit-any */
const NS = "http://www.w3.org/2000/svg";
const BLOCK: Record<number, string> = { 1: "estatal", 2: "estatal", 6: "estatal", 3: "local", 4: "local", 7: "local", 5: "otros" };
const SUM: Record<number, number> = { 1: 800, 2: 700, 3: 800, 4: 580, 5: 148, 6: 500, 7: 500 };
const el = (tag: string, attrs: Record<string, any>, parent?: Element) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, String(attrs[k]));
  if (parent) parent.appendChild(n);
  return n;
};
const rgb = (colors: any, code: string) => { const c = colors[code]; return c ? "rgb(" + c.map((x: number) => Math.round(x * 255)).join(",") + ")" : "#999"; };
const fmt = (n: number) => n.toLocaleString("es-PE").replace(/,/g, ".");

function construir(rec: any, colors: any): SVGSVGElement {
    function cord(g, colors, codes, x, y1, y2, w) {
    el("line", { x1: x, y1, x2: x, y2, stroke: "var(--ink)", "stroke-opacity": 0.45, "stroke-width": w + 2, "stroke-linecap": "round" }, g);
    el("line", { x1: x, y1, x2: x, y2, stroke: rgb(colors, codes[0]), "stroke-width": w, "stroke-linecap": "round" }, g);
    if (codes.length > 1) {
      el("line", { x1: x, y1, x2: x, y2, stroke: rgb(colors, codes[1]), "stroke-width": w, "stroke-dasharray": "3 4" }, g);
    }
  }
  function knots(g, v, x, yTop) {
    // centenas en yTop, decenas en yTop+52, unidades (nudo largo) en yTop+104
    const h = Math.floor(v / 100) % 10, t = Math.floor(v / 10) % 10, u = v % 10;
    const dots = (n, y0) => { for (let i = 0; i < n; i++) el("circle", { cx: x, cy: y0 + i * 6.2, r: 2.6, fill: "var(--ink)", stroke: "var(--panel)", "stroke-width": 0.8 }, g); };
    dots(h, yTop);
    dots(t, yTop + 52);
    if (u) el("rect", { x: x - 3, y: yTop + 106, width: 6, height: 4 + u * 3, rx: 3, fill: "var(--ink)", stroke: "var(--panel)", "stroke-width": 0.8 }, g);
  }

    const cords = rec.cords;
    const step = 28, gap = 32, left = 40, mainY = 46, cordLen = 196;
    let x = left, prevG = null;
    const pos = [];
    for (const c of cords) {
      if (prevG !== null && c.g !== prevG) x += gap;
      pos.push(x); prevG = c.g; x += step;
    }
    const W = x - step + left, H = mainY + cordLen + 32 + 70;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Dibujo de QU1001: 26 colgantes en 7 grupos con sus valores y colores" });
    el("title", {}, svg).textContent = "QU1001, reconstrucción del quipu de Huánuco de 1549";

    // cuerda principal
    el("line", { x1: 14, y1: mainY, x2: W - 14, y2: mainY, stroke: "var(--ink)", "stroke-width": 5, "stroke-linecap": "round" }, svg);

    const gc = el("g", {}, svg);
    cords.forEach((c, i) => {
      const px = pos[i];
      cord(gc, colors, c.c, px, mainY + 2, mainY + cordLen, 4.2);
      // subsidiarias
      (c.s || []).forEach((s, j) => {
        const sy = mainY + 70 + j * 10, ex = px + 12, ey = sy + 64;
        el("line", { x1: px, y1: sy, x2: ex, y2: ey, stroke: "var(--ink)", "stroke-opacity": 0.45, "stroke-width": 4, "stroke-linecap": "round" }, gc);
        el("line", { x1: px, y1: sy, x2: ex, y2: ey, stroke: rgb(colors, s.c[0]), "stroke-width": 2.6, "stroke-linecap": "round" }, gc);
        el("circle", { cx: px + 1.5, cy: sy + 2, r: 2.2, fill: "var(--ink)" }, gc);
        if (s.v != null) {
          const t = el("text", { x: ex + 3, y: ey + 11, "font-size": 10, "font-family": "var(--f-mono)", fill: "var(--muted)", "text-anchor": "middle" }, gc);
          t.textContent = s.v;
        }
      });
      if (c.v != null) knots(gc, c.v, px, mainY + 22);
      const lab = el("text", { x: px, y: mainY + cordLen + 18, "font-size": 11, "font-family": "var(--f-mono)", fill: c.v == null ? "var(--muted)" : "var(--ink)", "text-anchor": "middle" }, gc);
      lab.textContent = c.v == null ? "–" : c.v;
    });

    // grupos
    const groups = [];
    cords.forEach((c, i) => {
      const last = groups[groups.length - 1];
      if (last && last.g === c.g) last.x2 = pos[i]; else groups.push({ g: c.g, x1: pos[i], x2: pos[i] });
    });
    const by = mainY + cordLen + 32;
    groups.forEach(gr => {
      const b = BLOCK[gr.g];
      const col = b === "estatal" ? "var(--accent)" : b === "local" ? "var(--ink)" : "var(--muted)";
      const x1 = gr.x1 - 9, x2 = gr.x2 + 9, mid = (x1 + x2) / 2;
      el("path", { d: `M${x1} ${by} v6 H${x2} v-6`, fill: "none", stroke: col, "stroke-width": 1.6, "stroke-dasharray": b === "otros" ? "3 3" : "none" }, svg);
      const t1 = el("text", { x: mid, y: by + 22, "font-size": 12, "font-weight": 700, "font-family": "var(--f-display)", fill: col, "text-anchor": "middle" }, svg);
      t1.textContent = b === "otros" ? `(G${gr.g})` : `G${gr.g}`;
      const t15 = el("text", { x: mid, y: by + 36, "font-size": 11.5, "font-family": "var(--f-mono)", fill: col, "text-anchor": "middle" }, svg);
      t15.textContent = fmt(SUM[gr.g]);
      const t2 = el("text", { x: mid, y: by + 50, "font-size": 10.5, "font-family": "var(--f-body)", fill: "var(--muted)", "text-anchor": "middle" }, svg);
      t2.textContent = b === "otros" ? "fuera de las sumas" : b;
      // número de grupo arriba de la principal
      const t0 = el("text", { x: mid, y: mainY - 14, "font-size": 10.5, "font-family": "var(--f-mono)", fill: "var(--muted)", "text-anchor": "middle" }, svg);
      t0.textContent = gr.g === 5 ? "grupo 5" : "grupo " + gr.g;
    });
    return svg as SVGSVGElement;
}

export default function DiagramaQU1001() {
  const host = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let vivo = true;
    Promise.all([api.registro("QU1001"), api.catalogo()])
      .then(([rec, cat]) => { if (vivo && host.current) host.current.replaceChildren(construir(rec, cat.colors)); })
      .catch(() => setError(true));
    return () => { vivo = false; };
  }, []);
  return <div className="svgwrap" ref={host}><p className="loading">{error ? "No se pudo leer QU1001 desde la API." : "Dibujando QU1001…"}</p></div>;
}

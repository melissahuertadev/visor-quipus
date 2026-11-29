// ¿Es casualidad?: cifras, gráficos y tablas de la validación, desde los resultados que publica el análisis.
import { esc, parseCSV, type Fila } from "./comun";

/** JSON que escribe el análisis (analysis/explore/*.py y run.py): su forma la define el script que lo genera. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type JSONAnalisis = any;
type J = JSONAnalisis;
interface Barra { lab: string; ex: number; re: number; me: number; h: boolean }
interface Datos {
  v2: JSONAnalisis; mat: JSONAnalisis; v3: JSONAnalisis; v31: JSONAnalisis; lor: JSONAnalisis; cor: JSONAnalisis; con: JSONAnalisis;
  r2: Fila[]; r3: Fila[]; r31: Fila[]; rl: Fila[];
}
const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector(s) as T;
const NS = "http://www.w3.org/2000/svg";
let charts: (() => void)[] = [];

/* ---------- formato ---------- */
// Formato español: coma decimal, punto de miles (2.000; 0,004); signo menos tipográfico.
const num = (x: number | string | null | undefined, d = 0) => {
  if (x == null || x === "" || Number.isNaN(+x)) return "—";
  const v = +x, s = Math.abs(v).toFixed(d), [i = "", f] = s.split(".");
  const ig = i.length > 3 ? i.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : i;
  const neg = v < 0 && +s !== 0;
  return (neg ? "−" : "") + ig + (f ? "," + f : "");
};
const pct = (x: number, d = 1) => num(x * 100, d) + " %";
function fp(p0: number | string | null | undefined) {
  if (p0 == null || p0 === "" || Number.isNaN(+p0)) return "—";
  const p = +p0;
  if (p === 0) return "0";
  if (p >= 0.01) return num(p, 3);
  const s = p.toPrecision(2);
  const dec = Math.max(0, -Math.floor(Math.log10(p)) + 1);
  return num(+s, dec).replace(/0+$/, "").replace(/,$/, "");
}
const ord = (n: number | string) => n + ".º";
const khLink = (kh: string) => `<a href="/sala/${esc(kh)}">${esc(kh)}</a>`;
const setK = (k: string, v: string) => document.querySelectorAll(`[data-k="${k}"]`).forEach((e) => (e.textContent = v));

/* ---------- svg ---------- */
function el(tag: string, attrs: Record<string, string | number>, parent?: Element, text?: string | number) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  if (text != null) e.textContent = String(text);
  if (parent) parent.appendChild(e);
  return e;
}
function svgIn(box: HTMLElement, w: number, h: number) {
  box.innerHTML = "";
  return el("svg", { viewBox: `0 0 ${w} ${h}`, width: w, height: h }, box);
}
function niceMax(v: number, step: number) { return Math.ceil(v / step) * step; }
const MUTED_FILL = "color-mix(in srgb, var(--muted) 55%, transparent)";
function chart(box: HTMLElement, draw: (box: HTMLElement, W: number) => void) { const f = () => draw(box, Math.max(280, box.clientWidth)); charts.push(f); f(); }

function render(D: Datos) {
  respuesta(D); firmaV2(D); matriz(D); v3(D); loren(D); consenso(D); limites(D);
}

/* ---------- 1 ---------- */
function respuesta(D: Datos) {
  const t5 = D.v2.top5, c = D.v2.controles;
  setK("t5_reales", num(t5.reales)); setK("t5_media", num(t5.mezcla_media, 1)); setK("t5_p", fp(t5.p_global));
  setK("reps", num(D.v2.reps)); setK("n_ctrl", num(c.n_controles)); setK("n_ctrl1", num(c.n_controles + 1));
  setK("h_puesto", ord(c.huanuco.puesto_entre_controles));
  const dos = D.con.en_dos_familias;
  setK("dos_fam", D.con.consenso.length ? `${D.con.consenso.length} cumplen la regla` :
    (dos.length === 1 ? `solo ${dos[0].kh} queda en dos` : `${dos.length} quedan en dos`));
}

/* ---------- 2 ---------- */
function firmaV2(D: Datos) {
  const v = D.v2, t5 = v.top5, c = v.controles;
  setK("reps2", num(v.reps)); setK("pmin", fp(1 / (v.reps + 1)));
  const ne = v.no_evaluados;
  $("#v2-kpis").innerHTML = [
    [`${num(v.registros_evaluados)} <small>de ${num(v.registros_total)}</small>`, `registros evaluados; ${Object.entries(ne).map(([k, n]: [string, J]) => `${num(n)} con ${k}`).join(", ")}`],
    [num(v.con_p), `con p (${num(v.mezclas_insuficientes)} sin mezclas suficientes)`],
    [num(v.p_menor_0_05), "con p < 0,05 frente a sus mezclas"],
    [num(v.q_menor_0_1), `con q < 0,1 tras corregir por comparaciones múltiples (${num(v.reps)} mezclas)`],
  ].map(([a, b]) => `<div class="kpi"><div class="v">${a}</div><div class="l">${b}</div></div>`).join("");

  // histograma
  const counts: Record<number, number> = {}; let mx: number = t5.reales;
  t5.mezclas.forEach((m: number) => { counts[m] = (counts[m] || 0) + 1; mx = Math.max(mx, m); });
  const geq = t5.mezclas.filter((m: number) => m >= t5.reales).length;
  chart($("#ch-hist"), (box, W) => {
    const H = 240, m = { l: 40, r: 14, t: 30, b: 42 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
    const svg = svgIn(box, W, H), g = el("g", { transform: `translate(${m.l},${m.t})` }, svg);
    const n = mx + 1, bw = iw / n, ymax = niceMax(Math.max(...Object.values(counts)), 50);
    for (let y = 0; y <= ymax; y += 50) {
      const yy = ih - (y / ymax) * ih;
      el("line", { x1: 0, x2: iw, y1: yy, y2: yy, stroke: "var(--line)" }, g);
      el("text", { x: -6, y: yy + 4, "text-anchor": "end", "font-size": 11 }, g, num(y));
    }
    for (let k = 0; k <= mx; k++) {
      const cnt = counts[k] || 0, h = (cnt / ymax) * ih, x = k * bw;
      if (cnt) el("rect", { x: x + 2, y: ih - h, width: Math.max(1, bw - 4), height: h, rx: 2, fill: MUTED_FILL }, g)
        .appendChild(el("title", {}, undefined, `${cnt} mezclas con ${k}`));
      if (cnt) el("text", { x: x + bw / 2, y: ih - h - 4, "text-anchor": "middle", "font-size": 10.5 }, g, num(cnt));
      el("text", { x: x + bw / 2, y: ih + 16, "text-anchor": "middle", "font-size": 11 }, g, k);
    }
    el("text", { x: iw / 2, y: ih + 34, "text-anchor": "middle", "font-size": 11.5 }, g, "Registros por encima del umbral");
    const xr = t5.reales * bw + bw / 2;
    el("line", { x1: xr, x2: xr, y1: -8, y2: ih, stroke: "var(--accent)", "stroke-width": 3 }, g);
    el("text", { x: xr, y: -14, "text-anchor": "end", "font-size": 12, "font-weight": 600, style: "fill:var(--accent)" }, g, `Real: ${num(t5.reales)}`);
    const xm = t5.mezcla_media * bw + bw / 2;
    el("line", { x1: xm, x2: xm, y1: -8, y2: ih, stroke: "var(--ink)", "stroke-dasharray": "4 3", "stroke-width": 1.5 }, g);
    el("text", { x: xm - 5, y: -14, "text-anchor": "end", "font-size": 11.5, style: "fill:var(--ink)" }, g, `Media de las mezclas: ${num(t5.mezcla_media, 1)}`);
  });
  $("#cap-hist").textContent = `Umbral = puntaje del 5.º registro real (${num(t5.umbral, 3)}). En ${num(geq)} de ${num(v.reps)} mezclas se llegó a ${num(t5.reales)} o más: p = (1 + ${num(geq)}) / (1 + ${num(v.reps)}) = ${fp(t5.p_global)}.`;

  // controles
  const rows: Barra[] = c.modelos.map((x: J) => ({ lab: x.sumas.join("·"), ex: x.exceso, re: x.reales, me: x.mezcla_media, h: false }))
    .concat([{ lab: "Huánuco (QU1001)", ex: c.huanuco.exceso, re: c.huanuco.reales, me: c.huanuco.mezcla_media, h: true }])
    .sort((a: Barra, b: Barra) => b.ex - a.ex);
  const rank = c.modelos.filter((x: J) => x.exceso > c.huanuco.exceso).length + 1;
  chart($("#ch-ctrl"), (box, W) => {
    const rh = 17, m = { l: W < 420 ? 128 : 150, r: 40, t: 6, b: 34 }, iw = W - m.l - m.r, H = rows.length * rh + m.t + m.b;
    const svg = svgIn(box, W, H), g = el("g", { transform: `translate(${m.l},${m.t})` }, svg);
    const xmax = niceMax(Math.max(...rows.map((r) => r.ex)), 2), ih = rows.length * rh;
    for (let x = 0; x <= xmax; x += 2) {
      const xx = (x / xmax) * iw;
      el("line", { x1: xx, x2: xx, y1: 0, y2: ih, stroke: "var(--line)" }, g);
      el("text", { x: xx, y: ih + 14, "text-anchor": "middle", "font-size": 11 }, g, num(x));
    }
    el("text", { x: iw / 2, y: ih + 30, "text-anchor": "middle", "font-size": 11.5 }, g, "Exceso = reales − media de las mezclas");
    rows.forEach((r, i) => {
      const y = i * rh, w = (r.ex / xmax) * iw;
      el("text", { x: -6, y: y + rh / 2 + 4, "text-anchor": "end", "font-size": W < 420 ? 9.5 : 10.5, "font-family": "var(--f-mono)",
        style: r.h ? "fill:var(--accent);font-weight:600;font-family:var(--f-body)" : "font-family:var(--f-mono)" }, g, r.lab);
      const b = el("rect", { x: 0, y: y + 2, width: w, height: rh - 4, rx: 2, fill: r.h ? "var(--accent)" : MUTED_FILL }, g);
      el("title", {}, b, `${r.lab}: ${num(r.re)} reales frente a ${num(r.me, 2)} en mezclas`);
      el("text", { x: w + 4, y: y + rh / 2 + 4, "font-size": 10.5, style: r.h ? "fill:var(--accent);font-weight:600" : "" }, g, num(r.ex, 2));
    });
  });
  $("#cap-ctrl").textContent = `Cada modelo usa su propio umbral, el que deja ${num(c.huanuco.reales)} registros reales por encima. Huánuco: ${num(c.huanuco.reales)} reales frente a ${num(c.huanuco.mezcla_media, 2)} en sus mezclas, exceso ${num(c.huanuco.exceso, 2)}; queda ${ord(c.huanuco.puesto_entre_controles)} de ${num(c.n_controles + 1)}${rank !== c.huanuco.puesto_entre_controles ? ` (recalculado aquí: ${ord(rank)})` : ""}. Un modelo falso con las mismas sumas en otro orden encuentra tanto exceso como el verdadero.`;

  // umbrales fijos
  const U = Object.entries(v.umbral).sort((a, b) => +a[0] - +b[0]);
  const tr = (lab: string, x: J) => `<tr><td class="n">${lab}</td><td class="n">${num(x.reales)}</td><td class="n">${num(x.mezcla_media, 1)}</td><td class="n">${x.mezcla_p95 != null ? num(x.mezcla_p95) : "—"}</td><td class="n">${x.mezcla_max != null ? num(x.mezcla_max) : num(Math.max(...x.mezclas))}</td><td class="n">${fp(x.p_global)}</td><td>${x.p_global < 0.05 ? '<span class="pill ok">más que el azar</span>' : '<span class="pill na">como el azar</span>'}</td></tr>`;
  $("#tb-umbrales").innerHTML = `<thead><tr><th>Umbral de puntaje</th><th>Reales</th><th>Media mezclas</th><th>Percentil 95</th><th>Máximo</th><th>p</th><th></th></tr></thead><tbody>` +
    U.map(([k, x]) => tr(num(+k, 2), x)).join("") + tr(`${num(t5.umbral, 3)} (5.º puesto)`, t5) + "</tbody>";
}

/* ---------- 3 ---------- */
const ATAQUES: [clave: string, nombre: string, criterio: string, valor: (c: J) => string][] = [
  ["mezclas", "Mezclas", "supera a sus mezclas (p < 0,05)", (c: J) => fp(c.p)],
  ["q", "q BH", "sigue tras la corrección por comparaciones múltiples (q < 0,10)", (c: J) => fp(c.q_bh)],
  ["especificidad", "Especif.", "el modelo verdadero puntúa mejor que modelos con las sumas permutadas (p_esp < 0,05)", (c: J) => fp(c.p_esp)],
  ["invertido", "Al revés", "también supera a sus mezclas leído en sentido contrario (p < 0,05)", (c: J) => fp(c.p_invertido)],
  ["grupos", "Por grupos", "supera mezclas que mueven grupos enteros (p < 0,05)", (c: J) => fp(c.p_grupos)],
  ["corridas", "Corridas", "supera un nulo que conserva las corridas de valores (p < 0,05)", (c: J) => fp(c.p_corridas)],
  ["color_grueso", "Color grueso", "sigue superando a sus mezclas con colores agrupados (p < 0,05)", (c: J) => fp(c.p_color_grueso)],
  ["pesos", "Pesos", "sigue en el top 5 al cambiar los pesos de la firma (% de juegos de pesos)", (c: J) => num(c.pesos_top5_pct, 0) + " %"],
];
function matriz(D: Datos) {
  const M = D.mat, C = M.candidatos, tot = C[0].ataques_total;
  const all = C.filter((c: J) => c.ataques_superados === c.ataques_total).length;
  const best = Math.max(...C.map((c: J) => c.ataques_superados));
  setK("m_n", num(C.length)); setK("m_t", num(tot));
  setK("m_res", all ? `${all} superan los ${tot}.` : `Ninguno supera los ${tot}: el mejor pasa ${best} de ${tot} (${C.filter((c: J) => c.ataques_superados === best).map((c: J) => c.kh).join(", ")}).`);
  $("#lista-ataques").innerHTML = ATAQUES.map(([, l, d]) => `<li><b>${l}</b>: ✔ si ${d}.</li>`).join("");
  const head = `<thead><tr><th>Registro</th><th>Procedencia</th>${ATAQUES.map(([, l]) => `<th class="c">${l}</th>`).join("")}<th class="c">Superados</th><th>Punto débil</th></tr></thead>`;
  const body = C.map((c: J) => `<tr><td>${khLink(c.kh)}<div class="note">${esc(c.alias)}</div></td><td>${esc(c.nota || c.procedencia || "—")}${c.kh === "KH0008" ? '<div class="note">curiosidad de color: fuera del top 5</div>' : ""}</td>` +
    ATAQUES.map(([k, l, , f]) => { const ok = c.ataques[k]; return `<td class="mk ${ok ? "si" : "no"}" title="${l}: ${f(c)}"><span class="s" aria-label="${ok ? "supera" : "no supera"}">${ok ? "✔" : "✘"}</span><span class="vv">${f(c)}</span></td>`; }).join("") +
    `<td class="n c"><b>${c.ataques_superados}</b> / ${c.ataques_total}</td><td class="pd">${esc(c.punto_debil)}</td></tr>`).join("");
  $("#tb-matriz").innerHTML = head + "<tbody>" + body + "</tbody>";
  $("#cap-matriz").textContent = `Debajo de cada marca, el valor de la prueba. ${num(M.meta.mezclas)} mezclas por candidato (${num(M.meta.mezclas_invertido)} para el sentido contrario); q de Benjamini-Hochberg sobre una familia de ${num(M.meta.familia_bh)} registros; ${num(M.meta.permutaciones)} modelos permutados; semilla ${M.meta.semilla}. Los p de esta matriz no son los de ranking_v2.csv, que salen de ${num(D.v2.reps)} mezclas.`;
}

/* ---------- 4 ---------- */
function v3(D: Datos) {
  const A = D.v3, B = D.v31;
  $("#v3-intro").innerHTML = `<p><b>v3</b> se preregistró: los 5 criterios de éxito se escribieron antes de correrla sobre el corpus (corrida del ${esc(A.fecha)}). <b>Cumple ${critOk(A)} de 5.</b></p>
    <p><b>v3.1</b> corrige el término de color y el manejo de las divisiones de grupos (corrida del ${esc(B.fecha)}). <b>Es una corrección posterior al preregistro</b>, decidida después de ver los resultados de v3; por eso se muestra al lado y no reemplaza el resultado preregistrado. Cumple ${critOk(B)} de 5.</p>
    <p>Lo que cambia entre las dos corridas: registros evaluables ${num(A.evaluables)} → ${num(B.evaluables)}; LR del 5 % superior ${num(A.umbral_top5pct_lr, 2)} → ${num(B.umbral_top5pct_lr, 2)}; registros con p ${num(A.mezclas.con_p)} → ${num(B.mezclas.con_p)}; con p &lt; 0,05 ${num(A.mezclas.p_lt_005)} → ${num(B.mezclas.p_lt_005)}; con q &lt; 0,10: ${num(A.mezclas.q_lt_010)} y ${num(B.mezclas.q_lt_010)}.</p>`;

  const KEYS = [["1_cobertura", "Cobertura"], ["2_estabilidad", "Estabilidad"], ["3_sensibilidad", "Sensibilidad"], ["4_especificidad", "Especificidad"], ["5_color", "Color"]];
  const val = (k: string, c: J): string => {
    if (k === "1_cobertura") return `${num(c.valor)} de ${num(D.v3.registros)}`;
    if (k === "2_estabilidad") return `${pct(c.valor)} de ${num(c.universos)} universos`;
    if (k === "3_sensibilidad") return `${pct(c.valor)} de ${num(c.n)}`;
    if (k === "4_especificidad") { const v = Object.entries(c.valor); return `${v.filter((x) => x[1]).length} de ${v.length}` + (v.some((x) => !x[1]) ? ` (no: ${v.filter((x) => !x[1]).map((x) => x[0]).join(", ")})` : ""); }
    if (k === "5_color") { const v = Object.entries(c.valor as Record<string, number>); return `${v.filter((x) => x[1] <= 10).length} de ${v.length} (puestos ${v.map((x) => x[1]).join(", ")})`; }
    return "";
  };
  const pill = (ok: boolean) => ok ? '<span class="pill ok">Cumple</span>' : '<span class="pill no">No cumple</span>';
  $("#tb-criterios").innerHTML = `<thead><tr><th>#</th><th>Criterio</th><th>Umbral</th><th>v3 preregistrada</th><th>v3.1 corregida</th></tr></thead><tbody>` +
    KEYS.map(([k, l], i) => { const a = A.criterios[k], b = B.criterios[k];
      return `<tr><td class="n">${i + 1}</td><td><b>${l}</b></td><td>${esc(a.umbral.replace(/>=/g, "≥").replace(/<=/g, "≤"))}</td><td>${pill(a.cumple)}<div class="n" style="margin-top:4px">${esc(val(k, a))}</div></td><td>${pill(b.cumple)}<div class="n" style="margin-top:4px">${esc(val(k, b))}</div></td></tr>`; }).join("") +
    `<tr><td></td><td><b>Total</b></td><td></td><td class="n"><b>${critOk(A)} de 5</b></td><td class="n"><b>${critOk(B)} de 5</b></td></tr></tbody>`;

  // nulo sintético
  const nr = (l: string, f: (n: J, X: J) => string) => `<tr><td>${l}</td><td class="n">${f(A.nulo_sintetico, A)}</td><td class="n">${f(B.nulo_sintetico, B)}</td></tr>`;
  $("#tb-nulo").innerHTML = `<thead><tr><th></th><th>v3</th><th>v3.1</th></tr></thead><tbody>` +
    nr("Quipus sintéticos (evaluables)", (n: J) => `${num(n.n)} (${num(n.evaluables)})`) +
    nr("Percentil 95 del LR sintético", (n: J) => num(n.p95_sintetico, 2)) +
    nr("LR máximo sintético", (n: J) => num(n.lr_max, 2)) +
    nr("Reales sobre el percentil 95", (n: J, X: J) => `${num(n.reales_sobre_p95)} de ${num(X.evaluables)} (${pct(n.fraccion_reales_sobre_p95)})`) +
    nr("Top 5 sobre el máximo sintético", (n: J) => { const v = Object.values(n.top5_sobre_max_sintetico); return `${v.filter(Boolean).length} de ${v.length}`; }) + "</tbody>";
  $("#cap-nulo").textContent = `Quipus generados con los tamaños, valores y colores del fondo. Si los registros reales fueran como el fondo, cerca del 5 % quedaría sobre el percentil 95 sintético; quedan el ${pct(A.nulo_sintetico.fraccion_reales_sobre_p95)} (v3) y el ${pct(B.nulo_sintetico.fraccion_reales_sobre_p95)} (v3.1). Esto dice que los quipus reales tienen más orden que el fondo, no que se parezcan a Huánuco en particular.`;

  // plantados
  const bins = Object.keys(A.plantados.por_vacios);
  const thr = 0.8;
  chart($("#ch-plant"), (box, W) => {
    const H = 250, m = { l: 40, r: 12, t: 18, b: 46 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
    const svg = svgIn(box, W, H), g = el("g", { transform: `translate(${m.l},${m.t})` }, svg);
    const groups = bins.map((b) => [b, A.plantados.por_vacios[b], B.plantados.por_vacios[b]])
      .concat([["≤ 20 % (todos)", { recall: A.plantados.recall_hasta_20pct_vacios, n: A.criterios["3_sensibilidad"].n }, { recall: B.plantados.recall_hasta_20pct_vacios, n: B.criterios["3_sensibilidad"].n }]]);
    const gw = iw / groups.length, bw = Math.min(34, gw * 0.36);
    for (let y = 0; y <= 100; y += 20) {
      const yy = ih - (y / 100) * ih;
      el("line", { x1: 0, x2: iw, y1: yy, y2: yy, stroke: "var(--line)" }, g);
      el("text", { x: -6, y: yy + 4, "text-anchor": "end", "font-size": 11 }, g, y + " %");
    }
    groups.forEach(([lab, a, b], i) => {
      const cx = i * gw + gw / 2;
      [[a, -1, MUTED_FILL, "v3"], [b, 1, "var(--accent)", "v3.1"]].forEach(([d, s, fill, nm]) => {
        const h = d.recall * ih, x = cx + (s < 0 ? -bw - 2 : 2);
        el("rect", { x, y: ih - h, width: bw, height: h, rx: 2, fill }, g).appendChild(el("title", {}, undefined, `${nm}, ${lab}: ${pct(d.recall)} de ${num(d.n)}`));
        el("text", { x: x + bw / 2, y: ih - h - 4, "text-anchor": "middle", "font-size": W < 460 ? 9 : 10.5 }, g, num(d.recall * 100, 0));
      });
      el("text", { x: cx, y: ih + 15, "text-anchor": "middle", "font-size": W < 460 ? 9.5 : 11 }, g, lab.replace("%", " %"));
      el("text", { x: cx, y: ih + 28, "text-anchor": "middle", "font-size": 10 }, g, `n ${num(a.n)}`);
    });
    const yt = ih - thr * ih;
    el("line", { x1: 0, x2: iw, y1: yt, y2: yt, stroke: "var(--ink)", "stroke-dasharray": "5 4", "stroke-width": 1.5 }, g);
    el("text", { x: iw, y: yt - 5, "text-anchor": "end", "font-size": 11, style: "fill:var(--ink)" }, g, "Umbral: 80 %");
    el("text", { x: iw / 2, y: ih + 42, "text-anchor": "middle", "font-size": 11 }, g, "Fracción de cuerdas vacías en el plantado");
  });
  $("#cap-plant").textContent = `Se plantaron ${num(A.plantados.n)} Huánucos dañados (escala, ruido, vacíos, fusiones o divisiones) dentro de registros reales. Recuperado = queda en el 5 % superior del LR y supera a sus mezclas. Con más vacíos se recuperan menos; ninguna versión llega al 80 % preregistrado (v3: ${pct(A.plantados.recall_hasta_20pct_vacios)}; v3.1: ${pct(B.plantados.recall_hasta_20pct_vacios)}).`;

  const t10 = (X: J) => `<thead><tr><th>#</th><th>Registro</th><th>Procedencia</th><th>Cuerdas</th><th>LR</th><th>p</th><th>q</th><th>p_esp</th><th>% univ.</th></tr></thead><tbody>` +
    X.top10.map((r: J) => `<tr><td class="n">${r.puesto}</td><td>${khLink(r.kh)}</td><td>${esc(r.procedencia) || '<span class="dash">—</span>'}</td><td class="n">${num(r.n_cuerdas)}</td><td class="n">${num(r.lr_original, 2)}</td><td class="n">${fp(r.p)}</td><td class="n">${r.q === "" ? "—" : num(r.q, 3)}</td><td class="n">${fp(r.p_esp)}</td><td class="n">${num(r.pct_universos_top10, 1)}</td></tr>`).join("") + "</tbody>";
  $("#tb-t10-v3").innerHTML = t10(A); $("#tb-t10-v31").innerHTML = t10(B);
}
const critOk = (X: JSONAnalisis) => Object.values(X.criterios).filter((c: J) => c.cumple).length;

/* ---------- 5 ---------- */
const MET = [["global", "Global"], ["atributos", "Atributos"], ["posicional", "Posicional"]];
function loren(D: Datos) {
  const L = D.lor;
  $("#tb-loren").innerHTML = `<thead><tr><th>Método</th><th>Registros con p</th><th>p &lt; 0,05</th><th>Esperado por azar</th><th>q &lt; 0,10</th><th>Mezclas con el mismo puntaje</th><th>p_esp &lt; 0,05</th><th>Supera la mediana de los permutados</th><th>Mediana de p_esp</th></tr></thead><tbody>` +
    MET.map(([k, l]) => { const m = L.mezclas[k + "_filtrado"], e = L.especificidad[k + "_filtrado"];
      return `<tr><td><b>${l}</b></td><td class="n">${num(m.con_p)}</td><td class="n">${num(m.p_menor_005)}</td><td class="n">≈ ${num(m.esperado_por_azar)}</td><td class="n">${num(m.q_menor_010)}</td><td class="n">${pct(m.fraccion_mezclas_empatadas)}</td><td class="n">${num(e.p_esp_menor_005)} de ${num(e.n)}</td><td class="n">${num(e.supera_mediana)} de ${num(e.n)}</td><td class="n">${num(e.mediana_p_esp, 2)}</td></tr>`; }).join("") + "</tbody>";
  const g = L.mezclas.global_filtrado, a = L.mezclas.atributos_filtrado, p = L.mezclas.posicional_filtrado;
  $("#cap-loren").textContent = `${num(L.meta.mezclas)} mezclas por registro (p mínimo ${num(g.p_minimo_posible, 4)}) y ${num(L.meta.modelos_permutados)} modelos permutados para el top 20 de cada método. Global: ${num(g.p_menor_005)} registros con p < 0,05, cerca de los ${num(g.esperado_por_azar)} que daría el azar. Atributos: la prueba de mezclas no aplica, porque el método no mira el orden y el ${pct(a.fraccion_mezclas_empatadas)} de las mezclas da el mismo puntaje. Posicional: ${num(p.p_menor_005)} con p < 0,05 frente a ${num(p.esperado_por_azar)} esperados, un exceso leve, pero ninguno con q < 0,10. En los tres, para la mayoría del top 20 un modelo con las mismas cantidades en otro orden puntúa igual o mejor.`;

  // largo
  const LG = D.cor.spearman_con_largo_filtrado;
  const lrows = [["loren_global_filtrado", "alineamiento global"], ["loren_atributos_filtrado", "por atributos"], ["loren_posicional_filtrado", "por posición"], ["v2_firma", "Firma v2"], ["v3_lr", "LR v3.1"]]
    .map(([k, l]) => ({ l, v: LG[k].distancia_a_26 }));
  chart($("#ch-largo"), (box, W) => {
    const rh = 30, m = { l: 112, r: 16, t: 8, b: 36 }, iw = W - m.l - m.r, H = lrows.length * rh + m.t + m.b;
    const svg = svgIn(box, W, H), gg = el("g", { transform: `translate(${m.l},${m.t})` }, svg);
    const ext = 0.8, X = (v: number) => ((v + ext) / (2 * ext)) * iw, ih = lrows.length * rh;
    for (let t = -0.8; t <= 0.81; t += 0.4) {
      el("line", { x1: X(t), x2: X(t), y1: 0, y2: ih, stroke: Math.abs(t) < 1e-9 ? "var(--muted)" : "var(--line)" }, gg);
      el("text", { x: X(t), y: ih + 14, "text-anchor": "middle", "font-size": 11 }, gg, num(t, 1));
    }
    el("text", { x: iw / 2, y: ih + 30, "text-anchor": "middle", "font-size": 11 }, gg, "← premia estar cerca de 26 cuerdas · premia estar lejos →");
    lrows.forEach((r, i) => {
      const y = i * rh, x0 = X(0), x1 = X(r.v);
      el("text", { x: -8, y: y + rh / 2 + 4, "text-anchor": "end", "font-size": 11.5, style: "fill:var(--ink)" }, gg, r.l);
      el("rect", { x: Math.min(x0, x1), y: y + 6, width: Math.abs(x1 - x0), height: rh - 12, rx: 2, fill: r.v < 0 ? "var(--neg)" : "var(--accent)" }, gg);
      el("text", { x: r.v < 0 ? x1 - 4 : x1 + 4, y: y + rh / 2 + 4, "text-anchor": r.v < 0 ? "end" : "start", "font-size": 11, "font-family": "var(--f-mono)", style: "fill:var(--ink)" }, gg, num(r.v, 2));
    });
  });
  const top50 = D.rl.filter((r) => r.puesto_global_filtrado !== "" && +r.puesto_global_filtrado <= 50).map((r) => +r.cuerdas_filtrado).sort((x, y) => x - y);
  const med = (arr: number[]) => arr.length % 2 ? arr[(arr.length - 1) / 2] : (arr[arr.length / 2 - 1] + arr[arr.length / 2]) / 2;
  $("#cap-largo").textContent = `Spearman entre el puntaje (mayor = mejor) y la distancia entre el largo del registro y las 26 colgantes del modelo. Atributos y posicional premian tener cerca de 26 cuerdas. El global premia los registros cortos: en su top 50, la mediana es de ${num(med(top50), 0)} cuerdas y ${num(top50.filter((x) => x <= 20).length)} de ${num(top50.length)} tienen 20 o menos.`;

  // filtro
  $("#tb-filtro").innerHTML = `<thead><tr><th>Método</th><th>Sale del top 10</th><th>Entra</th><th>Spearman original–filtrado</th></tr></thead><tbody>` +
    MET.map(([k, l]) => { const f = L.efecto_filtro[k]; return `<tr><td><b>${l}</b></td><td>${f.salen.map(khLink).join(", ") || "ninguno"}</td><td>${f.entran.map(khLink).join(", ") || "ninguno"}</td><td class="n">${num(f.rho_original_filtrado, 3)}</td></tr>`; }).join("") + "</tbody>";
  $("#cap-filtro").textContent = `La variante original toma todas las cuerdas sin padre de nivel 1, incluidas las superiores, marcadores y nudos; la filtrada deja solo colgantes principales. El filtro le quita cuerdas a ${num(L.meta.registros_con_cuerdas_quitadas_por_el_filtro)} de ${num(L.meta.registros)} fichas, y los rankings casi no cambian.`;

  // top 10 por método
  const fmtScore = (_k: string, v: number) => num(v, 3);
  $("#loren-top").innerHTML = MET.map(([k, l]) => { const t = L.mezclas[k + "_filtrado"].top10;
    return `<div class="card"><h3>Top 10 · ${l}${t.length > 10 ? ` (${t.length} por empates)` : ""}</h3><div class="tbl narrow"><table class="t10"><thead><tr><th>#</th><th>Registro</th><th>${k === "global" ? "Costo" : "Puntaje"}</th><th>Cuerdas</th><th>p</th><th>p_esp</th></tr></thead><tbody>` +
      t.map((r: J) => `<tr><td class="n">${r.puesto}</td><td>${khLink(r.kh)}</td><td class="n">${fmtScore(k, r.puntaje)}</td><td class="n">${num(r.cuerdas)}</td><td class="n">${fp(r.p_mezcla)}</td><td class="n">${fp(r.p_esp)}</td></tr>`).join("") + "</tbody></table></div></div>"; }).join("");
}

/* ---------- 6 ---------- */
function consenso(D: Datos) {
  const C = D.con, cor = D.cor.spearman;
  $("#con-res").textContent = C.consenso.length ? C.consenso.map((c: J) => c.kh).join(", ") : "Ninguno";
  const famName: Record<string, string> = { loren_global_filtrado: "alineamiento global", loren_atributos_filtrado: "por atributos", v2: "firma v2", v3: "firma v3" };
  const rl = Object.fromEntries(D.rl.map((r) => [r.kh, r]));
  $("#con-dos").innerHTML = C.en_dos_familias.length ? `En el top 10 de dos familias: ` + C.en_dos_familias.map((d: J) => {
    const r = rl[d.kh] || {};
    const det = [];
    if (r.puesto_global_filtrado) det.push(`global ${ord(r.puesto_global_filtrado)}, p ${fp(r.p_global_filtrado)}`);
    if (r.puesto_atributos_filtrado) det.push(`atributos ${ord(r.puesto_atributos_filtrado)}, p ${fp(r.p_atributos_filtrado)}`);
    det.push(r.puesto_v2 ? `v2 ${ord(r.puesto_v2)}` : "v2 no lo evalúa");
    if (r.puesto_v3) det.push(`v3.1 ${ord(r.puesto_v3)}`);
    return `${khLink(d.kh)} (${d.familias_top10.map((f: string) => famName[f] || f).join(" y ")}; ${det.join("; ")})`;
  }).join("; ") + "." : "Ningún registro queda en el top 10 de dos familias.";

  // heatmap
  const keys = [["loren_global_filtrado", "alineamiento global"], ["loren_atributos_filtrado", "por atributos"], ["loren_posicional_filtrado", "por posición"], ["v2_firma", "Firma v2"], ["v3_lr", "LR v3.1"]];
  const bg = (r: number) => { const a = Math.round(Math.min(1, Math.abs(r)) * 62); return `color-mix(in srgb, ${r >= 0 ? "var(--accent)" : "var(--neg)"} ${a}%, var(--panel))`; };
  $("#tb-heat").innerHTML = `<caption class="note" style="caption-side:bottom;text-align:left;padding-top:6px">ρ de Spearman y n (registros en común). Mayor = mejor en todos; el global va con el signo cambiado. «LR v3.1»: los archivos la llaman v3 (ver la nota de abajo).</caption><thead><tr><td></td>${keys.map(([, l]) => `<th scope="col">${l}</th>`).join("")}</tr></thead><tbody>` +
    keys.map(([ki, li]) => `<tr><th scope="row">${li}</th>` + keys.map(([kj, lj]) => { const c = cor[ki][kj];
      return ki === kj ? `<td class="diag" aria-label="${li} consigo mismo">1</td>` :
        `<td style="background:${bg(c.rho)}" aria-label="${li} con ${lj}: rho ${num(c.rho, 2)}, n ${c.n}">${num(c.rho, 2)}<small>n ${num(c.n)}</small></td>`; }).join("") + "</tr>").join("") + "</tbody>";
  const v2v3 = cor.v2_firma.v3_lr.rho;
  $("#cap-heat").innerHTML = `<span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${bg(0.6)}"></span> positiva · <span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${bg(-0.6)}"></span> negativa. Los métodos cuerda a cuerda se parecen entre sí (atributos y posicional ${num(cor.loren_atributos_filtrado.loren_posicional_filtrado.rho, 2)}), v2 y v3 se parecen entre sí (${num(v2v3, 2)}), y entre los dos bloques la correlación está entre ${num(Math.min(...["v2_firma", "v3_lr"].flatMap((a) => ["loren_global_filtrado", "loren_atributos_filtrado", "loren_posicional_filtrado"].map((b) => cor[a][b].rho))), 2)} y ${num(Math.max(...["v2_firma", "v3_lr"].flatMap((a) => ["loren_global_filtrado", "loren_atributos_filtrado", "loren_posicional_filtrado"].map((b) => cor[a][b].rho))), 2)}: miden cosas distintas. Las variantes originales dan casi lo mismo que las filtradas (ρ ≥ ${num(Math.min(D.lor.efecto_filtro.global.rho_original_filtrado, D.lor.efecto_filtro.atributos.rho_original_filtrado, D.lor.efecto_filtro.posicional.rho_original_filtrado), 3)}).`;

  // nota de versión: la "v3" de estos archivos es el ranking v3.1
  const r3 = Object.fromEntries(D.r3.map((r) => [r.kh, r])), r31 = Object.fromEntries(D.r31.map((r) => [r.kh, r]));
  let m31 = 0, m3 = 0, nv = 0;
  D.rl.forEach((r) => { if (!r.puesto_v3) return; nv++; if (r31[r.kh] && r31[r.kh].puesto === r.puesto_v3) m31++; if (r3[r.kh] && r3[r.kh].puesto === r.puesto_v3) m3++; });
  const ev3 = D.r3.filter((r) => r.evaluable === "1").length;
  // consenso recalculado con el ranking v3 preregistrado
  const fams = (kh: string) => { const r = rl[kh], s: string[] = [];
    if (r.puesto_global_filtrado && +r.puesto_global_filtrado <= 10) s.push("alineamiento global");
    if (r.puesto_atributos_filtrado && +r.puesto_atributos_filtrado <= 10) s.push("por atributos");
    if (r.puesto_v2 && +r.puesto_v2 <= 10) s.push("v2");
    const p3 = r3[kh]; if (p3 && p3.evaluable === "1" && +p3.puesto <= 10) s.push("v3");
    return s; };
  const alt = D.rl.map((r): [string, string[]] => [r.kh!, fams(r.kh!)]).filter(([, s]) => s.length >= 2);
  const alt3 = alt.filter(([, s]) => s.length >= 3);
  $("#con-nota").innerHTML = `<p><b>Qué ranking es «v3» aquí.</b> Los archivos del consenso y de las correlaciones llaman «v3» a un ranking con ${num(nv)} registros: ${num(m31)} de sus puestos coinciden con ranking_v31.csv y ${num(m3)} con ranking_v3.csv (la v3 preregistrada evaluó ${num(ev3)}). Es decir, el consenso usa la v3.1 corregida.</p>
    <p>Recalculado aquí con la v3 preregistrada, ${alt3.length ? `${alt3.map(([k]) => k).join(", ")} cumple${alt3.length > 1 ? "n" : ""} la regla` : "tampoco hay consenso"}; quedan en dos familias ${alt.map(([k, s]) => `${khLink(k)} (${s.join(" y ")})`).join(", ")}. Los que comparten v2 y v3 no aparecen en los métodos cuerda a cuerda, y el que comparten los dos métodos cuerda a cuerda no supera ni sus mezclas ni los modelos permutados.</p>`;
}

/* ---------- 7 ---------- */
function limites(D: Datos) {
  const v2 = D.v2, B = D.v31;
  const items = [
    "No afirmamos que algún khipu del corpus sea el quipu de Huánuco ni una copia de él. Encontramos registros parecidos, cada uno con su punto débil.",
    `No afirmamos que la estructura encontrada sea propia de Huánuco: ${num(v2.controles.n_controles)} modelos falsos con las mismas sumas en otro orden la reproducen.`,
    "Los colores de QU1001 son elecciones de la reconstrucción moderna; el testimonio de 1549 no registra colores. La especificidad de los candidatos de v2 depende en parte de esos colores.",
    `No evaluamos todo el corpus. v2 evaluó ${num(v2.registros_evaluados)} de ${num(v2.registros_total)} registros (${Object.entries(v2.no_evaluados).map(([k, n]: [string, J]) => `${num(n)} con ${k}`).join(", ")}); v3.1 evalúa ${num(B.evaluables)}. Faltan además KH0608–KH0630 de Incahuasi, que no están en el corpus.`,
    `Ningún registro tiene q < 0,10 en v3 (${num(D.v3.mezclas.q_lt_010)}), en v3.1 (${num(B.mezclas.q_lt_010)}) ni en los métodos cuerda a cuerda. En v2 sí hay registros con q < 0,1 (${num(v2.q_menor_0_1)} con ${num(v2.reps)} mezclas), pero ninguno supera los ${num(D.mat.candidatos[0].ataques_total)} ataques.`,
    `v3.1 es una corrección posterior al preregistro. El resultado preregistrado es el de v3, que cumple ${critOk(D.v3)} de sus 5 criterios.`,
    "Los pesos de la firma v2 son una decisión del equipo; por eso publicamos la matriz completa, con el ataque de pesos incluido.",
    "El control positivo falló: los quipus administrativos conocidos (Puruchuco, Incahuasi, Santa) no puntúan ni validan más que el resto.",
    "Solo usamos el corpus oficial Open Quipu y la ficha QU1001. Un p bajo dice que un patrón es raro bajo una mezcla concreta, no qué registraba el quipu.",
  ];
  $("#lista-limites").innerHTML = items.map((t) => `<li>${t}</li>`).join("");
}

const FILES: Record<keyof Datos, string> = {
  v2: "/api/datos/validacion_v2.json", mat: "/api/datos/matriz_robustez.json",
  v3: "/api/datos/validacion_v3.json", v31: "/api/datos/validacion_v31.json",
  lor: "/api/datos/validacion_loren.json", cor: "/api/datos/correlaciones_metodos.json", con: "/api/datos/consenso.json",
  r2: "/api/datos/ranking_v2.csv", r3: "/api/datos/ranking_v3.csv", r31: "/api/datos/ranking_v31.csv", rl: "/api/datos/ranking_loren.csv",
};

export function iniciar() {
  let vivo = true, rt: ReturnType<typeof setTimeout> | undefined;
  charts = [];
  // los gráficos se vuelven a dibujar al cambiar el ancho (y se dejan de observar al salir)
  const ro = new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => charts.forEach((f) => f()), 80); });
  ro.observe(document.body);
  Promise.all(Object.entries(FILES).map(([k, u]) => fetch(u).then((r) => {
    if (!r.ok) throw new Error(u + " (" + r.status + ")");
    return u.endsWith(".csv") ? r.text().then(parseCSV) : r.json();
  }).then((d) => [k, d] as const))).then((pairs) => {
    if (!vivo) return;
    render(Object.fromEntries(pairs) as unknown as Datos);
    $("#estado").remove();
  }).catch((e: Error) => {
    if (!vivo) return;
    $("#estado").innerHTML = `<span class="err">No se pudieron leer los datos: ${esc(e.message)}.</span>`;
    console.error(e);
  });
  return () => { vivo = false; ro.disconnect(); clearTimeout(rt); charts = []; };
}

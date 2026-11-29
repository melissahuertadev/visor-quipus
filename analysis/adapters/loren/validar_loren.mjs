// Validación común de los tres métodos de Loren (variantes filtrado y original):
//  (i)   mezclas dentro del registro: se permutan las tuplas (valor, color) entre las cuerdas principales
//        sin tocar recorded_order ni cord_id; 100 mezclas; p = (1 + h) / (1 + n) con n >= 20; q de BH.
//  (ii)  especificidad: 179 modelos con los 26 valores de QU1001 permutados al azar (distintos, semilla 1549);
//        p_esp = fracción de modelos permutados que puntúan igual o mejor que el verdadero (top 20 de cada método).
//  (iii) correlaciones de Spearman entre métodos, con la firma v2 y con el LR de v3.
//  (iv)  consenso: registros en el top 10 de al menos 3 de 4 familias.
// Uso: node validar_loren.mjs [--workers 2] [--mezclas 100]
// Escribe ../../results/loren/{validacion,correlaciones,consenso}.json y ranking_loren.csv
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { fileURLToPath } from "node:url";
import {
  RAIZ, METODOS, VARIANTES, cargarReferencia, cargarRegistros, evaluabilidad, comparar, puntajes, mejor,
  rngDe, semillaDe, barajar, bh, clave,
} from "./comun.mjs";

const AQUI = fileURLToPath(import.meta.url);
const NOMBRES = Object.keys(METODOS);
const EPS = 1e-12;

function puntuar(ref, main) {
  return puntajes(comparar(ref, main));
}

// Mezcla: el contenido (valor, color y sus estados) cambia de lugar; la posición queda.
function mezclar(main, rng) {
  const carga = barajar(main.map((c) => [c.total_value, c.value_status, c.color_pattern, c.color_status]), rng);
  return main.map((c, i) => ({
    ...c, total_value: carga[i][0], value_status: carga[i][1], color_pattern: carga[i][2], color_status: carga[i][3],
  }));
}

function tuplasDistintas(main) {
  return new Set(main.map((c) => `${c.total_value}|${c.value_status}|${c.color_pattern}|${c.color_status}`)).size;
}

function mezclasDeRegistro(ref, reg, variante, nRep) {
  const main = VARIANTES[variante](reg.cords);
  if (!evaluabilidad(main).evaluable) return null;
  if (tuplasDistintas(main) < 2) return { sin_p: "todas las cuerdas principales iguales" };
  const obs = puntuar(ref, main);
  const rng = rngDe(semillaDe(`${reg.key}|${variante}`));
  const ge = Object.fromEntries(NOMBRES.map((m) => [m, 0]));
  const iguales = Object.fromEntries(NOMBRES.map((m) => [m, 0]));
  let n = 0;
  for (let k = 0; k < nRep; k++) {
    const sc = puntuar(ref, mezclar(main, rng));
    n++;
    for (const m of NOMBRES) {
      const alMenos = METODOS[m].mayor_es_mejor ? sc[m] >= obs[m] - EPS : sc[m] <= obs[m] + EPS;
      if (alMenos) ge[m]++;
      if (Math.abs(sc[m] - obs[m]) <= EPS) iguales[m]++;
    }
  }
  const out = { n };
  for (const m of NOMBRES) out[m] = { obs: obs[m], h: ge[m], empates: iguales[m], p: n >= 20 ? (1 + ge[m]) / (1 + n) : null };
  return out;
}


function arg(nombre, def) {
  const i = process.argv.indexOf(nombre);
  return i > 0 ? Number(process.argv[i + 1]) : def;
}

function csv(txt) {
  const filas = [];
  let fila = [], campo = "", comillas = false;
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (comillas) {
      if (ch === '"' && txt[i + 1] === '"') { campo += '"'; i++; }
      else if (ch === '"') comillas = false;
      else campo += ch;
    } else if (ch === '"') comillas = true;
    else if (ch === ",") { fila.push(campo); campo = ""; }
    else if (ch === "\n") { fila.push(campo); filas.push(fila); fila = []; campo = ""; }
    else if (ch !== "\r") campo += ch;
  }
  if (campo || fila.length) { fila.push(campo); filas.push(fila); }
  const [cab, ...resto] = filas;
  return resto.filter((f) => f.length === cab.length).map((f) => Object.fromEntries(cab.map((c, i) => [c, f[i]])));
}

function rangos(x) {
  const idx = x.map((v, i) => i).sort((a, b) => x[a] - x[b]);
  const r = new Array(x.length);
  for (let i = 0; i < idx.length;) {
    let j = i;
    while (j + 1 < idx.length && x[idx[j + 1]] === x[idx[i]]) j++;
    for (let k = i; k <= j; k++) r[idx[k]] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return r;
}
function spearman(a, b) {
  const ra = rangos(a), rb = rangos(b);
  const n = a.length, ma = ra.reduce((s, v) => s + v, 0) / n, mb = rb.reduce((s, v) => s + v, 0) / n;
  let sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < n; i++) { sab += (ra[i] - ma) * (rb[i] - mb); saa += (ra[i] - ma) ** 2; sbb += (rb[i] - mb) ** 2; }
  return sab / Math.sqrt(saa * sbb);
}

// Puesto de competencia (1, 2, 2, 4...) con orientación mayor = mejor.
function puestos(mapa) {
  const ent = [...mapa.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const out = new Map();
  ent.forEach(([k, v], i) => out.set(k, i > 0 && v === ent[i - 1][1] ? out.get(ent[i - 1][0]) : i + 1));
  return out;
}

function permutacionesModelo(ref, n, seed) {
  const valores = ref.main.map((c) => Number(c.total_value));
  const vistos = new Set([valores.join(",")]);
  const rng = rngDe(seed);
  const out = [];
  let intentos = 0;
  while (out.length < n && intentos < 100000) {
    intentos++;
    const p = barajar(valores, rng);
    const k = p.join(",");
    if (vistos.has(k)) continue;
    vistos.add(k);
    out.push(p);
  }
  return out.map((vals) => {
    const nuevo = new Map(ref.main.map((c, i) => [c.cord_id, vals[i]]));
    return { ...ref, cords: ref.cords.map((c) => (nuevo.has(c.cord_id) ? { ...c, total_value: nuevo.get(c.cord_id) } : c)) };
  });
}

const r4 = (x) => (x == null || !Number.isFinite(x) ? null : Number(x.toFixed(4)));
const num = (s) => (s === "" || s == null ? null : Number(s));

async function principal() {
  const t0 = Date.now();
  const nWorkers = Math.min(2, arg("--workers", 2));
  const nRep = arg("--mezclas", 100);
  const ref = cargarReferencia();
  const regs = cargarRegistros();
  const porClave = new Map(regs.map((r) => [r.key, r]));

  // Puntajes observados.
  const obs = {};
  for (const v of Object.keys(VARIANTES)) {
    obs[v] = new Map();
    for (const r of regs) {
      const main = VARIANTES[v](r.cords);
      if (evaluabilidad(main).evaluable) obs[v].set(r.key, puntuar(ref, main));
    }
  }

  // (i) Mezclas, repartidas en <= 2 hilos.
  const tareas = [];
  for (const v of Object.keys(VARIANTES)) for (const r of regs) tareas.push([r.key, v]);
  const lotes = Array.from({ length: nWorkers }, () => []);
  tareas.forEach((t, i) => lotes[i % nWorkers].push(t));
  const resultados = (await Promise.all(lotes.map((l) => new Promise((ok, mal) => {
    const w = new Worker(AQUI, { workerData: { tareas: l, nRep } });
    w.on("message", ok); w.on("error", mal);
  })))).flat();
  const mez = { original: new Map(), filtrado: new Map() };
  for (const [key, v, res] of resultados) if (res) mez[v].set(key, res);
  const tMez = (Date.now() - t0) / 1000;
  console.log(`mezclas: ${tareas.length} tareas en ${tMez.toFixed(1)} s`);

  const q = { original: {}, filtrado: {} };
  for (const v of Object.keys(VARIANTES)) for (const m of NOMBRES) {
    const ks = [...mez[v].entries()].filter(([, r]) => r[m]?.p != null).map(([k]) => k);
    const qs = bh(ks.map((k) => mez[v].get(k)[m].p));
    q[v][m] = new Map(ks.map((k, i) => [k, qs[i]]));
  }

  // Rankings (mayor = mejor).
  const orient = (m, s) => (METODOS[m].mayor_es_mejor ? s : -s);
  const rank = {};
  for (const v of Object.keys(VARIANTES)) for (const m of NOMBRES)
    rank[`${m}_${v}`] = puestos(new Map([...obs[v].entries()].map(([k, s]) => [k, orient(m, s[m])])));

  // (ii) Especificidad con modelos permutados.
  const perms = permutacionesModelo(ref, 179, 1549);
  const top20 = {};
  const union = new Set();
  for (const [nombre, rk] of Object.entries(rank)) {
    top20[nombre] = [...rk.entries()].filter(([, p]) => p <= 20).sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0])).map(([k]) => k);
    top20[nombre].forEach((k) => union.add(`${k}|${nombre.split("_")[1]}`));
  }
  const permSc = new Map();
  for (const kv of union) {
    const [key, v] = kv.split("|");
    const main = VARIANTES[v](porClave.get(key).cords);
    permSc.set(kv, perms.map((pr) => puntuar(pr, main)));
  }
  const esp = {};
  for (const [nombre, ks] of Object.entries(top20)) {
    const [m, v] = nombre.split("_");
    const mj = mejor(m);
    esp[nombre] = {};
    for (const k of ks) {
      const o = obs[v].get(k)[m];
      const ps = permSc.get(`${k}|${v}`).map((s) => s[m]);
      const h = ps.filter((s) => (METODOS[m].mayor_es_mejor ? s >= o - EPS : s <= o + EPS)).length;
      const ord = ps.slice().sort((a, b) => a - b);
      esp[nombre][k] = { p_esp: h / ps.length, mediana_permutadas: ord[Math.floor(ord.length / 2)], supera_mediana: mj(o, ord[Math.floor(ord.length / 2)]) && o !== ord[Math.floor(ord.length / 2)] };
    }
  }

  // Nuestros resultados v2 y v3.
  const v2 = csv(fs.readFileSync(path.join(RAIZ, "results/ranking.csv"), "utf8"));
  const v3 = csv(fs.readFileSync(path.join(RAIZ, process.env.V3_RANKING || "v3/resultados/ranking_v3.csv"), "utf8"));
  const rob = JSON.parse(fs.readFileSync(path.join(RAIZ, "results/matriz_robustez.json"), "utf8")).candidatos;
  const robPorReg = new Map(rob.map((c) => [c.registro, c]));
  const v2map = new Map(v2.filter((f) => f.estado === "evaluado" && f.puntaje_firma !== "").map((f) => [f.registro, f]));
  const v3map = new Map(v3.filter((f) => f.evaluable === "1" && f.lr_original !== "").map((f) => [`${f.qu}#${f.registro}`, f]));
  // v2: puesto oficial de results/ranking.csv (primero los validados con p < 0,05, luego por puntaje).
  rank.v2 = new Map([...v2map].map(([k, f]) => [k, Number(f.puesto)]));
  rank.v3 = puestos(new Map([...v3map].map(([k, f]) => [k, Number(f.lr_original)])));

  // (iii) Spearman en orientación mayor = mejor (global con signo cambiado).
  const series = {};
  for (const v of Object.keys(VARIANTES)) for (const m of NOMBRES)
    series[`loren_${m}_${v}`] = new Map([...obs[v].entries()].map(([k, s]) => [k, orient(m, s[m])]));
  series.v2_firma = new Map([...v2map].map(([k, f]) => [k, Number(f.puntaje_firma)]));
  series.v3_lr = new Map([...v3map].map(([k, f]) => [k, Number(f.lr_original)]));
  const nombresS = Object.keys(series);
  const corr = {};
  for (const a of nombresS) {
    corr[a] = {};
    for (const b of nombresS) {
      const comunes = [...series[a].keys()].filter((k) => series[b].has(k));
      corr[a][b] = { rho: r4(spearman(comunes.map((k) => series[a].get(k)), comunes.map((k) => series[b].get(k)))), n: comunes.length };
    }
  }
  // Correlación con el largo (cuerdas principales filtradas).
  const largo = new Map(regs.map((r) => [r.key, VARIANTES.filtrado(r.cords).length]));
  const corrLargo = {};
  for (const a of nombresS) {
    const ks = [...series[a].keys()];
    corrLargo[a] = {
      cuerdas: r4(spearman(ks.map((k) => series[a].get(k)), ks.map((k) => largo.get(k)))),
      distancia_a_26: r4(spearman(ks.map((k) => series[a].get(k)), ks.map((k) => Math.abs(largo.get(k) - 26)))),
    };
  }

  // (iv) Consenso.
  const familias = { loren_global_filtrado: rank.global_filtrado, loren_atributos_filtrado: rank.atributos_filtrado, v2: rank.v2, v3: rank.v3 };
  const conteo = new Map();
  for (const [f, rk] of Object.entries(familias)) for (const [k, p] of rk) if (p <= 10) conteo.set(k, [...(conteo.get(k) ?? []), f]);
  const infoLoren = (m, k) => {
    const r = mez.filtrado.get(k)?.[m];
    return { puesto: rank[`${m}_filtrado`].get(k) ?? null, puntaje: r4(obs.filtrado.get(k)?.[m]), p_mezcla: r4(r?.p), q_bh: r4(q.filtrado[m].get(k)), p_esp: r4(esp[`${m}_filtrado`][k]?.p_esp) };
  };
  const consenso = [...conteo.entries()].filter(([, fs]) => fs.length >= 3).map(([k, fs]) => {
    const f2 = v2map.get(k), f3 = v3map.get(k), rb = robPorReg.get(k);
    const reg = porClave.get(k);
    return {
      kh: reg?.kh ?? null, registro: k, procedencia: reg?.procedencia ?? null, familias_top10: fs,
      loren_global: infoLoren("global", k), loren_atributos: infoLoren("atributos", k),
      v2: f2 ? { puesto: rank.v2.get(k), puntaje: num(f2.puntaje_firma), p_mezcla: rb ? r4(rb.p) : num(f2.p_mezcla), q_bh: rb ? r4(rb.q_bh) : num(f2.q_bh), p_esp: rb ? rb.p_esp : null, fuente_p: rb ? "matriz_robustez (2000 mezclas)" : "ranking.csv" } : null,
      v3: f3 ? { puesto: rank.v3.get(k), lr: num(f3.lr_original), p: num(f3.p), q: num(f3.q), p_esp: num(f3.p_esp) } : null,
    };
  }).sort((a, b) => b.familias_top10.length - a.familias_top10.length || a.registro.localeCompare(b.registro));
  const enDos = [...conteo.entries()].filter(([, fs]) => fs.length === 2).map(([k, fs]) => ({ kh: porClave.get(k)?.kh, registro: k, familias_top10: fs }));

  // Efecto del filtro.
  const efecto = {};
  for (const m of NOMBRES) {
    const t10 = (v) => new Set([...rank[`${m}_${v}`].entries()].filter(([, p]) => p <= 10).map(([k]) => k));
    const a = t10("original"), b = t10("filtrado");
    efecto[m] = {
      top10_original: [...a].map((k) => porClave.get(k).kh), top10_filtrado: [...b].map((k) => porClave.get(k).kh),
      salen: [...a].filter((k) => !b.has(k)).map((k) => porClave.get(k).kh), entran: [...b].filter((k) => !a.has(k)).map((k) => porClave.get(k).kh),
      rho_original_filtrado: corr[`loren_${m}_original`][`loren_${m}_filtrado`].rho,
    };
  }
  const cambianCuerdas = regs.filter((r) => VARIANTES.original(r.cords).length !== VARIANTES.filtrado(r.cords).length).length;

  // Resumen de mezclas por método.
  const resumenMez = {};
  for (const v of Object.keys(VARIANTES)) for (const m of NOMBRES) {
    const ent = [...mez[v].entries()].filter(([, r]) => r[m]?.p != null);
    const ps = ent.map(([, r]) => r[m].p);
    const qs = [...q[v][m].values()];
    const top10 = [...rank[`${m}_${v}`].entries()].filter(([, p]) => p <= 10).map(([k]) => k);
    resumenMez[`${m}_${v}`] = {
      con_p: ps.length, sin_p: [...mez[v].values()].filter((r) => r.sin_p).length,
      p_menor_005: ps.filter((p) => p < 0.05).length, esperado_por_azar: Math.round(ps.length * 0.05),
      q_menor_010: qs.filter((x) => x < 0.1).length, q_menor_005: qs.filter((x) => x < 0.05).length,
      p_minimo_posible: r4(1 / (nRep + 1)),
      fraccion_mezclas_empatadas: r4(ent.reduce((s, [, r]) => s + r[m].empates / r.n, 0) / Math.max(1, ent.length)),
      top10: top10.sort((a, b) => rank[`${m}_${v}`].get(a) - rank[`${m}_${v}`].get(b)).map((k) => ({
        kh: porClave.get(k).kh, puesto: rank[`${m}_${v}`].get(k), puntaje: r4(obs[v].get(k)[m]),
        cuerdas: VARIANTES[v](porClave.get(k).cords).length,
        p_mezcla: r4(mez[v].get(k)?.[m]?.p), q_bh: r4(q[v][m].get(k)), p_esp: r4(esp[`${m}_${v}`][k]?.p_esp),
      })),
    };
  }
  const resumenEsp = {};
  for (const [nombre, e] of Object.entries(esp)) {
    const vals = Object.values(e);
    resumenEsp[nombre] = {
      n: vals.length, p_esp_menor_005: vals.filter((x) => x.p_esp < 0.05).length,
      supera_mediana: vals.filter((x) => x.supera_mediana).length,
      mediana_p_esp: r4(vals.map((x) => x.p_esp).sort((a, b) => a - b)[Math.floor(vals.length / 2)]),
      registros: Object.fromEntries(Object.entries(e).map(([k, x]) => [porClave.get(k).kh, { p_esp: r4(x.p_esp), mediana_permutadas: r4(x.mediana_permutadas), supera_mediana: x.supera_mediana }])),
    };
  }

  const dir = path.join(RAIZ, process.env.LOREN_OUT || "results/loren");
  fs.mkdirSync(dir, { recursive: true });
  const segundos = Number(((Date.now() - t0) / 1000).toFixed(1));
  const meta = {
    script: "adapters/loren/validar_loren.mjs", version: "2026-11-28", semilla_modelos: 1549, mezclas: nRep, min_mezclas: 20,
    modelos_permutados: perms.length, hilos: nWorkers, segundos, cpus_maquina: os.cpus().length,
    registros: regs.length, evaluables: { original: obs.original.size, filtrado: obs.filtrado.size },
    registros_con_cuerdas_quitadas_por_el_filtro: cambianCuerdas,
    nota_orientacion: "Rangos y correlaciones con mayor = mejor; el método global (costo) va con el signo cambiado.",
  };
  fs.writeFileSync(path.join(dir, "validacion.json"), JSON.stringify({ meta, mezclas: resumenMez, especificidad: resumenEsp, efecto_filtro: efecto }, null, 1));
  fs.writeFileSync(path.join(dir, "correlaciones.json"), JSON.stringify({ meta, spearman: corr, spearman_con_largo_filtrado: corrLargo }, null, 1));
  fs.writeFileSync(path.join(dir, "consenso.json"), JSON.stringify({ meta, regla: "top 10 (puesto de competencia, empates incluidos) en al menos 3 de: loren_global_filtrado, loren_atributos_filtrado, v2, v3", consenso, en_dos_familias: enDos }, null, 1));

  // Tabla por registro.
  const cols = ["kh", "registro", "procedencia", "cuerdas_original", "cuerdas_filtrado"];
  for (const v of ["filtrado", "original"]) for (const m of NOMBRES) cols.push(`${m}_${v}`, `puesto_${m}_${v}`, `p_${m}_${v}`, `q_${m}_${v}`);
  cols.push("puesto_v2", "puesto_v3");
  const lineas = [cols.join(",")];
  for (const r of regs) {
    const fila = [r.kh, r.key, `"${(r.procedencia ?? "").replace(/"/g, '""')}"`, VARIANTES.original(r.cords).length, VARIANTES.filtrado(r.cords).length];
    for (const v of ["filtrado", "original"]) for (const m of NOMBRES)
      fila.push(r4(obs[v].get(r.key)?.[m]) ?? "", rank[`${m}_${v}`].get(r.key) ?? "", r4(mez[v].get(r.key)?.[m]?.p) ?? "", r4(q[v][m].get(r.key)) ?? "");
    fila.push(rank.v2.get(r.key) ?? "", rank.v3.get(r.key) ?? "");
    lineas.push(fila.join(","));
  }
  fs.writeFileSync(path.join(dir, "ranking_loren.csv"), lineas.join("\n") + "\n");
  console.log(`listo en ${segundos} s; consenso: ${consenso.map((c) => c.kh).join(", ") || "ninguno"}`);
}

if (!isMainThread) {
  const ref = cargarReferencia();
  const regs = cargarRegistros();
  const porClave = new Map(regs.map((r) => [r.key, r]));
  const out = [];
  for (const [key, variante] of workerData.tareas)
    out.push([key, variante, mezclasDeRegistro(ref, porClave.get(key), variante, workerData.nRep)]);
  parentPort.postMessage(out);
} else {
  await principal();
}

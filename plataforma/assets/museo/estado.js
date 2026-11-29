// Estado compartido, constantes y utilidades del explorador (sala, quipu y constelación).
import * as THREE from "three";

export const $ = (s) => document.querySelector(s);
export const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export const fmt = (x, d = 3) => (x == null ? "—" : Number(x).toFixed(d).replace(".", ","));
export const cm = (x) => (x == null ? "—" : fmt(x, x % 1 ? 1 : 0) + " cm");
export const RM = matchMedia("(prefers-reduced-motion: reduce)");
export const SRGB = THREE.SRGBColorSpace;

export const ROLE_COLORS = { 1: "#c0392b", 2: "#d68910", 3: "#1f77b4", 4: "#17a589", 6: "#8e44ad", 7: "#5d7a99" };
export const ROLE_ORDER = [1, 2, 3, 4, 6, 7];
// Veredicto del loop de investigación (FINDINGS.md F14, F18).
export const FINAL = { KH0494: "candidato condicional", KH0008: "candidato condicional (color)", KH0480: "candidato condicional", KH0131: "candidato condicional (pequeño)" };
export const FIBER = { A: "alpaca", L: "llama", CN: "algodón", W: "lana de oveja", V: "fibra vegetal", CL: "camélido (llama o alpaca)", CC: "algodón y camélido", CW: "algodón y lana", H: "cabello humano", AH: "pelo animal" };
export const TERM = { B: "rota", C: "cortada", R: "deshilachada", K: "anudada", D: "doblada", TT: "con canutito" };
export const BEGIN = { B: "rota", D: "doblada", K: "anudada", NB: "atado de aguja", WB: "barra de madera", T: "torcida", TL: "borla", R: "deshilachada" };
export const LONG = ["L", "LL", "BL", "SP"];

// Estado mutable de la página: un solo objeto para que los módulos lo compartan.
export const S = {
  DATA: null, MODEL: null, current: null, view: "sala", from: "sala",
  renderer: null, camera: null, controls: null, composer: null, renderPass: null, bloomPass: null, envTex: null,
  needsRender: true, tween: null, busy: false,
  quality: "alto", // alto | medio | bajo (C6)
};
export const req = () => { S.needsRender = true; };
export const U = { uTime: { value: 0 } };
export const motion = () => $("#tg-motion").getAttribute("aria-pressed") === "true" && !RM.matches;

export function hash(s, seed = 0) {
  let h = 2166136261 ^ seed;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
export function rgbOf(code) {
  const c = code && S.DATA.colors[code];
  return c ? new THREE.Color().setRGB(c[0], c[1], c[2], SRGB) : null;
}
export const cssOf = (code) => { const c = S.DATA.colors[code]; return c ? `rgb(${c.map((v) => Math.round(v * 255)).join(",")})` : "#888"; };
export const famOf = (code) => (code && S.DATA.families[code]) || "sin color";
export const colorText = (c) => (c.cp ? `${c.cp} (${(c.c || []).map(famOf).join(" + ") || "sin color"})` : "sin color registrado");
export const nameOf = (r) => (r.k === "QU1001" ? "QU1001" : r.kh || r.qu);
export const isValid = (r) => r.m && r.m.p != null && r.m.p < 0.05 && r.k !== "QU1001";
export const byKey = (k) => S.DATA.records.find((r) => r.kh === k || r.qu === k || r.k === k);
export const announce = (t) => { $("#live").textContent = t; };
export function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

function ease(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
export function flyCamera(pos, target, dur = 1100, done) {
  const { camera, controls } = S;
  if (RM.matches || dur === 0) { camera.position.copy(pos); controls.target.copy(target); controls.update(); S.tween = null; req(); done && done(); return; }
  S.tween = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos.clone(), t1: target.clone(), start: performance.now(), dur, done };
}
export function stepTween(now) {
  const t = S.tween, k = Math.min(1, (now - t.start) / t.dur), e = ease(k);
  S.camera.position.lerpVectors(t.p0, t.p1, e);
  S.controls.target.lerpVectors(t.t0, t.t1, e);
  if (k >= 1) { S.tween = null; t.done && t.done(); }
  req();
}

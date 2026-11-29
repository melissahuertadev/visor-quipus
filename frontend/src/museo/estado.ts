// Estado compartido, constantes y utilidades del explorador (sala, quipu y constelación).
import * as THREE from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import type { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import type { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import type { Calidad, Cuerda, Datos, Rec, Registro, Tween, Vista } from "./tipos";

/** Elemento de la interfaz de la sala (hud.html). Se asume presente mientras la sala está montada. */
export const $ = <T extends Element = HTMLElement>(s: string): T => document.querySelector(s) as T;
export const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c as "&"]!);
export const fmt = (x: number | null | undefined, d = 3) => (x == null ? "—" : Number(x).toFixed(d).replace(".", ","));
export const cm = (x: number | null | undefined) => (x == null ? "—" : fmt(x, x % 1 ? 1 : 0) + " cm");
export const RM = matchMedia("(prefers-reduced-motion: reduce)");
export const SRGB = THREE.SRGBColorSpace;

export const ROLE_COLORS: Record<number, string> = { 1: "#c0392b", 2: "#d68910", 3: "#1f77b4", 4: "#17a589", 6: "#8e44ad", 7: "#5d7a99" };
export const ROLE_ORDER = [1, 2, 3, 4, 6, 7];
// Candidatos condicionales, en orden de robustez (FINDINGS.md F14, F18). KH0008 salió del top 5: sus grupos no vienen
// del espaciado, no tiene procedencia y solo lo sostiene el color; queda como curiosidad de color. Entra KH0321 (6.º).
export const ORDEN_FINAL = ["KH0494", "KH0480", "KH0131", "KH0408", "KH0321"];
export const FINAL: Record<string, string> = { KH0494: "candidato condicional", KH0480: "candidato condicional", KH0131: "candidato condicional (pequeño)", KH0408: "candidato condicional (exploratorio)", KH0321: "candidato condicional (6.º, entra por KH0008)" };
export const CURIOSIDAD: Record<string, string> = { KH0008: "curiosidad de color" };
export const FIBER: Record<string, string> = { A: "alpaca", L: "llama", CN: "algodón", W: "lana de oveja", V: "fibra vegetal", CL: "camélido (llama o alpaca)", CC: "algodón y camélido", CW: "algodón y lana", H: "cabello humano", AH: "pelo animal" };
export const TERM: Record<string, string> = { B: "rota", C: "cortada", R: "deshilachada", K: "anudada", D: "doblada", TT: "con canutito" };
export const BEGIN: Record<string, string> = { B: "rota", D: "doblada", K: "anudada", NB: "atado de aguja", WB: "barra de madera", T: "torcida", TL: "borla", R: "deshilachada" };
export const LONG = ["L", "LL", "BL", "SP"];

// Estado mutable de la página: un solo objeto para que los módulos lo compartan.
// Los objetos de three.js y los datos existen desde iniciar(); antes de eso nadie los lee.
const listo = <T,>() => null as unknown as T;
export const S = {
  DATA: listo<Datos>(), MODEL: listo<Registro>(), current: null as Registro | null, view: "sala" as Vista, from: "sala" as Vista,
  renderer: listo<THREE.WebGLRenderer>(), camera: listo<THREE.PerspectiveCamera>(), controls: listo<OrbitControls>(),
  composer: listo<EffectComposer>(), renderPass: listo<RenderPass>(), bloomPass: listo<UnrealBloomPass>(), envTex: listo<THREE.Texture>(),
  needsRender: true, tween: null as Tween | null, busy: false,
  quality: "alto" as Calidad,
  full: new Map<string, Promise<Registro>>(), // registros completos (con cuerdas) ya pedidos a la API
  ctrl: listo<AbortController>(), alive: false, gen: 0, ro: null as ResizeObserver | null, // desmontaje
};
// Un registro completo, con sus cuerdas, desde la API (con caché).
export function getFull(k: string): Promise<Registro> {
  if (!S.full.has(k)) S.full.set(k, fetch(`/api/registros/${encodeURIComponent(k)}`).then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }).catch((e) => { S.full.delete(k); throw e; }));
  return S.full.get(k)!;
}
export const salaUrl = (rec: Rec | null) => "/sala" + (rec ? "/" + encodeURIComponent(nameOf(rec)) : "");
export const req = () => { S.needsRender = true; };
export const U = { uTime: { value: 0 } };
export const motion = () => $("#tg-motion").getAttribute("aria-pressed") === "true" && !RM.matches;

export function hash(s: string, seed = 0) {
  let h = 2166136261 ^ seed;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
export function rgbOf(code: string | null | undefined) {
  const c = code && S.DATA.colors[code];
  return c ? new THREE.Color().setRGB(c[0], c[1], c[2], SRGB) : null;
}
export const cssOf = (code: string) => { const c = S.DATA.colors[code]; return c ? `rgb(${c.map((v) => Math.round(v * 255)).join(",")})` : "#888"; };
export const famOf = (code: string | null | undefined) => (code && S.DATA.families[code]) || "sin color";
export const colorText = (c: Cuerda) => (c.cp ? `${c.cp} (${(c.c || []).map(famOf).join(" + ") || "sin color"})` : "sin color registrado");
export const nameOf = (r: Rec): string => (r.k === "QU1001" ? "QU1001" : r.kh || r.qu || r.k);
export const isValid = (r: Rec): boolean => !!r.m && r.m.p != null && r.m.p < 0.05 && r.k !== "QU1001";
export const byKey = (k: string) => S.DATA.records.find((r) => r.kh === k || r.qu === k || r.k === k);
export const announce = (t: string) => { $("#live").textContent = t; };
export function store(k: string, v?: string): string | null { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); return v; } catch (e) { return null; } }

function ease(k: number) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
export function flyCamera(pos: THREE.Vector3, target: THREE.Vector3, dur = 1100, done?: () => void) {
  const { camera, controls } = S;
  if (RM.matches || dur === 0) { camera.position.copy(pos); controls.target.copy(target); controls.update(); S.tween = null; req(); done && done(); return; }
  S.tween = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos.clone(), t1: target.clone(), start: performance.now(), dur, done };
}
export function stepTween(now: number) {
  const t = S.tween!, k = Math.min(1, (now - t.start) / t.dur), e = ease(k);
  S.camera.position.lerpVectors(t.p0, t.p1, e);
  S.controls.target.lerpVectors(t.t0, t.t1, e);
  if (k >= 1) { S.tween = null; t.done && t.done(); }
  req();
}

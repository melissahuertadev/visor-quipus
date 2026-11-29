// Portado de plataforma/explorador-clasico.html: se ejecuta cuando el contenido ya está en el DOM.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { escuchar } from "../../oyentes";
import type { Cuerda, Datos, Nudo, Registro, Resumen } from "../../museo/tipos";

// Vista clásica (portada de plataforma/explorador-clasico.html): esquema, franja enlazada y el 3D anterior.
type Rec = Registro | Resumen;
type Lado = "A" | "B";
type Modo = "none" | "stack" | "side";
interface InfoC { idx: number; rec?: string | null; top?: boolean; sub?: boolean; parent?: number | null }
interface EntradaC { cord: Cuerda; info: InfoC; top: THREE.Vector3; end: THREE.Vector3; len: number; dir: THREE.Vector3 }
type MallaPlano = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
interface QC { rec: Registro; group: THREE.Group; xs: number[]; width: number; pick: THREE.InstancedMesh; entries: EntradaC[]; lo: number; hi: number; cursor: MallaPlano; hover: MallaPlano }
interface Hotspot { n?: number; kind: string; which: Lado; cordIndex: number; range?: [number, number]; anchor: THREE.Vector3; title: string; html: string }
interface Vp { which: Lado; x: number; y: number; w: number; h: number; both?: boolean }
type Glifos = Record<string, [THREE.Matrix4, THREE.Color][]>;
type ConMalla = THREE.Object3D & { geometry?: THREE.BufferGeometry; material?: THREE.Material; userData: { sharedGeo?: boolean } };
export function iniciar() {
  const __ctrl = new AbortController(), __doc = escuchar(document, __ctrl.signal), __win = escuchar(window, __ctrl.signal);
  let vivo = true;
  const cache = new Map<string, Promise<Registro>>();
  const getFull = (k: string): Promise<Registro> => { if (!cache.has(k)) cache.set(k, fetch(`/api/registros/${encodeURIComponent(k)}`).then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })); return cache.get(k)!; };


const SRGB = THREE.SRGBColorSpace;
const ROLE_COLORS: Record<number, string> = { 1: "#c0392b", 2: "#d68910", 3: "#1f77b4", 4: "#17a589", 6: "#8e44ad", 7: "#2e4053" };
const ROLE_ORDER = [1, 2, 3, 4, 6, 7];
// Veredicto del loop de investigación (FINDINGS.md F14, F18).
const FINAL: Record<string, string> = { KH0494: "candidato condicional", KH0480: "candidato condicional", KH0131: "candidato condicional (pequeño)", KH0408: "candidato condicional", KH0321: "candidato condicional", KH0008: "curiosidad de color" };
const RM = matchMedia("(prefers-reduced-motion: reduce)");
const L = 10; // largo de una colgante

let DATA: Datos, MODEL: Registro, current: Registro;
let mode: Modo = "stack";                 // none | stack | side
let renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, controls: OrbitControls, sceneA: THREE.Scene, sceneB: THREE.Scene, envTex: THREE.Texture;
let A: QC = null as unknown as QC, B: QC | null = null;             // registros construidos: { rec, group, xs, width, pick, entries, window }
let hotspots: Hotspot[] = [];                  // { n, kind, which, anchor: Vector3 local, title, html, cordIndex }
let focus: { which: Lado; i: number } = { which: "A", i: 0 };   // cursor de teclado
let needsRender = true;
let openHs: number | null = null;

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector(s) as T;
const fmt = (x: number | null | undefined, d = 3) => (x == null ? "—" : Number(x).toFixed(d).replace(".", ","));
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c as "&"]!);
const req = () => { needsRender = true; };

// ---------- color ----------
// Los RGB de la tabla Ascher están en sRGB: se declaran como sRGB y three.js los pasa a lineal.
function rgbOf(code: string) {
  const c = DATA.colors[code];
  return c ? new THREE.Color().setRGB(c[0], c[1], c[2], SRGB) : new THREE.Color().setRGB(0.55, 0.55, 0.55, SRGB);
}
function cssOf(code: string) {
  const c = DATA.colors[code];
  return c ? `rgb(${c.map((v) => Math.round(v * 255)).join(",")})` : "#888";
}
const famOf = (code: string | null | undefined) => (code && DATA.families[code]) || "sin color";
const colorText = (c: Cuerda) => (c.cp ? `${c.cp} (${(c.c || []).map(famOf).join(" + ") || "sin color"})` : "sin color registrado");

const texCache: Record<string, THREE.CanvasTexture> = {};
function stripeTexture(codes: string[]) {
  const key = codes.join("+");
  if (texCache[key]) return texCache[key];
  const cv = document.createElement("canvas");
  cv.width = 8; cv.height = 64;
  const ctx = cv.getContext("2d")!;
  const h = 64 / (codes.length * 4);
  for (let i = 0; i < codes.length * 4; i++) { ctx.fillStyle = cssOf(codes[i % codes.length]); ctx.fillRect(0, i * h, 8, h + 1); }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = SRGB;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 6);
  return (texCache[key] = t);
}
// Relieve de torsión: crestas helicoidales en un mapa de normales; S y Z invierten la pendiente.
const twistCache: Record<string, THREE.CanvasTexture> = {};
function twistNormal(dir: string) {
  if (twistCache[dir]) return twistCache[dir];
  const N = 64, cv = document.createElement("canvas");
  cv.width = cv.height = N;
  const ctx = cv.getContext("2d")!, img = ctx.createImageData(N, N);
  const sgn = dir === "Z" ? -1 : 1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const ph = 2 * Math.PI * 3 * (x / N + sgn * y / N);
    const dh = Math.cos(ph) * 0.9;
    const nx = -dh, ny = -sgn * dh, nz = 1, l = Math.hypot(nx, ny, nz);
    const i = (y * N + x) * 4;
    img.data[i] = (nx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; img.data[i + 2] = (nz / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(30, 1);
  return (twistCache[dir] = t);
}
const exact = () => $<HTMLInputElement>("#exact").checked;
// Fibra: MeshPhysicalMaterial con sheen (algodón / camélido). «Color exacto»: sin luces ni tone mapping.
function fibreMaterial(opts: THREE.MeshPhysicalMaterialParameters, tw?: string): THREE.Material {
  if (exact()) return new THREE.MeshBasicMaterial({ ...opts, toneMapped: false });
  const m = new THREE.MeshPhysicalMaterial({ ...opts, roughness: 0.8, metalness: 0, sheen: 0.5, sheenRoughness: 0.7, sheenColor: new THREE.Color(1, 1, 1) });
  if (tw) { m.normalMap = twistNormal(tw); m.normalScale = new THREE.Vector2(0.8, 0.8); }
  return m;
}
function cordMaterial(codes: string[] | null | undefined, missing: boolean, tw?: string) {
  const opts = { transparent: missing, opacity: missing ? 0.35 : 1, depthWrite: !missing };
  const col = !codes || !codes.length ? { color: new THREE.Color().setRGB(0.6, 0.6, 0.6, SRGB) }
    : codes.length === 1 ? { color: rgbOf(codes[0]) } : { map: stripeTexture(codes) };
  return fibreMaterial({ ...opts, ...col }, tw);
}

// ---------- 3D ----------
function init3d() {
  const host = $("#scene");
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = SRGB;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.autoClear = false;
  host.appendChild(renderer.domElement);
  const cv = renderer.domElement;
  cv.tabIndex = 0;
  cv.setAttribute("role", "application");
  cv.setAttribute("aria-roledescription", "visor 3D");
  cv.setAttribute("aria-label", "Quipu en 3D. Flechas izquierda y derecha: recorrer cuerdas; arriba y abajo: cambiar entre el registro y Huánuco; Enter: abrir la anotación; más y menos: acercar o alejar.");
  const pm = new THREE.PMREMGenerator(renderer);
  envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  sceneA = makeScene(); sceneB = makeScene();
  camera = new THREE.PerspectiveCamera(40, 1, 0.1, 4000);
  controls = new OrbitControls(camera, cv);
  controls.enableDamping = !RM.matches;
  controls.addEventListener("change", req);
  const ro = new ResizeObserver(() => { if (!vivo) { ro.disconnect(); return; } sizeRenderer(); req(); }); ro.observe(host);
  cv.addEventListener("pointermove", onHover);
  cv.addEventListener("pointerleave", () => { $("#tip").hidden = true; });
  cv.addEventListener("click", onClick);
  cv.addEventListener("keydown", onKey);
  cv.addEventListener("focus", () => announce(true));
  (function loop() {
    if (!vivo) return;
    requestAnimationFrame(loop);
    if (tween) stepTween();
    const moved = controls.update();
    if (moved || needsRender) { needsRender = false; renderFrame(); }
  })();
}
function makeScene() {
  const s = new THREE.Scene();
  s.environment = envTex; s.environmentIntensity = 0.45;
  s.add(new THREE.HemisphereLight(0xffffff, 0x777777, 0.9));
  const d = new THREE.DirectionalLight(0xffffff, 1.4); d.position.set(20, 30, 40); s.add(d);
  return s;
}
function sizeRenderer() {
  const host = $("#scene");
  if (!vivo || !host) return;
  renderer.setSize(host.clientWidth, host.clientHeight, false);
}
// Rectángulos de vista en px CSS desde arriba a la izquierda. Lado a lado: dos vistas con la misma cámara.
function viewports(): Vp[] {
  const host = $("#scene"), w = host.clientWidth, h = host.clientHeight;
  if (mode !== "side" || !B) return [{ which: "A", x: 0, y: 0, w, h, both: mode === "stack" && !!B }];
  if (w < 760) { const hh = Math.floor(h / 2); return [{ which: "A", x: 0, y: 0, w, h: hh }, { which: "B", x: 0, y: hh, w, h: h - hh }]; }
  const hw = Math.floor(w / 2);
  return [{ which: "A", x: 0, y: 0, w: hw, h }, { which: "B", x: hw, y: 0, w: w - hw, h }];
}
function renderFrame() {
  const H = $("#scene").clientHeight;
  renderer.setScissorTest(false);
  renderer.clear();
  const vps = viewports();
  renderer.setScissorTest(vps.length > 1);
  for (const v of vps) {
    camera.aspect = v.w / Math.max(1, v.h);
    camera.updateProjectionMatrix();
    const by = H - v.y - v.h; // three cuenta desde abajo
    renderer.setViewport(v.x, by, v.w, v.h);
    renderer.setScissor(v.x, by, v.w, v.h);
    renderer.render(v.which === "A" ? sceneA : sceneB, camera);
    if (v.both) renderer.render(sceneB, camera);
  }
  placeOverlays(vps);
}

function clearScene(s: THREE.Scene) {
  for (let i = s.children.length - 1; i >= 0; i--) {
    const o = s.children[i] as ConMalla & { isLight?: boolean };
    if (o.isLight) continue;
    s.remove(o);
    o.traverse((n: ConMalla) => { if (n.geometry && !n.userData.sharedGeo) n.geometry.dispose(); if (n.material && !n.material.userData.keep) n.material.dispose(); });
  }
}

// Geometrías canónicas de los glifos (una InstancedMesh por tipo: pocas llamadas de dibujo).
const GLYPH: Record<string, THREE.BufferGeometry> = {
  simple: new THREE.CylinderGeometry(0.21, 0.21, 0.14, 12),   // nudo simple: disco inclinado S «\» o Z «/»
  eight: new THREE.TorusGeometry(0.12, 0.05, 6, 14),          // nudo en ocho: dos lazos
  ring: new THREE.TorusGeometry(0.2, 0.05, 6, 16),            // nudo largo: un anillo por vuelta
  one: new THREE.TorusGeometry(0.2, 0.08, 6, 12),             // valor 1 sin registro de nudos
  unit: new THREE.CylinderGeometry(0.2, 0.2, 1, 10),          // unidades sin registro (alto ∝ dígito)
  bead: new THREE.SphereGeometry(0.19, 10, 8),                // decenas y más sin registro
};
const LONG = ["L", "LL", "BL", "SP", "E", "EE"];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0);
function cordFrame(dir: THREE.Vector3) {
  // Marco de la cuerda: identidad para las verticales (así S y Z no se espejan); las subsidiarias giran poco.
  if (Math.abs(dir.y) > 0.999) return new THREE.Quaternion();
  return new THREE.Quaternion().setFromUnitVectors(DOWN, dir.clone().normalize());
}
function pushGlyph(K: Glifos, type: string, pos: THREE.Vector3, frame: THREE.Quaternion, ex: number, ey: number, ez: number, sx: number, sy: number, sz: number, ox: number, oy: number, oz: number, color: THREE.Color) {
  const local = new THREE.Matrix4().compose(_v.set(ox, oy, oz), _q.setFromEuler(_e.set(ex, ey, ez)), _s.set(sx, sy, sz));
  const m = new THREE.Matrix4().compose(pos, frame, new THREE.Vector3(1, 1, 1)).multiply(local);
  K[type].push([m, color]);
}
// Nudos registrados: glifo según la convención (simple S/Z, ocho, largo con un anillo por vuelta).
function realKnots(K: Glifos, knots: Nudo[], top: THREE.Vector3, dir: THREE.Vector3, len: number, color: THREE.Color, frame: THREE.Quaternion) {
  const seen: Record<number, number> = {};
  knots.forEach(([type, d, vt, turns]) => {
    // Nudos largos y en ocho van en las unidades; su knot_value_type es el valor (vueltas), no la potencia.
    const unitType = LONG.includes(type);
    if (unitType && !turns) turns = vt;
    const pos = unitType ? 0 : vt > 0 ? Math.round(Math.log10(vt)) : 0;
    const t = 0.9 - pos * 0.17;
    if (t < 0.12) return;
    const i = (seen[pos] = (seen[pos] || 0) + 1) - 1;
    const p = top.clone().add(dir.clone().multiplyScalar(len * t - 0.36 * i));
    const tilt = d === "S" ? 0.5 : d === "Z" ? -0.5 : 0;
    if (type === "S" || type === "TF" || type === "") pushGlyph(K, "simple", p, frame, 0, 0, tilt, 1, 1, 1, 0, 0, 0, color);
    else if (type === "E" || type === "EE") for (const dy of [0.11, -0.11]) pushGlyph(K, "eight", p, frame, 0, Math.PI / 2, tilt * 0.6, 1, 1, 1, 0, dy, 0, color);
    else {
      const n = Math.max(2, Math.min(turns || 2, 12));
      for (let j = 0; j < n; j++) pushGlyph(K, "ring", p, frame, Math.PI / 2 + tilt * 0.4, 0, 0, 1, 1, 1, 0, (j - (n - 1) / 2) * 0.1, 0, color);
    }
  });
}
// Sin registro de nudos: se dibujan desde el valor por posición decimal.
function valueKnots(K: Glifos, value: number | null, top: THREE.Vector3, dir: THREE.Vector3, len: number, color: THREE.Color, frame: THREE.Quaternion) {
  if (value == null) return;
  String(Math.round(value)).split("").reverse().map(Number).forEach((d, pos) => {
    if (d === 0) return;
    const t = 0.9 - pos * 0.17;
    if (t < 0.12) return;
    const base = top.clone().add(dir.clone().multiplyScalar(len * t));
    if (pos === 0) {
      if (d === 1) pushGlyph(K, "one", base, frame, 0, 0, 0, 1, 1, 1, 0, 0, 0, color);
      else pushGlyph(K, "unit", base, frame, 0, 0, 0, 1, 0.12 * d + 0.1, 1, 0, 0, 0, color);
    } else for (let i = 0; i < d; i++) pushGlyph(K, "bead", base.clone().add(dir.clone().multiplyScalar(-0.42 * i)), frame, 0, 0, 0, 1, 1, 1, 0, 0, 0, color);
  });
}

function labelTexture(text: string, bg: string, fg = "#fff") {
  const cv = document.createElement("canvas"), ctx = cv.getContext("2d")!;
  ctx.font = "600 40px Inter, sans-serif";
  const w = Math.ceil(ctx.measureText(text).width) + 24;
  cv.width = w; cv.height = 60;
  ctx.font = "600 40px Inter, sans-serif";
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, 60);
  ctx.fillStyle = fg; ctx.textBaseline = "middle"; ctx.fillText(text, 12, 32);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = SRGB;
  return { t, aspect: w / 60 };
}
function labelSprite(text: string, color: string) {
  const { t, aspect } = labelTexture(text, color);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, toneMapped: false }));
  sp.scale.set(aspect * 0.9, 0.9, 1);
  sp.renderOrder = 3;
  return sp;
}

// Construye un registro: tubos fusionados por material, nudos instanciados, cajas invisibles para elegir.
function buildQuipu(rec: Registro, highlight: boolean): QC {
  const g = new THREE.Group();
  const big = rec.cords.length > 400;
  const TS = big ? 10 : 20, RS = big ? 5 : 8;
  let x = 0, prevGroup: number | null = null;
  const xs: number[] = [];
  rec.cords.forEach((c, i) => {
    if (prevGroup !== null && c.g !== prevGroup) { const sp = rec.cords[i - 1].sp; x += 0.6 + (sp == null ? 0.8 : Math.min(4, sp * 0.4)); }
    xs.push(x); prevGroup = c.g; x += 1;
  });
  const width = Math.max(2, x);
  const pcMat = fibreMaterial({ color: rec.k === "QU1001" ? new THREE.Color().setRGB(0.56, 0.11, 0.17, SRGB) : new THREE.Color().setRGB(0.61, 0.56, 0.48, SRGB) }, "S");
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-1.5, 0, 0), new THREE.Vector3(width / 2, 0.15, 0), new THREE.Vector3(width + 0.5, 0, 0)]), Math.min(400, Math.ceil(width * 2)), 0.28, 10), pcMat));

  const buckets = new Map<string, { codes: string[]; tw?: string; missing: boolean; geos: THREE.BufferGeometry[] }>();   // material → geometrías
  const K: Glifos = { simple: [], eight: [], ring: [], one: [], unit: [], bead: [] };
  const marks: Record<"q" | "z", THREE.Vector3[]> = { q: [], z: [] }; // «?» vacío, «0» cero
  const entries: EntradaC[] = [];            // una caja por cuerda (colgantes y subsidiarias)
  const addCord = (cord: Cuerda, top: THREE.Vector3, dir: THREE.Vector3, len: number, radius: number, depth: number, info: InfoC): void => {
    const end = top.clone().add(dir.clone().multiplyScalar(len));
    let pts;
    if (info.top) pts = [top, top.clone().add(new THREE.Vector3(0, len * 0.55, -0.5)), end.clone().add(new THREE.Vector3(0, -0.4, -1.6))]; // cuerda superior: se pliega hacia atrás
    else pts = [top, top.clone().lerp(end, 0.5).add(new THREE.Vector3(0, 0, Math.sin((info.idx || 0) * 1.7) * 0.25)), end];
    const missing = cord.v == null;
    const key = (cord.c || []).join("+") + "|" + (cord.tw || "") + "|" + (missing ? "m" : "");
    if (!buckets.has(key)) buckets.set(key, { codes: cord.c, tw: cord.tw, missing, geos: [] });
    buckets.get(key)!.geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), depth ? Math.ceil(TS * 0.6) : TS, radius, RS, false));
    entries.push({ cord, info, top: top.clone(), end: pts[2].clone(), len, dir: dir.clone() });
    const col = (cord.c && cord.c.length ? rgbOf(cord.c[0]) : new THREE.Color(0.6, 0.6, 0.6)).multiplyScalar(0.72);
    const frame = cordFrame(dir);
    if (cord.kn && cord.kn.length) realKnots(K, cord.kn, top, dir, len, col, frame);
    else valueKnots(K, cord.v, top, dir, len, col, frame);
    // Un vacío no es cero: «?» para el vacío; «0» solo cuando el valor registrado es cero.
    if (missing) marks.q.push(pts[2].clone().add(dir.clone().multiplyScalar(0.6)));
    else if (cord.v === 0) marks.z.push(pts[2].clone().add(dir.clone().multiplyScalar(0.6)));
    (cord.s || []).forEach((s, i) => {
      if (depth > 3) return;
      const at = top.clone().add(dir.clone().multiplyScalar(len * (0.12 + 0.08 * i)));
      const sd = new THREE.Vector3(0.35 + 0.1 * i, -1, 0.15).normalize();
      addCord(s, at, sd, len * 0.72, radius * 0.8, depth + 1, { ...info, sub: true, parent: cord.o, idx: info.idx });
    });
  };
  rec.cords.forEach((c, i) => {
    const up = c.cl === "T" || c.cl === "TPA";
    addCord(c, new THREE.Vector3(xs[i], 0, 0), new THREE.Vector3(0, up ? 1 : -1, 0), up ? L * 0.6 : L, 0.13, 0, { idx: i, rec: rec.kh || rec.qu, top: up });
  });
  for (const b of buckets.values()) {
    const geo = b.geos.length === 1 ? b.geos[0] : mergeGeometries(b.geos, false);
    b.geos.forEach((x) => x !== geo && x.dispose());
    const mesh = new THREE.Mesh(geo, cordMaterial(b.codes, b.missing, b.tw));
    if (b.missing) mesh.renderOrder = 1;
    g.add(mesh);
  }
  const knotMat = exact() ? new THREE.MeshBasicMaterial({ toneMapped: false }) : new THREE.MeshPhysicalMaterial({ roughness: 0.75, sheen: 0.4, sheenRoughness: 0.7 });
  for (const [type, list] of Object.entries(K)) {
    if (!list.length) continue;
    const im = new THREE.InstancedMesh(GLYPH[type], knotMat, list.length);
    im.userData.sharedGeo = true;
    list.forEach(([m, c], i) => { im.setMatrixAt(i, m); im.setColorAt(i, exact() ? c.clone().multiplyScalar(1 / 0.72) : c); });
    im.instanceMatrix.needsUpdate = true; im.instanceColor!.needsUpdate = true;
    im.computeBoundingSphere();
    g.add(im);
  }
  for (const [kind, list] of Object.entries(marks)) {
    if (!list.length) continue;
    const { t, aspect } = labelTexture(kind === "q" ? "?" : "0", kind === "q" ? "#8a8f8c" : "#3d4a44");
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(aspect * 0.55, 0.55), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, transparent: true }), list.length);
    list.forEach((p, i) => im.setMatrixAt(i, _m.makeTranslation(p.x, p.y, p.z + 0.2)));
    im.computeBoundingSphere();
    g.add(im);
  }
  // Cajas invisibles alineadas con cada cuerda: elegir con el puntero cuesta 12 triángulos por cuerda.
  const pick = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ visible: false }), entries.length);
  entries.forEach((e, i) => {
    const mid = e.top.clone().lerp(e.end, 0.5), dv = e.end.clone().sub(e.top), l = dv.length();
    _q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv.normalize());
    pick.setMatrixAt(i, _m.compose(mid, _q, _s.set(e.info.sub ? 0.45 : 0.8, l, 0.6)));
  });
  pick.computeBoundingSphere();
  g.add(pick);

  // Ventana que coincide con el modelo (o todo el registro).
  let lo = 0, hi = rec.cords.length - 1;
  if (rec.m && rec.k !== "QU1001") { const rs = Object.values(rec.m!.roles); lo = Math.min(...rs.map((r) => r[0])); hi = Math.max(...rs.map((r) => r[1])); }
  if (highlight && rec.m) {
    ROLE_ORDER.forEach((role) => {
      const r = rec.m!.roles[role];
      if (!r) return;
      const x0 = xs[r[0]] - 0.45, x1 = xs[r[1]] + 0.45;
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, L + 1.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(ROLE_COLORS[role]), transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false }));
      plane.position.set((x0 + x1) / 2, -L / 2 - 0.2, -0.7);
      g.add(plane);
      const lab = labelSprite("G" + role, ROLE_COLORS[role]);
      lab.position.set((x0 + x1) / 2, 1.3, 0);
      g.add(lab);
    });
  }
  // Cursor de teclado.
  const cursor = new THREE.Mesh(new THREE.PlaneGeometry(0.95, L + 2.6), new THREE.MeshBasicMaterial({ color: 0xffd400, transparent: true, opacity: 0.38, depthWrite: false, toneMapped: false }));
  cursor.visible = false; cursor.position.z = -0.4; g.add(cursor);
  const hover = cursor.clone(); hover.material = cursor.material.clone(); hover.material.color.set(0xffffff); hover.material.opacity = 0.3; g.add(hover);
  return { rec, group: g, xs, width, pick, entries, lo, hi, cursor, hover };
}

function render3d(rec: Registro) {
  clearScene(sceneA); clearScene(sceneB);
  const hl = $<HTMLInputElement>("#hl").checked;
  A = buildQuipu(rec, hl);
  sceneA.add(A.group);
  B = null;
  if (mode !== "none" && rec.k !== "QU1001") { B = buildQuipu(MODEL, hl); sceneB.add(B.group); }
  layout();
  frameCamera();
  buildHotspots();
  renderStrip(rec);
  if (!$("#schem").hidden) renderSchematic();
  updateCursor();
  $("#legend").innerHTML = hl && rec.m
    ? ROLE_ORDER.map((r) => `<span><i style="background:${ROLE_COLORS[r]}"></i>G${r} · ${esc(DATA.groups[r].categoria.split(" (")[0])}</span>`).join("")
    : "";
  const side = mode === "side" && B;
  $("#tag-a").hidden = $("#tag-b").hidden = $("#divider").hidden = !side;
  $("#hint").classList.toggle("side", !!side);
  if (side) { $("#tag-a").textContent = rec.kh || rec.qu; $("#tag-b").textContent = "QU1001 · Huánuco 1549"; }
  req();
}
// Posición de cada grupo según el modo; lado a lado: ambas ventanas centradas en x = 0.
function layout() {
  const winA0 = A.xs[A.lo] - 1, winA1 = A.xs[A.hi] + 1;
  if (mode === "side" && B) {
    A.group.position.set(-(winA0 + winA1) / 2, 0, 0);
    B.group.position.set(-B.width / 2, 0, 0);
  } else {
    A.group.position.set(0, 0, 0);
    if (B) B.group.position.set(winA0 + 1, -(L + 6), 0);
  }
}
function frameCamera(animate = false) {
  let x0: number, x1: number, h = L + 3;
  const winA0 = A.xs[A.lo] - 1 + A.group.position.x, winA1 = A.xs[A.hi] + 1 + A.group.position.x;
  x0 = winA0; x1 = winA1;
  let asp = $("#scene").clientWidth / Math.max(1, $("#scene").clientHeight);
  if (B && mode === "side") {
    const half = B.width / 2 + 1; x0 = Math.min(x0, -half) - 1.5; x1 = Math.max(x1, half) + 1.5;
    asp = viewports()[0].w / Math.max(1, viewports()[0].h);
  } else if (B) { x1 = Math.max(x1, B.group.position.x + B.width); h = 2 * L + 9; }
  const w = x1 - x0, cx = (x0 + x1) / 2, cy = -h / 2 + 1.5;
  const kf = B && mode === "side" ? 1.32 : 1.45;
  const fit = Math.max((w / asp) * kf, h * kf) + 3;
  const dist = Math.min(fit, 260);
  // Registros enormes: se encuadra el comienzo de la ventana y el resto se ve con flechas o arrastrando.
  const cxx = fit > 260 ? x0 + (260 / 1.45) * asp / 2 : cx;
  setCamera(new THREE.Vector3(cxx, cy + 2, dist), new THREE.Vector3(cxx, cy, 0), animate);
}

// Animación de cámara (se salta con reduce-motion).
let tween: { p0: THREE.Vector3; t0: THREE.Vector3; p1: THREE.Vector3; t1: THREE.Vector3; start: number; dur: number } | null = null;
function setCamera(pos: THREE.Vector3, target: THREE.Vector3, animate: boolean) {
  if (!animate || RM.matches) { tween = null; camera.position.copy(pos); controls.target.copy(target); controls.update(); req(); return; }
  tween = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: target, start: performance.now(), dur: 450 };
}
function stepTween() {
  if (!tween) return;
  const k = Math.min(1, (performance.now() - tween.start) / tween.dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  camera.position.lerpVectors(tween.p0, tween.p1, e);
  controls.target.lerpVectors(tween.t0, tween.t1, e);
  req();
  if (k >= 1) tween = null;
}

// ---------- puntero ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function hitAt(e: MouseEvent) {
  const rect = renderer.domElement.getBoundingClientRect();
  const px = e.clientX - rect.left, py = e.clientY - rect.top;
  const v = viewports().find((r) => px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h);
  if (!v) return null;
  camera.aspect = v.w / v.h; camera.updateProjectionMatrix();
  ndc.set(((px - v.x) / v.w) * 2 - 1, -((py - v.y) / v.h) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const targets = v.which === "B" ? [B] : v.both ? [A, B] : [A];
  let best: { h: THREE.Intersection; Q: QC } | null = null;
  for (const Q of targets) {
    if (!Q) continue;
    const h = ray.intersectObject(Q.pick, false)[0];
    if (h && (!best || h.distance < best.h.distance)) best = { h, Q };
  }
  if (!best) return null;
  return { Q: best.Q, entry: best.Q.entries[best.h.instanceId!]!, px, py };
}
function cordLine(Q: QC, entry: EntradaC) {
  const { cord, info } = entry;
  const where = info.sub ? `subsidiaria de la cuerda ${esc(info.parent ?? "?")}` : `${info.top ? "cuerda superior" : "cuerda"} ${esc(cord.o ?? info.idx + 1)}`;
  return `${esc(Q.rec.kh || Q.rec.qu)} · ${where}<br>valor ${cord.v == null ? "vacío (no es cero)" : cord.v} · color ${esc(colorText(cord))}${cord.tw ? " · torsión " + esc(cord.tw) : ""}`;
}
function onHover(e: PointerEvent) {
  const hit = hitAt(e), tip = $("#tip");
  for (const Q of [A, B]) if (Q) Q.hover.visible = false;
  if (!hit) { tip.hidden = true; req(); return; }
  tip.innerHTML = cordLine(hit.Q, hit.entry);
  tip.style.left = hit.px + "px"; tip.style.top = hit.py + "px";
  tip.hidden = false;
  if (!hit.entry.info.sub) { hit.Q.hover.position.x = hit.Q.xs[hit.entry.info.idx]; hit.Q.hover.position.y = -L / 2; hit.Q.hover.visible = true; }
  req();
}
function onClick(e: MouseEvent) {
  const hit = hitAt(e);
  if (!hit) return;
  setFocus(hit.Q === B ? "B" : "A", hit.entry.info.idx);
}

// ---------- cursor de teclado ----------
const Qof = (w: Lado): QC | null => (w === "B" ? B : A);
function setFocus(which: Lado, i: number, speak = true) {
  const Q = Qof(which) || A;
  if (!Q) return;
  focus = { which: Q === B ? "B" : "A", i: Math.max(0, Math.min(Q.rec.cords.length - 1, i)) };
  updateCursor();
  ensureVisible();
  if (speak) announce();
}
function updateCursor() {
  for (const Q of [A, B]) if (Q) Q.cursor.visible = false;
  const Q = Qof(focus.which);
  if (!Q) return;
  if (focus.i >= Q.rec.cords.length) focus.i = 0;
  Q.cursor.position.set(Q.xs[focus.i], -L / 2, -0.4);
  Q.cursor.visible = true;
  document.querySelectorAll<HTMLElement>("#strip g[data-i] rect.fc").forEach((r) => r.setAttribute("stroke", "none"));
  if (focus.which === "A") {
    const r = document.querySelector<HTMLElement>(`#strip g[data-i="${focus.i}"] rect.fc`);
    if (r) { r.setAttribute("stroke", "var(--ink)"); r.scrollIntoView?.({ block: "nearest", inline: "nearest", behavior: RM.matches ? "auto" : "smooth" }); }
  }
  document.querySelectorAll<HTMLElement>("#schem .cg.focus").forEach((n) => n.classList.remove("focus"));
  const sg = document.querySelector<HTMLElement>(`#schem .cg[data-w="${focus.which}"][data-i="${focus.i}"]`);
  if (sg) { sg.classList.add("focus"); if (!$("#schem").hidden) sg.scrollIntoView?.({ block: "nearest", inline: "center", behavior: RM.matches ? "auto" : "smooth" }); }
  req();
}
function ensureVisible() {
  const Q = Qof(focus.which);
  if (!Q || !$("#schem").hidden) return;
  const p = new THREE.Vector3(Q.xs[focus.i], -L / 2, 0).add(Q.group.position);
  const v = viewports()[0];
  camera.aspect = v.w / v.h; camera.updateProjectionMatrix();
  const s = p.clone().project(camera);
  if (Math.abs(s.x) < 0.85 && Math.abs(s.y) < 0.95) return;
  const dx = p.x - controls.target.x;
  setCamera(camera.position.clone().add(new THREE.Vector3(dx, 0, 0)), controls.target.clone().add(new THREE.Vector3(dx, 0, 0)), true);
}
function roleOfIndex(rec: Registro, i: number) {
  if (!rec.m) return null;
  for (const [role, [a, b]] of Object.entries(rec.m!.roles)) if (i >= a && i <= b) return Number(role);
  return null;
}
function cordSentence(rec: Registro, i: number) {
  const c = rec.cords[i];
  const role = roleOfIndex(rec, i);
  const grp = role ? `grupo ${role} del modelo (${DATA.groups[role].categoria.split(" (")[0]})` : rec.m ? "fuera de los grupos del modelo" : "registro sin ventana evaluada";
  const subs = (c.s || []).length;
  return `${rec.kh || rec.qu}, cuerda ${c.o ?? i + 1} (${i + 1} de ${rec.cords.length}): ` +
    `${c.v == null ? "vacío, no es cero" : "valor " + c.v}; color ${colorText(c)}; ${grp}` +
    `${c.tw ? "; torsión " + c.tw : ""}${subs ? "; " + subs + (subs === 1 ? " subsidiaria" : " subsidiarias") : ""}.`;
}
function announce(intro = false) {
  const Q = Qof(focus.which);
  if (!Q) return;
  $("#live").textContent = (intro ? "Visor con foco. " : "") + cordSentence(Q.rec, focus.i) + (hsForCord(focus.which, focus.i) ? " Tiene anotación: pulsa Enter." : "");
}
function zoom(f: number) {
  const off = camera.position.clone().sub(controls.target).multiplyScalar(f);
  const l = off.length();
  if (l < 4 || l > 900) return;
  camera.position.copy(controls.target).add(off);
  controls.update(); req();
}
function onKey(e: KeyboardEvent) {
  const Q = Qof(focus.which);
  if (!Q) return;
  const k = e.key;
  if (k === "ArrowRight" || k === "ArrowLeft") { setFocus(focus.which, focus.i + (k === "ArrowRight" ? 1 : -1) * (e.shiftKey ? 10 : 1)); }
  else if (k === "Home" || k === "End") setFocus(focus.which, k === "Home" ? 0 : Q.rec.cords.length - 1);
  else if ((k === "ArrowDown" || k === "ArrowUp") && B) {
    // Cambia al otro registro conservando el grupo del modelo cuando se puede.
    const role = roleOfIndex(Q.rec, focus.i), O = focus.which === "A" ? B : A;
    const r = role && O.rec.m && O.rec.m!.roles[role];
    setFocus(focus.which === "A" ? "B" : "A", r ? r[0] : Math.min(focus.i, O.rec.cords.length - 1));
  }
  else if (k === "Enter" || k === " ") { openCordArticle(focus.which, focus.i); }
  else if (k === "+" || k === "=") zoom(0.82);
  else if (k === "-" || k === "_") zoom(1.22);
  else if (k === "Escape" && openHs) closeArticle();
  else return;
  e.preventDefault();
}

// ---------- anotaciones ----------
function roleArticle(rec: Registro, role: number) {
  const c = rec.m!.cats.find((x) => x.grupo_modelo === role);
  const r = rec.m!.roles[role];
  const isModel = rec.k === "QU1001";
  if (!c) return "";
  return `<p>${isModel ? "En la visita de 1549 este grupo registra" : "La firma alinea estas cuerdas con el grupo del modelo que registra"} <strong>${esc(c.categoria)}</strong> (bloque ${esc(c.bloque)}).</p>
    <dl><dt>Cuerdas</dt><dd>${esc(c.cuerdas[0])}–${esc(c.cuerdas[c.cuerdas.length - 1])} (${c.n}; modelo ${c.n_modelo})</dd>
    <dt>Suma</dt><dd>${c.suma}${isModel ? "" : " · modelo " + c.suma_modelo}</dd>
    <dt>Proporción</dt><dd>${fmt(c.proporcion * 100, 1)} % · modelo ${fmt(c.proporcion_modelo * 100, 1)} %</dd>
    <dt>Color dominante</dt><dd>${esc(c.color_dominante)}</dd>
    <dt>Coincide</dt><dd>${isModel ? "es el modelo" : c.coincide ? "✔ sí (±5 puntos)" : "✘ no (fuera de ±5 puntos)"}</dd></dl>
    ${isModel ? "" : `<p class="note">Que coincida la proporción no quiere decir que el registro cuente lo mismo: es una estructura compatible, no una lectura.</p>`}
    <p class="note">Posiciones ${r[0] + 1} a ${r[1] + 1} en el orden del registro.</p>`;
}
function closerArticle(rec: Registro, role: number) {
  const other = role === 6 ? 7 : 6;
  const c = rec.m!.cats.find((x) => x.grupo_modelo === role), o = rec.m!.cats.find((x) => x.grupo_modelo === other);
  const twin = c && o && c.suma === o.suma && c.suma > 0;
  return `<p>Huánuco cierra cada bloque con <strong>una sola cuerda de 500</strong>: grupo 6 (guerra y hamacas, estatal) y grupo 7 (agricultura en sus tierras, local). La firma premia que aquí también haya cierres de una cuerda y que valgan lo mismo («cierres gemelos»).</p>
    <dl><dt>Cuerdas en este cierre</dt><dd>${c ? c.n : "—"}${c && c.n === 1 ? " (una, como el modelo)" : " (el modelo tiene 1)"}</dd>
    <dt>Valor</dt><dd>${c ? c.suma : "—"}</dd><dt>El otro cierre (G${other})</dt><dd>${o ? o.suma + " en " + o.n + (o.n === 1 ? " cuerda" : " cuerdas") : "—"}</dd>
    <dt>Gemelos</dt><dd>${twin ? "✔ mismo valor" : "✘ valores distintos"}</dd></dl>
    ${roleArticle(rec, role)}`;
}
function missingArticle(rec: Registro, run: [number, number]) {
  const [a, b] = run;
  const role = roleOfIndex(rec, a);
  return `<p>${a === b ? "Esta cuerda no tiene valor registrado" : `Las cuerdas ${a + 1} a ${b + 1} no tienen valor registrado`}. <strong>Un vacío no es cero</strong>: puede ser una cuerda rota, un nudo ilegible o un dato no tomado.</p>
    <p>Por eso se dibuja translúcida, con «?» al pie y rayada en la franja. ${role ? `Cae en el grupo ${role} del modelo: la firma no suma vacíos, así que ese grupo se evalúa con lo que sí está registrado.` : "Queda fuera de los grupos del modelo."}</p>`;
}
function buildHotspots() {
  hotspots = [];
  const rec = A.rec;
  if (rec.m) {
    for (const role of ROLE_ORDER) {
      const r = rec.m!.roles[role];
      if (!r) continue;
      const closer = role === 6 || role === 7;
      const single = r[0] === r[1];
      const x = (A.xs[r[0]] + A.xs[r[1]]) / 2;
      hotspots.push({ kind: closer ? "closer" : "group", which: "A", cordIndex: r[0], range: r,
        anchor: closer && single ? new THREE.Vector3(x, -L - 0.6, 0.3) : new THREE.Vector3(x, 2.5, 0),
        title: closer ? `Cierre G${role}: ${DATA.groups[role].categoria.split(" (")[0]}` : `Grupo ${role}: ${DATA.groups[role].categoria.split(" (")[0]}`,
        html: closer ? closerArticle(rec, role) : roleArticle(rec, role) });
    }
  }
  // Vacíos en la ventana (corridas contiguas, hasta 4 marcadores).
  const runs: [number, number][] = [];
  for (let i = A.lo; i <= A.hi; i++) {
    if (rec.cords[i].v != null) continue;
    const last = runs[runs.length - 1];
    if (last && last[1] === i - 1) last[1] = i; else runs.push([i, i]);
  }
  runs.slice(0, 4).forEach((run) => {
    hotspots.push({ kind: "missing", which: "A", cordIndex: run[0], range: run,
      anchor: new THREE.Vector3((A.xs[run[0]] + A.xs[run[1]]) / 2, -L - 1.6, 0.3),
      title: run[0] === run[1] ? `Cuerda ${rec.cords[run[0]].o ?? run[0] + 1} vacía` : `Cuerdas ${run[0] + 1}–${run[1] + 1} vacías`,
      html: missingArticle(rec, run) + (runs.length > 4 && run === runs[3] ? `<p class="note">Hay ${runs.length} tramos vacíos en la ventana; se marcan los 4 primeros. La franja los muestra todos.</p>` : "") });
  });
  hotspots.forEach((h, i) => (h.n = i + 1));
  const host = $("#hotspots");
  host.innerHTML = hotspots.map((h) => `<button type="button" class="hs ${h.kind}" data-n="${h.n}" aria-expanded="false" aria-label="Anotación ${h.n}: ${esc(h.title)}">${h.n}</button>`).join("");
  host.querySelectorAll<HTMLElement>(".hs").forEach((b) => b.addEventListener("click", () => openArticle(Number(b.dataset.n))));
  host.hidden = !$<HTMLInputElement>("#annos").checked || !$("#schem").hidden;
  const list = $("#anno-list");
  if (list) list.innerHTML = annoListHtml();
}
function annoListHtml() {
  if (!hotspots.length) return `<p class="note">Este registro no tiene ventana evaluada ni vacíos que anotar.</p>`;
  return `<ol class="annos">${hotspots.map((h) => `<li><button type="button" data-n="${h.n}"><b>${h.n}</b><span>${esc(h.title)}</span></button></li>`).join("")}</ol>`;
}
function hsForCord(which: Lado, i: number) {
  return hotspots.find((h) => h.which === which && !!h.range && i >= h.range[0] && i <= h.range[1] && h.kind !== "group") || null;
}
const _p = new THREE.Vector3();
function placeOverlays(vps: Vp[]) {
  const host = $("#hotspots");
  if (!host.hidden && A) {
    const v = vps.find((r) => r.which === "A")!;
    camera.aspect = v.w / v.h; camera.updateProjectionMatrix();
    hotspots.forEach((h) => {
      const el = host.querySelector<HTMLElement>(`.hs[data-n="${h.n}"]`);
      if (!el) return;
      _p.copy(h.anchor).add(A.group.position).project(camera);
      const off = _p.z > 1 || Math.abs(_p.x) > 1.02 || Math.abs(_p.y) > 1.02;
      el.style.visibility = off ? "hidden" : "visible";
      if (!off) el.style.transform = `translate(${(v.x + (_p.x + 1) / 2 * v.w).toFixed(1)}px, ${(v.y + (1 - _p.y) / 2 * v.h).toFixed(1)}px)`;
    });
  }
  if (vps.length > 1) {
    const d = $("#divider"), b = vps[1];
    if (b.x > 0) Object.assign(d.style, { left: b.x + "px", top: "0", width: "1px", height: "100%" });
    else Object.assign(d.style, { left: "0", top: b.y + "px", width: "100%", height: "1px" });
    Object.assign($("#tag-a").style, { left: "8px", top: "8px" });
    Object.assign($("#tag-b").style, { left: b.x + 8 + "px", top: b.y + 8 + "px" });
  }
}
let lastFocusEl: HTMLElement | null = null;
function openArticle(n: number) {
  const h = hotspots.find((x) => x.n === n);
  if (!h) return;
  showArticle(h.n ?? n, h.title, h.html, "nav");
  openHs = n;
  document.querySelectorAll<HTMLElement>(".hs").forEach((b) => b.setAttribute("aria-expanded", String(Number(b.dataset.n) === n)));
  setFocus(h.which, h.cordIndex, false);
}
function showArticle(num: number | string, title: string, html: string, nav?: boolean | string) {
  if (!lastFocusEl || !$("#article").contains(document.activeElement)) lastFocusEl = document.activeElement as HTMLElement | null;
  const a = $("#article");
  a.innerHTML = `<div class="ah"><span class="num">${esc(num)}</span><h2 id="article-h">${esc(title)}</h2><button type="button" class="btn x" aria-label="Cerrar artículo">✕</button></div>${html}
    ${nav && hotspots.length > 1 ? `<div class="nav"><button type="button" class="btn" data-go="-1">← Anterior</button><button type="button" class="btn" data-go="1">Siguiente →</button></div>` : ""}`;
  a.hidden = false;
  a.querySelector<HTMLElement>(".x")!.onclick = closeArticle;
  a.querySelectorAll<HTMLElement>("[data-go]").forEach((b) => (b.onclick = () => openArticle((((openHs ?? 1) - 1 + Number(b.dataset.go) + hotspots.length) % hotspots.length) + 1)));
  a.querySelectorAll<HTMLElement>("[data-open-group]").forEach((b) => (b.onclick = () => { const g = hotspots.find((x) => x.kind !== "missing" && !!x.range && x.range[0] === Q0(Number(b.dataset.openGroup))); if (g && g.n != null) openArticle(g.n); }));
  a.querySelector<HTMLElement>("h2")!.setAttribute("tabindex", "-1");
  a.querySelector<HTMLElement>("h2")!.focus({ preventScroll: true });
}
const Q0 = (role: number) => (A && A.rec.m && A.rec.m!.roles[role] ? A.rec.m!.roles[role][0] : -1);
function closeArticle() {
  $("#article").hidden = true;
  openHs = null;
  document.querySelectorAll<HTMLElement>(".hs").forEach((b) => b.setAttribute("aria-expanded", "false"));
  if (lastFocusEl && document.contains(lastFocusEl)) lastFocusEl.focus({ preventScroll: true });
  lastFocusEl = null;
}
function openCordArticle(which: Lado, i: number) {
  const h = hsForCord(which, i);
  if (h && which === "A" && h.n != null) { openArticle(h.n); return; }
  const Q = Qof(which); if (!Q) return;
  const c = Q.rec.cords[i]!;
  const kn = (c.kn || []).map(([t, d, vt, tu]) => `${{ S: "simple", L: "largo", E: "en ocho", EE: "ocho doble", LL: "largo", TF: "simple", SP: "largo", BL: "largo" }[t] || t || "simple"}${d ? " " + d : ""}${LONG.includes(t) ? " · " + (tu || vt) + " vueltas" : " · ×" + vt}`);
  const role = roleOfIndex(Q.rec, i);
  showArticle("·", `Cuerda ${c.o ?? i + 1} · ${Q.rec.kh || Q.rec.qu}`, `<p>${esc(cordSentence(Q.rec, i))}</p>
    <dl><dt>Posición</dt><dd>${i + 1} de ${Q.rec.cords.length}</dd><dt>Valor</dt><dd>${c.v == null ? "vacío (no es cero)" : c.v}</dd>
    <dt>Color</dt><dd>${esc(colorText(c))}</dd><dt>Torsión</dt><dd>${esc(c.tw || "sin dato")}</dd>
    <dt>Grupo del registro</dt><dd>${esc(c.g ?? "—")}</dd><dt>Grupo del modelo</dt><dd>${role ? "G" + role : "—"}</dd>
    <dt>Subsidiarias</dt><dd>${(c.s || []).map((s) => (s.v == null ? "?" : s.v)).join(", ") || "ninguna"}</dd></dl>
    ${role && which === "A" ? `<button type="button" class="btn" data-open-group="${role}">Artículo del grupo ${role} →</button>` : ""}
    ${kn.length ? `<p class="note"><strong>Nudos registrados:</strong> ${esc(kn.join("; "))}.</p>` : `<p class="note">Sin registro de nudos: el 3D los dibuja desde el valor (dato inferido, no medido).</p>`}`, false);
}

// ---------- franja 2D enlazada ----------
function renderStrip(rec: Registro) {
  const el = $("#strip"), cords = rec.cords;
  const lo = A.lo, hi = A.hi;
  const roleOf: Record<number, number> = {};
  if (rec.m) for (const [role, [a, b]] of Object.entries(rec.m!.roles)) for (let i = a; i <= b; i++) roleOf[i] = Number(role);
  const cw = 16, x0 = 70, W = x0 + (hi - lo + 1) * cw + 10;
  let svg = `<svg width="${W}" height="88" role="img" aria-label="Franja de cuerdas: ${hi - lo + 1} cuerdas de la ventana con su color y valor">`;
  svg += `<defs><pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="var(--panel)"/><line x1="0" y1="0" x2="0" y2="4" stroke="var(--muted)" stroke-width="1.4"/></pattern></defs>`;
  svg += `<text class="lbl" x="4" y="16">Modelo</text><text class="lbl" x="4" y="44">Cuerdas</text><text class="lbl" x="4" y="76">Valor</text>`;
  for (let i = lo; i <= hi; i++) {
    const c = cords[i], x = x0 + (i - lo) * cw, role = roleOf[i];
    if (role) svg += `<rect x="${x}" y="6" width="${cw}" height="14" fill="${ROLE_COLORS[role]}" opacity="0.85"><title>Grupo ${role} del modelo</title></rect>`;
    const fill = c.v == null ? "url(#hatch)" : (c.c && c.c.length ? cssOf(c.c[0]) : "#999");
    const fill2 = c.c && c.c.length > 1 ? cssOf(c.c[1]) : null;
    svg += `<g data-i="${i}"><rect class="fc" x="${x + 1}" y="26" width="${cw - 2}" height="30" fill="${fill}" stroke="none" stroke-width="2"/>`;
    if (fill2 && c.v != null) svg += `<rect x="${x + 1}" y="41" width="${cw - 2}" height="15" fill="${fill2}"/>`;
    svg += `<title>Cuerda ${c.o ?? "?"} · ${c.v == null ? "vacío (no es cero)" : "valor " + c.v} · ${esc(colorText(c))}${c.tw ? " · torsión " + c.tw : ""}</title></g>`;
    svg += `<text x="${x + cw / 2}" y="76" text-anchor="middle">${c.v == null ? "?" : c.v > 999 ? Math.round(c.v / 1000) + "k" : c.v}</text>`;
  }
  el.innerHTML = svg + `</svg>`;
  el.querySelectorAll<HTMLElement>("g[data-i]").forEach((g) => {
    const i = Number(g.dataset.i);
    g.addEventListener("pointerenter", () => { A.hover.position.set(A.xs[i], -L / 2, -0.4); A.hover.visible = true; req(); });
    g.addEventListener("pointerleave", () => { A.hover.visible = false; req(); });
    g.addEventListener("click", () => setFocus("A", i));
  });
}

// ---------- vista esquemática (estilo Ascher) ----------
const LEVEL_Y = (pos: number) => 128 - pos * 26; // unidades abajo, potencias mayores arriba
function schemRow(Q: QC, which: Lado, y0: number) {
  const rec = Q.rec, cw = 18, X0 = 64;
  let gx = 0, prev: number | null = null;
  const xs = rec.cords.map((c, i) => { if (prev !== null && c.g !== prev) gx += 8; prev = c.g; return X0 + i * cw + gx; });
  const W = xs[xs.length - 1] + 40;
  let s = `<g transform="translate(0 ${y0})">`;
  s += `<text class="lbl" x="4" y="-8">${esc(rec.kh || rec.qu)}${rec.k === "QU1001" ? " · Huánuco 1549" : ""}</text>`;
  ["10⁰", "10¹", "10²", "10³", "10⁴"].forEach((t, p) => { s += `<line x1="${X0 - 10}" x2="${W}" y1="${LEVEL_Y(p)}" y2="${LEVEL_Y(p)}" stroke="var(--line)" stroke-dasharray="2 4"/><text x="18" y="${LEVEL_Y(p) + 3}">${t}</text>`; });
  if (rec.m && $<HTMLInputElement>("#hl").checked) for (const role of ROLE_ORDER) {
    const r = rec.m!.roles[role]; if (!r) continue;
    s += `<rect x="${xs[r[0]] - 8}" y="4" width="${xs[r[1]] - xs[r[0]] + 16}" height="10" fill="${ROLE_COLORS[role]}" opacity=".85"/><text class="ink" x="${xs[r[0]] - 6}" y="12" style="fill:#fff;font-weight:600">G${role}</text>`;
  }
  s += `<line x1="${X0 - 14}" x2="${W}" y1="22" y2="22" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/>`;
  rec.cords.forEach((c, i) => {
    const x = xs[i], miss = c.v == null, y1 = 22, y2 = 150;
    const col = c.c && c.c.length ? cssOf(c.c[0]) : "#999";
    s += `<g class="cg" data-w="${which}" data-i="${i}"><rect class="hit" x="${x - 8}" y="18" width="16" height="200" fill="transparent"/>`;
    s += `<line x1="${x}" x2="${x}" y1="${y1}" y2="${y2}" stroke="var(--muted)" stroke-width="6" opacity=".35"${miss ? ' stroke-dasharray="4 3"' : ""}/>`;
    s += `<line x1="${x}" x2="${x}" y1="${y1}" y2="${y2}" stroke="${col}" stroke-width="4"${miss ? ' stroke-dasharray="4 3"' : ""}/>`;
    if (c.c && c.c.length > 1) s += `<line x1="${x}" x2="${x}" y1="${y1}" y2="${y2}" stroke="${cssOf(c.c[1])}" stroke-width="4" stroke-dasharray="5 5"/>`;
    // Nudos: simple = punto con barra S «\» o Z «/»; largo = barra con una raya por vuelta; ocho = «8».
    const knots = c.kn && c.kn.length ? c.kn : c.v ? String(Math.round(c.v)).split("").reverse().flatMap((d, p) => (p === 0 ? (Number(d) ? [[Number(d) === 1 ? "E" : "L", "", Number(d), Number(d)]] : []) : Array(Number(d)).fill(["S", "", Math.pow(10, p), 0]))) : [];
    const seen: Record<number, number> = {};
    knots.forEach(([t, d, vt, tu]) => {
      const unit = LONG.includes(t), p = unit ? 0 : vt > 0 ? Math.round(Math.log10(vt)) : 0;
      if (p > 4) return;
      const k = (seen[p] = (seen[p] || 0) + 1) - 1, y = LEVEL_Y(p) - k * 6;
      if (t === "E" || t === "EE") s += `<circle cx="${x}" cy="${y - 2.5}" r="2.3" fill="none" stroke="var(--ink)" stroke-width="1.4"/><circle cx="${x}" cy="${y + 2.5}" r="2.3" fill="none" stroke="var(--ink)" stroke-width="1.4"/>`;
      else if (unit) { const n = Math.max(2, Math.min(tu || vt || 2, 12)), hh = n * 2.4 + 2; s += `<rect x="${x - 3}" y="${y - hh / 2}" width="6" height="${hh}" rx="2" fill="var(--ink)"/>`; for (let j = 1; j < n; j++) s += `<line x1="${x - 3}" x2="${x + 3}" y1="${y - hh / 2 + 1 + j * 2.4}" y2="${y - hh / 2 + 1 + j * 2.4}" stroke="var(--panel)" stroke-width=".8"/>`; }
      else { s += `<circle cx="${x}" cy="${y}" r="2.6" fill="var(--ink)"/>`; if (d === "S" || d === "Z") s += `<line x1="${x - 4}" x2="${x + 4}" y1="${d === "S" ? y - 4 : y + 4}" y2="${d === "S" ? y + 4 : y - 4}" stroke="var(--ink)" stroke-width="1.2"/>`; }
    });
    (c.s || []).forEach((sb, j) => { const yy = 40 + j * 12; s += `<line x1="${x}" y1="${yy}" x2="${x + 7}" y2="${yy + 14}" stroke="${sb.c && sb.c.length ? cssOf(sb.c[0]) : "#999"}" stroke-width="2"/>`; });
    s += `<text class="ink" x="${x}" y="${y2 + 12}" text-anchor="middle">${miss ? "?" : c.v === 0 ? "0" : ""}</text>`;
    s += `<text x="${x + 3}" y="${y2 + 18}" transform="rotate(90 ${x + 3} ${y2 + 18})">${miss ? "vacío" : c.v}</text>`;
    s += `<text x="${x - 6}" y="${y2 + 18}" transform="rotate(90 ${x - 6} ${y2 + 18})" style="fill:var(--ink)">${esc(c.cp || "—")}</text>`;
    s += `<title>${esc(cordSentence(rec, i))}</title></g>`;
  });
  return { svg: s + `</g>`, W };
}
function renderSchematic() {
  const el = $("#schem");
  const rows = [schemRow(A, "A", 30)];
  if (B) rows.push(schemRow(B, "B", 290));
  const W = Math.max(...rows.map((r) => r.W)), H = B ? 540 : 280;
  el.innerHTML = `<svg width="${W}" height="${H}" aria-hidden="true">${rows.map((r) => r.svg).join("")}</svg>`;
  el.setAttribute("aria-label", `Diagrama esquemático de ${A.rec.kh || A.rec.qu}${B ? " y de QU1001" : ""}: cuerdas como líneas verticales, nudos por posición decimal, código de color bajo cada cuerda. Usa las flechas para recorrer las cuerdas.`);
  el.querySelectorAll<HTMLElement>(".cg").forEach((g) => g.addEventListener("click", () => setFocus((g.dataset.w || "A") as Lado, Number(g.dataset.i))));
  updateCursor();
  // Lleva la ventana evaluada a la vista.
  const g0 = el.querySelector<HTMLElement>(`.cg[data-w="A"][data-i="${A.lo}"]`);
  if (g0) el.scrollLeft = Math.max(0, (g0 as unknown as SVGGraphicsElement).getBBox().x - 60);
}
function setSchematic(on: boolean) {
  $("#schem").hidden = !on;
  $("#scene").style.visibility = on ? "hidden" : "visible";
  $("#hotspots").hidden = on || !$<HTMLInputElement>("#annos").checked;
  $("#legend").style.display = on ? "none" : "";
  $("#hint").style.display = on ? "none" : "";
  $("#divider").style.display = on ? "none" : "";
  $("#tag-a").style.display = $("#tag-b").style.display = on ? "none" : "";
  if (on) { renderSchematic(); $("#schem").focus({ preventScroll: true }); } else { sizeRenderer(); req(); }
}

// ---------- ficha ----------
function provPanel(rec: Registro) {
  const pre = (rec.alias || "").match(/^[A-Z]+/);
  const who = pre ? ({ AS: "Marcia y Robert Ascher", UR: "Gary Urton y base de Harvard" }[pre[0]] || pre[0]) : "sin dato";
  let S = 0, Z = 0, K = 0, miss = 0;
  rec.cords.forEach((c) => { if (c.tw === "S") S++; if (c.tw === "Z") Z++; K += (c.kn || []).length; if (c.v == null) miss++; });
  const scheme = `<dt>Qué ves</dt><dd>Reconstrucción esquemática desde los datos, no un escaneo: largo de cuerdas, caída y espaciado son convenciones del visor; colores, valores, torsión y nudos son datos del registro (si no hay nudos registrados, se dibujan desde el valor).</dd>`;
  if (rec.k === "QU1001") return `<dl class="prov"><dt>Qué es</dt><dd>Reconstrucción moderna (Alejo Rojas) del quipu leído en la visita de 1549 a los chupaychu de Huánuco. No es un quipu arqueológico.</dd><dt>Datos</dt><dd>Valores y códigos Ascher de la ficha oficial; espaciado ilustrativo; los colores son elecciones de la reconstrucción.</dd>${scheme}</dl>`;
  return `<dl class="prov">
    <dt>Procedencia</dt><dd>${esc(rec.prov || "sin dato en el corpus")}</dd>
    <dt>Institución que lo custodia</dt><dd>${esc(rec.mus || "sin dato")}</dd>
    <dt>Registro</dt><dd>${esc(rec.alias || "—")} · ${esc(who)}</dd>
    <dt>Datos</dt><dd>Open Quipu, edición Medium (OKR 2.1.0, MIT) · torsión S ${S} / Z ${Z} · ${K} nudos registrados · ${miss} cuerdas sin valor</dd>
    ${scheme}
    <dt>Comunidad de origen</dt><dd>Sin dato. Las etiquetas de Local Contexts (TK/BC) las asigna la comunidad; este espacio queda reservado.</dd>
  </dl>`;
}
function pillFor(r: Rec) {
  if (r.k === "QU1001") return `<span class="pill na">modelo</span>`;
  if (!r.m) return `<span class="pill na">no evaluado</span>`;
  return r.m.p != null && r.m.p < 0.05 ? `<span class="pill ok">p ${fmt(r.m.p, 3)}</span>` : `<span class="pill no">p ${fmt(r.m.p, 2)}</span>`;
}
function renderList() {
  const q = $<HTMLInputElement>("#q").value.trim().toLowerCase(), f = $<HTMLInputElement>("#filtro").value;
  const items = DATA.records.filter((r) => {
    if (r.k !== "QU1001") {
      if (f === "validados" && !(r.m && r.m.p != null && r.m.p < 0.05)) return false;
      if (f === "evaluados" && !r.m) return false;
    }
    if (!q) return true;
    return [r.k, r.kh, r.qu, r.prov, r.alias].some((v) => v && String(v).toLowerCase().includes(q));
  });
  $("#records").innerHTML = items.map((r) => `
    <li tabindex="0" data-k="${esc(r.k)}" aria-current="${current && current.k === r.k}">
      <span class="rk">${r.k === "QU1001" ? "★" : r.rank ? "#" + r.rank : "·"}</span>
      <span class="nm">${esc(r.kh || r.qu)}</span>
      <span class="sc">${r.m ? fmt(r.m.score) : ""}</span>
      <span class="sub">${FINAL[r.kh || ""] ? `<span class="pill ok">${esc(FINAL[r.kh || ""])}</span> ` : ""}${pillFor(r)} ${esc(r.prov || (r.k === "QU1001" ? "Huánuco, 1549" : "sin procedencia"))} · ${(r as Rec).cords?.length ?? r.n} cuerdas</span>
    </li>`).join("");
}
function propChart(rec: Registro) {
  const cats = rec.m!.cats;
  const W = 340, H = 150, pad = 26, bw = (W - pad - 8) / cats.length;
  const max = Math.max(...cats.map((c) => Math.max(c.proporcion, c.proporcion_modelo)), 0.25);
  const y = (v: number) => H - 20 - (v / max) * (H - 36);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Proporción de cada grupo: registro frente al modelo">`;
  [0, 0.1, 0.2, 0.3].filter((t) => t <= max).forEach((t) => { s += `<line class="axis" x1="${pad}" x2="${W - 4}" y1="${y(t)}" y2="${y(t)}"/><text x="2" y="${y(t) + 3}">${Math.round(t * 100)}%</text>`; });
  cats.forEach((c, i) => {
    const x = pad + i * bw + 4;
    s += `<rect x="${x}" y="${y(c.proporcion_modelo)}" width="${bw / 2 - 4}" height="${H - 20 - y(c.proporcion_modelo)}" fill="var(--line)"/>`;
    s += `<rect x="${x + bw / 2 - 3}" y="${y(c.proporcion)}" width="${bw / 2 - 4}" height="${H - 20 - y(c.proporcion)}" fill="${ROLE_COLORS[c.grupo_modelo]}"/>`;
    s += `<text x="${x + bw / 2 - 6}" y="${H - 6}">G${c.grupo_modelo}</text>`;
  });
  return s + `</svg><p class="note">Gris: proporción en Huánuco (800 : 700 : 800 : 580 : 500 : 500). Color: proporción en este registro.</p>`;
}
function matrixFor(rec: Rec) { const c = DATA.matriz && DATA.matriz.candidatos; return c ? c.find((x) => x.kh === rec.kh) : null; }
const KEYS = `<p class="keys">Teclado en el visor: <kbd>←</kbd> <kbd>→</kbd> cuerda a cuerda (<kbd>⇧</kbd> de 10 en 10), <kbd>↑</kbd> <kbd>↓</kbd> registro / Huánuco, <kbd>Enter</kbd> anotación, <kbd>+</kbd> <kbd>−</kbd> zoom, <kbd>Esc</kbd> cierra.</p>`;
function renderDetail(rec: Registro) {
  const d = $("#detail");
  const reason: Record<string, string> = { "menos de 6 grupos": "tiene menos de 6 grupos registrados, y la firma necesita 6.",
    "grupos con valores vacíos": "todas sus ventanas tienen algún grupo con un valor vacío; un vacío no es cero, así que no se suma." };
  let h = `<div><h2>${esc(rec.kh || rec.qu)}</h2>
    <div class="meta">${esc(rec.qu)}${rec.alias ? " · " + esc(rec.alias) : ""}<br>${esc(rec.prov || "sin procedencia")} · ${esc(rec.mus || "")}<br>${rec.cords.length} cuerdas de nivel 1</div></div>`;
  const annos = `<div><h3>Anotaciones</h3><div id="anno-list"></div>${KEYS}</div>`;
  if (!rec.m) {
    h += `<p class="note"><strong>No evaluado:</strong> ${esc(reason[rec.st || ""] || rec.st)}</p>`;
    if (rec.seq) h += `<p class="note">Secuencia (canal secundario): ${fmt((rec.seq as { score: number }).score)}</p>`;
    h += annos + `<div><h3>Procedencia y datos</h3>${provPanel(rec)}</div>`;
    d.innerHTML = h; return;
  }
  const m = rec.m;
  h += `<div class="kv">
    <div><small>Puntaje</small><b>${fmt(m.score)}</b><div class="bar"><i style="width:${m.score * 100}%"></i></div></div>
    <div><small>p contra mezcla</small><b>${m.p == null ? "—" : fmt(m.p)}</b><small>${rec.k === "QU1001" ? "modelo" : m.p == null ? "mezclas insuficientes: no se prueba" : m.p < 0.05 ? "supera a sus mezclas" : "las mezclas lo alcanzan"}</small></div>
    <div><small>Bloques</small><b>${m.est}/${m.loc}</b><small>Huánuco 2000/1880</small></div>
  </div>
  <div class="kv"><div><small>Estructura</small><b>${fmt(m.st, 2)}</b></div><div><small>Patrones</small><b>${fmt(m.pa, 2)}</b></div><div><small>Color</small><b>${fmt(m.co, 2)}</b></div></div>`;
  const mx = matrixFor(rec);
  if (mx) h += `<div class="attk">Ataques: <b>${mx.ataques_superados} de ${mx.ataques_total}</b> · Punto débil: ${esc(mx.punto_debil)} · <a href="/validacion#matriz">ver la matriz</a></div>`;
  h += annos;
  const ok = m.cats.filter((c) => c.coincide).length;
  h += `<div><h3>Categorías del modelo · ${ok} de 6 coinciden</h3><div class="tbl"><table class="cats">
    <tr><th></th><th>Grupo y categoría</th><th>Suma</th><th>Cuerdas</th></tr>` +
    m.cats.map((c) => `<tr>
      <td class="mk ${c.coincide ? "y" : "n"}">${c.coincide ? "✔" : "✘"}<span class="sr">${c.coincide ? "coincide" : "no coincide"}</span></td>
      <td><span class="swatch" style="background:${ROLE_COLORS[c.grupo_modelo]}"></span>G${c.grupo_modelo} · ${esc(c.categoria)}<br><span class="note">${esc(c.bloque)} · color ${esc(c.color_dominante)} · cuerdas ${esc(c.cuerdas.slice(0, 8).join(", "))}${c.cuerdas.length > 8 ? "…" : ""}</span></td>
      <td class="n">${c.suma}<br><span class="note">${fmt(c.proporcion * 100, 1)}% · mod. ${fmt(c.proporcion_modelo * 100, 1)}%</span></td>
      <td class="n">${c.n} / ${c.n_modelo}</td></tr>`).join("") +
    `</table></div><p class="note">Coincide si la proporción del grupo queda a ±5 puntos de la del modelo. Disposición: ${esc(m.lay)}.</p></div>`;
  h += `<div><h3>Proporciones</h3>${propChart(rec)}</div>`;
  h += `<div><h3>Procedencia y datos</h3>${provPanel(rec)}</div>`;
  h += `<p class="note">¿Puede ser casualidad? Mezclas, modelos falsos y la matriz de ocho ataques están en <a href="/validacion">¿Es casualidad?</a></p>`;
  d.innerHTML = h;
}

async function select(k: string, push = true) {
  const resumen = DATA.records.find((r) => r.k === k) || DATA.records[1];
  const rec = resumen.cords ? resumen : await getFull(resumen.k);
  if (!vivo) return;
  current = rec as Registro;
  closeArticle();
  $("#stage-title").textContent = `${rec.kh || rec.qu}${FINAL[rec.kh || ""] ? " · " + FINAL[rec.kh || ""] : rec.rank ? " · puesto por puntaje " + rec.rank : ""}`;
  renderDetail(rec as Registro);
  focus = { which: "A", i: 0 };
  render3d(rec as Registro);
  focus.i = A.lo;
  updateCursor();
  document.querySelectorAll<HTMLElement>("#records li").forEach((li) => li.setAttribute("aria-current", String(li.dataset.k === k)));
  if (push) { try { history.replaceState(null, "", "/clasico#" + (rec.kh || rec.qu)); } catch (e) {} }
}
function setMode(m: Modo) {
  mode = m;
  document.querySelectorAll<HTMLElement>(".seg button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === m)));
  if (focus.which === "B" && m === "none") focus = { which: "A", i: A ? A.lo : 0 };
  if (current) render3d(current);
}

// ---------- recorrido guiado ----------
const TOUR: { k: string; mode: Modo; t: string; p: string; link?: [string, string] }[] = [
  { k: "QU1001", mode: "stack", t: "El modelo", p: "QU1001: la reconstrucción del quipu de Huánuco de 1549. Dos bloques: servicios estatales (800 + 700) + 500 = 2.000 y locales (800 + 580) + 500 = 1.880. Cada banda de color es un grupo del modelo; los marcadores numerados abren su artículo." },
  { k: "KH0494", mode: "stack", t: "KH0494 · Incahuasi", p: "El candidato más robusto: supera a sus mezclas y a casi todos los modelos falsos. Debajo, Huánuco para comparar. La franja inferior muestra cada cuerda de la ventana con su color y su valor; «?» es un vacío, nunca un cero. Con el foco en el visor, las flechas recorren las cuerdas." },
  { k: "KH0008", mode: "side", t: "KH0008 · curiosidad de color", p: "Lado a lado con Huánuco, con la cámara compartida. Supera a sus mezclas, pero lo que lo distingue es el color de los grupos, no las sumas: sin el color fino deja de superarlas. Quedó fuera del top 5 tras la revisión arqueológica: no tiene procedencia y sus grupos no vienen del espaciado." },
  { k: "KH0480", mode: "side", t: "KH0480 · Pachacamac", p: "Resiste el color grueso y la mezcla por grupos; su especificidad queda en el límite. Es parte de un objeto compuesto del museo de Berlín. Los marcadores G6 y G7 explican sus cierres." },
  { k: "KH0494", mode: "stack", t: "¿Es casualidad?", p: "Hay más coincidencias que en las mezclas al azar (9 frente a 4,3). Pero 20 modelos falsos con las mismas sumas en otro orden dan un exceso parecido: la regularidad es de los quipus en general.", link: ["/validacion", "Ver mezclas y modelos falsos"] },
  { k: "KH0494", mode: "stack", t: "Ocho ataques", p: "Cada candidato con su punto débil: ninguno resiste los ocho ataques. Por eso los presentamos como candidatos condicionales, no como un top 5 cerrado. La ficha de cada candidato resume sus ataques.", link: ["/validacion#matriz", "Ver la matriz de ataques"] },
  { k: "KH0494", mode: "side", t: "Lo que no afirmamos", p: "Una coincidencia es una estructura compatible, no una traducción. Lo poco que parece propio de Huánuco depende de colores que no están en el testimonio de 1549. Prueba la vista esquemática para leer los nudos sin el 3D.", link: ["/validacion", "Leer la validación completa"] },
];
function showTour(i: number) {
  const box = $("#tour");
  if (i < 0 || i >= TOUR.length) { box.hidden = true; return; }
  const st = TOUR[i];
  if (st.mode !== mode) { mode = st.mode; document.querySelectorAll<HTMLElement>(".seg button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode))); }
  const rec = DATA.records.find((r) => r.kh === st.k || r.k === st.k);
  if (rec) {
    if (!document.querySelector<HTMLElement>(`#records li[data-k="${CSS.escape(rec.k)}"]`)) { $<HTMLInputElement>("#filtro").value = "todos"; $<HTMLInputElement>("#q").value = ""; renderList(); }
    select(rec.k);
  }
  box.innerHTML = `<h2 id="tour-h">${esc(st.t)}</h2><p>${esc(st.p)}${st.link ? ` <a href="${st.link[0]}">${esc(st.link[1])} →</a>` : ""}</p><div class="row"><span class="n">${i + 1} / ${TOUR.length}</span>
    <button type="button" id="tour-prev" ${i === 0 ? "disabled" : ""}>Anterior</button>
    <button type="button" id="tour-next">${i === TOUR.length - 1 ? "Terminar" : "Siguiente"}</button>
    <button type="button" id="tour-x" aria-label="Cerrar recorrido">✕</button></div>`;
  box.hidden = false;
  $("#tour-prev").onclick = () => showTour(i - 1);
  $("#tour-next").onclick = () => showTour(i + 1);
  $("#tour-x").onclick = () => { showTour(-1); $("#tour-btn").focus(); };
  $("#tour-next").focus({ preventScroll: true });
}

// ---------- arranque ----------
async function start() {
  const getJ = (u: string) => fetch(u).then((r) => { if (!r.ok) throw new Error(u + ": HTTP " + r.status); return r.json(); });
  const [cat, resumenes, matriz, modelo] = await Promise.all([getJ("/api/catalogo"), getJ("/api/registros?filtro=todos"), getJ("/api/matriz"), getFull("QU1001")]);
  if (!vivo) return;
  DATA = { ...cat, matriz, records: resumenes.map((r: Resumen) => (r.k === "QU1001" ? modelo : r)) };
  MODEL = modelo;
  init3d();
  sizeRenderer();
  renderList();
  const h = decodeURIComponent((location.hash || "").slice(1));
  const fromHash = h && DATA.records.find((r) => r.kh === h || r.qu === h || r.k === h);
  if (fromHash && !document.querySelector<HTMLElement>(`#records li[data-k="${CSS.escape(fromHash.k)}"]`)) { $<HTMLInputElement>("#filtro").value = "todos"; renderList(); }
  select(fromHash ? fromHash.k : DATA.records[1].k, false);
  $("#records").addEventListener("click", (e) => { const li = (e.target as HTMLElement).closest("li"); if (li && li.dataset.k) select(li.dataset.k); });
  $("#records").addEventListener("keydown", (e) => {
    const li = (e.target as HTMLElement).closest("li"); if (!li) return;
    if (e.key === "Enter" && li.dataset.k) select(li.dataset.k);
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") { const n = (e.key === "ArrowDown" ? li.nextElementSibling : li.previousElementSibling) as HTMLElement | null; if (n) { n.focus(); e.preventDefault(); } }
  });
  $("#q").addEventListener("input", renderList);
  $("#filtro").addEventListener("change", renderList);
  document.querySelectorAll<HTMLElement>(".seg button").forEach((b) => b.addEventListener("click", () => setMode((b.dataset.mode || "stack") as Modo)));
  $("#hl").addEventListener("change", () => render3d(current));
  $("#exact").addEventListener("change", () => render3d(current));
  $("#annos").addEventListener("change", () => { $("#hotspots").hidden = !$<HTMLInputElement>("#annos").checked || !$("#schem").hidden; req(); });
  $("#schem-tg").addEventListener("change", (e) => setSchematic((e.target as HTMLInputElement).checked));
  $("#schem").addEventListener("keydown", onKey);
  $("#schem").addEventListener("focus", () => announce(true));
  $("#tour-btn").addEventListener("click", () => showTour(0));
  $("#detail").addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>("ol.annos button"); if (b) openArticle(Number(b.dataset.n)); });
  $("#article").addEventListener("keydown", (e) => { if (e.key === "Escape") { closeArticle(); e.stopPropagation(); } });
  __doc.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Escape" && !$("#tour").hidden && !openHs) { showTour(-1); } });
  RM.addEventListener?.("change", () => { controls.enableDamping = !RM.matches; });
  __win.addEventListener("hashchange", () => {
    const k = decodeURIComponent(location.hash.slice(1));
    const r = DATA.records.find((x) => x.kh === k || x.qu === k || x.k === k);
    if (r && r.k !== current?.k) select(r.k, false);
  });
}
start().catch((e) => { console.error(e); $("#stage-title").textContent = "No se pudieron cargar los datos: " + e.message; });


  return () => { __ctrl.abort(); vivo = false; try { renderer && renderer.dispose(); renderer && renderer.forceContextLoss(); } catch (e) {} };
}

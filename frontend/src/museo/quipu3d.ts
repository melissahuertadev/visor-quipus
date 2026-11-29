// Reconstrucción física de un quipu, al modo de las fotos de museo: la pieza tendida sobre fondo negro,
// la cuerda principal sinuosa y las colgantes abiertas en abanico, con curvas suaves y puntas sueltas.
// Son datos (edición Large de Open Quipu): largo de cada cuerda, posición y tipo de cada nudo, torsión S/Z,
// fibra, punta, amarre recto/verso, posición de las subsidiarias, cuerda principal y color Ascher.
// Son convenciones del visor: el grosor, la curva de la principal, el abanico, las ondulaciones y la luz.
//
// Cada cuerda es un tubo de dos cabos (la sección tiene dos lóbulos que giran según la torsión). Para la luz:
//  · `tangent` = dirección del cabo (el eje girado por el ángulo de hélice): el brillo anisótropo corre por el hilo;
//  · `aRope` = (fila de la cuerda en la textura de física, posición 0–1 a lo largo, nodos, surco 0–1).
import * as THREE from "three";
import { hash, rgbOf, LONG, SRGB } from "./estado";
import type { ComoNudos, Cuerda, Entrada, Fila, InfoCuerda, Quipu, Registro, Rope, Stats } from "./tipos";

type Q = { seg: number; radial: number; lobes: number };
type Instancia = [THREE.Matrix4, THREE.Color, number[]];
type Shader = THREE.WebGLProgramParametersWithUniforms;
type Extra = ((sh: Shader) => void) & { key?: string };

const TAU = Math.PI * 2;
export const PITCH = 0.7, CORD_R = 0.12, PC_R = 0.24, STEP = 0.62;
const PLY_ANGLE = 0.52; // ángulo del cabo respecto al eje de la cuerda (rad)
export const DOWN = new THREE.Vector3(0, -1, 0);

export const QUALITY: Record<string, { seg: number; radial: number; lobes: number; budget: number }> = {
  sala: { seg: 1.2, radial: 6, lobes: 0, budget: 70000 },
  bajo: { seg: 2, radial: 6, lobes: 0.16, budget: 140000 },
  medio: { seg: 3.5, radial: 8, lobes: 0.2, budget: 240000 },
  alto: { seg: 6, radial: 8, lobes: 0.22, budget: 340000 },
};

export class Acc {
  pos: number[] = []; col: number[] = []; uv: number[] = []; tan: number[] = []; rope: number[] = []; idx: number[] = []; n = 0;
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("tangent", new THREE.Float32BufferAttribute(this.tan, 4));
    g.setAttribute("aRope", new THREE.Float32BufferAttribute(this.rope, 4));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}
const _P = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Vector3(), _f = new THREE.Vector3();
// row: fila de física (−1 = fija); K: nodos de esa fila.
export function plyTube(acc: Acc, curve: THREE.Curve<THREE.Vector3>, len: number, R: number, cols: THREE.Color[], handed: number, q: Q, row = -1, K = 2) {
  const N = Math.max(3, Math.ceil(len * q.seg)), M = q.radial;
  const fr = curve.computeFrenetFrames(N, false), base = acc.n, nc = cols.length;
  const ca = Math.cos(PLY_ANGLE), sa = Math.sin(PLY_ANGLE) * handed;
  for (let i = 0; i <= N; i++) {
    const u = i / N, s = u * len;
    curve.getPointAt(u, _P);
    const Nn = fr.normals[i], Bn = fr.binormals[i], Tn = fr.tangents[i], ph = handed * TAU * s / PITCH;
    for (let j = 0; j <= M; j++) {
      const th = (j / M) * TAU, cs = -Math.cos(th), sn = Math.sin(th), d = th - ph;
      const lobe = Math.cos(2 * d), r = R * (1 + q.lobes * lobe);
      _n.set(cs * Nn.x + sn * Bn.x, cs * Nn.y + sn * Bn.y, cs * Nn.z + sn * Bn.z);
      acc.pos.push(_P.x + _n.x * r, _P.y + _n.y * r, _P.z + _n.z * r);
      let ci = 0;
      if (nc === 2) ci = Math.cos(d) >= 0 ? 0 : 1;
      else if (nc > 2) { const a = ((d % TAU) + TAU) % TAU; ci = Math.floor((a / TAU) * nc) % nc; }
      const c = cols[ci], groove = q.lobes ? lobe * 0.5 + 0.5 : 1;
      const ao = 0.78 + 0.22 * groove;
      acc.col.push(c.r * ao, c.g * ao, c.b * ao);
      acc.uv.push(s / 1.6, j / M);
      // Dirección del cabo: el eje girado alrededor de la normal por el ángulo de hélice (S o Z).
      _c.crossVectors(_n, Tn).normalize();
      _f.copy(Tn).multiplyScalar(ca).addScaledVector(_c, sa).normalize();
      acc.tan.push(_f.x, _f.y, _f.z, handed);
      acc.rope.push(row, u, K, groove);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = base + i * (M + 1) + j, b = a + M + 1;
    acc.idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  acc.n += (N + 1) * (M + 1);
}

// Normales de fibra: estrías inclinadas al revés que el cabo (dentro de un cabo S las fibras van en Z).
const FIBER_TEX: Record<number, THREE.CanvasTexture> = {};
export function fiberNormal(handed = 1) {
  if (FIBER_TEX[handed]) return FIBER_TEX[handed];
  const W = 256, H = 64, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d")!, img = ctx.createImageData(W, H), hgt = new Float32Array(W * H);
  const sl = -handed * 0.55; // contra-torsión
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = (x + sl * y * (W / H) * 0.25);
    hgt[y * W + x] = Math.sin(a * 0.42) * 0.35 + Math.sin(a * 1.31 + y * 0.2) * 0.15 + (Math.random() - 0.5) * 0.4;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const h = (xx: number, yy: number) => hgt[((yy + H) % H) * W + ((xx + W) % W)];
    const dx = (h(x + 1, y) - h(x - 1, y)) * 0.7, dy = (h(x, y + 1) - h(x, y - 1)) * 0.7;
    const l = Math.hypot(dx, dy, 1), i = (y * W + x) * 4;
    img.data[i] = (-dx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return (FIBER_TEX[handed] = t);
}

// ---------------------------------------------------------------- física en el shader
// Desplazamiento de la cuerda: Catmull-Rom sobre los nodos de su fila en la textura de física.
export const ROPE_GLSL = `
  uniform sampler2D uRope; uniform float uRopeOn; attribute vec4 aRope;
  vec3 ropeNode(int i, int r, int km) { return texelFetch(uRope, ivec2(clamp(i, 0, km), r), 0).xyz; }
  vec3 ropeD() {
    if (uRopeOn < 0.5 || aRope.x < 0.0 || aRope.z < 2.0) return vec3(0.0);
    int r = int(aRope.x + 0.5), km = int(aRope.z + 0.5) - 1;
    float f = clamp(aRope.y, 0.0, 1.0) * float(km); int i = int(floor(f)); float t = f - float(i);
    vec3 p0 = ropeNode(i - 1, r, km), p1 = ropeNode(i, r, km), p2 = ropeNode(i + 1, r, km), p3 = ropeNode(i + 2, r, km);
    float t2 = t * t, t3 = t2 * t;
    return 0.5 * ((2.0 * p1) + (-p0 + p2) * t + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2 + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3);
  }`;
const PROJECT = `
  vec4 mvPosition = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    mvPosition = instanceMatrix * mvPosition;
  #endif
  mvPosition.xyz += ropeD();
  mvPosition = modelViewMatrix * mvPosition;
  gl_Position = projectionMatrix * mvPosition;`;
function injectRope(sh: Shader, rope: Rope) {
  sh.uniforms.uRope = rope.uRope; sh.uniforms.uRopeOn = rope.uRopeOn;
  sh.vertexShader = ROPE_GLSL + "\n" + sh.vertexShader.replace("#include <project_vertex>", PROJECT);
}
// Material con física y despliegue (plano de recorte); también su material de profundidad para las sombras.
export function withRope<M extends THREE.Material>(m: M, rope: Rope, extra?: Extra | null): M {
  m.clippingPlanes = [rope.clip];
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { injectRope(sh, rope); extra && extra(sh); prev && prev.call(m, sh, r); };
  m.customProgramCacheKey = () => "rope" + (extra ? "+" + extra.key : "");
  return m;
}
export function ropeDepth(rope: Rope) {
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  return withRope(d, rope);
}

// Brillo de fibra (C1 + C2): anisotropía por el cabo, un segundo lóbulo teñido (Kajiya-Kay; fórmula de
// Scthe/WebFX, MIT) y el surco entre cabos, que apaga tanto el difuso como el especular.
const FIBER_FRAG: Extra = (sh: Shader) => {
  sh.uniforms.uShift2 = { value: -0.18 }; sh.uniforms.uExp2 = { value: 26 }; sh.uniforms.uSpec2 = { value: 0.55 };
  sh.vertexShader = sh.vertexShader.replace("void main() {", "varying float vGroove;\nvoid main() {\n  vGroove = aRope.w;");
  sh.fragmentShader = "uniform float uShift2; uniform float uExp2; uniform float uSpec2; varying float vGroove;\n" +
    sh.fragmentShader.replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
      float grooveAO = mix(0.28, 1.0, vGroove);
      reflectedLight.directSpecular *= grooveAO; reflectedLight.indirectSpecular *= grooveAO;
      reflectedLight.directDiffuse *= mix(0.62, 1.0, vGroove);
      #if defined( USE_ANISOTROPY ) && NUM_DIR_LIGHTS > 0
      {
        vec3 T2 = normalize( material.anisotropyT + uShift2 * normal );
        DirectionalLight dl;
        #pragma unroll_loop_start
        for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
          dl = directionalLights[ i ];
          {
          vec3 Hk = normalize( dl.direction + geometryViewDir );
          float th = dot( T2, Hk ); float sk = sqrt( max( 0.0, 1.0 - th * th ) );
          float wrap = smoothstep( -0.2, 0.4, dot( normal, dl.direction ) );
          reflectedLight.directSpecular += dl.color * diffuseColor.rgb * pow( sk, uExp2 ) * uSpec2 * wrap * grooveAO;
          }
        }
        #pragma unroll_loop_end
      }
      #endif`);
};
FIBER_FRAG.key = "fiber";
export const fiberKind = (fb: string | null | undefined) => (["A", "L", "CL", "AH", "W", "H"].includes(fb || "") ? "camelid" : "cotton");
export function fiberMaterial(kind: string, rope: Rope, ghost = false, handed = 1) {
  const camelid = kind === "camelid";
  const m = new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: camelid ? 0.62 : 0.82, metalness: 0,
    sheen: camelid ? 1 : 0.6, sheenRoughness: camelid ? 0.4 : 0.7, sheenColor: new THREE.Color(camelid ? 0xffeedd : 0xffffff),
    anisotropy: camelid ? 0.75 : 0.55, specularIntensity: camelid ? 0.7 : 0.45,
    normalMap: fiberNormal(handed), normalScale: new THREE.Vector2(0.5, 0.5),
    transparent: ghost, opacity: ghost ? 0.28 : 1, depthWrite: !ghost,
  });
  return withRope(m, rope, ghost ? null : FIBER_FRAG);
}

// ---------------------------------------------------------------- nudos
const KG: Record<string, THREE.BufferGeometry> = {};
export function knotGeos() {
  if (KG.simple) return KG;
  KG.simple = new THREE.TorusKnotGeometry(0.13, 0.065, 72, 8, 2, 3).rotateX(Math.PI / 2).scale(1, 1.25, 1);
  KG.eight = new THREE.TorusKnotGeometry(0.13, 0.058, 90, 8, 3, 2).rotateX(Math.PI / 2).scale(1, 1.6, 1);
  KG.end = new THREE.TorusKnotGeometry(0.11, 0.06, 64, 8, 2, 3).rotateX(Math.PI / 2);
  KG.loop = new THREE.TorusGeometry(PC_R + 0.08, 0.07, 8, 20);
  return KG;
}
export const isKnotGeo = (g: THREE.BufferGeometry) => Object.values(KG).includes(g);
class Helix extends THREE.Curve<THREE.Vector3> {
  t: number;
  constructor(turns: number) { super(); this.t = turns; }
  getPoint(u: number, out = new THREE.Vector3()) { const a = u * this.t * TAU; return out.set(Math.cos(a) * 0.15, (u - 0.5) * this.t * 0.16, Math.sin(a) * 0.15); }
}
function longGeo(n: number) { const k = "long" + n; return (KG[k] ||= new THREE.TubeGeometry(new Helix(n), n * 18, 0.058, 6, false)); }

// ---------------------------------------------------------------- forma
// La cuerda principal: una curva suave y sinuosa (convención), con sus extremos sueltos.
function primaryCurve(rec: Registro, width: number) {
  const ph1 = hash(rec.k, 91) * TAU, ph2 = hash(rec.k, 92) * TAU, amp = Math.min(4, 1.2 + width * 0.03);
  const y = (x: number) => -Math.sin(Math.PI * Math.min(1, Math.max(0, x / width))) * amp * 0.9 + Math.sin(x * 0.045 + ph1) * amp * 0.35 + Math.sin(x * 0.11 + ph2) * 0.4;
  const pts = []; const n = Math.max(12, Math.ceil(width / 4));
  for (let i = 0; i <= n; i++) { const x = (i / n) * width; pts.push(new THREE.Vector3(x, y(x), Math.sin(x * 0.07 + ph2) * 0.6)); }
  const c = new THREE.CatmullRomCurve3(pts);
  return { curve: c, y };
}
// Una colgante: arranca perpendicular a la principal, se abre en abanico hacia los extremos y cae con gravedad;
// la ondulación y el rizo de la punta son convenciones con semilla por cuerda (siempre la misma forma).
function pendantCurve(top: THREE.Vector3, len: number, seed: string, fan: number, kind: string, dir: THREE.Vector3) {
  const pts = [top.clone()];
  const n = Math.max(4, Math.min(10, Math.ceil(len / 5)));
  let ang = kind === "top" ? Math.PI : kind === "sub" ? Math.atan2(dir.x, -dir.y) : fan;
  const wob = (hash(seed, 3) - 0.5) * 0.5, curl = (hash(seed, 4) - 0.5) * 1.6, zw = (hash(seed, 5) - 0.5) * 0.25;
  const p = top.clone(), seg = len / n;
  for (let i = 1; i <= n; i++) {
    const u = i / n;
    // la gravedad lleva el ángulo hacia abajo; el abanico se conserva más en las cuerdas cortas
    const pull = kind === "top" ? 0 : 0.05 + 0.12 * u * u;
    ang = ang * (1 - pull) + Math.sin(u * 5 + wob * 10) * 0.04 + (u > 0.82 ? curl * (u - 0.82) : 0);
    const a = kind === "top" ? Math.PI + (hash(seed, 6) - 0.5) * 0.5 : ang;
    p.x += Math.sin(a) * seg; p.y -= Math.cos(a) * seg; p.z += zw * seg * (0.5 - u);
    pts.push(p.clone());
  }
  return new THREE.CatmullRomCurve3(pts, false, "centripetal");
}

const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s3 = new THREE.Vector3(), _t = new THREE.Vector3();
function placeKnots(K: Record<string, Instancia[]>, cord: Cuerda, curve: THREE.Curve<THREE.Vector3>, len: number, color: THREE.Color, row: number, nodes: number): ComoNudos {
  const at = (s: number, type: string, mirror: boolean, geoKey?: string) => {
    const u = Math.max(0.02, Math.min(0.99, s / len));
    curve.getPointAt(u, _P); curve.getTangentAt(u, _t);
    _q.setFromUnitVectors(DOWN, _t.normalize());
    (K[geoKey || type] ||= []).push([new THREE.Matrix4().compose(_P.clone(), _q.clone(), new THREE.Vector3(mirror ? -1 : 1, 1, 1)), color, [row, u, nodes, 1]]);
  };
  const stack: Record<string, number> = {};
  const slot = (key: string, base: number, size: number) => { const off = stack[key] || 0; stack[key] = off + size; return base + off + size / 2; };
  const kn = cord.kn || [];
  if (kn.length) {
    kn.forEach(([type, d, vt, turns, pos]) => {
      const isLong = LONG.includes(type), isEight = type === "E" || type === "EE";
      const n = isLong ? Math.max(2, Math.min(12, turns || vt || 2)) : 0;
      const size = isLong ? n * 0.16 + 0.12 : isEight ? 0.5 : 0.42;
      const power = isLong || isEight ? 0 : vt > 0 ? Math.round(Math.log10(vt)) : 0;
      const base = pos != null ? pos : len * (0.88 - power * 0.17);
      const s = slot(pos != null ? "p" + pos : "w" + power, base, size);
      if (isLong) at(s, "long", d === "Z", "long" + n);
      else at(s, isEight ? "eight" : "simple", d === "Z");
    });
    return "registrados";
  }
  if (cord.v == null || cord.v === 0) return null;
  String(Math.round(cord.v)).split("").reverse().map(Number).forEach((dg, power) => {
    if (!dg) return;
    const base = len * (0.88 - power * 0.17);
    if (power === 0) { if (dg === 1) at(slot("w0", base, 0.5), "eight", false); else at(slot("w0", base, dg * 0.16 + 0.12), "long", false, "long" + dg); }
    else for (let i = 0; i < dg; i++) at(slot("w" + power, base, 0.42), "simple", false);
  });
  return "desde el valor";
}

export function labelTexture(text: string, bg: string, fg = "#fff") {
  const cv = document.createElement("canvas"), ctx = cv.getContext("2d")!;
  ctx.font = "700 44px Inter, sans-serif";
  const w = Math.max(60, Math.ceil(ctx.measureText(text).width) + 28); cv.width = w; cv.height = 60;
  ctx.font = "700 44px Inter, sans-serif"; ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(0, 0, w, 60, 14); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, w / 2, 33);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = SRGB;
  return { t, aspect: w / 60 };
}
export const nodesFor = (len: number) => Math.max(5, Math.min(14, Math.round(4 + len / 4)));

// ---------------------------------------------------------------- construcción
// opts: { calidad: "sala"|"bajo"|"medio"|"alto", rope: { uRope, uRopeOn, clip }, rowBase }
// Devuelve { rec, group, entries, pick, xs, lo, hi, width, stats, defLen, rows }.
export function buildQuipu(rec: Registro, opts: { calidad: string; rope: Rope; rowBase?: number }): Quipu {
  const rope = opts.rope, physics = opts.calidad !== "sala";
  const g = new THREE.Group();
  const known = rec.cords.map((c) => c.ln).filter((v): v is number => !!v).sort((a, b) => a - b);
  const defLen: number = known.length ? known[Math.floor(known.length / 2)]! : 28;
  const lenOf = (c: Cuerda, fb: number) => Math.max(1.5, Math.min(140, c.ln || fb));
  const xs: number[] = []; let x = 0, prev: number | null = null;
  rec.cords.forEach((c, i) => {
    if (prev !== null && c.g !== prev) { const sp = rec.cords[i - 1].sp; x += STEP + (sp == null ? 1.6 : Math.max(0.5, Math.min(10, sp))); }
    else if (i) x += STEP;
    xs.push(x); prev = c.g;
  });
  const width = Math.max(2, x);
  let total = 0;
  const walk = (c: Cuerda, fb: number): void => { const l = lenOf(c, fb); total += l; (c.s || []).forEach((s) => walk(s, l * 0.7)); };
  rec.cords.forEach((c) => walk(c, defLen));
  const Q0 = QUALITY[opts.calidad] || QUALITY.medio;
  const seg = Math.max(0.8, Math.min(Q0.seg, Q0.budget / (total * (Q0.radial + 1))));
  const q = { seg, radial: seg >= 2.5 ? Q0.radial : 6, lobes: seg >= 2 ? Q0.lobes : 0 };
  const pcur = primaryCurve(rec, width);

  const accs = { cotton: new Acc(), camelid: new Acc(), ghost: new Acc() };
  const K: Record<string, Instancia[]> = {}; const loops: [number, number, THREE.Color][] = [];
  const fray: [THREE.Vector3, THREE.Vector3, THREE.Color, number, number][] = [];
  const marks: Record<"q" | "z", [THREE.Vector3, number, number][]> = { q: [], z: [] };
  const entries: Entrada[] = [], rows: Fila[] = [];
  const stats: Stats = { len: 0, lenKnown: 0, fiber: {}, term: {}, knotsReg: 0, knotsVal: 0, missing: 0, minY: 0, maxAbsX: 0 };
  const pc = rec.pc || {};

  const addCord = (c: Cuerda, top: THREE.Vector3, len: number, kind: string, depth: number, info: InfoCuerda, dir: THREE.Vector3, fan: number, parentRow: number, parentU: number): void => {
    const curve = pendantCurve(top, len, (rec.k || "") + ":" + info.path, fan, kind, dir);
    const row = physics ? rows.length + (opts.rowBase || 0) : -1, nodes = nodesFor(len);
    if (physics) {
      const rest: THREE.Vector3[] = []; for (let k = 0; k < nodes; k++) rest.push(curve.getPointAt(k / (nodes - 1)));
      rows.push({ rest, len, parent: parentRow, parentU, top: kind === "top" });
    }
    const handed = (c.tw || pc.tw || "S") === "Z" ? -1 : 1;
    const base = (c.c || []).map(rgbOf).filter((c): c is THREE.Color => !!c);
    const cols = base.length ? base : [new THREE.Color().setRGB(0.55, 0.53, 0.5, SRGB)];
    const ghost = c.v == null;
    const acc = ghost ? accs.ghost : accs[fiberKind(c.fb)];
    plyTube(acc, curve, len, depth ? CORD_R * 0.85 : CORD_R, cols, handed, q, row, nodes);
    const knotCol = cols[0].clone().multiplyScalar(0.85);
    const how = placeKnots(K, c, curve, len, knotCol, row, nodes);
    if (how === "registrados") stats.knotsReg++; else if (how) stats.knotsVal++;
    const end = curve.getPointAt(1), tEnd = curve.getTangentAt(1);
    if (c.te === "K") { _q.setFromUnitVectors(DOWN, tEnd.clone().normalize()); (K.end ||= []).push([new THREE.Matrix4().compose(end.clone(), _q.clone(), new THREE.Vector3(1, 1, 1)), knotCol, [row, 1, nodes, 1]]); }
    // Puntas sueltas: rotas y deshilachadas se abren en fibras; las demás, una borla corta.
    const nf = c.te === "R" ? 9 : c.te === "B" ? 6 : c.te === "K" ? 0 : 3;
    for (let i = 0; i < nf; i++) {
      const a = hash(info.path, 20 + i) * TAU, l = (c.te === "R" ? 0.8 : 0.35) + hash(info.path, 30 + i) * (c.te === "R" ? 1.6 : 0.6);
      const d = tEnd.clone().multiplyScalar(l).add(new THREE.Vector3(Math.cos(a) * l * 0.4, 0, Math.sin(a) * l * 0.4));
      fray.push([end.clone(), end.clone().add(d), cols[i % cols.length], row, nodes]);
    }
    if (ghost) marks.q.push([end.clone().addScaledVector(tEnd, 0.9), row, nodes]);
    else if (c.v === 0) marks.z.push([end.clone().addScaledVector(tEnd, 0.9), row, nodes]);
    entries.push({ cord: c, info, curve, len, top: top.clone(), end, lenKnown: !!c.ln, knots: how, row, nodes });
    stats.len += len; if (c.ln) stats.lenKnown++;
    stats.minY = Math.min(stats.minY, end.y); stats.maxAbsX = Math.max(stats.maxAbsX, Math.abs(end.x - width / 2));
    if (c.fb) stats.fiber[c.fb] = (stats.fiber[c.fb] || 0) + 1;
    if (c.te) stats.term[c.te] = (stats.term[c.te] || 0) + 1;
    if (ghost) stats.missing++;
    (c.s || []).forEach((s, j) => {
      if (depth >= 3) return;
      const ap = Math.min(len * 0.8, s.ap != null ? s.ap : 1.0 + j * 0.9);
      const u = Math.max(0.01, ap / len), at = curve.getPointAt(u), tn = curve.getTangentAt(u);
      const side = j % 2 ? -1 : 1, sd = tn.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), side * (0.35 + 0.1 * j)).normalize();
      addCord(s, at, lenOf(s, len * 0.7), "sub", depth + 1, { ...info, sub: true, parent: c.o ?? info.idx + 1, path: info.path + "." + j }, sd, 0, row, u);
    });
  };
  const fanMax = Math.min(1.15, 0.55 + width / 120);
  rec.cords.forEach((c, i) => {
    const up = c.cl === "T" || c.cl === "TPA";
    const t = width > 0 ? xs[i] / width : 0.5, xx = xs[i], yy = pcur.y(xx);
    const z = c.at === "V" ? -0.14 : 0.14;
    const top = new THREE.Vector3(xx, yy + (up ? PC_R : -PC_R), z);
    loops.push([xx, yy, (rgbOf(c.c && c.c[0]) || new THREE.Color(0.55, 0.53, 0.5)).clone().multiplyScalar(0.85)]);
    const fan = (t - 0.5) * 2 * fanMax + (hash(rec.k + i, 9) - 0.5) * 0.08;
    addCord(c, top, up ? lenOf(c, defLen) * 0.6 : lenOf(c, defLen), up ? "top" : "pend", 0, { idx: i, top: up, path: String(i) }, DOWN, fan, -1, 0);
  });

  const meshes = [];
  for (const [k, acc] of Object.entries(accs)) {
    if (!acc.n) continue;
    const mesh = new THREE.Mesh(acc.geometry(), fiberMaterial(k === "ghost" ? "cotton" : k, rope, k === "ghost"));
    mesh.castShadow = k !== "ghost"; mesh.receiveShadow = true;
    if (mesh.castShadow) mesh.customDepthMaterial = ropeDepth(rope);
    if (k === "ghost") mesh.renderOrder = 2;
    g.add(mesh); meshes.push(mesh);
  }
  // Cuerda principal: sigue la curva y sale suelta por los extremos (fija: no tiene física).
  const pcCol = rec.k === "QU1001" ? new THREE.Color().setRGB(0.55, 0.12, 0.2, SRGB)
    : fiberKind(pc.fb) === "camelid" ? new THREE.Color().setRGB(0.45, 0.31, 0.2, SRGB) : new THREE.Color().setRGB(0.8, 0.72, 0.58, SRGB);
  const extra = Math.max(6, Math.min(40, ((pc.ln || 0) - width) / 2));
  const tail = (sgn: number) => { const p0 = pcur.curve.getPointAt(sgn < 0 ? 0 : 1), pts = [p0]; let a = sgn < 0 ? Math.PI : 0, p = p0.clone(); const ph = hash(rec.k, sgn < 0 ? 61 : 62);
    for (let i = 1; i <= 8; i++) { a += sgn * (0.25 + ph * 0.25); p = p.clone().add(new THREE.Vector3(Math.cos(a), Math.sin(a) * 0.9, 0).multiplyScalar(extra / 8)); pts.push(p); } return pts; };
  const L = tail(-1).reverse().concat(pcur.curve.getPoints(Math.max(24, Math.ceil(width / 2))).slice(1, -1), tail(1));
  const pcCurve = new THREE.CatmullRomCurve3(L, false, "centripetal"), pacc = new Acc(), pcLen = pcCurve.getLength();
  plyTube(pacc, pcCurve, pcLen, pc.th ? Math.max(0.16, Math.min(0.4, pc.th / 2)) : PC_R, [pcCol, pcCol.clone().multiplyScalar(0.86)], pc.tw === "Z" ? -1 : 1,
    { seg: Math.min(4, Math.max(1.5, 6000 / pcLen)), radial: 10, lobes: 0.24 }, -1, 2);
  const pmesh = new THREE.Mesh(pacc.geometry(), fiberMaterial(fiberKind(pc.fb), rope, false, pc.tw === "Z" ? -1 : 1));
  pmesh.castShadow = pmesh.receiveShadow = true; pmesh.customDepthMaterial = ropeDepth(rope); g.add(pmesh);
  const pend = pcCurve.getPointAt(1), pbeg = pcCurve.getPointAt(0);
  if (pc.be === "K" || rec.k === "QU1001") (K.endP ||= []).push([new THREE.Matrix4().compose(pbeg, new THREE.Quaternion().setFromUnitVectors(DOWN, pcCurve.getTangentAt(0).negate()), new THREE.Vector3(1.6, 1.6, 1.6)), pcCol, [-1, 0, 0, 1]]);
  if (pc.te === "K") (K.endP ||= []).push([new THREE.Matrix4().compose(pend, new THREE.Quaternion().setFromUnitVectors(DOWN, pcCurve.getTangentAt(1)), new THREE.Vector3(1.6, 1.6, 1.6)), pcCol, [-1, 0, 0, 1]]);
  if (pc.be === "TL" || pc.te === "R" || pc.te === "B") for (let i = 0; i < 10; i++) {
    const a = hash(rec.k, 50 + i) * TAU, l = 1 + hash(rec.k, 70 + i) * 2.5, t0 = pcCurve.getTangentAt(1);
    fray.push([pend.clone(), pend.clone().addScaledVector(t0, l).add(new THREE.Vector3(Math.cos(a), Math.sin(a), 0).multiplyScalar(l * 0.35)), pcCol, -1, 0]);
  }

  // Nudos y lazos instanciados, con su fila de física por instancia.
  const geos = knotGeos();
  const kmat = withRope(new THREE.MeshPhysicalMaterial({ roughness: 0.78, sheen: 0.7, sheenRoughness: 0.55, normalMap: fiberNormal(1), normalScale: new THREE.Vector2(0.35, 0.35) }), rope);
  const kdepth = ropeDepth(rope);
  for (const [type, list] of Object.entries(K)) {
    if (!list.length) continue;
    const geo = type.startsWith("long") ? longGeo(Number(type.slice(4))) : type === "endP" ? geos.end : geos[type];
    const im = new THREE.InstancedMesh(geo, kmat, list.length);
    const ra = new Float32Array(list.length * 4);
    list.forEach(([m, c, r], i) => { im.setMatrixAt(i, m); im.setColorAt(i, c); ra.set(r, i * 4); });
    im.geometry = geo.clone(); im.geometry.setAttribute("aRope", new THREE.InstancedBufferAttribute(ra, 4));
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = true; im.customDepthMaterial = kdepth; im.computeBoundingSphere();
    g.add(im);
  }
  if (loops.length) {
    const im = new THREE.InstancedMesh(geos.loop.clone(), kmat, loops.length);
    const ra = new Float32Array(loops.length * 4).fill(-1);
    im.geometry.setAttribute("aRope", new THREE.InstancedBufferAttribute(ra, 4));
    loops.forEach(([lx, ly, c], i) => { im.setMatrixAt(i, _m4.makeRotationY(Math.PI / 2).setPosition(lx, ly, 0)); im.setColorAt(i, c); });
    im.instanceMatrix.needsUpdate = true; im.instanceColor!.needsUpdate = true; im.castShadow = true; im.customDepthMaterial = kdepth; im.computeBoundingSphere();
    g.add(im);
  }
  // Fibras de las puntas.
  if (fray.length) {
    const fp = [], fc = [], fr = [];
    for (const [a, b, c, row, nodes] of fray) { fp.push(a.x, a.y, a.z, b.x, b.y, b.z); fc.push(c.r, c.g, c.b, c.r * 0.75, c.g * 0.75, c.b * 0.75); fr.push(row, 1, nodes, 1, row, 1, nodes, 1); }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute("position", new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute("color", new THREE.Float32BufferAttribute(fc, 3)); fg.setAttribute("aRope", new THREE.Float32BufferAttribute(fr, 4));
    g.add(new THREE.LineSegments(fg, withRope(new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8 }), rope)));
  }
  for (const [kind, list] of Object.entries(marks)) {
    if (!list.length) continue;
    const { t, aspect } = labelTexture(kind === "q" ? "?" : "0", kind === "q" ? "#3a352f" : "#1d2b24", kind === "q" ? "#efe6d6" : "#9fe0b8");
    const mat = withRope(new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false }), rope);
    const geo = new THREE.PlaneGeometry(aspect * 0.55, 0.55);
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    const ra = new Float32Array(list.length * 4);
    list.forEach(([p, row, nodes], i) => { im.setMatrixAt(i, _m4.makeTranslation(p.x, p.y, p.z + 0.3)); ra.set([row, 1, nodes, 1], i * 4); });
    im.geometry.setAttribute("aRope", new THREE.InstancedBufferAttribute(ra, 4));
    im.computeBoundingSphere(); g.add(im);
  }
  // Cajas invisibles para elegir cada cuerda (siguen la forma de reposo).
  const pick = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ visible: false }), entries.length);
  entries.forEach((e, i) => {
    const mid = e.top.clone().lerp(e.end, 0.5), dv = e.end.clone().sub(e.top), l = dv.length();
    _q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv.normalize());
    pick.setMatrixAt(i, _m4.compose(mid, _q, _s3.set(e.info.sub ? 0.4 : STEP * 0.95, l, 0.8)));
  });
  pick.computeBoundingSphere(); g.add(pick);

  let lo = 0, hi = rec.cords.length - 1;
  if (rec.m && rec.k !== "QU1001") { const rs = Object.values(rec.m.roles); lo = Math.min(...rs.map((r) => r[0])); hi = Math.max(...rs.map((r) => r[1])); }
  const box = new THREE.Box3().setFromObject(g);
  return { rec, group: g, entries, pick, xs, lo, hi, width, stats, defLen, rows, box, meshes, pcurve: pcur };
}

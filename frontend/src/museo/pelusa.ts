// Pelusa: fibras sueltas que salen del hilo (flyaways) y dos capas de vello (shells) en la cuerda elegida.
// Solo para las cuerdas cercanas a la cámara; se mueven con la física (mismo aRope). Convención del visor.
import * as THREE from "three";
import { hash, rgbOf, SRGB } from "./estado";
import { withRope, plyTube, CORD_R, type Acc } from "./quipu3d";
import type { Entrada, Rope } from "./tipos";

const TAU = Math.PI * 2;
let NOISE: THREE.CanvasTexture | null = null;
function noiseTex() {
  if (NOISE) return NOISE;
  const W = 256, H = 64, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d")!, img = ctx.createImageData(W, H);
  for (let i = 0; i < W * H; i++) { const v = Math.random() < 0.18 ? 120 + Math.random() * 135 : 0; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
  ctx.putImageData(img, 0, 0);
  NOISE = new THREE.CanvasTexture(cv); NOISE.wrapS = NOISE.wrapT = THREE.RepeatWrapping;
  return NOISE;
}

const _p = new THREE.Vector3(), _t = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _r = new THREE.Vector3();
// entries: las del quipu (quipu3d.buildQuipu). density: fibras por cm.
export function buildFluff(entries: Entrada[], rope: Rope, density: number) {
  const pos: number[] = [], col: number[] = [], rp: number[] = [];
  for (const e of entries) {
    const n = Math.min(400, Math.round(e.len * density));
    const base = (e.cord.c || []).map(rgbOf).filter((c): c is THREE.Color => !!c);
    const c0 = (base[0] || new THREE.Color().setRGB(0.6, 0.57, 0.52, SRGB)).clone().lerp(new THREE.Color(1, 1, 1), 0.12);
    for (let i = 0; i < n; i++) {
      const key = e.info.path + ":" + i, u = 0.02 + hash(key, 1) * 0.96;
      e.curve.getPointAt(u, _p); e.curve.getTangentAt(u, _t);
      _a.set(1, 0, 0); if (Math.abs(_t.x) > 0.9) _a.set(0, 0, 1);
      _a.crossVectors(_t, _a).normalize(); _b.crossVectors(_t, _a).normalize();
      const th = hash(key, 2) * TAU, L = 0.06 + Math.pow(hash(key, 3), 2) * 0.4;
      _r.copy(_a).multiplyScalar(Math.cos(th)).addScaledVector(_b, Math.sin(th));
      const s = _p.clone().addScaledVector(_r, CORD_R * 0.9);
      const lean = (hash(key, 4) - 0.5) * 1.4;
      const m = s.clone().addScaledVector(_r, L * 0.55).addScaledVector(_t, L * lean * 0.5);
      const f = m.clone().addScaledVector(_r, L * 0.3).addScaledVector(_t, L * lean).addScaledVector(_b, (hash(key, 5) - 0.5) * L * 0.5);
      pos.push(s.x, s.y, s.z, m.x, m.y, m.z, m.x, m.y, m.z, f.x, f.y, f.z);
      const k = 0.8 + hash(key, 6) * 0.35;
      for (let v = 0; v < 4; v++) { const a = v < 2 ? 1 : 0.85; col.push(c0.r * k * a, c0.g * k * a, c0.b * k * a); rp.push(e.row, u, e.nodes, 1); }
    }
  }
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("aRope", new THREE.Float32BufferAttribute(rp, 4));
  const mat = withRope(new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false }), rope);
  const lines = new THREE.LineSegments(g, mat);
  lines.renderOrder = 3;
  return lines;
}

// Dos capas de vello alrededor de una cuerda (shells con alphaHash): el hilo se ve mullido de cerca.
export function buildShells(e: Entrada, rope: Rope) {
  const group = new THREE.Group();
  const base = (e.cord.c || []).map(rgbOf).filter((c): c is THREE.Color => !!c);
  const cols = (base.length ? base : [new THREE.Color().setRGB(0.6, 0.57, 0.52, SRGB)]).map((c) => c.clone().lerp(new THREE.Color(1, 1, 1), 0.08));
  [1.18, 1.38].forEach((k, i) => {
    const acc = { pos: [], col: [], uv: [], tan: [], rope: [], idx: [], n: 0 } as unknown as Acc;
    plyTube(acc, e.curve, e.len, CORD_R * k, cols, 1, { seg: 4, radial: 10, lobes: 0 }, e.row, e.nodes);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(acc.pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(acc.col, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(acc.uv, 2));
    g.setAttribute("aRope", new THREE.Float32BufferAttribute(acc.rope, 4));
    g.setIndex(acc.idx); g.computeVertexNormals();
    const tex = noiseTex().clone(); tex.repeat.set(3 + i, 1); tex.needsUpdate = true;
    const m = withRope(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, alphaMap: tex, alphaHash: true, opacity: i ? 0.45 : 0.7, transparent: false }), rope);
    group.add(new THREE.Mesh(g, m));
  });
  return group;
}

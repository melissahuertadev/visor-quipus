// La sala: una pared oscura con nichos iluminados; cada nicho guarda un quipu tendido como en una vitrina.
// Orden: la pieza de referencia (QU1001), los candidatos condicionales, los otros registros que superan a sus
// mezclas y, al final, la puerta a «Todo el corpus». Se recorre por un riel (rueda, arrastre, flechas o swipe).
import * as THREE from "three";
import { S, U, getFull, $, esc, FINAL, ORDEN_FINAL, isValid, nameOf, hash, req, RM } from "./estado";
import { buildQuipu } from "./quipu3d";
import { createRope } from "./fisica";
import type { Quipu, Registro, Resumen, Rope } from "./tipos";

export const NICHE = 74;
export interface Pieza { rec: Resumen; x: number; group: THREE.Group | null; hit: THREE.Mesh | null; kind: "ref" | "fin" | "val"; loading?: boolean; Q?: Quipu }
export interface Etiqueta { el: HTMLElement; pos: THREE.Vector3; scene: string; off?: THREE.Vector3 }
const nulo = <T,>() => null as unknown as T;
export const sala = {
  scene: nulo<THREE.Scene>(), pieces: [] as Pieza[], idx: 0, target: 0, pos: 0, wheel: 0, rope: nulo<Rope>(), labels: [] as Etiqueta[],
  spot: null as THREE.SpotLight | null, key: nulo<THREE.DirectionalLight>(), dust: null as THREE.Points | null,
  door: { x: 0, hit: null as THREE.Mesh | null }, parallax: new THREE.Vector2(),
};

function radial(inner: number, outer: number, c0: string, c1: string) {
  const s = 256, cv = document.createElement("canvas"); cv.width = cv.height = s;
  const ctx = cv.getContext("2d")!, g = ctx.createRadialGradient(s / 2, s / 2, s * inner, s / 2, s / 2, s * outer);
  g.addColorStop(0, c0); g.addColorStop(1, c1); ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function wallTex() {
  const s = 512, cv = document.createElement("canvas"); cv.width = cv.height = s;
  const ctx = cv.getContext("2d")!, img = ctx.createImageData(s, s);
  for (let i = 0; i < s * s; i++) { const v = 18 + Math.random() * 10; img.data[i * 4] = v * 1.08; img.data[i * 4 + 1] = v * 0.98; img.data[i * 4 + 2] = v * 0.88; img.data[i * 4 + 3] = 255; }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function coneTex() {
  const cv = document.createElement("canvas"); cv.width = 4; cv.height = 256;
  const ctx = cv.getContext("2d")!, g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "rgba(255,214,160,0.018)"); g.addColorStop(0.6, "rgba(255,200,140,0.004)"); g.addColorStop(1, "rgba(255,200,140,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function salaPieces(): Resumen[] {
  const D = S.DATA.records;
  const model = D.find((r) => r.k === "QU1001")!;
  const fin = ORDEN_FINAL.map((k) => D.find((r) => r.kh === k)).filter((r): r is Resumen => !!r);
  const rest = D.filter((r) => isValid(r) && !FINAL[r.kh || ""]).sort((a, b) => b.m!.score - a.m!.score);
  return [model, ...fin, ...rest];
}

export function buildSala(onOpen: (r: Resumen) => void, onCorpus: () => void) {
  const Sc = (sala.scene = new THREE.Scene());
  Sc.background = new THREE.Color(0x0b0907);
  Sc.fog = new THREE.Fog(0x0b0907, 120, 260);
  sala.rope = createRope();
  sala.rope.uRopeOn.value = 0;
  const recs = salaPieces();
  sala.pieces = recs.map((rec, i) => ({ rec, x: i * NICHE, group: null, hit: null, kind: (rec.k === "QU1001" ? "ref" : FINAL[rec.kh || ""] ? "fin" : "val") as Pieza["kind"] }));
  sala.door = { x: recs.length * NICHE, hit: null };
  const total = (recs.length + 1) * NICHE;

  // Pared y piso.
  const wt = wallTex(); wt.repeat.set(total / 30, 6);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(total + 400, 240), new THREE.MeshStandardMaterial({ map: wt, roughness: 1, color: 0x1c1916 }));
  wall.position.set(total / 2 - NICHE / 2, -10, -8); wall.receiveShadow = true; Sc.add(wall);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(total + 400, 200), new THREE.MeshStandardMaterial({ color: 0x0d0b09, roughness: 0.32, metalness: 0.2 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(total / 2 - NICHE / 2, -58, 60); floor.receiveShadow = true; Sc.add(floor);
  Sc.environment = S.envTex; Sc.environmentIntensity = 0.08;
  Sc.add(new THREE.HemisphereLight(0xffeedd, 0x080605, 0.12));
  const key = new THREE.DirectionalLight(0xffe2bd, 0.9); key.position.set(0, 60, 60); key.target.position.set(0, -20, 0); Sc.add(key, key.target);
  sala.key = key;
  // Un foco con sombra que acompaña al nicho actual.
  const spot = new THREE.SpotLight(0xffd29a, 260, 0, Math.PI / 10, 0.9, 1.7);
  spot.position.set(0, 70, 40); spot.target.position.set(0, -22, -6); spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0005; spot.shadow.normalBias = 0.03;
  Sc.add(spot, spot.target); sala.spot = spot;

  const glowT = radial(0, 0.5, "rgba(255,206,150,0.035)", "rgba(255,206,150,0)");
  const poolT = radial(0, 0.5, "rgba(255,210,160,0.12)", "rgba(255,210,160,0)");
  const coneT = coneTex();
  const dust: number[] = [];
  const niche = (x: number, isDoor: boolean) => {
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(70, 80), new THREE.MeshBasicMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    glow.position.set(x, -18, -7.9); Sc.add(glow);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(56, 40), new THREE.MeshBasicMaterial({ map: poolT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(x, -57.9, 4); Sc.add(pool);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(3, 26, 80, 32, 1, true), new THREE.MeshBasicMaterial({ map: coneT, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }));
    cone.position.set(x, 4, 6); Sc.add(cone);
    if (!RM.matches) for (let i = 0; i < 90; i++) { const h = hash("d" + x, i), a = hash("d" + x, i + 300) * Math.PI * 2, y = -50 + h * 90, r = (3 + (44 - y) / 80 * 23) * Math.sqrt(hash("d" + x, i + 600)); dust.push(x + Math.cos(a) * r, y, 6 + Math.sin(a) * r * 0.6); }
    if (isDoor) {
      const door = new THREE.Mesh(new THREE.PlaneGeometry(30, 52), new THREE.MeshBasicMaterial({ map: radial(0.05, 0.5, "rgba(255,120,150,0.9)", "rgba(40,10,20,0)"), transparent: true, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false }));
      door.position.set(x, -30, -7.5); Sc.add(door);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(32, 54, 1), new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.9 }));
      frame.position.set(x, -30, -8.6); Sc.add(frame);
      sala.door.hit = door;
    }
  };
  sala.pieces.forEach((p) => niche(p.x, false));
  niche(sala.door.x, true);
  if (dust.length) {
    const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.Float32BufferAttribute(dust, 3));
    const dm = new THREE.PointsMaterial({ color: 0xffdcb0, size: 0.3, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending });
    dm.onBeforeCompile = (sh) => { sh.uniforms.uTime = U.uTime; sh.vertexShader = "uniform float uTime;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed.y += mod(uTime * 0.6 + position.x * 3.1, 6.0) - 3.0; transformed.x += sin(uTime * 0.3 + position.y) * 0.6;"); };
    sala.dust = new THREE.Points(dg, dm); Sc.add(sala.dust);
  }
  // Cartelas pequeñas bajo cada pieza (HTML proyectado).
  sala.labels = sala.pieces.map((p, i) => {
    const el = document.createElement("button"); el.type = "button"; el.className = "lab sala-lab " + p.kind;
    el.innerHTML = `<b>${esc(p.rec.k === "QU1001" ? "Huánuco 1549" : nameOf(p.rec))}</b><small>${esc(p.kind === "ref" ? "pieza de referencia" : p.rec.prov || "sin procedencia")}</small>`;
    el.addEventListener("click", () => (i === Math.round(sala.pos) ? onOpen(p.rec) : salaGo(i)));
    el.hidden = true; $("#labels").appendChild(el);
    return { el, pos: new THREE.Vector3(p.x, -49, 2), scene: "sala" };
  });
  const dl = document.createElement("button"); dl.type = "button"; dl.className = "lab sala-lab door";
  dl.innerHTML = `<b>Todo el corpus</b><small>${S.DATA.records.length - 1} registros</small>`;
  dl.addEventListener("click", () => (Math.round(sala.pos) === sala.pieces.length ? onCorpus() : salaGo(sala.pieces.length)));
  dl.hidden = true; $("#labels").appendChild(dl);
  sala.labels.push({ el: dl, pos: new THREE.Vector3(sala.door.x, -49, 2), scene: "sala" });
  ensureBuilt(0);
}

// Construye las piezas cercanas al índice (las lejanas se construyen al acercarse).
export function ensureBuilt(i: number) {
  for (let j = Math.max(0, i - 2); j <= Math.min(sala.pieces.length - 1, i + 2); j++) {
    const p = sala.pieces[j];
    if (p.group || p.loading) continue;
    p.loading = true;
    getFull(p.rec.k).then((full) => { if (sala.scene) buildPiece(p, full); }).catch((e) => { p.loading = false; console.error(e); });
  }
}
function buildPiece(p: Pieza, full: Registro) {
  {
    const Q = buildQuipu(full, { calidad: "sala", rope: sala.rope });
    const b = Q.box, w = b.max.x - b.min.x, h = b.max.y - b.min.y;
    const s = Math.min(1.5, 52 / w, 40 / h);
    const g = new THREE.Group(); g.add(Q.group);
    Q.group.position.set(-(b.min.x + b.max.x) / 2, -b.max.y, 0);
    g.scale.setScalar(s); g.position.set(p.x, 6, 0);
    sala.scene.add(g);
    const hit = new THREE.Mesh(new THREE.PlaneGeometry(58, 56), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(p.x, -20, 1); sala.scene.add(hit);
    p.group = g; p.hit = hit; p.Q = Q;
    req();
  }
}

export function salaGo(i: number, instant = false) {
  sala.target = Math.max(0, Math.min(sala.pieces.length, i));
  sala.idx = Math.round(sala.target);
  ensureBuilt(Math.min(sala.idx, sala.pieces.length - 1));
  if (instant || RM.matches) sala.pos = sala.target;
  req();
  document.dispatchEvent(new CustomEvent("sala:pieza", { detail: sala.idx }));
}
export function salaCamera(dt: number) {
  if (!sala.spot) return;
  const d = sala.target - sala.pos;
  if (Math.abs(d) > 0.0005) { sala.pos += d * Math.min(1, dt * 3.2); req(); } else sala.pos = sala.target;
  const x = sala.pos * NICHE;
  const px = sala.parallax.x * 6, py = sala.parallax.y * 3;
  S.camera.position.set(x + px, -12 + py, 118);
  S.camera.lookAt(x, -16, 0);
  sala.spot.position.set(x + 6, 70, 40); sala.spot.target.position.set(x, -24, -6); sala.spot.target.updateMatrixWorld();
  sala.key.position.set(x - 20, 60, 70); sala.key.target.position.set(x, -20, 0); sala.key.target.updateMatrixWorld();
}
export function salaPick(ray: THREE.Raycaster): { door?: boolean; i: number; rec?: Resumen } | null {
  const objs: THREE.Object3D[] = sala.pieces.filter((p) => p.hit).map((p) => p.hit!);
  if (sala.door.hit) objs.push(sala.door.hit);
  const h = ray.intersectObjects(objs, false)[0];
  if (!h) return null;
  if (h.object === sala.door.hit) return { door: true, i: sala.pieces.length };
  const i = sala.pieces.findIndex((p) => p.hit === h.object);
  return { i, rec: sala.pieces[i].rec };
}

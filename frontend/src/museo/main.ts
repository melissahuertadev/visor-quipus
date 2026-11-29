// Motor del explorador: un lienzo, tres escenas (la sala, el quipu y todo el corpus), vuelos de cámara,
// física de cuerdas, pelusa, puntero y teclado. La interfaz (cartela, cajón, visita) está en ui.js.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { S, U, getFull, salaUrl, $, esc, RM, SRGB, ROLE_COLORS, ROLE_ORDER, req, motion, flyCamera, stepTween, nameOf, byKey, announce } from "./estado";
import { buildQuipu, STEP } from "./quipu3d";
import { createRope, startSim, stopSim, stepRope, turnRope } from "./fisica";
import { buildFluff, buildShells } from "./pelusa";
import { buildGrafo, showGrafo, frame as grafoFrame, focusNode } from "./grafo";
import { sala, buildSala, salaGo, salaCamera, salaPick, ensureBuilt, type Etiqueta } from "./sala";
import type { Entrada, Quipu, Rec, Registro, Rope, Vista } from "./tipos";

type Golpe = { Q: Quipu; e: Entrada };
import * as UI from "./ui";

const quipu = {
  scene: new THREE.Scene(), A: null as Quipu | null, B: null as Quipu | null, labels: [] as Etiqueta[],
  rope: null as unknown as Rope, still: null as unknown as Rope, hover: null as Golpe | null, sel: null as Golpe | null,
  grow: 0, growTo: 0, fluff: null as THREE.Object3D | null, shells: null as THREE.Object3D | null, fluffAt: null as string | null, fps: [] as number[],
  box: new THREE.Box3(), hoverMark: null as THREE.Mesh | null, selMark: null as THREE.Mesh | null,
};
type ConMalla = THREE.Object3D & { geometry?: THREE.BufferGeometry; material?: THREE.Material | THREE.Material[] };

// ---------------------------------------------------------------- motor
function grainPass() {
  return new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: U.uTime, uAmt: { value: RM.matches ? 0 : 0.035 }, uVig: { value: 0.55 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uAmt, uVig; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uTime * 3.1) * 43758.5453); }
      void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 d = vUv - 0.5; float v = 1.0 - uVig * dot(d, d) * 1.6;
        c.rgb *= v; c.rgb += (h(vUv * 1000.0) - 0.5) * uAmt; gl_FragColor = c; }`,
  });
}
function initEngine() {
  const host = $("#stage");
  const r = (S.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }));
  r.setPixelRatio(Math.min(S.quality === "bajo" ? 1.5 : 2, devicePixelRatio || 1));
  r.outputColorSpace = SRGB;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.localClippingEnabled = true;
  host.appendChild(r.domElement);
  const cv = r.domElement;
  cv.tabIndex = 0; cv.setAttribute("role", "application"); cv.setAttribute("aria-roledescription", "sala de quipus en 3D");
  cv.setAttribute("aria-label", "Sala de quipus. Flechas izquierda y derecha: recorrer las piezas; Enter: acercarse. En un quipu: flechas recorren las cuerdas, Escape vuelve a la sala.");
  S.envTex = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
  S.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 6000);
  const c = (S.controls = new OrbitControls(S.camera, cv));
  c.enableDamping = !RM.matches; c.dampingFactor = 0.07;
  c.addEventListener("change", req);
  c.addEventListener("start", () => { c.autoRotate = false; S.tween = null; });
  quipu.scene.background = new THREE.Color(0x070605);
  quipu.scene.environment = S.envTex; quipu.scene.environmentIntensity = 0.22;
  quipu.rope = createRope(); quipu.still = createRope();
  S.composer = new EffectComposer(r);
  S.renderPass = new RenderPass(quipu.scene, S.camera);
  S.composer.addPass(S.renderPass);
  S.bloomPass = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.25, 0.5, 0.8);
  S.composer.addPass(S.bloomPass);
  S.composer.addPass(new OutputPass());
  S.composer.addPass(grainPass());
  const resize = () => {
    if (!S.alive || !S.composer) return;
    const w = host.clientWidth, h = host.clientHeight;
    r.setSize(w, h, false); S.composer.setSize(w, h);
    S.camera.aspect = w / Math.max(1, h); S.camera.updateProjectionMatrix();
    req();
  };
  S.ro = new ResizeObserver(resize); S.ro.observe(host); resize();
  cv.addEventListener("pointermove", onPointer);
  cv.addEventListener("pointerdown", onDown);
  cv.addEventListener("pointerup", onUp);
  cv.addEventListener("pointerleave", () => { $("#tip").hidden = true; setHover(null); });
  cv.addEventListener("wheel", onWheel, { passive: false });
  cv.addEventListener("keydown", onKey);
  let last = performance.now();
  // Giro de la cámara alrededor del quipu (ángulos esféricos respecto al objetivo): mueve las cuerdas por inercia.
  const _off = new THREE.Vector3(), _sph = new THREE.Spherical(), _right = new THREE.Vector3(), _up = new THREE.Vector3();
  let theta = NaN, phi = NaN;
  function giro() {
    _off.copy(S.camera.position).sub(S.controls.target); _sph.setFromVector3(_off);
    if (!Number.isNaN(theta) && !S.tween) {
      let dT = _sph.theta - theta; if (dT > Math.PI) dT -= 2 * Math.PI; else if (dT < -Math.PI) dT += 2 * Math.PI;
      const dP = _sph.phi - phi;
      if (Math.abs(dT) + Math.abs(dP) > 1e-5) {
        S.camera.matrixWorld.extractBasis(_right, _up, _off);
        turnRope(quipu.rope, _right, _up, dT, dP);
      }
    }
    theta = _sph.theta; phi = _sph.phi;
  }
  const miGen = S.gen; // al volver a montar la sala (p. ej. /corpus → /sala), el bucle viejo se detiene
  (function loop(now) {
    if (!S.alive || S.gen !== miGen) return;
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (S.tween) stepTween(now);
    if (motion()) { U.uTime.value += dt; if (S.view === "sala") S.needsRender = true; }
    if (S.view === "sala") salaCamera(dt);
    if (S.view === "quipu") {
      if (quipu.grow < quipu.growTo) { quipu.grow = RM.matches ? quipu.growTo : Math.min(quipu.growTo, quipu.grow + dt * Math.max(30, quipu.growTo * 0.8)); quipu.rope.clip.constant = quipu.grow; S.needsRender = true; }
      giro();
      stepRope(quipu.rope, dt);
      fluffTick();
      if (quipu.fps.length < 120) quipu.fps.push(dt);
      else if (quipu.fps.length === 120) { quipu.fps.push(0); UI.checkQuality(quipu.fps.slice(0, 120)); }
    }
    if (S.view === "cosmos") { grafoFrame(); return; }
    const moved = S.view !== "sala" && S.controls.enabled ? S.controls.update() : false;
    if (moved || S.needsRender) { S.needsRender = false; S.composer.render(); placeLabels(); }
  })(last);
}

// ---------------------------------------------------------------- el quipu
function clearQuipu() {
  const Sc = quipu.scene;
  for (let i = Sc.children.length - 1; i >= 0; i--) {
    const o = Sc.children[i]; Sc.remove(o);
    o.traverse((n: ConMalla) => { if (n.geometry) n.geometry.dispose(); if (n.material) ([] as THREE.Material[]).concat(n.material).forEach((m) => m.dispose()); });
  }
  quipu.labels.forEach((l) => l.el.remove());
  quipu.labels = []; quipu.A = quipu.B = null; quipu.hover = quipu.sel = null; quipu.fluff = quipu.shells = null; quipu.fluffAt = null;
  stopSim(quipu.rope);
}
function velvet() {
  const s = 512, cv = document.createElement("canvas"); cv.width = cv.height = s;
  const ctx = cv.getContext("2d")!, img = ctx.createImageData(s, s);
  for (let i = 0; i < s * s; i++) { const v = 10 + Math.random() * 7; img.data[i * 4] = v; img.data[i * 4 + 1] = v * 0.95; img.data[i * 4 + 2] = v * 0.9; img.data[i * 4 + 3] = 255; }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 30); t.colorSpace = SRGB; return t;
}
// Arcos de color sobre la cuerda principal: los grupos del modelo.
function groupArcs(Q: Quipu) {
  const g = new THREE.Group(), labs: Etiqueta[] = [];
  if (!Q.rec.m) return { g, labs };
  ROLE_ORDER.forEach((role) => {
    const rr = Q.rec.m!.roles[role]; if (!rr) return;
    const x0 = Q.xs[rr[0]] - STEP * 0.45, x1 = Q.xs[rr[1]] + STEP * 0.45, pts = [];
    for (let i = 0; i <= 12; i++) { const x = x0 + (x1 - x0) * i / 12; pts.push(new THREE.Vector3(x, Q.pcurve.y(x) + 0.75, 0.2)); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.09, 6), new THREE.MeshBasicMaterial({ color: ROLE_COLORS[role], toneMapped: false }));
    g.add(m);
    const el = document.createElement("div"); el.className = "lab grp"; el.innerHTML = `<b style="--c:${ROLE_COLORS[role]}">G${role}</b>`;
    el.title = (S.DATA.groups[role] || {}).categoria || ""; el.hidden = true; $("#labels").appendChild(el);
    const mid = pts[6];
    labs.push({ el, pos: mid.clone().add(new THREE.Vector3(0, 1.1, 0)), off: Q.group.position, scene: "quipu" });
  });
  g.position.copy(Q.group.position);
  return { g, labs };
}
export function renderQuipu(rec: Registro) {
  clearQuipu();
  const Sc = quipu.scene;
  const A = buildQuipu(rec, { calidad: S.quality, rope: quipu.rope });
  Sc.add(A.group); quipu.A = A;
  let B = null, box = A.box.clone();
  if ($("#tg-compare").getAttribute("aria-pressed") === "true" && rec.k !== "QU1001") {
    B = buildQuipu(S.MODEL, { calidad: "bajo", rope: quipu.still });
    const cx = (A.box.min.x + A.box.max.x) / 2 - (B.box.min.x + B.box.max.x) / 2;
    B.group.position.set(cx, A.box.min.y - B.box.max.y - 10, 0);
    Sc.add(B.group); quipu.B = B;
    box.union(B.box.clone().translate(B.group.position));
  }
  quipu.box = box;
  const size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
  // Fondo de terciopelo negro, apenas detrás de las cuerdas: la sombra queda pegada, como en las fotos.
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(size.x * 6 + 300, size.y * 6 + 300), new THREE.MeshStandardMaterial({ map: velvet(), color: 0x9a948c, roughness: 1 }));
  bg.position.set(ctr.x, ctr.y, -2.2); bg.receiveShadow = true; Sc.add(bg);
  Sc.add(new THREE.HemisphereLight(0xfff4e6, 0x050403, 0.3));
  const span = Math.max(size.x, size.y);
  const key = new THREE.DirectionalLight(0xfff0dc, 3.2);
  key.position.set(ctr.x - span * 0.35, ctr.y + span * 0.6, span * 0.9 + 30); key.target.position.copy(ctr);
  key.castShadow = true;
  const sc = key.shadow.camera, ext = span * 0.62 + 6;
  sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = span * 3 + 120;
  const sm = S.quality === "bajo" ? 1024 : span > 160 ? 4096 : 2048;
  key.shadow.mapSize.set(sm, sm); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.015; key.shadow.radius = 5;
  Sc.add(key, key.target);
  const fill = new THREE.DirectionalLight(0xc9d6ff, 0.35); fill.position.set(ctr.x + span, ctr.y - span * 0.2, span * 0.6); Sc.add(fill);
  const rim = new THREE.DirectionalLight(0xffd9b0, 0.6); rim.position.set(ctr.x, ctr.y + span, -10); Sc.add(rim);
  if ($("#tg-groups").getAttribute("aria-pressed") === "true") for (const Q of [A, B]) {
    if (!Q) continue;
    const { g, labs } = groupArcs(Q); Sc.add(g); quipu.labels.push(...labs);
  }
  const mk = (c: number, o: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false })); m.visible = false; Sc.add(m); return m; };
  quipu.hoverMark = mk(0xfff2d6, 0.035); quipu.selMark = mk(0xffd27a, 0.06);
  startSim(quipu.rope, A.rows, A.group.position);
  quipu.growTo = -box.min.y + 40;
  quipu.grow = RM.matches || !motion() ? quipu.growTo : -box.max.y + 1;
  quipu.rope.clip.constant = quipu.grow;
  quipu.fps = [];
  S.bloomPass.strength = 0.1; S.bloomPass.threshold = 0.9;
  return { A, B };
}
function frameFor(box: THREE.Box3) {
  const ctr = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  const vf = 2 * Math.tan(THREE.MathUtils.degToRad(S.camera.fov) / 2), asp = S.camera.aspect;
  const wide = innerWidth > 900, fw = 0.86, fh = wide ? 0.74 : 0.6;
  const dist = Math.max(size.y / (vf * fh), size.x / (vf * asp * fw)) + 6;
  const d = Math.min(dist, 520), sy = wide ? 0.04 * d * vf : 0.14 * d * vf;
  return { pos: new THREE.Vector3(ctr.x, ctr.y - sy + d * 0.04, d), target: new THREE.Vector3(ctr.x, ctr.y - sy, 0) };
}

// ---------------------------------------------------------------- pelusa cerca de la cámara (C5)
function fluffTick() {
  const dens = { alto: 2.2, medio: 1.1, bajo: 0 }[S.quality];
  if (!dens || !quipu.A || S.tween) return;
  const d = S.camera.position.distanceTo(S.controls.target);
  const near = d < 60, t = S.controls.target;
  const key = near ? `${Math.round(t.x / 4)}:${Math.round(t.y / 4)}:${quipu.sel ? quipu.sel.e.row : ""}` : "";
  if (key === quipu.fluffAt) return;
  quipu.fluffAt = key;
  for (const k of ["fluff", "shells"] as const) { const o = quipu[k]; if (!o) continue; quipu.scene.remove(o); o.traverse((n: ConMalla) => { n.geometry?.dispose(); if (n.material) ([] as THREE.Material[]).concat(n.material).forEach((m) => m.dispose()); }); quipu[k] = null; }
  if (!near) return;
  const R = d * 0.55;
  const list = S.quality === "alto"
    ? quipu.A.entries.filter((e) => Math.hypot((e.top.x + e.end.x) / 2 - t.x, (e.top.y + e.end.y) / 2 - t.y) < R + e.len / 2).slice(0, 160)
    : quipu.sel ? [quipu.sel.e] : [];
  const f = buildFluff(list, quipu.rope, dens);
  if (f) { quipu.fluff = f; quipu.scene.add(f); }
  if (quipu.sel && quipu.sel.Q === quipu.A) { quipu.shells = buildShells(quipu.sel.e, quipu.rope); quipu.scene.add(quipu.shells); }
  req();
}

// ---------------------------------------------------------------- vistas
export function setView(v: Vista) {
  S.view = v;
  document.body.dataset.vista = v;
  const c = S.controls;
  S.renderPass.scene = v === "sala" ? sala.scene : quipu.scene;
  showGrafo(v === "cosmos");
  S.renderer.domElement.style.visibility = v === "cosmos" ? "hidden" : "";
  $("#tip").hidden = true;
  c.enabled = v !== "sala";
  if (v === "cosmos") { c.enabled = false; }
  else if (v === "quipu") {
    c.autoRotate = false; c.minDistance = 3; c.maxDistance = 900; c.enablePan = true; c.screenSpacePanning = true;
    c.minPolarAngle = Math.PI * 0.2; c.maxPolarAngle = Math.PI * 0.8; c.minAzimuthAngle = -Math.PI * 0.4; c.maxAzimuthAngle = Math.PI * 0.4;
  } else {
    S.bloomPass.strength = 0.3; S.bloomPass.threshold = 0.75;
  }
  UI.onView(v);
  req();
}

export async function openRecord(rec: Rec, opts: { keepFocus?: boolean; direct?: boolean; fast?: boolean } = {}) {
  if (S.busy) return;
  S.busy = true;
  try { if (!rec.cords) rec = await getFull(rec.k); } catch (e) { S.busy = false; announce("No se pudo cargar el registro."); console.error(e); return; }
  if (S.view !== "quipu") S.from = S.view;
  S.current = rec;
  try { history.replaceState(null, "", salaUrl(rec)); } catch (e) {}
  const go = () => {
    $("#fade").classList.add("on");
    setTimeout(() => {
      if (!S.alive) return;
      const { A } = renderQuipu(rec as Registro);
      setView("quipu");
      UI.showRecord(rec, A);
      const f = frameFor(quipu.box);
      flyCamera(f.pos.clone().add(new THREE.Vector3(0, f.pos.z * 0.12, f.pos.z * 0.35)), f.target, 0);
      $("#fade").classList.remove("on");
      flyCamera(f.pos, f.target, opts.fast ? 700 : 1600, () => { S.busy = false; });
      if (RM.matches) S.busy = false;
      announce(`${nameOf(rec)}. ${A.entries.length} cuerdas. Flechas para recorrerlas; Escape para volver.`);
      if (!opts.keepFocus) S.renderer.domElement.focus({ preventScroll: true });
    }, RM.matches ? 0 : 300);
  };
  if (S.view === "sala" && !opts.direct) {
    const i = sala.pieces.findIndex((p) => p.rec.k === rec.k);
    if (i >= 0) { salaGo(i); setTimeout(go, RM.matches ? 0 : 450); return; }
  }
  if (S.view === "cosmos" && !opts.direct) {
    focusNode(rec); setTimeout(go, RM.matches ? 0 : 350);
    return;
  }
  go();
}
export function toSala(i?: number) {
  if (!S.alive) return;
  $("#fade").classList.add("on");
  setTimeout(() => {
    if (!S.alive) return;
    clearQuipu(); setView("sala");
    const cur = S.current;
    const k = i ?? Math.max(0, sala.pieces.findIndex((p) => !!cur && p.rec.k === cur.k));
    salaGo(k, true);
    S.current = null; $("#fade").classList.remove("on");
    try { history.replaceState(null, "", salaUrl(null)); } catch (e) {}
    announce("La sala. Flechas para recorrer las piezas.");
    S.renderer.domElement.focus({ preventScroll: true });
  }, RM.matches ? 0 : 300);
}
export function toCosmos(_opts: { pos?: THREE.Vector3; target?: THREE.Vector3 } = {}) {
  if (!S.alive) return;
  $("#fade").classList.add("on");
  setTimeout(() => {
    if (!S.alive) return;
    clearQuipu(); setView("cosmos");
    try { history.replaceState(null, "", "/corpus"); } catch (e) {}
    $("#fade").classList.remove("on");
    S.current = null;
    announce("Todo el corpus.");
  }, RM.matches ? 0 : 300);
}
export const back = () => (S.from === "cosmos" ? toCosmos() : toSala());
export function rerender() {
  if (S.view !== "quipu" || !S.current) return;
  const keep = { p: S.camera.position.clone(), t: S.controls.target.clone() }, hadB = !!quipu.B;
  renderQuipu(S.current); UI.showRecord(S.current, quipu.A!, true);
  quipu.grow = quipu.growTo; quipu.rope.clip.constant = quipu.grow;
  if (!!quipu.B !== hadB) { const f = frameFor(quipu.box); flyCamera(f.pos, f.target, 900); } else flyCamera(keep.p, keep.t, 0);
}

// ---------------------------------------------------------------- puntero y teclado
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
ray.params.Points.threshold = 1.1;
let drag: { x: number; y: number; pos: number; moved: boolean } | null = null;
function castAt(e: PointerEvent | MouseEvent) {
  const r = S.renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, S.camera);
}
function quipuHit(e: PointerEvent): Golpe | null {
  castAt(e);
  let best = null;
  for (const Q of [quipu.A, quipu.B]) {
    if (!Q) continue;
    const h = ray.intersectObject(Q.pick, false)[0];
    if (h && (!best || h.distance < best.h.distance)) best = { h, Q };
  }
  return best ? { Q: best.Q, e: best.Q.entries[best.h.instanceId!]! } : null;
}
function showTip(e: PointerEvent, html: string | null) {
  const tip = $("#tip");
  if (!html) { tip.hidden = true; return; }
  tip.innerHTML = html; tip.hidden = false;
  tip.style.left = Math.min(e.clientX, innerWidth - 300) + "px"; tip.style.top = e.clientY + "px";
}
function onDown(e: PointerEvent) { drag = { x: e.clientX, y: e.clientY, pos: sala.target, moved: false }; }
function onUp(e: PointerEvent) {
  const d = drag; drag = null;
  if (!d || d.moved) { if (d && S.view === "sala") salaGo(Math.round(sala.target)); return; }
  if (S.view === "sala") {
    castAt(e); const h = salaPick(ray);
    if (!h) return;
    if (h.door) { Math.round(sala.pos) === sala.pieces.length ? toCosmos() : salaGo(h.i); return; }
    if (h.i === Math.round(sala.pos) && h.rec) openRecord(h.rec); else salaGo(h.i);
  } else if (S.view === "quipu") { const hit = quipuHit(e); if (hit) selectCord(hit.Q, hit.e, false); }
}
function onPointer(e: PointerEvent) {
  if (S.view === "sala") {
    sala.parallax.set((e.clientX / innerWidth - 0.5) * 2, -(e.clientY / innerHeight - 0.5) * 2); req();
    if (drag) {
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 6) drag.moved = true;
      if (drag.moved) { sala.target = Math.max(0, Math.min(sala.pieces.length, drag.pos - dx / (innerWidth * 0.45))); ensureBuilt(Math.round(sala.target)); }
      return;
    }
    castAt(e); const h = salaPick(ray);
    S.renderer.domElement.style.cursor = h ? "pointer" : "grab";
    return;
  }
  if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true;
  // quipu: el puntero muestra la cuerda bajo el cursor (las cuerdas solo se mueven al girar la cámara)
  castAt(e);
  const hit = quipuHit(e);
  setHover(hit);
  S.renderer.domElement.style.cursor = hit ? "pointer" : "";
  showTip(e, hit ? UI.cordTip(hit.Q, hit.e) : null);
  UI.hint("cuerdas");
}
function onWheel(e: WheelEvent) {
  if (S.view !== "sala") return;
  e.preventDefault();
  const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  sala.wheel = (sala.wheel || 0) + d;
  if (Math.abs(sala.wheel) > 60) { salaGo(Math.round(sala.target) + Math.sign(sala.wheel)); sala.wheel = 0; }
}
function markCord(mark: THREE.Mesh | null, Q: Quipu | null, e: Entrada | null) {
  if (!mark) return;
  if (!e || !Q) { mark.visible = false; req(); return; }
  const dv = e.end.clone().sub(e.top), l = dv.length() + 1.2;
  mark.scale.set(e.info.sub ? 0.4 : STEP * 0.8, l, 1);
  mark.position.set((e.top.x + e.end.x) / 2 + Q.group.position.x, (e.top.y + e.end.y) / 2 + Q.group.position.y, -2.1);
  mark.rotation.z = Math.atan2(dv.x, -dv.y);
  mark.visible = true; req();
}
function setHover(hit: Golpe | null) { quipu.hover = hit; markCord(quipu.hoverMark, hit && hit.Q, hit && hit.e); }
export function selectCord(Q: Quipu, e: Entrada, fly: boolean) {
  quipu.sel = { Q, e };
  markCord(quipu.selMark, Q, e);
  UI.showCord(Q, e);
  quipu.fluffAt = null;
  if (fly) {
    const mid = e.top.clone().lerp(e.end, 0.5).add(Q.group.position);
    const d = Math.max(14, e.len * 1.05);
    flyCamera(new THREE.Vector3(mid.x + d * 0.1, mid.y + d * 0.06, d), mid, 900);
  }
}
export function clearCord() { quipu.sel = null; markCord(quipu.selMark, null, null); quipu.fluffAt = null; }
function onKey(e: KeyboardEvent) {
  if (e.key === "Escape") { if (UI.closeTop()) return; if (S.view === "quipu") back(); else if (S.view === "cosmos") toSala(); e.preventDefault(); return; }
  if (S.view === "sala") {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") { salaGo(Math.round(sala.target) + (e.key === "ArrowRight" ? 1 : -1)); e.preventDefault(); }
    else if (e.key === "Enter") { const i = Math.round(sala.target); i === sala.pieces.length ? toCosmos() : openRecord(sala.pieces[i].rec); e.preventDefault(); }
    return;
  }
  if (S.view !== "quipu" || !quipu.A) return;
  const list = quipu.A.entries.filter((x) => !x.info.sub);
  let i = quipu.sel && quipu.sel.Q === quipu.A && !quipu.sel.e.info.sub ? list.indexOf(quipu.sel.e) : quipu.A.lo - 1;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    i = Math.max(0, Math.min(list.length - 1, i + (e.shiftKey ? 10 : 1) * (e.key === "ArrowRight" ? 1 : -1)));
    selectCord(quipu.A, list[i], false);
    const x = (list[i].top.x + list[i].end.x) / 2, f = S.controls.target.clone(), off = S.camera.position.clone().sub(f);
    if (Math.abs(x - f.x) > 8) { const t = new THREE.Vector3(x, f.y, f.z); flyCamera(t.clone().add(off), t, 400); }
    e.preventDefault();
  } else if (e.key === "Enter" && quipu.sel) { selectCord(quipu.sel.Q, quipu.sel.e, true); e.preventDefault(); }
  else if (e.key === "+" || e.key === "=" || e.key === "-") {
    const off = S.camera.position.clone().sub(S.controls.target).multiplyScalar(e.key === "-" ? 1.25 : 0.8);
    flyCamera(S.controls.target.clone().add(off), S.controls.target.clone(), 250); e.preventDefault();
  }
}

// Etiquetas HTML proyectadas.
const _v = new THREE.Vector3();
function placeLabels() {
  const W = innerWidth, H = innerHeight;
  const place = (l: Etiqueta, active: boolean, maxD = 1e9) => {
    if (!active) { l.el.hidden = true; return; }
    _v.copy(l.pos); if (l.off) _v.add(l.off);
    const dist = S.camera.position.distanceTo(_v);
    _v.project(S.camera);
    const show = _v.z < 1 && Math.abs(_v.x) < 1.05 && Math.abs(_v.y) < 1.05 && dist < maxD;
    l.el.hidden = !show;
    if (show) l.el.style.transform = `translate(${(_v.x * 0.5 + 0.5) * W}px, ${(-_v.y * 0.5 + 0.5) * H}px) translate(-50%, -100%)`;
  };
  sala.labels.forEach((l, i) => place(l, S.view === "sala" && i !== Math.round(sala.target), 200));
  quipu.labels.forEach((l) => place(l, S.view === "quipu"));
  // rótulos de grupo: si dos chocan en pantalla, se oculta el segundo
  let lastX = -1e9;
  quipu.labels.filter((l) => !l.el.hidden).map((l) => ({ l, x: l.el.getBoundingClientRect().left })).sort((a, b) => a.x - b.x)
    .forEach(({ l, x }) => { const w = l.el.getBoundingClientRect().width; if (x < lastX + 4) l.el.hidden = true; else lastX = x + w; });
}

// ---------------------------------------------------------------- arranque
async function loadData() {
  const get = (u: string) => fetch(u).then((r) => { if (!r.ok) throw new Error(`${u}: HTTP ${r.status}`); return r.json(); });
  const bar = $("#loader-bar");
  const [catalogo, records, matriz, model] = await Promise.all([get("/api/catalogo"), get("/api/registros?filtro=todos"), get("/api/matriz"), getFull("QU1001")]);
  bar.style.width = "100%";
  return { data: { ...catalogo, matriz, records }, model };
}
async function start(gen: number) {
  const { data, model } = await loadData();
  if (gen !== S.gen) return; // se desmontó (o se montó de nuevo) mientras cargaba
  S.DATA = data; S.MODEL = model;
  S.quality = UI.initialQuality();
  $("#loader-msg").textContent = "Encendiendo la sala…";
  await new Promise((r) => setTimeout(r, 30));
  initEngine();
  buildSala((rec) => openRecord(rec), () => toCosmos());
  buildGrafo((rec) => openRecord(rec));
  UI.init({ openRecord, toSala, toCosmos, back, rerender, selectCord, clearCord, salaGo, getQuipu: () => quipu });
  const foto = new URLSearchParams(location.search).get("foto");
  const seg = decodeURIComponent((location.pathname.match(/^\/sala\/(.+)$/) || [])[1] || (location.hash || "").slice(1));
  const fromHash = (foto && byKey(foto)) || (seg && byKey(seg));
  if (foto) document.body.classList.add("foto");
  setView("sala");
  salaGo(0, true);
  if (fromHash) openRecord(fromHash, { direct: true, fast: true });
  else if (location.pathname === "/corpus") { setView("cosmos"); announce("Todo el corpus."); }
  $("#loader").classList.add("done");
  // Las flechas recorren la sala aunque el foco no esté en el lienzo (salvo en campos de texto).
  document.addEventListener("keydown", (e) => {
    const t = e.target as HTMLElement;
    if (t === S.renderer.domElement || /INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable) return;
    if (S.view === "sala" && ["ArrowLeft", "ArrowRight", "Enter"].includes(e.key) && !t.closest("button,a")) onKey(e);
    else if (S.view === "quipu" && ["ArrowLeft", "ArrowRight"].includes(e.key) && !t.closest("button,a,details")) onKey(e);
  }, { signal: S.ctrl.signal });
}
export function iniciar() {
  S.ctrl = new AbortController(); S.alive = true; S.gen = (S.gen || 0) + 1;
  return start(S.gen).catch((e) => {
    console.error(e);
    const msg = $("#loader-msg");
    if (msg) msg.innerHTML = `No se pudieron cargar los datos (${esc(e.message)}). Prueba la <a href="/clasico">vista clásica</a>.`;
  });
}
export function destruir() {
  S.alive = false; S.gen = (S.gen || 0) + 1;
  if (S.ro) { S.ro.disconnect(); S.ro = null; }
  if (S.ctrl) S.ctrl.abort();
  try { clearQuipu(); } catch (e) {}
  if (S.composer) S.composer.dispose();
  if (S.renderer) { S.renderer.dispose(); S.renderer.forceContextLoss(); S.renderer.domElement.remove(); }
  S.renderer = null as unknown as typeof S.renderer; S.composer = null as unknown as typeof S.composer; S.busy = false; S.tween = null; S.view = "sala"; S.current = null;
}

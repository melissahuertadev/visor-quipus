// Física de cuerdas en la CPU (Verlet + restricciones de distancia), al estilo de Ten Minute Physics (PBD).
// Cada cuerda tiene K nodos; el primero queda en su amarre (la principal, o el punto de su madre en las
// subsidiarias). Un resorte suave devuelve cada nodo a su forma de reposo (la de la foto), así la pieza no se
// desarma. Solo se mueve cuando se gira la cámara, como si se girara la pieza en la mano: las puntas quedan
// un poco atrás por inercia y vuelven a su sitio. Sin viento ni empuje del puntero (sobresaltaban). El desplazamiento de cada nodo respecto al reposo va a una
// textura que el vertex shader interpola (quipu3d.js → ROPE_GLSL).
import * as THREE from "three";
import { req, motion } from "./estado";
import type { Fila, Rope } from "./tipos";

const KMAX = 16;
export function createRope(): Rope {
  const data = new Float32Array(KMAX * 4 * 4);
  const tex = new THREE.DataTexture(data, KMAX, 4, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true;
  return {
    uRope: { value: tex }, uRopeOn: { value: 0 }, clip: new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e5),
    sim: null,
  };
}

// rows: [{ rest: Vector3[], len, parent, parentU, top }] en coordenadas del grupo del quipu.
export function startSim(rope: Rope, rows: Fila[], offset: THREE.Vector3) {
  const R = rows.length;
  if (!R) { rope.sim = null; rope.uRopeOn.value = 0; return; }
  const h = Math.max(4, R);
  const data = new Float32Array(KMAX * h * 4);
  const old = rope.uRope.value; old.dispose();
  const tex = new THREE.DataTexture(data, KMAX, h, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true;
  rope.uRope.value = tex;
  const K = new Int32Array(R), start = new Int32Array(R + 1);
  rows.forEach((r: Fila, i: number) => { K[i] = r.rest.length; start[i + 1] = start[i] + K[i]; });
  const n = start[R];
  const rest = new Float32Array(n * 3), pos = new Float32Array(n * 3), prv = new Float32Array(n * 3), seg = new Float32Array(n), stiff = new Float32Array(n);
  rows.forEach((r: Fila, i: number) => {
    r.rest.forEach((p: THREE.Vector3, k: number) => {
      const j = start[i] + k;
      rest.set([p.x, p.y, p.z], j * 3); pos.set([p.x, p.y, p.z], j * 3); prv.set([p.x, p.y, p.z], j * 3);
      if (k) seg[j] = p.distanceTo(r.rest[k - 1]);
      // cerca del amarre la cuerda es más rígida; las superiores, que suben, más todavía
      const u = k / (r.rest.length - 1);
      stiff[j] = (r.top ? 0.12 : 0.025) + 0.06 * (1 - u) * (1 - u);
    });
  });
  rope.sim = { rows, R, K, start, n, rest, pos, prv, seg, stiff, data, offset: offset.clone(), awake: 90, t: 0, push: null };
  rope.uRopeOn.value = 1;
}
export function stopSim(rope: Rope) { rope.sim = null; rope.uRopeOn.value = 0; }

// Desplazamiento interpolado de una fila en u (para fijar las subsidiarias a su madre).
function dispAt(sim: NonNullable<Rope["sim"]>, row: number, u: number, out: Float64Array) {
  const K = sim.K[row], f = u * (K - 1), i = Math.min(K - 2, Math.floor(f)), t = f - i, a = (sim.start[row] + i) * 3, b = a + 3;
  out[0] = (sim.pos[a] - sim.rest[a]) * (1 - t) + (sim.pos[b] - sim.rest[b]) * t;
  out[1] = (sim.pos[a + 1] - sim.rest[a + 1]) * (1 - t) + (sim.pos[b + 1] - sim.rest[b + 1]) * t;
  out[2] = (sim.pos[a + 2] - sim.rest[a + 2]) * (1 - t) + (sim.pos[b + 2] - sim.rest[b + 2]) * t;
}

// Giro de la cámara en este cuadro: la pieza «gira» al revés y las cuerdas se quedan atrás por inercia.
// right/up: ejes de la cámara (en el grupo del quipu = mundo, sin rotación); dTheta/dPhi en radianes por cuadro.
const GANANCIA = 2.2, VMAX = 0.09;
export function turnRope(rope: Rope, right: THREE.Vector3, up: THREE.Vector3, dTheta: number, dPhi: number) {
  if (!rope.sim) return;
  const a = THREE.MathUtils.clamp(-dTheta * GANANCIA, -VMAX, VMAX), b = THREE.MathUtils.clamp(dPhi * GANANCIA * 0.5, -VMAX, VMAX);
  if (Math.abs(a) + Math.abs(b) < 1e-5) return;
  rope.sim.push = { o: new THREE.Vector3(), d: new THREE.Vector3(), v: right.clone().multiplyScalar(a).addScaledVector(up, b), r: 0, life: 1 };
  rope.sim.awake = 90;
}

const _d = new Float64Array(3);
export function stepRope(rope: Rope, dt: number) {
  const sim = rope.sim;
  if (!sim) return false;
  if (!motion()) { if (sim.push) sim.push = null; if (sim.awake <= 0) return false; }
  else if (sim.awake <= 0 && !sim.push) return false;
  sim.t += dt;
  const { R, K, start, rest, pos, prv, seg, stiff } = sim;
  const damp = 0.94;
  const p = sim.push;
  let energy = 0;
  // 1) integración con resorte al reposo y la inercia del giro (más fuerte hacia la punta)
  for (let r = 0; r < R; r++) {
    const row = sim.rows[r];
    let ox = 0, oy = 0, oz = 0;
    if (row.parent >= 0) { dispAt(sim, row.parent, row.parentU, _d); ox = _d[0]; oy = _d[1]; oz = _d[2]; }
    const s0 = start[r];
    for (let k = 0; k < K[r]; k++) {
      const j = (s0 + k) * 3;
      if (k === 0) { pos[j] = rest[j] + ox; pos[j + 1] = rest[j + 1] + oy; pos[j + 2] = rest[j + 2] + oz; prv[j] = pos[j]; prv[j + 1] = pos[j + 1]; prv[j + 2] = pos[j + 2]; continue; }
      const u = k / (K[r] - 1);
      let vx = (pos[j] - prv[j]) * damp, vy = (pos[j + 1] - prv[j + 1]) * damp, vz = (pos[j + 2] - prv[j + 2]) * damp;
      const st = stiff[s0 + k];
      vx += (rest[j] + ox - pos[j]) * st; vy += (rest[j + 1] + oy - pos[j + 1]) * st; vz += (rest[j + 2] + oz - pos[j + 2]) * st;
      if (p) { const w = u * u; vx += p.v.x * w; vy += p.v.y * w; vz += p.v.z * w; }
      prv[j] = pos[j]; prv[j + 1] = pos[j + 1]; prv[j + 2] = pos[j + 2];
      pos[j] += vx; pos[j + 1] += vy; pos[j + 2] += vz;
      energy = Math.max(energy, Math.abs(vx) + Math.abs(vy) + Math.abs(vz));
    }
  }
  // 2) restricciones de distancia (el largo de cada tramo se conserva: el dato del largo no cambia)
  for (let it = 0; it < 3; it++) {
    for (let r = 0; r < R; r++) {
      const s0 = start[r];
      for (let k = 1; k < K[r]; k++) {
        const a = (s0 + k - 1) * 3, b = (s0 + k) * 3;
        const dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], dz = pos[b + 2] - pos[a + 2];
        const d = Math.hypot(dx, dy, dz) || 1e-6, diff = (d - seg[s0 + k]) / d;
        if (k === 1) { pos[b] -= dx * diff; pos[b + 1] -= dy * diff; pos[b + 2] -= dz * diff; }
        else {
          const h = diff * 0.5;
          pos[a] += dx * h; pos[a + 1] += dy * h; pos[a + 2] += dz * h;
          pos[b] -= dx * h; pos[b + 1] -= dy * h; pos[b + 2] -= dz * h;
        }
      }
    }
  }
  if (p && --p.life <= 0) sim.push = null;
  // 3) a la textura: desplazamiento respecto al reposo
  const data = rope.uRope.value.image.data as unknown as Float32Array;
  for (let r = 0; r < R; r++) {
    const s0 = start[r];
    for (let k = 0; k < K[r]; k++) {
      const j = (s0 + k) * 3, o = (r * 16 + k) * 4;
      data[o] = pos[j] - rest[j]; data[o + 1] = pos[j + 1] - rest[j + 1]; data[o + 2] = pos[j + 2] - rest[j + 2];
    }
  }
  rope.uRope.value.needsUpdate = true;
  sim.awake = energy > 0.0008 ? 90 : sim.awake - 1;
  req();
  return true;
}

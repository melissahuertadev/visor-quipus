// Física de cuerdas en la CPU (Verlet + restricciones de distancia), al estilo de Ten Minute Physics (PBD).
// Cada cuerda tiene K nodos; el primero queda en su amarre (la principal, o el punto de su madre en las
// subsidiarias). Un resorte suave devuelve cada nodo a su forma de reposo (la de la foto), así la pieza no se
// desarma: el viento la mece y el puntero la aparta. El desplazamiento de cada nodo respecto al reposo va a una
// textura que el vertex shader interpola (quipu3d.js → ROPE_GLSL).
import * as THREE from "three";
import { S, req, motion } from "./estado.js";

const KMAX = 16;
export function createRope() {
  const data = new Float32Array(KMAX * 4 * 4);
  const tex = new THREE.DataTexture(data, KMAX, 4, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true;
  return {
    uRope: { value: tex }, uRopeOn: { value: 0 }, clip: new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e5),
    sim: null,
  };
}

// rows: [{ rest: Vector3[], len, parent, parentU, top }] en coordenadas del grupo del quipu.
export function startSim(rope, rows, offset) {
  const R = rows.length;
  if (!R) { rope.sim = null; rope.uRopeOn.value = 0; return; }
  const h = Math.max(4, R);
  const data = new Float32Array(KMAX * h * 4);
  const old = rope.uRope.value; old.dispose();
  const tex = new THREE.DataTexture(data, KMAX, h, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true;
  rope.uRope.value = tex;
  const K = new Int32Array(R), start = new Int32Array(R + 1);
  rows.forEach((r, i) => { K[i] = r.rest.length; start[i + 1] = start[i] + K[i]; });
  const n = start[R];
  const rest = new Float32Array(n * 3), pos = new Float32Array(n * 3), prv = new Float32Array(n * 3), seg = new Float32Array(n), stiff = new Float32Array(n);
  rows.forEach((r, i) => {
    r.rest.forEach((p, k) => {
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
export function stopSim(rope) { rope.sim = null; rope.uRopeOn.value = 0; }

// Desplazamiento interpolado de una fila en u (para fijar las subsidiarias a su madre).
function dispAt(sim, row, u, out) {
  const K = sim.K[row], f = u * (K - 1), i = Math.min(K - 2, Math.floor(f)), t = f - i, a = (sim.start[row] + i) * 3, b = a + 3;
  out[0] = (sim.pos[a] - sim.rest[a]) * (1 - t) + (sim.pos[b] - sim.rest[b]) * t;
  out[1] = (sim.pos[a + 1] - sim.rest[a + 1]) * (1 - t) + (sim.pos[b + 1] - sim.rest[b + 1]) * t;
  out[2] = (sim.pos[a + 2] - sim.rest[a + 2]) * (1 - t) + (sim.pos[b + 2] - sim.rest[b + 2]) * t;
}

// El puntero: un rayo en coordenadas del grupo y su velocidad lateral (cm por cuadro).
export function pushRope(rope, ray, vel, radius) {
  if (!rope.sim) return;
  rope.sim.push = { o: ray.origin.clone().sub(rope.sim.offset), d: ray.direction.clone(), v: vel.clone(), r: radius, life: 2 };
  rope.sim.awake = 120;
}

const _d = new Float64Array(3);
export function stepRope(rope, dt) {
  const sim = rope.sim;
  if (!sim) return false;
  const wind = motion();
  if (!wind && sim.awake <= 0 && !sim.push) return false;
  sim.t += dt;
  const { R, K, start, rest, pos, prv, seg, stiff } = sim;
  const damp = 0.965, t = sim.t;
  const p = sim.push;
  let energy = 0;
  // 1) integración con resorte al reposo, viento y empuje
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
      if (wind) {
        const w = u * u * 0.0045;
        vx += Math.sin(t * 0.7 + rest[j] * 0.08) * w + Math.sin(t * 1.9 + rest[j + 1] * 0.3 + r) * w * 0.4;
        vz += Math.cos(t * 0.55 + rest[j] * 0.06) * w * 0.8;
      }
      if (p) {
        // distancia del nodo al rayo; dentro del radio se aparta y toma la velocidad del puntero
        const qx = pos[j] - p.o.x, qy = pos[j + 1] - p.o.y, qz = pos[j + 2] - p.o.z;
        const tt = qx * p.d.x + qy * p.d.y + qz * p.d.z;
        const cx = qx - p.d.x * tt, cy = qy - p.d.y * tt, cz = qz - p.d.z * tt;
        const dist = Math.hypot(cx, cy, cz);
        if (dist < p.r) {
          const f = (1 - dist / p.r) * 0.35, inv = dist > 1e-4 ? 1 / dist : 0;
          vx += cx * inv * f * 0.6 + p.v.x * f; vy += cy * inv * f * 0.6 + p.v.y * f; vz += cz * inv * f * 0.6 + p.v.z * f;
        }
      }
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
  const data = rope.uRope.value.image.data;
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

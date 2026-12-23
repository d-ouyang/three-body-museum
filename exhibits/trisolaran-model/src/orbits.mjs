import { BALL, REST } from './layout.mjs';

// Three equal masses under softened Newtonian gravity. The levitation field is
// a weak anisotropic restoring force plus stiff walls at the edge of the flight
// volume, and a contact spring keeps the balls from interpenetrating; every
// force is conservative. Velocity Verlet with a fixed step,
// so the same simulated time always yields the same configuration.
export const DT = 1 / 240;
export const SAMPLE = 3;                 // history sample every SAMPLE steps
export const HISTORY = 300;              // samples kept for the trails
const G = 0.3, SOFT = 0.04, CONTACT = 2 * BALL.radius + 0.01, STIFF = 6000;
const K = [2, 1.5, 2];
const WALL = { radius: 0.3, height: 0.3, stiff: 220 };
const START_V = [[0.224, 0.252, 0.35], [-0.084, 0.35, -0.322], [-0.14, -0.602, -0.028]];

function accelerate(p, a) {
  for (let i = 0; i < 3; i++) {
    for (let c = 0; c < 3; c++) a[i * 3 + c] = -K[c] * p[i * 3 + c];
    const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], r = Math.hypot(x, z);
    if (r > WALL.radius) {
      const push = WALL.stiff * (r - WALL.radius) / r;
      a[i * 3] -= push * x;
      a[i * 3 + 2] -= push * z;
    }
    if (Math.abs(y) > WALL.height) a[i * 3 + 1] -= WALL.stiff * (Math.abs(y) - WALL.height) * Math.sign(y);
  }
  for (let i = 0; i < 3; i++) {
    for (let j = i + 1; j < 3; j++) {
      const dx = p[j * 3] - p[i * 3], dy = p[j * 3 + 1] - p[i * 3 + 1], dz = p[j * 3 + 2] - p[i * 3 + 2];
      const d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2);
      let f = G / Math.pow(d2 + SOFT * SOFT, 1.5);
      if (d < CONTACT) f -= STIFF * (CONTACT - d) / d;
      a[i * 3] += f * dx; a[i * 3 + 1] += f * dy; a[i * 3 + 2] += f * dz;
      a[j * 3] -= f * dx; a[j * 3 + 1] -= f * dy; a[j * 3 + 2] -= f * dz;
    }
  }
}

// Positions are relative to the centre of the flight volume.
export function createOrbits() {
  const p = new Float64Array(9), v = new Float64Array(9), a = new Float64Array(9);
  const trail = new Float32Array(HISTORY * 9);
  let steps = 0, samples = 0;

  function reset() {
    for (let i = 0; i < 3; i++) {
      for (let c = 0; c < 3; c++) {
        p[i * 3 + c] = REST[i][c];
        v[i * 3 + c] = START_V[i][c];
      }
    }
    accelerate(p, a);
    steps = samples = 0;
    record();
  }
  function record() {
    trail.set(p, (samples % HISTORY) * 9);
    samples++;
  }
  function step() {
    for (let k = 0; k < 9; k++) {
      v[k] += a[k] * DT / 2;
      p[k] += v[k] * DT;
    }
    accelerate(p, a);
    for (let k = 0; k < 9; k++) v[k] += a[k] * DT / 2;
    steps++;
    if (steps % SAMPLE === 0) record();
  }
  // Advance to simulated time t (seconds); rewinding restarts from rest.
  function advance(t) {
    const target = Math.max(0, Math.floor(t / DT + 1e-9));
    if (target < steps) reset();
    while (steps < target) step();
  }
  // Sample k steps back from the newest (0 = newest), or null if not recorded.
  function past(k, ball, out) {
    if (k >= Math.min(samples, HISTORY)) return null;
    const o = ((samples - 1 - k) % HISTORY) * 9 + ball * 3;
    out[0] = trail[o]; out[1] = trail[o + 1]; out[2] = trail[o + 2];
    return out;
  }
  reset();
  return {
    reset, advance, past, positions: p, velocities: v,
    get time() { return steps * DT; },
    get recorded() { return Math.min(samples, HISTORY); }
  };
}

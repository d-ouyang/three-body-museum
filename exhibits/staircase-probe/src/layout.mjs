// Model units only fix proportions. The real craft is wildly out of scale
// (a sail kilometres across trailing a 45 cm capsule on 500 km cables), so the
// distances here are compressed beyond recognition and map to no metric figure.
// The craft flies along +x; +y is up. The sail bulges forward like a parachute
// laid on its side, its open mouth facing the capsule and the blasts behind.

export const SAIL = { rim: 0.56, depth: 0.36, radius: 1.0, seams: 16 };
export const CABLE_ANGLES = [45, 135, 225, 315].map(d => d * Math.PI / 180);
export const CAPSULE = { x: -1.72, r: 0.22, crust: 0.04, hull: 0.012 };
export const DEWAR = { r: 0.085, h: 0.19 };
// Bombs wait on a line just outside the sail rim; each detonates once the sail
// has passed it, a little behind the rim plane.
export const ROUTE = { y: -1.16, z: 0, blast: 0.34, spacing: 0.44, count: 6, length: 0.2, radius: 0.046 };
export const FISSION = [true, true, false, true, true, false];
export const MONITORS = [
  { at: [2.05, -0.42, -0.78] },
  { at: [-0.62, -1.62, -0.52] }
];
export const PERIOD = 1.5;
// Reduced motion freezes the cycle just after a detonation.
export const FROZEN = 0.08;

// Axial position of the sail surface at radius r.
export function sailX(r) {
  const s = Math.min(1, r / SAIL.radius);
  return SAIL.rim + SAIL.depth * Math.pow(1 - s * s, 0.75);
}

// Detonation clock shared by the model and the effects. u counts bombs passed;
// age is seconds since the latest detonation.
export function cycle(time = 0, steady = false) {
  const u = steady ? FROZEN : time / PERIOD;
  const f = u - Math.floor(u);
  return { u, age: f * PERIOD, f };
}

// Bomb k's distance (in spacings) ahead of the blast point.
export function slot(k, u) {
  const n = ROUTE.count;
  return (((k - u) % n) + n) % n;
}

export const restSlot = k => k + 0.5;

// Fan reconstruction: the novel gives the hibernation temperature and the
// weight of a full set of equipment but never the pod's shape or size, so
// model units only fix proportions and map to no metric figure.
// The pod lies along x with the sleeper's head toward +x; +y is up and the
// viewer stands on the +z side.

// Tub: rounded-rectangle (superellipse) plan, open on top, rim at y = 0.
export const TUB = { a: 1, b: 0.36, wall: 0.06, floor: -0.2, bottom: -0.32, n: 4 };
// Glass canopy resting on the rim.
export const CANOPY = { a: 0.985, b: 0.345, height: 0.42, n: 4, ribs: [-0.5, 0.5] };
// Mattress and the sleeper lying on it.
export const BED = { top: -0.15 };
export const SLEEPER = { head: [0.66, -0.05, 0], headR: 0.068 };
// Shared platform under every machine.
export const BASE = { a: 1.6, b: 0.5, top: -0.6, bottom: -0.72, n: 6 };
// Cooling unit at the foot end.
export const COOLER = { x: -1.28, a: 0.21, b: 0.33, top: 0.06, fan: 0.13 };
// Circulation tower at the head end, behind the pod.
export const PUMP = { columns: [[1.15, -0.13], [1.36, -0.13], [1.255, -0.31]], radius: 0.062, low: -0.36, high: 0.24 };
// Monitor on an arm above the head end.
export const SCREEN = { center: [1.08, 0.64, -0.2], size: [0.46, 0.27], tilt: -0.38, post: [1.44, -0.34] };

// Section plane sweeps from in front of the pod (z = 0.52) to behind it and
// passes the centre line exactly at 50 %.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 0.52 - slice * 1.04;
}

// Half-extent along z of a superellipse outline at x.
export function across(x, a, b, n) {
  const t = Math.abs(x) / a;
  return t >= 1 ? 0 : b * Math.pow(1 - Math.pow(t, n), 1 / n);
}

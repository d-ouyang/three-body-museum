// Fan reconstruction: the novel never describes the Halo's shape or size, so
// model units only fix proportions and map to no metric figure.
// The ship flies along +x; the spine is the x axis and +y is up.

// Engine ring: a broad flat band in the y–z plane, centred on the origin.
// Cross-section is a superellipse around radius `mid`.
export const RING = {
  mid: 0.97, inner: 0.9, outer: 1.04, width: 0.34, round: 0.5,
  emitters: 24, panels: 48, segments: 256
};
export const HUB = { inner: 0.19, outer: 0.26, width: 0.16 };
export const SPOKES = [90, 210, 330].map(d => d * Math.PI / 180);

// [x, radius] profiles, fore to aft.
export const CABIN = {
  nose: 0.665, aft: -0.14, radius: 0.16, reach: 0.25,
  profile: [[0.665, 0], [0.56, 0.09], [0.44, 0.14], [0.3, 0.16], [-0.06, 0.16], [-0.14, 0.15]]
};
export const ECO = {
  fore: -0.14, aft: -0.62, radius: 0.205,
  profile: [[-0.14, 0.15], [-0.18, 0.195], [-0.58, 0.195], [-0.62, 0.17]]
};
export const REACTOR = {
  fore: -0.62, aft: -1.27, radius: 0.25, nozzle: -1.1, torus: -0.87,
  profile: [[-0.62, 0.17], [-0.68, 0.22], [-0.8, 0.235], [-0.95, 0.235], [-1.05, 0.19], [-1.1, 0.12]]
};
export const VANES = {
  fore: -0.91, aft: -1.63, inner: 0.2, outer: 0.76,
  angles: [45, 135, 225, 315].map(d => d * Math.PI / 180),
  root: [-0.92, -1.6], tip: [-1.18, -1.62], span: [0.2, 0.74]
};
export const LANDER = { x: -0.42, y: -0.34, size: [0.19, 0.05, 0.11] };

// Radius of the engine-ring band surface at axial offset h (|h| <= width / 2).
export function bandRadius(h, outer = true) {
  const b = RING.width / 2, a = RING.outer - RING.mid;
  const s = Math.min(1, Math.abs(h) / b);
  const sin = Math.pow(s, 1 / RING.round);
  const cos = Math.sqrt(Math.max(0, 1 - sin * sin));
  return RING.mid + (outer ? 1 : -1) * a * Math.pow(cos, RING.round);
}

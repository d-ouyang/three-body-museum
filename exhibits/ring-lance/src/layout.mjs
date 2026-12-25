// Fan reconstruction of the top-100 warship NO.042 (creator Anonymous1793155488,
// Asia Fleet). The official roster only shows three renders; every dimension,
// panel split and interior compartment below is a simplified fan extrapolation.
// The ship flies along +x; +y is dorsal; +z faces the viewer.

export const RING = {
  mid: 0.548, inner: 0.503, outer: 0.598, width: 0.105, round: 0.5,
  segments: 256, emitters: 24, panels: 48,
  spokes: [30, 90, 150, 210, 270, 330].map(d => d * Math.PI / 180),
  collar: { inner: 0.212, outer: 0.258, width: 0.15 }
};

export const CORE = { x: 0.02, r: 0.205 };

// Forward spear: tapered ceramic barrel from x0 to x1, then three rail prongs
// that reach the tip. Red identification bands sit near mid-barrel.
export const FWD = {
  x0: 0.225, x1: 1.30, tip: 2.04, rMax: 0.152,
  profile: [[0.225, 0.068], [0.30, 0.146], [0.42, 0.158], [0.74, 0.142], [1.02, 0.10], [1.24, 0.055], [1.33, 0.036]],
  band: [0.52, 0.575], band2: [0.86, 0.90],
  rails: [30, 150, 270].map(d => d * Math.PI / 180),
  railRoot: { x: 0.86, r: 0.106 }, railTip: { x: 2.04, r: 0.016 },
  probes: [90, 270].map(d => d * Math.PI / 180)
};

// Cluster of spherical tanks between the core and the drive pod.
export const PEARL = {
  spine: { x0: -0.16, x1: -0.63, r: 0.054 },
  spheres: [
    { x: -0.275, y: 0.102, z: 0.076, r: 0.095 },
    { x: -0.275, y: -0.096, z: -0.080, r: 0.095 },
    { x: -0.445, y: 0.108, z: -0.070, r: 0.102 },
    { x: -0.445, y: -0.104, z: 0.080, r: 0.102 },
    { x: -0.605, y: 0.072, z: 0.070, r: 0.084 },
    { x: -0.605, y: -0.070, z: -0.064, r: 0.084 }
  ]
};

export const DRIVE = {
  x0: -0.64, x1: -1.33, exit: -1.44, rMax: 0.262,
  profile: [[-1.33, 0.155], [-1.26, 0.215], [-1.10, 0.255], [-0.88, 0.262], [-0.72, 0.225], [-0.64, 0.128]],
  nozzles: [45, 135, 225, 315].map(d => ({ a: d * Math.PI / 180, r: 0.108 })),
  verniers: [90, 270].map(d => d * Math.PI / 180),
  bands: [-1.18, -0.76]
};

// Four swept stabiliser / radiator vanes around the tank cluster.
export const FIN = {
  angles: [45, 135, 225, 315].map(d => d * Math.PI / 180),
  root: { fore: -0.16, aft: -0.35, r: 0.185 },
  tip: { fore: -0.64, aft: -0.74, r: 0.42 },
  thick: 0.018
};

// Exploded-view travel per catalog order.
export const TRAVEL = [
  [0, 0, 0],
  [0, 0.52, 0],
  [0.62, 0, 0],
  [-0.34, 0, 0],
  [-0.78, 0, 0],
  [0, -0.50, 0]
];

export function bandRadius(h, outer = true) {
  const b = RING.width / 2, a = RING.outer - RING.mid;
  const s = Math.min(1, Math.abs(h) / b);
  const sin = Math.pow(s, 1 / RING.round);
  const cos = Math.sqrt(Math.max(0, 1 - sin * sin));
  return RING.mid + (outer ? 1 : -1) * a * Math.pow(cos, RING.round);
}

// Fan reconstruction: the novels never describe Blue Space's shape or size.
// x runs stern -> bow (+x is forward), y is up, +z is starboard.
// One world unit is roughly 400 m.

export const HULL = { stern: -1.9, bow: 2.0, widest: -1.2, halfWidth: 0.62, sternHalf: 0.5, top: 0.21, bottom: 0.13, taper: 0.3 };

// Half beam of the hull at x: an arrowhead, widest just ahead of the stern.
export function beam(x) {
  const { stern, bow, widest, halfWidth, sternHalf } = HULL;
  if (x < stern || x >= bow) return 0;
  if (x < widest) return sternHalf + (halfWidth - sternHalf) * (x - stern) / (widest - stern);
  return halfWidth * (bow - x) / (bow - widest);
}

// Height of the dorsal ridge (top) and keel (bottom) at x.
export function depth(x) {
  const { bow, top, bottom, taper } = HULL;
  if (x <= taper) return { top, bottom };
  const t = Math.min(1, (x - taper) / (bow - taper));
  return { top: top + (0.03 - top) * t, bottom: bottom + (0.02 - bottom) * t };
}

// Twelve-point convex cross-section, counter-clockwise in the (z, y) plane
// starting at the dorsal ridge. Faces between consecutive points are painted
// per band: ridge, shoulder, silver edge band.
export function section(x) {
  const w = beam(x), { top: T, bottom: B } = depth(x);
  return [
    [0, T], [-0.45 * w, 0.8 * T], [-0.85 * w, 0.25 * T], [-w, 0],
    [-0.85 * w, -0.25 * B], [-0.45 * w, -0.8 * B], [0, -B],
    [0.45 * w, -0.8 * B], [0.85 * w, -0.25 * B], [w, 0], [0.85 * w, 0.25 * T], [0.45 * w, 0.8 * T]
  ];
}

// Whether (x, y, z) lies inside the hull skin, with an optional inward margin.
export function insideHull(x, y, z, margin = 0) {
  if (x <= HULL.stern || x >= HULL.bow) return false;
  const ring = section(x);
  for (let i = 0; i < ring.length; i++) {
    const [z0, y0] = ring[i], [z1, y1] = ring[(i + 1) % ring.length];
    const ez = z1 - z0, ey = y1 - y0, len = Math.hypot(ez, ey);
    if (len < 1e-9) continue;
    // Counter-clockwise ring: inside is to the left of each edge.
    const cross = (ez * (y - y0) - ey * (z - z0)) / len;
    if (cross < margin) return false;
  }
  return true;
}

// Half width of the hull interior at height y, kept `margin` inside the skin.
export function chord(x, y, margin = 0) {
  if (!insideHull(x, y, 0, margin)) return 0;
  let lo = 0, hi = beam(x);
  for (let k = 0; k < 40; k++) {
    const mid = (lo + hi) / 2;
    if (insideHull(x, y, mid, margin)) lo = mid; else hi = mid;
  }
  return lo;
}

export const BRIDGE = { aft: -0.5, fore: 0.15, base: 0.15, roof: 0.34, half: 0.16, deck: 0.17 };
export const ECO = { x: 0.8, y: 0.07, rx: 0.42, ry: 0.16, rz: 0.17 };
// The dorsal skin is open wherever it passes inside the dome (value < 1).
export const insideDome = (x, y, z) => ((x - ECO.x) / ECO.rx) ** 2 + ((y - ECO.y) / ECO.ry) ** 2 + (z / ECO.rz) ** 2;
export const WING = {
  root: [[-1.35, beam(-1.35)], [0, beam(0)]],
  tip: [[-1.85, 1.8], [-1.2, 1.8]],
  thick: 0.012,
  split: 0.5
};
export const REACTOR = { x: -1.45, y: 0.03, radius: 0.13, tube: 0.04 };
export const NOZZLES = [[-0.32, 0.055], [-0.11, 0.075], [0.11, 0.075], [0.32, 0.055]];
export const NOZZLE_LENGTH = 0.34;
export const MAST = { x: -0.95, base: 0.19, top: 0.44 };

// Exploded-view displacement per part: [x, y, z] × spread.
// The radiator group stays put; its two wings slide apart by WING.split instead.
export const TRAVEL = [
  [0, 0, 0],
  [0, 0.62, 0],
  [0.1, 0.5, 0],
  [0, 0, 0],
  [-0.8, 0, 0],
  [0, 0.8, 0]
];

// Section plane sweeps from starboard (z = 1.85) across to port.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 1.85 - slice * 3.7;
}

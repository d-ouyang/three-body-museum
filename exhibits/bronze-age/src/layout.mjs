// Fan reconstruction: the novels never describe Bronze Age's shape or size.
// x runs stern -> bow (+x is forward), y is up, +z is starboard.
// Cross-sections are flat-topped hexagons: vertex k sits at angle k·60°,
// z = r·cos θ, y = r·sin θ, so the side vertices lie at z = ±r.

export const SEC = Math.cos(Math.PI / 6);

export const HULL = { aft: -1.45, fore: 1.25, r: 0.5, thick: 0.035 };
HULL.inner = HULL.r - HULL.thick / SEC;
HULL.top = HULL.r * SEC;

// Half width of the hull interior at height y, `margin` inside the inner skin.
export function chord(y, margin = 0) {
  return Math.max(0, HULL.inner - Math.abs(y) / Math.sqrt(3) - margin);
}

export const DECKS = [-0.2, 0.0, 0.2];
export const ENGINE_ROOM = -0.82;

export const BOW = { aft: HULL.fore, nose: 1.92, thick: 0.05,
  profile: [[HULL.fore, 0.5], [1.5, 0.48], [1.86, 0.25], [1.92, 0.22]] };

export const POD = { aft: -1.02, fore: 0.82, z: 0.86, y: -0.02, r: 0.19, thick: 0.022 };
export const SPLIT = 0.42;

export const PLAZA = { aft: -1.76, fore: HULL.aft, window: [0.29, 0.43] };

export const ENGINE = { reactor: -1.12, major: 0.24, tube: 0.07, mount: -1.79, exit: -2.18,
  nozzles: [[0, 0, 0.12], ...Array.from({ length: 6 }, (_, k) => {
    const a = k / 6 * Math.PI * 2 + Math.PI / 6;
    return [Math.sin(a) * 0.2, Math.cos(a) * 0.2, 0.065];
  })] };

export const MAST = { x: 0.12, base: HULL.top, top: 0.86, dish: 0.21 };
export const SPHERE = { x: 0.66, y: HULL.top + 0.02, r: 0.12 };

// Exploded-view displacement per part: [x, y, z] × spread. The pods group
// stays put; its two pods slide apart along z by SPLIT instead.
export const TRAVEL = [
  [0, 0, 0],
  [0.78, 0, 0],
  [0, 0, 0],
  [-0.5, -0.86, 0],
  [-1.08, 0, 0],
  [0, 0.72, 0]
];

// Section plane sweeps from port (z = -1.3) across to starboard; everything
// with z < cut is removed, so 50 % opens the ship along its centre line.
export function cutFor(slice) {
  return slice < 0.0001 ? -9 : -1.3 + slice * 2.6;
}

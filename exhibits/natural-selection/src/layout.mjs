// Ship axis is x with the bow at +x; +y is the ship's dorsal side.
// One world unit is roughly 200 m. The novel never describes the hull, so every
// dimension here is fan extrapolation.

export const HULL = { stern: -1.05, bow: 2.05, radius: 0.34, mast: 2.3 };

// Slender spindle: widest a little ahead of the middle, truncated at the stern
// where the drive section attaches, closing to a point at the bow.
export function hullRadius(x) {
  const u = (x - HULL.stern) / (HULL.bow - HULL.stern);
  if (u < 0 || u > 1) return 0;
  return HULL.radius * Math.pow(Math.max(0, Math.sin(Math.PI * (0.17 + 0.83 * u))), 0.7);
}

export const BRIDGE = { x: 1.3, radius: 0.13, stretch: 1.3 };
export const TANK = { x0: 0.3, x1: 0.98, radius: 0.2, rows: [0.44, 0.64, 0.84], around: 6, pod: 0.122 };
export const HAB = { x0: -0.55, x1: 0.15, radius: 0.24 };
export const RAIL = { x0: -0.45, x1: 1.72, y: -0.4, gap: 0.05 };
export const DRIVE = {
  neck: -1.25, core: [-1.25, -1.62], ring: { x0: -1.72, x1: -1.4, radius: 0.66, lip: 0.075 },
  nozzles: 12, exit: -1.85, bell: 0.06, main: { x0: -1.62, x1: -1.98, radius: 0.17 }
};

export const LIFT = 0.85;

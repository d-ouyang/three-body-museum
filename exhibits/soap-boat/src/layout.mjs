// Fan reconstruction: the novel never gives sizes for the bathtub, paper boat
// or soap. Model units only fix proportions.
// +x is the boat's heading (bow toward +x), +y is up, waterline at WATER.

export const WATER = 0.2;
export const TUB = {
  x0: -1.22, x1: 1.22, z0: -0.7, z1: 0.7,
  wall: 0.08, floor: -0.04, rim: 0.3, thick: 0.06
};
export const STAND = { y0: -0.24, y1: -0.04, pad: 0.1 };
export const BOAT = {
  x: -0.5, y: WATER + 0.01, len: 0.62, beam: 0.28, hull: 0.13, cabin: 0.18
};
export const CHIP = { dx: -0.3, y: WATER + 0.02, sx: 0.09, sy: 0.11, sz: 0.036 };
export const BAR = { x: 1.48, y: 0.1, z: -0.38, sx: 0.4, sy: 0.14, sz: 0.26 };
export const TOOLS = { x: -1.5, y: 0.06, z: -0.36 };
export const VOYAGE = 1.02;
export const PERIOD = 9;

export function voyageAt(effect, time, steady, spread, isolated) {
  if (effect < 1e-6 || spread > 0.001 || isolated >= 0) return 0;
  const u = steady ? 0.5 : ((time / PERIOD) % 2 + 2) % 2;
  const t = u < 1 ? u : 2 - u;
  const s = t * t * (3 - 2 * t);
  return effect * VOYAGE * s;
}

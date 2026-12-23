import { Vector3 } from 'three';

// Model units: the copper sphere has radius 1, i.e. one unit ≈ one metre of
// the novel's "直径两米左右" ball. Everything else is fan reconstruction.
// The sphere centre is the origin, +y is up, the pit lies below the floor.

export const OUTER = { r: 1, inner: 0.955, ribs: 12 };
export const INNER = { r: 0.78, inner: 0.75, stud: 0.85 };

// Cold light fixed to the inside of the copper shell: in the back half so it
// survives the 50 % section, and far enough off-axis to show in the gap
// beside the plaster shell when seen from the front.
export const LAMP_DIR = new Vector3(-0.5, 0.78, -0.32).normalize();
export const LAMP = { seat: 0.95, bowl: 0.095, depth: 0.045 };

export const FLOOR = -1.55;
export const PIT = { hole: 0.72, wall: 0.84, rim: 1.05, slab: 0.1, bottom: -2.3, floor: 0.08 };

// Four roller gears cradle the sphere 38° off its lowest point.
export const ROLLER = { r: 0.3, width: 0.07, tilt: 38 * Math.PI / 180, azimuths: [45, 135, 225, 315].map(d => d * Math.PI / 180) };
export const rollerCentre = a => {
  const reach = OUTER.r + ROLLER.r;
  return new Vector3(Math.sin(ROLLER.tilt) * reach * Math.cos(a), -Math.cos(ROLLER.tilt) * reach, Math.sin(ROLLER.tilt) * reach * Math.sin(a));
};
export const PINION = { r: 0.12, offset: 0.42, angle: 240 * Math.PI / 180 };
export const CROWN = { r: 0.5, y: -1.5, width: 0.035 };
export const FRAME = { post: 0.9, top: -1.12, low: -1.45 };
export const TABLE = { y: -2.05, rim: 0.3, bar: 0.62 };

export const RECORDER = { deck: -0.24, foot: 0.692, polar: 32 * Math.PI / 180, figure: 1.4 };

// Star holes in the plaster shell: deterministic so shader and light beams agree.
function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const STARS = (() => {
  const next = random(141);
  const list = [];
  while (list.length < 120) {
    const y = next() * 2 - 1, a = next() * Math.PI * 2, s = Math.sqrt(1 - y * y);
    const dir = new Vector3(s * Math.cos(a), y, s * Math.sin(a));
    if (list.some(star => star.dir.dot(dir) > 0.985)) continue;
    const size = 0.012 + Math.pow(next(), 2.2) * 0.026;
    list.push({ dir, size });
  }
  return list;
})();

export const INNER_AXIS = new Vector3(0.25, 1, 0.15).normalize();

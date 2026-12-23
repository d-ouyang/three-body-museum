import { Vector3 } from 'three';

// World units are roughly 50 m. The plateau top is y = 0; +y is up.
// The novel gives no dimensions, only contrasts: the dish fills "half the night
// sky" while the buildings beneath it look like toy blocks.

export const BLOCK = { xMin: -1.9, xMax: 1.5, zMin: -1.2, zMax: 1.15, bottom: -1.0 };
export const PLATFORM = { xMin: -1.25, xMax: 1.5, zMin: -0.85, zMax: 0.8 };
export const CLIFF_X = BLOCK.xMax;
export const CLAY = 0.28;

const elevation = 50 * Math.PI / 180;
const heading = new Vector3(-0.35, 0, 0.94).normalize();
export const DISH = {
  pivot: new Vector3(-0.5, 0.7, -0.3),
  radius: 0.9,
  focal: 0.72,
  standoff: 0.12,
  axis: new Vector3(heading.x * Math.cos(elevation), Math.sin(elevation), heading.z * Math.cos(elevation)).normalize(),
  side: new Vector3(heading.z, 0, -heading.x)
};

export const SITES = {
  pedestal: { x: -0.5, z: -0.3, radius: 0.3 },
  helipad: { x: -1.0, z: -0.55, radius: 0.17 },
  control: { x: 0.75, z: 0, size: [0.42, 0.2, 0.3] },
  listening: { x: 0.2, z: 0, size: [0.3, 0.16, 0.22] },
  yard: { x: 1.15, z: -0.5, size: [0.42, 0.015, 0.42] },
  pylon: { x: 0.86, z: -0.76, height: 0.42 },
  wall: { z: 0.78, xMin: -0.05, xMax: 1.42, gate: [0.4, 0.52], height: 0.05 },
  post: { x: 1.44, z: -0.05 },
  ground: { bottom: -0.5, electrode: -0.45 }
};

export const ROOF_LIFT = 0.22;

const smooth = t => t * t * (3 - 2 * t);

export function heightAt(x, z) {
  const dx = Math.max(PLATFORM.xMin - x, 0, x - PLATFORM.xMax);
  const dz = Math.max(PLATFORM.zMin - z, 0, z - PLATFORM.zMax);
  const d = Math.hypot(dx, dz);
  if (d <= 0) return 0;
  const s = smooth(Math.min(d / 0.5, 1));
  return -0.58 * s + 0.035 * s * Math.sin(x * 7.1 + z * 3.3) * Math.sin(z * 5.7 - x * 2.1);
}

export function onPlatform(x, z) {
  return x >= PLATFORM.xMin && x <= PLATFORM.xMax && z >= PLATFORM.zMin && z <= PLATFORM.zMax;
}

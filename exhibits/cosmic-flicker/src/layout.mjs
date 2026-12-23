import { Vector3 } from 'three';

// A museum diorama, not a map: the 3K glasses sit on a stand at the front of a
// round plinth, with a shortened model of the Miyun antenna row behind them.
// The novel gives 28 nine-metre dishes in a line and two fifty-metre dishes at
// its end; here nine small dishes stand for the row. +y is up, +z faces the
// visitor, the plinth top is y = 0.

export const STAGE = { radius: 1.75, base: -0.14 };

// Glasses are modelled facing +z (eye side toward the visitor) and then tipped
// back by `tilt`, so the horns on the far side look up at the sky behind.
export const GLASSES = { center: new Vector3(0, 0.53, 1.0), tilt: 0.35, scale: 1.3, half: 0.36, height: 0.125, depth: 0.11, eye: 0.175 };
export const STAND = { x: 0, z: 1.0, top: 0.3, cradle: 0.375, prong: 0.3 };
export const CASE = { x: 0.98, z: 1.02, yaw: -0.4 };
export const PLACARD = { z: 1.52 };

const X_AXIS = new Vector3(1, 0, 0);
export function glassesPoint(x, y, z) {
  return new Vector3(x, y, z).multiplyScalar(GLASSES.scale).applyAxisAngle(X_AXIS, GLASSES.tilt).add(GLASSES.center);
}
export const LENSES = [-1, 1].map(s => glassesPoint(s * GLASSES.eye, 0, 0.13));
export const EYE_NORMAL = new Vector3(0, 0, 1).applyAxisAngle(X_AXIS, GLASSES.tilt);

// Every dish in the array looks up at one shared elevation, as in the novel.
const elevation = 50 * Math.PI / 180;
const heading = new Vector3(0.3, 0, 1).normalize();
export const AIM = new Vector3(heading.x * Math.cos(elevation), Math.sin(elevation), heading.z * Math.cos(elevation)).normalize();
export const SIDE = new Vector3(AIM.z, 0, -AIM.x).normalize();

export const ROW = { start: new Vector3(1.35, 0, 0.3), dir: new Vector3(-1, 0, -0.55).normalize(), step: 0.19, count: 9 };
export const SMALL = { radius: 0.075, focal: 0.05, mast: 0.17 };
export const BIG = { radius: 0.3, focal: 0.19, mast: 0.46, at: [2.0, 2.6] };
export function rowPoint(s) {
  return ROW.start.clone().addScaledVector(ROW.dir, s);
}

export const LAB = { x: -1.05, z: 0.35, size: [0.5, 0.22, 0.36], wall: 0.016 };
export const ROOF_LIFT = 0.28;

export const DOME = 1.95;

// The section plane sweeps from the front of the plinth to its back. The first
// half of the slider is spent on the glasses, so 50 % lands on their centre.
export const CUT = { front: 1.8, mid: GLASSES.center.z, back: -1.8 };
export function cutFor(slice) {
  if (slice < 0.0001) return 9;
  if (slice <= 0.5) return CUT.front - (CUT.front - CUT.mid) * slice / 0.5;
  return CUT.mid - (CUT.mid - CUT.back) * (slice - 0.5) / 0.5;
}

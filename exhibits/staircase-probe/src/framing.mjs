import { Box3, Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds, catalog } from './model.mjs';

// Boxes that must stay on screen for a view, in model space before pivoting.
export function extents(mode, solo = -1) {
  const all = bounds();
  if (solo >= 0) return [all[solo].clone()];
  if (mode !== 'apart') return all.map(box => box.clone());
  return all.map((box, i) => box.clone().translate(new Vector3(...catalog[i].travel)));
}

// The craft rotates about the middle of the whole assembly, not the origin.
export function pivotFor(solo) {
  if (solo >= 0) return bounds()[solo].getCenter(new Vector3());
  const all = new Box3();
  for (const box of bounds()) all.union(box);
  return all.getCenter(new Vector3());
}

// Euler XYZ: tilt about x, then yaw about y. Positive yaw turns the aft side
// of the sail toward the viewer so its open mouth and the cables show.
const SOLO = [[0.62, 0.3], [0.5, 0.32], [0.5, 0.38], [0.55, 0.42], [0.35, 0.4], [0.5, 0.35]];
export function orientationFor(mode, tall, solo = -1) {
  let yaw = tall ? 0.95 : 0.5, tilt = tall ? 0.4 : 0.26;
  if (solo >= 0) [yaw, tilt] = SOLO[solo];
  else if (mode === 'cut') { yaw = tall ? 0.7 : 0.32; tilt = tall ? 0.3 : 0.22; }
  else if (mode === 'apart') { yaw = tall ? 0.8 : 0.36; tilt = tall ? 0.32 : 0.24; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.84 : 0.94);
}

import { Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds, catalog } from './model.mjs';

// Boxes that must stay on screen for a view, in model space before pivoting.
// The flying balls never leave the tracking frame, so the assembled boxes
// already cover them.
export function extents(mode, solo = -1) {
  const all = bounds();
  if (solo >= 0) return [all[solo].clone()];
  if (mode !== 'apart') return all.map(box => box.clone());
  return all.map((box, i) => box.clone().translate(new Vector3(...catalog[i].travel)));
}

export function pivotFor(solo) {
  return solo >= 0 ? bounds()[solo].getCenter(new Vector3()) : new Vector3();
}

// Euler XYZ: yaw about y first, then tilt about x so the deck top shows.
const SOLO = [[-0.5, 0.32], [-0.62, 0.42], [-0.45, 0.62], [-0.5, 0.22], [-0.3, 0.2], [-0.4, 0.3]];
export function orientationFor(mode, tall, solo = -1) {
  let yaw = -0.5, tilt = tall ? 0.24 : 0.2;
  if (solo >= 0) [yaw, tilt] = SOLO[solo];
  else if (mode === 'cut') { yaw = -0.3; tilt = 0.2; }
  else if (mode === 'apart') { yaw = -0.32; tilt = tall ? 0.26 : 0.2; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.8 : 0.92);
}

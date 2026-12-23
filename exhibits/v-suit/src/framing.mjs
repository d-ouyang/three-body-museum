import { Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds, catalog } from './model.mjs';

// Boxes that must stay on screen for a view, in model space before pivoting.
export function extents(mode, solo = -1) {
  const all = bounds();
  if (solo >= 0) return [all[solo].clone()];
  if (mode !== 'apart') return all.map(box => box.clone());
  return all.map((box, i) => box.clone().translate(new Vector3(...catalog[i].travel)));
}

export function pivotFor(solo) {
  return solo >= 0 ? bounds()[solo].getCenter(new Vector3()) : new Vector3();
}

// Euler XYZ: tilt about x (positive looks down on the model), then yaw about
// y (negative turns the mannequin's left shoulder toward the viewer).
const SOLO = [[-0.5, 0.25], [-0.42, 0.18], [2.5, 0.3], [-0.55, 0.12], [-0.45, 0.15], [-0.5, 0.16]];
export function orientationFor(mode, tall, solo = -1) {
  let yaw = -0.48, tilt = tall ? 0.16 : 0.13;
  if (solo >= 0) [yaw, tilt] = SOLO[solo];
  else if (mode === 'cut') { yaw = 1.05; tilt = 0.18; }
  else if (mode === 'apart') { yaw = tall ? -0.3 : -0.22; tilt = 0.12; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.84 : 0.94);
}

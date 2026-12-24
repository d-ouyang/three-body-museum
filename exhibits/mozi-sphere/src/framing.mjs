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

// Euler XYZ: six independently art-directed views. The lamp turns its bowl
// toward us, the cradle and pit look down onto their mechanisms, and the
// recorder keeps the figure, pulleys and desk readable around its own centre.
const SOLO = [[-0.58, 0.24], [-0.36, 0.3], [0.48, 0.12], [-0.68, 0.48], [-0.82, 0.24], [-0.46, 0.62]];
export function orientationFor(mode, tall, solo = -1) {
  let yaw = -0.55, tilt = tall ? 0.3 : 0.26;
  if (solo >= 0) [yaw, tilt] = SOLO[solo];
  else if (mode === 'cut') { yaw = -0.3; tilt = 0.2; }
  else if (mode === 'apart') { yaw = -0.18; tilt = 0.24; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.84 : 0.94);
}

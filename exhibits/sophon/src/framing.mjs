import { Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds, catalog } from './model.mjs';

// Boxes that must stay on screen for a view, in model space before pivoting.
// The film is always counted fully unfolded so toggling never reframes.
export function extents(mode, solo = -1) {
  const all = bounds();
  if (solo >= 0) return [all[solo].clone()];
  if (mode !== 'apart') return all.map(box => box.clone());
  return all.map((box, i) => box.clone().translate(new Vector3(...catalog[i].travel)));
}

export function pivotFor(solo) {
  return solo >= 0 ? bounds()[solo].getCenter(new Vector3()) : new Vector3();
}

// Euler XYZ: yaw about y first, then tilt about x. Positive tilt looks down
// onto the film; negative yaw swings +x toward the viewer.
const SOLO = [[-0.5, 0.28], [-0.4, 0.62], [-0.4, 0.78], [-1.05, 0.5], [-0.3, 0.22], [-0.15, 0.1]];
export function orientationFor(mode, tall, solo = -1) {
  let yaw = -0.5, tilt = tall ? 0.5 : 0.42;
  if (solo >= 0) [yaw, tilt] = SOLO[solo];
  else if (mode === 'cut') { yaw = -0.36; tilt = tall ? 0.4 : 0.32; }
  else if (mode === 'apart') { yaw = -0.45; tilt = tall ? 0.36 : 0.28; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.86 : 0.94);
}

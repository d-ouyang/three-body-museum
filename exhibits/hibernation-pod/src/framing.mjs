import { Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds, canopyMatrix, catalog } from './model.mjs';

// Boxes that must stay on screen for a view, in model space before pivoting.
export function extents(mode, solo = -1) {
  const all = bounds();
  if (solo >= 0) return [all[solo].clone()];
  if (mode !== 'apart') return all.map(box => box.clone());
  return all.map((box, i) => i === 0 ? box.clone().applyMatrix4(canopyMatrix(1)) :
    box.clone().translate(new Vector3(...catalog[i].travel)));
}

export function pivotFor(solo) {
  return solo >= 0 ? bounds()[solo].getCenter(new Vector3()) : new Vector3();
}

// Euler XYZ: tilt about x looks down into the pod, yaw about y turns the
// head end (+x, tower and monitor) toward the viewer's right-front.
const SOLO = [[-0.35, 0.5], [-0.3, 0.62], [-0.75, 0.3], [0.6, 0.35], [-0.35, 0.18], [-0.4, 0.45]];
export function orientationFor(mode, tall, solo = -1) {
  let yaw = -0.42, tilt = tall ? 0.5 : 0.42;
  if (solo >= 0) [yaw, tilt] = SOLO[solo];
  else if (mode === 'cut') { yaw = -0.2; tilt = tall ? 0.36 : 0.3; }
  else if (mode === 'apart') { yaw = tall ? -0.5 : -0.32; tilt = tall ? 0.4 : 0.32; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.84 : 0.92);
}

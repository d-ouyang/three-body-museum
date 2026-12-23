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

// Euler XYZ: tilt about x, then yaw about y. Negative yaw turns the ring's
// face toward the viewer's left so the stack of echoes fans out to the right.
const SOLO = [[0.35, -0.5], [0.3, -0.75], [0.3, -0.55], [0.12, -0.25], [0.35, -0.4], [0.25, -0.35]];
export function orientationFor(mode, tall, solo = -1) {
  let tilt = tall ? 0.36 : 0.3, yaw = -0.55;
  if (solo >= 0) [tilt, yaw] = SOLO[solo];
  else if (mode === 'cut') { tilt = tall ? 0.3 : 0.24; yaw = -0.34; }
  else if (mode === 'apart') { tilt = tall ? 0.3 : 0.22; yaw = -0.62; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.82 : 0.94);
}

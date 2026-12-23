import { Box3, Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds, catalog } from './model.mjs';
import { cloudReach } from './effects.mjs';

// Boxes that must stay on screen for a view, in model space before pivoting.
// With the snow-project effect on in the assembled views, the inner part of
// the dust cloud is kept in frame too.
export function extents(mode, solo = -1, { effect = false } = {}) {
  const all = bounds();
  if (solo >= 0) return [all[solo].clone()];
  const boxes = mode === 'apart'
    ? all.map((box, i) => box.clone().translate(new Vector3(...catalog[i].travel)))
    : all.map(box => box.clone());
  if (effect && mode !== 'apart') boxes.push(new Box3(cloudReach.clone().negate(), cloudReach.clone()));
  return boxes;
}

export function pivotFor(solo) {
  return solo >= 0 ? bounds()[solo].getCenter(new Vector3()) : new Vector3();
}

// Euler XYZ: tilt about x, then yaw about y. Negative yaw turns the arm (-x)
// away from the viewer so the sphere stays in front.
const SOLO = [[-0.5, 0.32], [-0.55, 0.22], [-0.6, 0.3], [-0.6, -0.42], [-0.6, 0.5], [0.55, 0.3]];
export function orientationFor(mode, tall, solo = -1) {
  let yaw = -0.55, tilt = tall ? 0.34 : 0.28;
  if (solo >= 0) [yaw, tilt] = SOLO[solo];
  else if (mode === 'cut') { yaw = -0.3; tilt = 0.2; }
  else if (mode === 'apart') { yaw = -0.22; tilt = 0.2; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation, state = {}) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo, state), q, pivotFor(solo), solo >= 0 ? 0.8 : 0.92);
}

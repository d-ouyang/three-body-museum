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

// Euler XYZ: yaw about y first, then tilt about x. Negative yaw turns the
// chair's front (+z) toward the viewer's left so the face opening of the hood
// and the hologram (+x) both show.
const SOLO = [[-0.5, 0.3], [-0.45, 0.22], [-0.6, 0.28], [-0.35, 0.62], [-0.4, 0.2], [0.5, 0.18]];
export function orientationFor(mode, tall, solo = -1) {
  let yaw = -0.5, tilt = tall ? 0.38 : 0.34;
  if (solo >= 0) [yaw, tilt] = SOLO[solo];
  else if (mode === 'cut') { yaw = -0.3; tilt = tall ? 0.26 : 0.2; }
  else if (mode === 'apart') { yaw = tall ? -0.55 : -0.42; tilt = tall ? 0.3 : 0.22; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.84 : 0.94);
}

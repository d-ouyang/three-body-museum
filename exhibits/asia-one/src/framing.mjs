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

// Euler XYZ = Rx(tilt)·Ry(yaw)·Rz(roll): roll stands the long axis up on
// portrait screens, yaw swings the north end (+x) toward or away from the
// viewer, tilt looks down onto the cylinder.
const VIEWS = {
  whole: [[0.32, -0.5, 0], [0.3, -0.42, 1.2]],
  cut: [[0.44, -0.2, 0], [0.42, -0.18, 1.28]],
  apart: [[0.3, -0.38, 0], [0.26, -0.34, 1.2]]
};
const SOLO = [
  [[0.32, -0.5, 0], [0.3, -0.42, 1.2]],
  [[0.42, -0.2, 0], [0.4, -0.18, 1.28]],
  [[0.3, -1.1, 0], [0.3, -1.1, 0.9]],
  [[0.28, 1.0, 0], [0.28, 1.0, 0]],
  [[0.34, -1.05, 0], [0.34, -1.05, 0]],
  [[0.3, 0.95, 0], [0.3, 0.95, 0.35]]
];
export function orientationFor(mode, tall, solo = -1) {
  const [tilt, yaw, roll] = (solo >= 0 ? SOLO[solo] : VIEWS[mode] ?? VIEWS.whole)[tall ? 1 : 0];
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, roll, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.86 : 0.94);
}

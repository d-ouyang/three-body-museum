import { Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds, catalog } from './model.mjs';

export function extents(mode, solo = -1) {
  const all = bounds();
  if (solo >= 0) return [all[solo].clone()];
  if (mode !== 'apart') return all.map(box => box.clone());
  return all.map((box, i) => box.clone().translate(new Vector3(...catalog[i].travel)));
}

export function pivotFor(solo) {
  return solo >= 0 ? bounds()[solo].getCenter(new Vector3()) : new Vector3(-0.35, 0.08, 0);
}

const VIEWS = {
  whole: [[0.42, -0.62, 0], [0.38, -0.55, 0.15]],
  cut: [[0.58, -0.42, 0], [0.52, -0.36, 0.1]],
  apart: [[0.34, -0.48, 0], [0.3, -0.42, 0.12]]
};
const SOLO = [
  [[0.4, -0.6, 0], [0.36, -0.52, 0.1]],
  [[0.62, -0.35, 0], [0.56, -0.3, 0.08]],
  [[0.72, -0.15, 0], [0.66, -0.12, 0]],
  [[0.18, -1.15, 0], [0.16, -1.1, 0]],
  [[0.22, -0.4, 0], [0.2, -0.35, 0]],
  [[0.7, -0.9, 0], [0.64, -0.85, 0]]
];
export function orientationFor(mode, tall, solo = -1) {
  const [tilt, yaw, roll] = (solo >= 0 ? SOLO[solo] : VIEWS[mode] ?? VIEWS.whole)[tall ? 1 : 0];
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, roll, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.86 : 0.92);
}

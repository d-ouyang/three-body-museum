import { Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds, catalog } from './model.mjs';

// Boxes that must stay on screen for a view, in model space before pivoting.
export function extents(mode, solo = -1) {
  const all = bounds();
  if (solo >= 0) return [all[solo].clone()];
  if (mode !== 'apart') return all.map(box => box.clone());
  return all.map((box, i) => box.clone().translate(catalog[i].travel));
}

export function pivotFor(solo) {
  return solo >= 0 ? bounds()[solo].getCenter(new Vector3()) : new Vector3();
}

// Each solo gets an authored yaw/tilt/roll and its own geometric centre.
export const SOLO_VIEWS = [
  [0.62, 0.20, 0], [0.46, 0.34, 0], [0.34, 0.24, 0],
  [0.58, 0.38, 0], [0.82, 0.30, 0], [0.5, 0.56, 0]
];

// The ship runs along +x; bow slightly toward the viewer, portrait screens
// roll the whole picture so the slender hull reads diagonally.
export function orientationFor(mode, tall, solo = -1) {
  let yaw = 0.48, tilt = 0.30, roll = tall ? 1.05 : 0;
  if (mode === 'cut' && solo < 0) { yaw = 0.56; tilt = 0.24; }
  if (mode === 'apart' && solo < 0) { yaw = 0.42; tilt = 0.25; }
  if (solo >= 0) {
    const [y, t, r] = SOLO_VIEWS[solo];
    yaw = y; tilt = t; roll = r + (tall && [0, 2, 3, 4].includes(solo) ? 1.05 : 0);
  }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, roll, 'ZXY'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.86 : 0.94);
}

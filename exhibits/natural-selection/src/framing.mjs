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

// Stern turned towards the viewer so the nozzles and plumes read; portrait
// screens additionally roll the whole picture so the slender hull runs diagonally.
export function orientationFor(mode, tall, solo = -1) {
  let tilt = 0.32, yaw = 0.5, roll = tall ? 1.15 : 0;
  if (mode === 'cut' && solo < 0) { tilt = 0.24; yaw = 0.3; }
  if (mode === 'apart' && solo < 0) { tilt = 0.22; yaw = 0.38; }
  if (solo >= 0) {
    yaw = [0.5, 0.6, 0.45, 0.45, 0.4, 0.75][solo];
    tilt = [0.32, 0.4, 0.35, 0.35, -0.3, 0.3][solo];
    roll = tall && [0, 2, 3, 4].includes(solo) ? 1.15 : 0;
  }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, roll, 'ZXY'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.86 : 0.94);
}

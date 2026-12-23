import { Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds, catalog } from './model.mjs';
import { ROOF_LIFT } from './layout.mjs';

const ROOFED = [3, 5];

// Boxes that must stay on screen for a view, in model space before pivoting.
export function extents(mode, solo = -1) {
  const all = bounds();
  if (solo >= 0) return [all[solo].clone()];
  if (mode !== 'apart') return all.map(box => box.clone());
  return all.map((box, i) => {
    const lifted = box.clone().translate(new Vector3(0, catalog[i].travel, 0));
    if (ROOFED.includes(i)) lifted.max.y += ROOF_LIFT;
    return lifted;
  });
}

export function pivotFor(solo) {
  return solo >= 0 ? bounds()[solo].getCenter(new Vector3()) : new Vector3();
}

export function orientationFor(mode, tall, solo = -1) {
  let tilt = tall ? 0.62 : 0.36, yaw = -0.42;
  if (mode === 'cut' && solo < 0) { tilt = tall ? 0.42 : 0.2; yaw = -0.18; }
  if (mode === 'apart' && solo < 0) { tilt = tall ? 0.3 : 0.16; yaw = -0.36; }
  if (solo >= 0) {
    yaw = [-0.42, 0.36, -0.6, -0.5, -0.75, -0.3][solo];
    tilt = [tall ? 0.62 : 0.36, 0.16, 0.3, 0.5, 0.5, 0.5][solo];
  }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.86 : 0.94);
}

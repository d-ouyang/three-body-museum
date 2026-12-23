import { Box3, Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds, catalog } from './model.mjs';
import { VOYAGE } from './layout.mjs';

export function extents(mode, solo = -1, sailing = false) {
  const all = bounds();
  if (solo >= 0) {
    const box = all[solo].clone();
    if (sailing && (solo === 1 || solo === 2)) box.max.x += VOYAGE;
    return [box];
  }
  const boxes = all.map((box, i) => {
    const next = box.clone();
    if (mode === 'apart') next.translate(new Vector3(...catalog[i].travel));
    return next;
  });
  if (sailing && mode !== 'apart') {
    boxes[1] = boxes[1].clone();
    boxes[2] = boxes[2].clone();
    boxes[1].max.x += VOYAGE;
    boxes[2].max.x += VOYAGE;
  }
  return boxes;
}

export function pivotFor(solo) {
  return solo >= 0 ? bounds()[solo].getCenter(new Vector3()) : new Vector3(0.08, 0.04, 0);
}

const SOLO = [[-0.55, 0.42], [-0.7, 0.28], [-0.85, 0.22], [-0.4, 0.32], [-0.2, 0.72], [-0.5, 0.38]];
export function orientationFor(mode, tall, solo = -1) {
  let yaw = -0.58, tilt = tall ? 0.62 : 0.5;
  if (solo >= 0) [yaw, tilt] = SOLO[solo];
  else if (mode === 'cut') { yaw = -0.22; tilt = tall ? 0.38 : 0.3; }
  else if (mode === 'apart') { yaw = tall ? -0.48 : -0.32; tilt = tall ? 0.42 : 0.32; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation, { effect = 0 } = {}) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo, effect > 0.001), q, pivotFor(solo), solo >= 0 ? 0.86 : 0.92);
}

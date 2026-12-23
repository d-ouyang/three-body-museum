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
  return solo >= 0 ? bounds()[solo].getCenter(new Vector3()) : new Vector3(0.34, 0.02, 0);
}

const SOLO = [[-0.28, 0.55], [-0.22, 0.7], [-0.18, 0.2], [-0.4, 0.35], [-0.3, 0.5], [-0.45, 0.15]];
export function orientationFor(mode, tall, solo = -1) {
  let yaw = -0.38, tilt = tall ? 0.42 : 0.32;
  if (solo >= 0) [yaw, tilt] = SOLO[solo];
  else if (mode === 'cut') { yaw = -0.16; tilt = tall ? 0.3 : 0.24; }
  else if (mode === 'apart') { yaw = tall ? -0.46 : -0.3; tilt = tall ? 0.36 : 0.28; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.84 : 0.92);
}

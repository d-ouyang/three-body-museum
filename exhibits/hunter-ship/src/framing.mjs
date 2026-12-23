import { Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds, catalog } from './model.mjs';

export function extents(mode, solo = -1, effect = 0) {
  const all = bounds();
  if (solo >= 0) return [all[solo].clone()];
  const boxes = mode !== 'apart'
    ? all.map(box => box.clone())
    : all.map((box, i) => box.clone().translate(new Vector3(...catalog[i].travel)));
  if (effect > 0.02 && solo < 0) {
    boxes.push({
      min: new Vector3(-1.7, -1.35, -1.7),
      max: new Vector3(1.7, 1.55, 1.7),
      clone() { return { min: this.min.clone(), max: this.max.clone() }; }
    });
  }
  return boxes;
}

export function pivotFor(solo) {
  return solo >= 0 ? bounds()[solo].getCenter(new Vector3()) : new Vector3();
}

const SOLO = [[-0.55, 0.32], [-0.4, 0.28], [-0.2, 0.42], [-0.7, 0.3], [-0.95, 0.22], [-0.5, 0.36]];
export function orientationFor(mode, tall, solo = -1) {
  let yaw = -0.42, tilt = tall ? 0.68 : 0.58;
  if (solo >= 0) [yaw, tilt] = SOLO[solo];
  else if (mode === 'cut') { yaw = -0.55; tilt = tall ? 0.42 : 0.34; }
  else if (mode === 'apart') { yaw = tall ? -0.72 : -0.58; tilt = tall ? 0.42 : 0.32; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation, extra) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  const effect = extra?.effect ?? 0;
  return fitBoxes(area, extents(mode, solo, effect), q, pivotFor(solo), solo >= 0 ? 0.86 : 0.92);
}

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
  return solo >= 0 ? bounds()[solo].getCenter(new Vector3()) : new Vector3(0, -0.02, 0);
}

const SOLO = [
  [-0.38, 0.28], // 01 机身
  [-0.55, 0.26], // 02 镜头
  [-0.32, 0.24], // 03 快门机构
  [-0.22, 0.22], // 04 胶卷条
  [-0.45, 0.34]  // 05 显影罐与放大镜
];

export function orientationFor(mode, tall, solo = -1) {
  let yaw = -0.34, tilt = tall ? 0.36 : 0.28;
  if (solo >= 0) [yaw, tilt] = SOLO[solo];
  else if (mode === 'cut') { yaw = -0.28; tilt = tall ? 0.28 : 0.22; }
  else if (mode === 'apart') { yaw = tall ? -0.36 : -0.26; tilt = tall ? 0.34 : 0.24; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.85 : 0.92);
}

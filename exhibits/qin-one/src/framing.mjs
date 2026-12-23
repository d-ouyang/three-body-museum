import { Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds, catalog } from './model.mjs';

// 当前视图需要完整入镜的包围盒（模型坐标，未减去旋转中心）。
export function extents(mode, solo = -1) {
  const all = bounds();
  if (solo >= 0) return [all[solo].clone()];
  if (mode !== 'apart') return all.map(box => box.clone());
  return all.map((box, i) => box.clone().translate(new Vector3(...catalog[i].travel)));
}

export function pivotFor(solo) {
  return solo >= 0 ? bounds()[solo].getCenter(new Vector3()) : new Vector3();
}

// Euler XYZ：先绕 y 偏航，再绕 x 俯仰。正俯仰让沙盘顶面朝向观众，负偏航让右侧（+x）的剖面转向观众。
const SOLO = [[-0.55, 0.36], [-0.1, 0.85], [-0.3, 0.8], [-0.3, 0.72], [-0.3, 0.8], [-0.2, 0.62]];
export function orientationFor(mode, tall, solo = -1) {
  let yaw = -0.32, tilt = tall ? 0.78 : 0.62;
  if (solo >= 0) [yaw, tilt] = SOLO[solo];
  else if (mode === 'cut') { yaw = -0.9; tilt = tall ? 0.6 : 0.5; }
  else if (mode === 'apart') { yaw = -0.34; tilt = tall ? 0.72 : 0.6; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.86 : 0.95);
}

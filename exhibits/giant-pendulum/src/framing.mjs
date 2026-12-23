import { Box3, Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds, catalog } from './model.mjs';

// 当前视图必须完整入镜的包围盒（模型坐标，未减去旋转中心）。
// 摆动开启时改用摆锤扫过的范围，避免摆到最高处出画。
export function extents(mode, solo = -1, moving = false) {
  const all = bounds(moving);
  if (solo >= 0) return [bounds(false)[solo].clone()];
  if (mode !== 'apart') return all.map(box => box.clone());
  return all.map((box, i) => box.clone().translate(new Vector3(...catalog[i].travel)));
}

let middle;
export function pivotFor(solo) {
  if (solo >= 0) return bounds(false)[solo].getCenter(new Vector3());
  middle ??= bounds(false).reduce((all, box) => all.union(box), new Box3()).getCenter(new Vector3());
  return middle.clone();
}

// Euler XYZ：先绕 y 轴偏航，再绕 x 轴俯仰。负偏航让天桥的 +x 端转向观众，
// 摆动平面（y–z）斜对画面，剖视时切口正对镜头。
const SOLO = [[-0.55, 0.1], [-0.35, 0.3], [-0.85, 0.22], [-0.7, 0.18], [-0.6, 0.45], [-0.75, 0.2]];
export function orientationFor(mode, tall, solo = -1) {
  let yaw = -0.62, tilt = tall ? 0.16 : 0.12;
  if (solo >= 0) [yaw, tilt] = SOLO[solo];
  else if (mode === 'cut') { yaw = -0.98; tilt = tall ? 0.2 : 0.16; }
  else if (mode === 'apart') { yaw = -0.7; tilt = tall ? 0.2 : 0.16; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation, { effect = false } = {}) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo, Boolean(effect) && solo < 0), q, pivotFor(solo), solo >= 0 ? 0.84 : 0.94);
}

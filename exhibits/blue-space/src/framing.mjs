import { Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds } from './model.mjs';
import { TRAVEL, WING } from './layout.mjs';

// Boxes that must stay on screen for a view, in model space before pivoting.
export function extents(mode, solo = -1) {
  const all = bounds();
  if (solo >= 0) return [all[solo].clone()];
  if (mode !== 'apart') return all.map(box => box.clone());
  return all.map((box, i) => {
    const moved = box.clone().translate(new Vector3(...TRAVEL[i]));
    if (i === 3) { moved.min.z -= WING.split; moved.max.z += WING.split; }
    return moved;
  });
}

export function pivotFor(solo) {
  return solo >= 0 ? bounds()[solo].getCenter(new Vector3()) : new Vector3();
}

// [tilt, yaw] per view; portrait screens turn the bow toward the viewer so the
// arrowhead fills the tall frame.
const SOLO = [[0.55, -0.5], [0.38, -0.6], [0.42, -0.45], [0.95, -0.35], [0.3, -2.3], [0.25, -0.7]];
export function orientationFor(mode, tall, solo = -1) {
  let [tilt, yaw] = tall ? [0.78, -1.05] : [0.5, -0.5];
  if (mode === 'cut' && solo < 0) [tilt, yaw] = tall ? [0.62, -0.85] : [0.46, -0.72];
  if (mode === 'apart' && solo < 0) [tilt, yaw] = tall ? [0.62, -0.95] : [0.42, -0.48];
  if (solo >= 0) [tilt, yaw] = SOLO[solo];
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.86 : 0.94);
}

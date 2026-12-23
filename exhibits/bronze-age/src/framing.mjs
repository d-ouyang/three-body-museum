import { Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds } from './model.mjs';
import { SPLIT, TRAVEL } from './layout.mjs';

// Boxes that must stay on screen for a view, in model space before pivoting.
export function extents(mode, solo = -1) {
  const all = bounds();
  if (solo >= 0) return [all[solo].clone()];
  if (mode !== 'apart') return all.map(box => box.clone());
  return all.map((box, i) => {
    const moved = box.clone().translate(new Vector3(...TRAVEL[i]));
    if (i === 2) { moved.min.z -= SPLIT; moved.max.z += SPLIT; }
    return moved;
  });
}

export function pivotFor(solo) {
  return solo >= 0 ? bounds()[solo].getCenter(new Vector3()) : new Vector3();
}

// [tilt, yaw] per view (Euler XYZ). Yaw near π looks at the port side with
// the bow (+x) to the left and the stern window turned toward the viewer;
// the section plane removes the port half, so cut views face the open side.
const TURN = Math.PI;
const SOLO = [[0.5, TURN - 0.5], [0.4, -0.95], [0.55, TURN - 0.45], [0.35, 0.75], [0.3, 0.85], [0.45, TURN - 0.55]];
export function orientationFor(mode, tall, solo = -1) {
  let [tilt, yaw] = tall ? [0.62, TURN - 1.0] : [0.42, TURN - 0.45];
  if (mode === 'cut' && solo < 0) [tilt, yaw] = tall ? [0.4, TURN - 0.9] : [0.28, TURN - 0.22];
  if (mode === 'apart' && solo < 0) [tilt, yaw] = tall ? [0.6, TURN - 0.95] : [0.48, TURN - 0.42];
  if (solo >= 0) [tilt, yaw] = SOLO[solo];
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.86 : 0.94);
}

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

// [tilt, yaw] per view. Solo cameras are art-directed separately: ceramic
// broadside, bridge windows, ecology interior, radiator cells, nozzle bells,
// and the communication dish. pivotFor supplies each part's own centre.
export const SOLO_VIEWS = [[0.55, -0.42], [0.42, -0.78], [0.62, -0.25], [1.08, -0.28], [0.34, -2.42], [0.32, -0.85]];
export function orientationFor(mode, tall, solo = -1) {
  let [tilt, yaw] = tall ? [0.78, -1.05] : [0.5, -0.5];
  if (mode === 'cut' && solo < 0) [tilt, yaw] = tall ? [0.62, -0.85] : [0.46, -0.72];
  if (mode === 'apart' && solo < 0) [tilt, yaw] = tall ? [0.62, -0.95] : [0.42, -0.48];
  if (solo >= 0) [tilt, yaw] = SOLO_VIEWS[solo];
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.86 : 0.94);
}

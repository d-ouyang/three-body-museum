import { Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds, catalog, CAR_INDEX } from './model.mjs';
import { CAR, CLIMB } from './layout.mjs';

// Boxes that must stay on screen for a view, in model space before pivoting.
// The car's box always covers its whole climb, so switching 「上升」 never
// changes the framing.
export function extents(mode, solo = -1) {
  const all = bounds();
  if (solo >= 0) return [all[solo].clone()];
  return all.map((box, i) => {
    const moved = box.clone();
    if (i === CAR_INDEX) {
      moved.min.y += CLIMB.bottom - CAR.rest;
      moved.max.y += CLIMB.top - CAR.rest;
    }
    return mode === 'apart' ? moved.translate(new Vector3(...catalog[i].travel)) : moved;
  });
}

export function pivotFor(solo) {
  return solo >= 0 ? bounds()[solo].getCenter(new Vector3()) : new Vector3();
}

// Euler XYZ: tilt about x (positive looks down onto the rings), then yaw about
// y (negative swings the car on +x toward the viewer).
const SOLO = [[0.42, -0.5], [0.12, -0.9], [0.22, -0.75], [0.5, -0.45], [0.5, -0.4]];
export function orientationFor(mode, tall, solo = -1) {
  let tilt = 0.3, yaw = -0.6;
  if (solo >= 0) [tilt, yaw] = SOLO[solo];
  else if (mode === 'cut') { tilt = 0.24; yaw = -0.28; }
  else if (mode === 'apart') { tilt = 0.26; yaw = -0.5; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.84 : 0.94);
}

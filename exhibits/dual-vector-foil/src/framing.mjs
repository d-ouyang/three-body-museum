import { Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds, catalog } from './model.mjs';

// Boxes that must stay on screen for a view, in model space before pivoting.
export function extents(mode, solo = -1) {
  const all = bounds();
  if (solo >= 0) return [all[solo].clone()];
  if (mode !== 'apart') return all.map(box => box.clone());
  return all.map((box, i) => box.clone().translate(new Vector3(...catalog[i].travel)));
}

export function pivotFor(solo) {
  return solo >= 0 ? bounds()[solo].getCenter(new Vector3()) : new Vector3();
}

// [yaw, tilt] art-directed per component: foil face, field lattice, tentacle
// curve, boat cockpit / broadside and the painted plane respectively.
export const SOLO_VIEWS = [[-0.12, 0.18], [-0.7, 0.48], [-0.5, 0.3], [-0.68, 0.48], [-0.3, 0.78]];
export function orientationFor(mode, tall, solo = -1) {
  let yaw = -0.32, tilt = tall ? 0.62 : 0.5;
  if (solo >= 0) [yaw, tilt] = SOLO_VIEWS[solo];
  else if (mode === 'cut') { yaw = -0.22; tilt = tall ? 0.5 : 0.44; }
  else if (mode === 'apart') { yaw = -0.28; tilt = tall ? 0.5 : 0.4; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.84 : 0.95);
}

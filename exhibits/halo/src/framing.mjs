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

// Euler XYZ: yaw about y first, then tilt about x. Each solo has an authored
// view; pivotFor() supplies that part's own geometric centre, never a shared
// ship origin. The ring favours its face, the lander its gear and canopy.
export const SOLO_VIEWS = [
  [-1.08, 0.22], [-0.48, 0.38], [-0.38, 0.30],
  [-0.62, 0.26], [-1.12, 0.48], [-0.42, 0.52]
];
export function orientationFor(mode, tall, solo = -1) {
  let yaw = -0.75, tilt = tall ? 0.42 : 0.3;
  if (solo >= 0) [yaw, tilt] = SOLO_VIEWS[solo];
  else if (mode === 'cut') { yaw = -0.42; tilt = tall ? 0.3 : 0.22; }
  else if (mode === 'apart') { yaw = tall ? -0.6 : -0.3; tilt = tall ? 0.32 : 0.2; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.86 : 0.94);
}

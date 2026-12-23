import { Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds, catalog, cutFor } from './model.mjs';

// Boxes that must stay on screen for a view, in model space before pivoting.
// In the section view only what is left of the cut has to fit, so the
// remaining half fills the screen; without a slider state the default 50 %
// cut is assumed.
export function extents(mode, solo = -1, slice = 0.5) {
  const all = bounds();
  if (solo >= 0) return [all[solo].clone()];
  if (mode === 'apart') return all.map((box, i) => box.clone().translate(new Vector3(...catalog[i].travel)));
  if (mode !== 'cut') return all.map(box => box.clone());
  const cut = cutFor(slice);
  const kept = all.filter(box => box.min.x < cut).map(box => {
    const clipped = box.clone();
    clipped.max.x = Math.min(clipped.max.x, cut);
    return clipped;
  });
  return kept.length ? kept : all.map(box => box.clone());
}

export function pivotFor(solo) {
  return solo >= 0 ? bounds()[solo].getCenter(new Vector3()) : new Vector3();
}

// Euler XYZ: yaw about y first, then tilt about x. Negative yaw swings the
// +x side (where the section plane starts) toward the viewer.
const SOLO = [[-0.75, 0.5], [-0.7, 0.4], [-0.35, 0.3], [-0.3, 0.75], [-0.5, 0.25], [-0.45, 0.7]];
export function orientationFor(mode, tall, solo = -1) {
  let yaw = -0.42, tilt = tall ? 0.8 : 0.74;
  if (solo >= 0) [yaw, tilt] = SOLO[solo];
  else if (mode === 'cut') { yaw = -1.05; tilt = tall ? 0.6 : 0.5; }
  else if (mode === 'apart') { yaw = tall ? -0.5 : -0.4; tilt = tall ? 0.7 : 0.6; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation, { slice = 0.5 } = {}) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo, slice), q, pivotFor(solo), solo >= 0 ? 0.84 : 0.94);
}

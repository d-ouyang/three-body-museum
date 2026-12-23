import { Box3, Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds, catalog } from './model.mjs';
import { BEAM, SHADE } from './layout.mjs';

const BEAM_BOX = new Box3(
  new Vector3(SHADE.fore, -SHADE.rOut, -SHADE.rOut),
  new Vector3(SHADE.fore + BEAM.length, SHADE.rOut, SHADE.rOut)
);

export function extents(mode, solo = -1, effect = false) {
  const all = bounds();
  if (solo >= 0) {
    const box = all[solo].clone();
    if (effect && solo === 0) box.union(BEAM_BOX);
    return [box];
  }
  const boxes = mode !== 'apart'
    ? all.map(box => box.clone())
    : all.map((box, i) => box.clone().translate(new Vector3(...catalog[i].travel)));
  if (effect) boxes.push(BEAM_BOX.clone());
  return boxes;
}

export function pivotFor(solo) {
  return solo >= 0 ? bounds()[solo].getCenter(new Vector3()) : new Vector3();
}

const SOLO = [[-0.2, 0.28], [-0.55, 0.26], [-1.2, 0.22], [-0.7, 0.3], [-0.35, 0.38], [0.08, 0.12]];
export function orientationFor(mode, tall, solo = -1) {
  let yaw = -0.72, tilt = tall ? 0.38 : 0.28;
  if (solo >= 0) [yaw, tilt] = SOLO[solo];
  else if (mode === 'cut') { yaw = -0.38; tilt = tall ? 0.28 : 0.2; }
  else if (mode === 'apart') { yaw = tall ? -0.55 : -0.42; tilt = tall ? 0.32 : 0.22; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation, { effect = false } = {}) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo, !!effect), q, pivotFor(solo), solo >= 0 ? 0.86 : 0.94);
}

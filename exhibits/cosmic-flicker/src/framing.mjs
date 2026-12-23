import { Box3, Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds, catalog } from './model.mjs';
import { DOME, ROOF_LIFT } from './layout.mjs';

const ROOFED = 4;
const SKY = new Box3(new Vector3(-DOME, 0, -DOME), new Vector3(DOME, DOME, DOME));

// Boxes that must stay on screen for a view, in model space before pivoting.
// While the universe flickers the microwave dome joins the overall views.
export function extents(mode, solo = -1, effect = false) {
  const all = bounds();
  if (solo === ROOFED) return [all[solo].clone().expandByPoint(all[solo].max.clone().setY(all[solo].max.y + ROOF_LIFT))];
  if (solo >= 0) return [all[solo].clone()];
  const boxes = mode !== 'apart' ? all.map(box => box.clone()) : all.map((box, i) => {
    const moved = box.clone().translate(new Vector3(...catalog[i].travel));
    if (i === ROOFED) moved.max.y += ROOF_LIFT;
    return moved;
  });
  if (effect) boxes.push(SKY.clone());
  return boxes;
}

export function pivotFor(solo) {
  return solo >= 0 ? bounds()[solo].getCenter(new Vector3()) : new Vector3();
}

// Euler XYZ: yaw about y first, then tilt about x.
const SOLO = [[0.55, 0.3], [0.7, 0.32], [0.15, 0.4], [0.35, 0.3], [0.22, 0.58], [0.25, 0.55]];
export function orientationFor(mode, tall, solo = -1) {
  let yaw = 0.25, tilt = tall ? 0.52 : 0.4;
  if (solo >= 0) [yaw, tilt] = SOLO[solo];
  else if (mode === 'cut') { yaw = 0.12; tilt = tall ? 0.4 : 0.3; }
  else if (mode === 'apart') { yaw = 0.25; tilt = tall ? 0.42 : 0.32; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation, { effect = false } = {}) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo, !!effect && solo < 0), q, pivotFor(solo), solo >= 0 ? 0.86 : 0.94);
}

import { Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds, catalog } from './model.mjs';
import { bandOf, shiftOf } from './layout.mjs';

// The shell does not pass the Guzheng switch to frame(), so ship parts always
// reserve room for their highest slab sliding towards the bow.
function envelope(box, i) {
  const out = box.clone();
  if (i > 0) out.max.x += shiftOf(bandOf(box.max.y));
  return out;
}

// Boxes that must stay on screen for a view, in model space before pivoting.
export function extents(mode, solo = -1) {
  const all = bounds().map(envelope);
  if (solo >= 0) return [all[solo]];
  if (mode !== 'apart') return all;
  return all.map((box, i) => box.translate(new Vector3(catalog[i].travel[0], catalog[i].travel[1], 0)));
}

export function pivotFor(solo) {
  return solo >= 0 ? bounds()[solo].getCenter(new Vector3()) : new Vector3();
}

const SOLO = [
  [-0.42, 0.42, -1.0, 0.62],
  [-0.62, 0.3, -0.9, 0.4],
  [-0.7, 0.26, -0.8, 0.36],
  [-0.38, 0.42, -0.5, 0.55],
  [-0.55, 0.32, -0.8, 0.45],
  [-0.95, 0.22, -1.0, 0.3]
];

export function orientationFor(mode, tall, solo = -1) {
  let yaw = tall ? -1.08 : -0.42, tilt = tall ? 0.62 : 0.42;
  if (solo >= 0) {
    const [y, t, yt, tt] = SOLO[solo];
    yaw = tall ? yt : y; tilt = tall ? tt : t;
  } else if (mode === 'cut') {
    yaw = tall ? -0.98 : -0.2; tilt = tall ? 0.46 : 0.24;
  } else if (mode === 'apart') {
    yaw = tall ? -1.0 : -0.4; tilt = tall ? 0.36 : 0.22;
  }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo), q, pivotFor(solo), solo >= 0 ? 0.86 : 0.96);
}

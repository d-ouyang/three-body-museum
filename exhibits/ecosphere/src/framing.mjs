import { Box3, Euler, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '@three-body/shell/framing.mjs';
import { bounds } from './model.mjs';

const corner = new Vector3();

// While drifting, the sphere parts turn about the vertical axis through their
// pivot and wobble slightly; the bottle tumbles about its own centre. Their
// boxes are widened to cover every orientation.
function swept(box, axis, round) {
  const grown = new Box3();
  let reach = 0;
  for (let i = 0; i < 8; i++) {
    corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(axis);
    reach = Math.max(reach, round ? corner.length() : Math.hypot(corner.x, corner.z));
  }
  const pad = 0.08;
  if (round) return grown.setFromCenterAndSize(axis, new Vector3(1, 1, 1).multiplyScalar(2 * (reach + pad)));
  // The wobble tilts by under 0.08 rad, shifting points by up to 0.08 × arm.
  const height = Math.max(Math.abs(box.min.y - axis.y), Math.abs(box.max.y - axis.y));
  const side = reach + pad + 0.08 * height, rise = pad + 0.08 * reach;
  grown.min.set(axis.x - side, box.min.y - rise, axis.z - side);
  grown.max.set(axis.x + side, box.max.y + rise, axis.z + side);
  return grown;
}

// The drifting dew drop climbs this far above its grass blade.
const DEW_RISE = 0.36;

// Boxes that must stay on screen for a view, in model space before pivoting.
export function extents(mode, solo = -1, drift = false) {
  const { rest, apart } = bounds();
  const lift = (box, i) => {
    if (drift && i === 4) box.max.y += DEW_RISE;
    return box;
  };
  if (solo >= 0) {
    const box = lift(rest[solo].clone(), solo);
    return [drift ? swept(box, rest[solo].getCenter(new Vector3()), solo === 5) : box];
  }
  const boxes = (mode === 'apart' ? apart : rest).map((box, i) => lift(box.clone(), i));
  if (!drift) return boxes;
  return boxes.map((box, i) => i < 5 ? swept(box, new Vector3(), false) : swept(box, box.getCenter(new Vector3()), true));
}

export function pivotFor(solo) {
  return solo >= 0 ? bounds().rest[solo].getCenter(new Vector3()) : new Vector3();
}

// Euler XYZ: tilt about x, then yaw about y. A gentle downward look shows the
// little sun on top and the drift bottle floating at the lower right.
const SOLO = [[-0.3, 0.32], [-0.5, 0.42], [-0.45, 0.25], [0.4, 0.28], [-0.35, 0.55], [-0.55, 0.42]];
export function orientationFor(mode, tall, solo = -1) {
  let yaw = -0.3, tilt = tall ? 0.34 : 0.26;
  if (solo >= 0) [yaw, tilt] = SOLO[solo];
  else if (mode === 'cut') { yaw = -0.16; tilt = 0.2; }
  else if (mode === 'apart') { yaw = -0.36; tilt = tall ? 0.26 : 0.2; }
  return new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, 'XYZ'));
}

export function frame(area, mode, tall, solo = -1, orientation, { effect = 0 } = {}) {
  const q = orientation ?? orientationFor(mode, tall, solo);
  return fitBoxes(area, extents(mode, solo, effect > 0.001), q, pivotFor(solo), solo >= 0 ? 0.84 : 0.93);
}

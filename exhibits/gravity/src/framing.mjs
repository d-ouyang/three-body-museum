import { Euler, Quaternion, Vector3 } from 'three';
import { catalog, HALF_LEN, LENGTH, radiusAt } from './model.mjs';

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const profile = Array.from({ length: 73 }, (_, i) => {
  const x = -HALF_LEN + LENGTH * (i / 72);
  return { x, r: radiusAt(x) };
});

export function frame({ left, right, top, bottom }, mode, tall, solo = -1, orientation) {
  const width = Math.max(right - left, 1), height = Math.max(bottom - top, 1);
  const apart = mode === 'apart' && solo < 0;
  const cut = mode === 'cut' && solo < 0;
  const vertical = tall && height >= 0.98 * width;
  let tilt = vertical ? clamp(Math.atan2(height, width) + 0.18, 0.92, 1.24) :
    clamp(Math.atan2(height, width) * 0.62, 0.22, 0.48);
  let yaw = 0.42;
  if (cut) { tilt = vertical ? tilt : tilt * 0.68; yaw = 0.34; }
  if (apart) { tilt = vertical ? Math.PI / 2 - 0.05 : 0.12; yaw = 0.36; }
  if (solo > 0) {
    yaw = [0, 0.85, 0.48, 0.52, 0.42, -0.78][solo];
    tilt = solo === 2 && vertical ? 0.9 : 0.24;
  }
  const q = orientation ?? new Quaternion().setFromEuler(new Euler(0, yaw, tilt, 'ZYX'));
  const axis = new Vector3(1, 0, 0).applyQuaternion(q);
  const up = new Vector3(0, 1, 0).applyQuaternion(q);

  function extent(k) {
    const a = axis[k], b = up[k];
    const transverse = Math.sqrt(Math.max(0, 1 - a * a));
    let min = Infinity, max = -Infinity;
    function include(center, radius) {
      min = Math.min(min, center - radius);
      max = Math.max(max, center + radius);
    }
    if (solo > 0) {
      include(0, catalog[solo].size * 0.55);
    } else {
      for (const { x, r } of profile) {
        include(x * a, r * transverse + (apart ? Math.abs(b) * 0.78 : 0));
      }
      if (apart) {
        for (const entry of catalog.slice(1)) {
          include((entry.x + entry.travel) * a, entry.size * 0.52);
        }
      }
    }
    return { mid: (max + min) / 2, span: max - min };
  }

  const x = extent('x'), y = extent('y');
  const fit = solo > 0 ? 0.9 : cut ? 0.93 : 0.96;
  const scale = fit * Math.min(width / x.span, height / y.span);
  return {
    q, scale,
    cx: (left + right) / 2 - x.mid * scale,
    cy: (top + bottom) / 2 + y.mid * scale,
    pivot: new Vector3(solo < 0 ? 0 : catalog[solo].x, 0, 0)
  };
}

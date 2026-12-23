import { Box3, Vector3 } from 'three';

const corner = new Vector3();

// Fit a set of model-space boxes, rotated by q about pivot, inside a screen
// area for the orthographic camera: screen = (cx + x * scale, cy - y * scale).
export function fitBoxes({ left, right, top, bottom }, boxes, q, pivot = new Vector3(), fit = 0.94) {
  const width = Math.max(right - left, 1), height = Math.max(bottom - top, 1);
  const span = new Box3();
  for (const box of boxes) {
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
      span.expandByPoint(corner.sub(pivot).applyQuaternion(q));
    }
  }
  const scale = fit * Math.min(width / Math.max(span.max.x - span.min.x, 1e-6), height / Math.max(span.max.y - span.min.y, 1e-6));
  return {
    q, scale, pivot,
    cx: (left + right) / 2 - (span.max.x + span.min.x) / 2 * scale,
    cy: (top + bottom) / 2 + (span.max.y + span.min.y) / 2 * scale
  };
}

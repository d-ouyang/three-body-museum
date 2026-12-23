import { Raycaster, Vector3 } from 'three';

// Grid of parallel rays across the scene; returns the picked index per ray.
export function sweep(probe, direction = new Vector3(0.35, -0.3, -1).normalize(), [x0, x1, y0, y1] = [-3, 3, -2.6, 2.6], step = 0.06) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster();
  const found = [];
  for (let x = x0; x <= x1; x += step) {
    for (let y = y0; y <= y1; y += step) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -8), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

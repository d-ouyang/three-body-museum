import { Box3, Group, Mesh, Vector3 } from 'three';
import { bow, comm, engine, hull, plaza, pod } from './components.mjs';
import { SPLIT, TRAVEL, cutFor } from './layout.mjs';
import { optics } from './optics.mjs';
import { catalog } from './catalog.mjs';

export { catalog, cutFor };

// Each builder lists [geometry, side]; side ±1 marks the two pods, which
// slide apart along z when the ship is taken apart.
const builders = [
  () => [[hull(), 0]],
  () => [[bow(), 0]],
  () => [[pod(-1), -1], [pod(1), 1]],
  () => [[plaza(), 0]],
  () => [[engine(), 0]],
  () => [[comm(), 0]]
];

// Assembled bounding boxes, built once and shared by framing.
let assembled;
export function bounds() {
  if (!assembled) assembled = builders.map(build => {
    const box = new Box3();
    for (const [geometry] of build()) {
      geometry.computeBoundingBox();
      box.union(geometry.boundingBox);
    }
    return box;
  });
  return assembled;
}

export function createProbe() {
  const root = new Group();
  const finishes = optics();
  const boxes = [];
  const parts = builders.map((build, i) => {
    const part = new Group();
    part.name = catalog[i].title;
    const look = finishes.material();
    const box = new Box3();
    for (const [geometry, side] of build()) {
      geometry.computeBoundingBox();
      box.union(geometry.boundingBox);
      const body = new Mesh(geometry, look);
      body.userData = { index: i, side };
      part.add(body);
    }
    part.userData.look = look;
    part.userData.center = box.getCenter(new Vector3());
    part.userData.travel = new Vector3(...TRAVEL[i]);
    boxes.push(box);
    root.add(part);
    return part;
  });
  assembled ??= boxes;
  const local = new Vector3();

  function pose({
    spread = 0, slice = 0, effect = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    finishes.clock.value = steady ? 0 : time;
    finishes.steady.value = steady ? 1 : 0;
    finishes.lights.value = effect;
    finishes.burn.value = effect;
    const cut = finishes.cutZ.value = cutFor(slice);
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      part.userData.cut = cut;
      const other = isolated !== -1 && isolated !== i;
      const scale = other ? Math.max(0.0001, 1 - isolation) : 1;
      part.scale.setScalar(scale);
      part.position.copy(part.userData.center).multiplyScalar(1 - scale)
        .addScaledVector(part.userData.travel, spread);
      for (const child of part.children) {
        if (child.userData.side) child.position.z = child.userData.side * SPLIT * spread;
      }
      part.visible = !(other && isolation > 0.997);
      const glow = selected === i && isolation < 0.05 ? 1 : hover === i ? 0.46 : 0;
      part.userData.look.uniforms.chosen.value = glow;
    }
  }

  // Only part meshes carry userData.index; effect meshes hung on the groups
  // are skipped, as are hits in front of the section plane.
  function pick(ray) {
    const cut = finishes.cutZ.value;
    const hits = ray.intersectObjects(parts.filter(part => part.visible), true);
    for (const hit of hits) {
      if (hit.object.userData.index === undefined || !hit.object.visible) continue;
      if (cut > -8) {
        hit.object.worldToLocal(local.copy(hit.point));
        if (local.z < cut - 1e-5) continue;
      }
      return hit.object.userData.index;
    }
    return -1;
  }

  pose();
  return { root, parts, boxes, pose, pick, section: finishes.cutZ, lights: finishes.lights, burn: finishes.burn };
}

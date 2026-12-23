import { Box3, EdgesGeometry, Group, LineSegments, Mesh, Vector3 } from 'three';
import { bridge, commArray, ecology, hull, propulsion, radiators } from './components.mjs';
import { TRAVEL, WING, cutFor, insideDome } from './layout.mjs';
import { optics } from './optics.mjs';
import { catalog } from './catalog.mjs';

export { catalog };

// Each builder lists [kind, geometry, side?]. Kind picks the material:
// shell (outer skin, dissolves in 4D), skin (hull shell opened under the
// ecology dome), glass (transparent dome), core.
const builders = [
  () => { const { shell, core } = hull(); return [['core', core], ['skin', shell]]; },
  () => { const { shell, core } = bridge(); return [['core', core], ['shell', shell]]; },
  () => { const { glass, shell, core } = ecology(); return [['core', core], ['shell', shell], ['glass', glass]]; },
  () => { const { port, starboard } = radiators(); return [['core', port, -1], ['core', starboard, 1]]; },
  () => [['core', propulsion().core]],
  () => [['core', commArray().core]]
];

const ignore = () => {};

// Assembled bounding boxes, built once and shared by framing and markers.
let assembled;
export function bounds() {
  if (!assembled) assembled = builders.map(build => {
    const box = new Box3();
    for (const [, geometry] of build()) {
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
  const overlays = [];
  const parts = builders.map((build, i) => {
    const part = new Group();
    part.name = catalog[i].title;
    const box = new Box3();
    const looks = {};
    for (const [kind, geometry, side] of build()) {
      looks[kind] ??= finishes.material(kind);
      const body = new Mesh(geometry, looks[kind]);
      body.userData = { index: i, shell: kind !== 'core', hollow: kind === 'skin', side: side ?? 0 };
      geometry.computeBoundingBox();
      box.union(geometry.boundingBox);
      part.add(body);
      if (kind === 'core') continue;
      const hollow = kind === 'skin';
      looks.wire ??= finishes.material('wire', hollow);
      looks.veil ??= finishes.material('veil', hollow);
      const wire = new LineSegments(new EdgesGeometry(geometry, kind === 'glass' ? 28 : 20), looks.wire);
      const veil = new Mesh(geometry, looks.veil);
      wire.renderOrder = 3;
      veil.renderOrder = 2;
      for (const overlay of [wire, veil]) {
        overlay.userData = { index: i, overlay: true };
        overlay.raycast = ignore;
        overlays.push(overlay);
        part.add(overlay);
      }
    }
    part.userData.looks = Object.values(looks);
    part.userData.center = box.getCenter(new Vector3());
    boxes.push(box);
    root.add(part);
    return part;
  });
  assembled ??= boxes;
  const travel = TRAVEL.map(([x, y, z]) => new Vector3(x, y, z));
  const local = new Vector3();

  function pose({
    spread = 0, slice = 0, effect = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    finishes.clock.value = time;
    finishes.fold.value = effect;
    finishes.steady.value = steady ? 1 : 0;
    finishes.cutZ.value = cutFor(slice);
    for (const overlay of overlays) overlay.visible = effect > 0.01;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const other = isolated !== -1 && isolated !== i;
      const scale = other ? Math.max(0.0001, 1 - isolation) : 1;
      part.scale.setScalar(scale);
      part.position.copy(part.userData.center).multiplyScalar(1 - scale).addScaledVector(travel[i], spread);
      for (const child of part.children) {
        if (child.userData.side) child.position.z = child.userData.side * WING.split * spread;
      }
      part.visible = !(other && isolation > 0.997);
      const glow = selected === i && isolation < 0.05 ? 1 : hover === i ? 0.46 : 0;
      for (const look of part.userData.looks) look.uniforms.chosen.value = glow;
    }
  }

  // Must agree with the shaders: cut-away fragments and, in 4D, outer shells
  // never stop a pick.
  function pick(ray) {
    const cut = finishes.cutZ.value, folded = finishes.fold.value >= 0.5;
    const hits = ray.intersectObjects(parts.filter(part => part.visible), true);
    for (const hit of hits) {
      const { userData } = hit.object;
      if (userData.overlay || (folded && userData.shell)) continue;
      hit.object.worldToLocal(local.copy(hit.point));
      if (cut < 8 && local.z > cut + 1e-5) continue;
      if (userData.hollow && insideDome(local.x, local.y, local.z) < 1) continue;
      return userData.index;
    }
    return -1;
  }

  pose();
  return { root, parts, boxes, pose, pick };
}

import { Box3, BufferGeometry, Group, Mesh, Vector2, Vector3 } from 'three';
import { catalog } from './catalog.mjs';
import {
  bowSection, canalProps, computerCenter, midSection, section, sternSection, superstructure,
  terrain, waterCap, waterSurface, waterline
} from './components.mjs';
import { BANDS, BLOCK, CANAL, bandRange, shiftOf } from './layout.mjs';
import { optics } from './optics.mjs';

export { catalog };

const builders = [
  () => [['ground', terrain()], ['water', waterSurface()], ['parts', canalProps()]],
  () => [['parts', bowSection()]],
  () => [['parts', superstructure()]],
  () => [['parts', computerCenter()]],
  () => [['parts', midSection()]],
  () => [['parts', sternSection()]]
];
// The canal stays whole; only the ship is sliced by the filaments.
const SLICED = [false, true, true, true, true, true];

// Section plane sweeps across the canal from the near bank (z = 1.2) to the far bank.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 1.2 - slice * 2.4;
}

const smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

// Shares the vertex attributes of a part mesh but keeps only the triangles that
// reach into one height band.
function slabGeometry(geometry, lo, hi) {
  const position = geometry.getAttribute('position'), index = geometry.index;
  const keep = [];
  for (let t = 0; t < index.count; t += 3) {
    const a = index.getX(t), b = index.getX(t + 1), c = index.getX(t + 2);
    const ya = position.getY(a), yb = position.getY(b), yc = position.getY(c);
    if (Math.max(ya, yb, yc) >= lo && Math.min(ya, yb, yc) <= hi) keep.push(a, b, c);
  }
  if (!keep.length) return null;
  const data = new BufferGeometry();
  for (const [name, attribute] of Object.entries(geometry.attributes)) data.setAttribute(name, attribute);
  data.setIndex(keep);
  data.boundingSphere = geometry.boundingSphere.clone();
  return data;
}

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
  const parts = builders.map((build, i) => {
    const part = new Group();
    part.name = catalog[i].title;
    const chosen = { value: 0 };
    const box = new Box3();
    const bodies = [], slabs = [];
    for (const [kind, geometry] of build()) {
      const body = new Mesh(geometry, finishes.material(kind, { chosen }));
      body.userData = { index: i, body: true };
      geometry.computeBoundingBox();
      box.union(geometry.boundingBox);
      part.add(body);
      bodies.push(body);
      if (!SLICED[i]) continue;
      for (let k = 0; k < BANDS; k++) {
        const [lo, hi] = bandRange(k);
        const piece = slabGeometry(geometry, lo, hi);
        if (!piece) continue;
        const slab = new Mesh(piece, finishes.material(kind, { chosen, band: { value: new Vector2(lo, hi) } }));
        slab.userData = { index: i, band: [lo, hi], k };
        slab.visible = false;
        part.add(slab);
        slabs.push(slab);
      }
    }
    part.userData = { center: box.getCenter(new Vector3()), chosen, bodies, slabs };
    boxes.push(box);
    root.add(part);
    return part;
  });
  assembled ??= boxes;

  const rock = section(), water = waterCap();
  const cap = new Mesh(rock.geometry, parts[0].userData.bodies[0].material);
  cap.userData = { index: 0, cap: true };
  const ghost = new Mesh(water.geometry, finishes.material('ghost'));
  ghost.userData = { index: 0, ghost: true };
  ghost.renderOrder = 4;
  const filler = new Mesh(waterline(), parts[0].userData.bodies[1].material);
  filler.userData = { index: 0, filler: true };
  parts[0].add(cap, ghost, filler);
  let capZ = NaN, cutStart = null;
  const test = new Vector3();

  function pose({
    spread = 0, slice = 0, effect = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    finishes.clock.value = time;
    finishes.steady.value = steady ? 1 : 0;
    finishes.slicing.value = effect;
    const z = finishes.cutZ.value = cutFor(slice);
    cap.visible = z > BLOCK.zMin && z < BLOCK.zMax;
    ghost.visible = z > -CANAL.water && z < CANAL.water;
    if (cap.visible && z !== capZ) {
      rock.update(z);
      water.update(z);
      capZ = z;
    }
    filler.visible = spread > 0.001 || (isolated === 0 && isolation > 0.001);
    const sliced = effect > 0.001;
    if (!sliced) cutStart = null;
    else cutStart ??= time;
    const elapsed = sliced ? time - cutStart : 0;
    // Upper slabs start first; the whole fan settles in about 2.4 s.
    const progress = k => steady ? 1 : smooth((elapsed - (BANDS - 1 - k) * 0.07) / 1.3);

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const { center, chosen, bodies, slabs } = part.userData;
      const other = isolated !== -1 && isolated !== i;
      const scale = other ? Math.max(0.0001, 1 - isolation) : 1;
      part.scale.setScalar(scale);
      part.position.copy(center).multiplyScalar(1 - scale);
      part.position.x += catalog[i].travel[0] * spread;
      part.position.y += catalog[i].travel[1] * spread;
      part.visible = !(other && isolation > 0.997);
      if (SLICED[i]) {
        for (const body of bodies) body.visible = !sliced;
        for (const slab of slabs) {
          slab.visible = sliced;
          slab.position.x = sliced ? shiftOf(slab.userData.k) * progress(slab.userData.k) * effect : 0;
        }
      }
      chosen.value = selected === i && isolation < 0.05 ? 1 : hover === i ? 0.46 : 0;
    }
  }

  function pick(ray) {
    const cut = finishes.cutZ.value;
    const hits = ray.intersectObjects(parts.filter(part => part.visible), true);
    for (const hit of hits) {
      const { object } = hit;
      if (!object.visible || object.userData.ghost) continue;
      object.worldToLocal(test.copy(hit.point));
      if (cut < 8 && test.z > cut + 1e-5) continue;
      const band = object.userData.band;
      if (band && (test.y < band[0] - 1e-5 || test.y > band[1] + 1e-5)) continue;
      return object.userData.index;
    }
    return -1;
  }

  pose();
  return { root, parts, boxes, pose, pick, optics: finishes };
}

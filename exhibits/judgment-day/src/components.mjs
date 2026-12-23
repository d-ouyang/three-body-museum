import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Matrix4, Quaternion,
  SphereGeometry, Vector3
} from 'three';
import {
  BLOCK, CANAL, COMPUTER, ENGINE, FUNNEL, HULL, PILLAR, SEGMENTS, SUPER, beamAt, deckAt, depthAt,
  filamentHeights, fullnessAt, heightAt, hullBottom, hullHalfWidth
} from './layout.mjs';

const UP = new Vector3(0, 1, 0);
// [r, g, b, reflectance, emission, code]; code 2 = hull paint chosen by height.
export const paint = {
  hull: [.25, .32, .41, .45, 0, 2],
  deck: [.33, .37, .33, .2, 0, 0],
  white: [.86, .87, .85, .35, 0, 0],
  steel: [.58, .63, .68, .7, 0, 0],
  gun: [.22, .26, .3, .5, 0, 0],
  dark: [.07, .08, .1, .2, 0, 0],
  rust: [.5, .25, .15, .3, 0, 0],
  hatch: [.27, .37, .47, .35, 0, 0],
  crane: [.86, .64, .22, .4, 0, 0],
  funnel: [.2, .22, .26, .35, 0, 0],
  band: [.95, .72, .35, .4, .3, 0],
  bronze: [.8, .58, .32, .85, 0, 0],
  orange: [.95, .45, .12, .3, .1, 0],
  olive: [.3, .34, .24, .3, 0, 0],
  window: [1, .8, .52, .1, .85, 0],
  glass: [.45, .8, .95, .5, .55, 0],
  rack: [.11, .13, .16, .35, 0, 0],
  led: [.35, .75, 1, .1, .95, 0],
  ledGreen: [.35, 1, .55, .1, .9, 0],
  screen: [.4, .9, 1, .1, .8, 0],
  amber: [1, .7, .3, .1, .9, 0],
  floor: [.42, .44, .46, .25, 0, 0],
  concrete: [.6, .6, .58, .25, 0, 0],
  jungle: [.1, .22, .12, .12, 0, 0],
  canopy: [.14, .3, .15, .12, 0, 0],
  trunk: [.22, .16, .1, .1, 0, 0],
  red: [.9, .18, .14, .2, .7, 0],
  green: [.2, .9, .4, .2, .7, 0]
};

export function workshop() {
  const pos = [], norm = [], alloy = [], finish = [], index = [];
  function add(geometry, material) {
    const { position, normal } = geometry.attributes;
    const offset = pos.length / 3;
    for (let i = 0; i < position.count; i++) {
      pos.push(position.getX(i), position.getY(i), position.getZ(i));
      norm.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      alloy.push(material[0], material[1], material[2]);
      finish.push(material[3], material[4], material[5]);
    }
    const indices = geometry.index;
    const count = indices ? indices.count : position.count;
    for (let i = 0; i < count; i++) index.push(offset + (indices ? indices.getX(i) : i));
    geometry.dispose();
  }
  function box(x, y, z, sx, sy, sz, mat) {
    add(new BoxGeometry(sx, sy, sz).translate(x, y, z), mat);
  }
  // Box given by its min and max corners.
  function slab(x0, y0, z0, x1, y1, z1, mat) {
    box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, mat);
  }
  // Vertical cylinder whose base sits at y.
  function column(x, y, z, r1, r2, h, mat, seg = 16) {
    add(new CylinderGeometry(r2, r1, h, seg).translate(x, y + h / 2, z), mat);
  }
  function strut(a, b, r, mat, seg = 8) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function ball(c, r, mat, sx = 1, sy = 1, sz = 1) {
    add(new SphereGeometry(r, 14, 10).applyMatrix4(new Matrix4().makeScale(sx, sy, sz)).translate(c.x, c.y, c.z), mat);
  }
  function mesh() {
    const data = new BufferGeometry();
    for (const [key, values] of Object.entries({ position: pos, normal: norm, alloy, finish })) {
      data.setAttribute(key, new Float32BufferAttribute(values, 3));
    }
    data.setIndex(index);
    data.computeBoundingSphere();
    return data;
  }
  return { add, box, slab, column, strut, ball, mesh };
}

function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function raw(pos, norm, index) {
  const data = new BufferGeometry();
  data.setAttribute('position', new Float32BufferAttribute(pos, 3));
  data.setAttribute('normal', new Float32BufferAttribute(norm, 3));
  data.setIndex(index);
  data.computeBoundingSphere();
  return data;
}

const span = (a, b, step) => {
  const n = Math.max(1, Math.ceil((b - a) / step));
  return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
};

// ---------------------------------------------------------------- 01 canal

// Closed diorama block of the Gaillard Cut: heightfield top, four vertical
// section faces and a base. Rows are aligned with the profile breakpoints so the
// benches stay crisp.
export function terrain() {
  const { xMin, xMax, zMin, zMax, bottom } = BLOCK;
  const xs = span(xMin, xMax, 0.03);
  const breaks = [0.58, 0.76, 0.92, 1.0, 1.07].flatMap(d => [-d, d]);
  const zs = [...new Set([...span(zMin, zMax, 0.025), ...breaks].map(z => +z.toFixed(6)))].sort((a, b) => a - b);
  const pos = [], norm = [], index = [];
  const vertex = (x, y, z, n) => { pos.push(x, y, z); norm.push(n.x, n.y, n.z); return pos.length / 3 - 1; };
  const n = new Vector3(), e = 0.003;
  const grid = [];
  for (const z of zs) {
    for (const x of xs) {
      n.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize();
      grid.push(vertex(x, heightAt(x, z), z, n));
    }
  }
  const nx = xs.length;
  for (let j = 0; j < zs.length - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = grid[j * nx + i], b = a + 1, c = a + nx, d = c + 1;
      index.push(a, c, b, b, c, d);
    }
  }
  function wall(points, normal) {
    const start = pos.length / 3;
    for (const [x, z] of points) {
      vertex(x, heightAt(x, z), z, normal);
      vertex(x, bottom, z, normal);
    }
    for (let k = 0; k < points.length - 1; k++) {
      const t0 = start + 2 * k, b0 = t0 + 1, t1 = t0 + 2, b1 = t0 + 3;
      index.push(t0, b0, t1, t1, b0, b1);
    }
  }
  wall(xs.map(x => [x, zMin]).reverse(), new Vector3(0, 0, -1));
  wall(xs.map(x => [x, zMax]), new Vector3(0, 0, 1));
  wall(zs.map(z => [xMin, z]), new Vector3(-1, 0, 0));
  wall(zs.map(z => [xMax, z]).reverse(), new Vector3(1, 0, 0));
  const down = new Vector3(0, -1, 0);
  const s = pos.length / 3;
  vertex(xMin, bottom, zMin, down); vertex(xMax, bottom, zMin, down);
  vertex(xMax, bottom, zMax, down); vertex(xMin, bottom, zMax, down);
  index.push(s, s + 1, s + 2, s, s + 2, s + 3);
  return raw(pos, norm, index);
}

// x samples shared by the water surface and the water cap, with an extra
// sample on each side of the transom so the hole has a vertical edge.
function waterXs() {
  const xs = span(BLOCK.xMin, BLOCK.xMax, 0.0125);
  xs.push(HULL.stern - 1e-4, HULL.stern, HULL.bow);
  return [...new Set(xs)].sort((a, b) => a - b);
}

// Water surface at y = 0 with the ship's waterline cut out, plus the two water
// faces at the block ends.
export function waterSurface() {
  const W = CANAL.water;
  const pos = [], norm = [], index = [];
  const xs = waterXs();
  for (const side of [-1, 1]) {
    const start = pos.length / 3;
    for (const x of xs) {
      const hole = x >= HULL.stern && x <= HULL.bow ? hullHalfWidth(x, 0) : 0;
      pos.push(x, 0, side * W, x, 0, side * hole);
      norm.push(0, 1, 0, 0, 1, 0);
    }
    for (let i = 0; i < xs.length - 1; i++) {
      const a = start + 2 * i, b = a + 1, c = a + 2, d = a + 3;
      if (side < 0) index.push(a, b, c, c, b, d);
      else index.push(a, c, b, c, d, b);
    }
  }
  for (const [x, nx] of [[BLOCK.xMin, -1], [BLOCK.xMax, 1]]) {
    const start = pos.length / 3;
    const zs = span(-W, W, 0.025);
    for (const z of zs) {
      pos.push(x, 0, z, x, Math.min(0, heightAt(x, z)), z);
      norm.push(nx, 0, 0, nx, 0, 0);
    }
    for (let i = 0; i < zs.length - 1; i++) {
      const a = start + 2 * i;
      index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
  }
  return raw(pos, norm, index);
}

// Water patch covering the ship's waterline hole, shown once the hull lifts away.
export function waterline() {
  const xs = waterXs().filter(x => x >= HULL.stern && x <= HULL.bow);
  const pos = [], norm = [], index = [];
  for (const x of xs) {
    const w = hullHalfWidth(x, 0);
    pos.push(x, 0, -w, x, 0, w);
    norm.push(0, 1, 0, 0, 1, 0);
  }
  for (let i = 0; i < xs.length - 1; i++) {
    const a = 2 * i;
    index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  return raw(pos, norm, index);
}

function cutStrip(xs, profile) {
  const data = new BufferGeometry();
  const pos = new Float32BufferAttribute(new Float32Array(xs.length * 6), 3);
  const norm = new Float32BufferAttribute(new Float32Array(xs.length * 6), 3);
  const index = [];
  for (let k = 0; k < xs.length; k++) {
    norm.setXYZ(2 * k, 0, 0, 1);
    norm.setXYZ(2 * k + 1, 0, 0, 1);
    if (k < xs.length - 1) index.push(2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 2, 2 * k + 1, 2 * k + 3);
  }
  data.setAttribute('position', pos);
  data.setAttribute('normal', norm);
  data.setIndex(index);
  function update(z) {
    xs.forEach((x, k) => {
      const [top, bottom] = profile(x, z);
      pos.setXYZ(2 * k, x, top, z);
      pos.setXYZ(2 * k + 1, x, bottom, z);
    });
    pos.needsUpdate = true;
    data.computeBoundingBox();
    data.computeBoundingSphere();
  }
  update(0);
  return { geometry: data, update };
}

// Solid rock cap across the section plane.
export function section() {
  return cutStrip(span(BLOCK.xMin, BLOCK.xMax, 0.02), (x, z) => [heightAt(x, z), BLOCK.bottom]);
}

// Translucent water across the section plane: from the bed up to the surface or
// to the hull bottom, never inside the hull.
export function waterCap() {
  return cutStrip(waterXs(), (x, z) => {
    const bed = heightAt(x, z);
    const top = Math.max(bed, Math.min(0, hullBottom(x, z)));
    return [top, bed];
  });
}

export function treeSpots() {
  const next = random(1914);
  const spots = [];
  for (let tries = 0; spots.length < 120 && tries < 5000; tries++) {
    const x = BLOCK.xMin + 0.05 + next() * (BLOCK.xMax - BLOCK.xMin - 0.1);
    const r = 0.03 + next() * 0.03;
    const z = (next() < 0.5 ? -1 : 1) * (0.96 + next() * (BLOCK.zMax - 0.965 - r));
    if (Math.abs(x - PILLAR.x) < 0.28 || x - r < BLOCK.xMin || x + r > BLOCK.xMax) continue;
    const low = z > 0 ? 0.45 : 1;
    spots.push({ x, y: heightAt(x, z), z, h: (0.05 + next() * 0.06) * low, r: r * (z > 0 ? 0.7 : 1) });
  }
  return spots;
}

// 01 两岸立柱、飞刃支架、张紧机房、航标与岸上雨林
export function canalProps() {
  const { box, slab, column, strut, ball, mesh } = workshop();
  const { x: px, z: pz, top, radius } = PILLAR;
  const berm = CANAL.berm;
  for (const side of [-1, 1]) {
    const z = side * pz;
    slab(px - 0.05, berm - 0.02, z - 0.05, px + 0.05, berm + 0.03, z + 0.05, paint.concrete);
    column(px, berm + 0.03, z, radius * 1.15, radius, top - berm - 0.03, paint.gun, 18);
    slab(px - 0.034, top, z - 0.034, px + 0.034, top + 0.014, z + 0.034, paint.gun);
    ball(new Vector3(px, top + 0.024, z), 0.01, paint.red);
    for (const h of filamentHeights) {
      const inner = z - side * (radius + 0.022);
      box(px, h, z - side * (radius + 0.011), 0.014, 0.008, 0.022, paint.steel);
      add2(column, px, h - 0.007, inner, 0.008, 0.014);
    }
    for (const dx of [-0.2, 0.2]) {
      const foot = new Vector3(px + dx, heightAt(px + dx, side * 0.97), side * 0.97);
      strut(new Vector3(px, top - 0.02, z), foot, 0.0025, paint.dark, 4);
      box(foot.x, foot.y + 0.006, foot.z, 0.02, 0.012, 0.02, paint.concrete);
    }
    slab(px + 0.06, berm, z - 0.03, px + 0.14, berm + 0.045, z + 0.03, paint.olive);
    box(px + 0.1, berm + 0.05, z, 0.09, 0.008, 0.07, paint.gun);
  }
  // Day beacons along both berms: red on the far bank, green on the near bank.
  for (const x of [-1.2, -0.1, 1.0, 1.85]) {
    for (const side of [-1, 1]) {
      const z = side * 0.8;
      column(x, berm, z, 0.006, 0.006, 0.09, paint.white, 8);
      box(x, berm + 0.09, z, 0.022, 0.022, 0.022, side > 0 ? paint.green : paint.red);
    }
  }
  for (const { x, y, z, h, r } of treeSpots()) {
    column(x, y - 0.01, z, 0.005, 0.004, h, paint.trunk, 5);
    ball(new Vector3(x, y + h, z), r, paint.canopy, 1, 0.75, 1);
  }
  return mesh();

  function add2(col, x, y, z, r, h) { col(x, y, z, r, r, h, paint.steel, 10); }
}

// ---------------------------------------------------------------- hull

const SEC = 28;
function sectionPoint(x, s) {
  const a = beamAt(x), p = fullnessAt(x), deck = deckAt(x), depth = depthAt(x);
  const phi = -Math.PI / 2 + Math.PI * s / SEC;
  const sn = Math.sin(phi), cs = Math.cos(phi);
  return new Vector3(x, deck - depth * Math.pow(Math.abs(cs), 2 / p), a * Math.sign(sn) * Math.pow(Math.abs(sn), 2 / p));
}

function hullXs(x0, x1) {
  return span(x0, x1, 0.02);
}

// Outer plating between x0 and x1, painted by height in the shader.
function plating(x0, x1) {
  const xs = hullXs(x0, x1);
  const pos = [], index = [];
  for (const x of xs) for (let s = 0; s <= SEC; s++) pos.push(...sectionPoint(x, s).toArray());
  const row = SEC + 1;
  for (let i = 0; i < xs.length - 1; i++) {
    for (let s = 0; s < SEC; s++) {
      const a = i * row + s, b = a + 1, c = a + row, d = c + 1;
      index.push(a, b, c, c, b, d);
    }
  }
  const data = new BufferGeometry();
  data.setAttribute('position', new Float32BufferAttribute(pos, 3));
  data.setIndex(index);
  data.computeVertexNormals();
  // Make sure normals point outboard: probe a starboard side vertex.
  const probe = Math.floor(xs.length / 2) * row + Math.round(SEC * 0.8);
  if (data.getAttribute('normal').getZ(probe) < 0) {
    const flipped = [];
    for (let i = 0; i < index.length; i += 3) flipped.push(index[i], index[i + 2], index[i + 1]);
    data.setIndex(flipped);
    data.computeVertexNormals();
  }
  return data;
}

// Transverse bulkhead (or transom) filling the hull section at x.
function bulkhead(x, facing) {
  if (beamAt(x) <= 0) return null;
  const pos = [x, deckAt(x) - depthAt(x) * 0.5, 0], index = [];
  for (let s = 0; s <= SEC; s++) pos.push(...sectionPoint(x, s).toArray());
  for (let s = 1; s <= SEC; s++) index.push(0, s, s + 1);
  index.push(0, SEC + 1, 1);
  const norm = [];
  for (let i = 0; i < pos.length / 3; i++) norm.push(facing, 0, 0);
  return raw(pos, norm, index);
}

// Flat plate inside the hull at height y (deck, tank top, flat).
function flat(x0, x1, y, inset = 0.002, deck = false) {
  const xs = hullXs(x0, x1);
  const pos = [], norm = [], index = [];
  for (const x of xs) {
    const h = deck ? deckAt(x) : y;
    const w = Math.max(0, (deck ? beamAt(x) : hullHalfWidth(x, y)) - inset);
    pos.push(x, h, -w, x, h, w);
    norm.push(0, 1, 0, 0, 1, 0);
  }
  for (let i = 0; i < xs.length - 1; i++) {
    const a = 2 * i;
    index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  return raw(pos, norm, index);
}

// Low bulwark or rail along both deck edges.
function bulwark(x0, x1, height) {
  const xs = hullXs(x0, x1);
  const pos = [], norm = [], index = [];
  for (const side of [-1, 1]) {
    const start = pos.length / 3;
    for (const x of xs) {
      const w = side * beamAt(x), y = deckAt(x);
      pos.push(x, y, w, x, y + height, w);
      norm.push(0, 0, side, 0, 0, side);
    }
    for (let i = 0; i < xs.length - 1; i++) {
      const a = start + 2 * i;
      index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
  }
  return raw(pos, norm, index);
}

function rail(kit, x0, x1) {
  const { strut } = kit;
  for (const side of [-1, 1]) {
    let last;
    for (const x of span(x0, x1, 0.08)) {
      const w = side * (beamAt(x) - 0.004), y = deckAt(x);
      strut(new Vector3(x, y, w), new Vector3(x, y + 0.022, w), 0.0016, paint.white, 4);
      const head = new Vector3(x, y + 0.022, w);
      if (last) strut(last, head, 0.0016, paint.white, 4);
      last = head;
    }
  }
}

function hullBlock(kit, x0, x1, { start = true, end = true } = {}) {
  kit.add(plating(x0, x1), paint.hull);
  kit.add(flat(x0, x1, 0, 0, true), paint.deck);
  if (start) { const b = bulkhead(x0, -1); if (b) kit.add(b, paint.hull); }
  if (end) { const b = bulkhead(x1, 1); if (b) kit.add(b, paint.hull); }
}

// 02 船首与前货舱段：船壳、艏楼舷墙、三个货舱（舱口围板、舱盖、内底、横舱壁）、克令吊、锚机、前桅
export const HOLDS = [[-0.22, 0.2], [0.33, 0.72], [0.83, 1.17]];
export function bowSection() {
  const kit = workshop();
  const { add, box, slab, column, strut, ball } = kit;
  const [x0, x1] = SEGMENTS.bow;
  hullBlock(kit, x0, x1, { end: false });
  add(flat(x0, 1.45, -0.15), paint.rust);
  for (const x of [0.265, 0.775, 1.25]) add(bulkhead(x, 1), paint.rust);
  add(bulwark(1.2, x1 - 0.02, 0.026), paint.hull);
  rail(kit, x0 + 0.02, 1.18);

  for (const [a, b] of HOLDS) {
    const lo = deckAt(a) - 0.005, hi = deckAt(b) + 0.03, w = 0.18;
    slab(a, lo, -w, b, hi, w, paint.hatch);
    const n = Math.round((b - a) / 0.09);
    for (let k = 0; k < n; k++) {
      const x = a + (b - a) * (k + 0.5) / n;
      slab(x - 0.004, hi, -w - 0.004, x + 0.004, hi + 0.008, w + 0.004, paint.gun);
    }
  }
  // Cargo stowed in the middle hold, stepped down so the section view reads it.
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 3; j++) {
      const x = 0.36 + i * 0.085, z = -0.2 + j * 0.065;
      slab(x, -0.15, z, x + 0.075, -0.15 + 0.05 * (1 + (i + j) % 2), z + 0.055, [paint.rust, paint.hatch, paint.olive][(i + 2 * j) % 3]);
    }
  }

  for (const cx of [0.265, 0.775]) {
    const y = deckAt(cx), z = -0.13;
    column(cx, y, z, 0.026, 0.022, 0.11, paint.crane, 18);
    slab(cx - 0.03, y + 0.11, z - 0.025, cx + 0.03, y + 0.155, z + 0.025, paint.crane);
    box(cx + 0.031, y + 0.135, z, 0.002, 0.02, 0.035, paint.glass);
    const heel = new Vector3(cx + 0.02, y + 0.125, z), tip = new Vector3(cx + 0.24, y + 0.2, z + 0.04);
    strut(heel, tip, 0.008, paint.crane, 6);
    strut(tip, new Vector3(tip.x, y + 0.07, tip.z), 0.0015, paint.dark, 4);
  }

  const fx = 1.45, fy = deckAt(fx);
  for (const s of [-1, 1]) {
    slab(fx - 0.03, fy, s * 0.05 - 0.025, fx + 0.03, fy + 0.03, s * 0.05 + 0.025, paint.gun);
    column(fx + 0.07, fy, s * 0.09, 0.012, 0.012, 0.022, paint.dark, 10);
    const hx = 1.56, hy = deckAt(hx) - 0.03;
    const hz = s * (hullHalfWidth(hx, hy) + 0.002);
    box(hx, hy, hz, 0.04, 0.03, 0.004, paint.dark);
  }
  const mx = 1.33, my = deckAt(mx);
  column(mx, my, 0, 0.01, 0.007, 0.25, paint.white, 10);
  box(mx, my + 0.2, 0, 0.012, 0.006, 0.12, paint.white);
  ball(new Vector3(mx, my + 0.255, 0), 0.008, paint.window);
  return kit.mesh();
}

// 03 上层建筑与驾驶台：五层甲板室、驾驶台与桥翼、雷达桅、通信天线罩、救生艇
export function superstructure() {
  const kit = workshop();
  const { box, slab, column, strut, ball, add } = kit;
  const { x0, x1, half, tier, tiers, mast } = SUPER;
  const base = deckAt((x0 + x1) / 2);
  const T = 0.007;
  for (let k = 0; k < tiers; k++) {
    const y0 = base + k * tier, y1 = y0 + tier;
    const xa = x0 + 0.03 * k, xb = x1, hz = half - 0.012 * k;
    slab(xa, y0, -hz, xa + T, y1, hz, paint.white);
    slab(xb - T, y0, -hz, xb, y1, hz, paint.white);
    slab(xa, y0, -hz, xb, y1, -hz + T, paint.white);
    slab(xa, y0, hz - T, xb, y1, hz, paint.white);
    slab(xa - 0.006, y1 - 0.004, -hz - 0.006, xb + 0.006, y1 + 0.004, hz + 0.006, paint.white);
    if (k === 0) slab(xa, y0, -hz, xb, y0 + 0.004, hz, paint.floor);
    if (k < tiers - 1) slab(xa + 0.04, y0, -0.064, xb - 0.06, y1 - 0.004, -0.058, paint.white);
    const wy = y0 + tier * 0.55, wh = tier * 0.3;
    if (k < tiers - 1) {
      for (const z of span(-hz + 0.03, hz - 0.03, 0.05)) box(xb + 0.0015, wy, z, 0.003, wh, 0.024, paint.window);
      for (const z of span(-hz + 0.04, hz - 0.04, 0.07)) box(xa - 0.0015, wy, z, 0.003, wh, 0.024, paint.window);
      for (const s of [-1, 1]) {
        for (const x of span(xa + 0.03, xb - 0.03, 0.05)) box(x, wy, s * (hz + 0.0015), 0.024, wh, 0.003, paint.window);
      }
    }
  }
  // Bridge: the top tier, with enclosed wings and a continuous window band.
  const by0 = base + (tiers - 1) * tier, by1 = by0 + tier;
  for (const s of [-1, 1]) {
    slab(x1 - 0.07, by0, s > 0 ? half - 0.05 : -0.29, x1, by1, s > 0 ? 0.29 : -half + 0.05, paint.white);
    slab(x1 - 0.074, by1 - 0.004, s > 0 ? half - 0.05 : -0.294, x1 + 0.004, by1 + 0.004, s > 0 ? 0.294 : -half + 0.05, paint.white);
  }
  slab(x1, by0 + tier * 0.38, -0.288, x1 + 0.004, by0 + tier * 0.82, 0.288, paint.glass);
  for (const s of [-1, 1]) slab(x1 - 0.066, by0 + tier * 0.38, s * 0.29 - 0.002, x1 - 0.004, by0 + tier * 0.82, s * 0.29 + 0.002, paint.glass);
  slab(x1 - 0.05, by0, -0.15, x1 - 0.02, by0 + 0.026, 0.15, paint.gun);
  for (const z of span(-0.12, 0.12, 0.06)) box(x1 - 0.034, by0 + 0.03, z, 0.004, 0.012, 0.03, paint.screen);

  const top = by1 + 0.004, mx = -0.6;
  column(mx, top, 0, 0.009, 0.006, mast - top, paint.white, 10);
  slab(mx - 0.03, top + 0.07, -0.03, mx + 0.03, top + 0.076, 0.03, paint.gun);
  box(mx, top + 0.086, 0, 0.01, 0.008, 0.11, paint.dark);
  box(mx, mast - 0.05, 0, 0.006, 0.006, 0.14, paint.white);
  for (const s of [-1, 1]) ball(new Vector3(mx, mast - 0.05, s * 0.07), 0.005, s > 0 ? paint.green : paint.red);
  ball(new Vector3(mx, mast, 0), 0.006, paint.window);
  for (const s of [-1, 1]) {
    const c = new Vector3(-0.73, top + 0.032, s * 0.09);
    column(c.x, top, c.z, 0.01, 0.01, 0.012, paint.gun, 10);
    ball(c, 0.024, paint.white);
  }
  // Lifeboats in davits on the second tier.
  for (const s of [-1, 1]) {
    const y = base + tier * 1.45, z = s * 0.262, cx = -0.7;
    add(new CylinderGeometry(0.02, 0.02, 0.1, 14).rotateZ(Math.PI / 2).translate(cx, y, z), paint.orange);
    for (const e of [-1, 1]) ball(new Vector3(cx + e * 0.05, y, z), 0.02, paint.orange, 0.8, 1, 1);
    for (const e of [-1, 1]) {
      const foot = new Vector3(cx + e * 0.045, base + tier, s * (half - 0.012));
      strut(foot, new Vector3(cx + e * 0.045, y + 0.03, z), 0.003, paint.gun, 4);
    }
  }
  return kit.mesh();
}

// 04 计算机中心：船体中段甲板下的机房模块（地板、后墙、端墙、夹层、机柜、终端台、磁带库、线缆桥架）
export function computerCenter() {
  const kit = workshop();
  const { box, slab } = kit;
  const { x0, x1, half, y0, y1 } = COMPUTER;
  const T = 0.006;
  slab(x0, y0, -half, x1, y0 + 0.01, half, paint.floor);
  slab(x0, y0 + 0.01, -half, x1, y1, -half + T, paint.gun);
  for (const x of [x0, x1 - T]) slab(x, y0 + 0.01, -half, x + T, y1, half, paint.gun);
  const mezz = 0.03;
  slab(x0 + T, mezz, -half + T, x1 - T, mezz + 0.006, -0.02, paint.floor);
  for (let k = 0; k < 5; k++) {
    const x = x0 + 0.02 + k * (x1 - x0 - 0.04) / 4;
    slab(x - 0.0025, mezz + 0.006, -0.024, x + 0.0025, mezz + 0.03, -0.02, paint.steel);
  }
  slab(x0 + T, mezz + 0.03, -0.024, x1 - T, mezz + 0.034, -0.02, paint.steel);

  const rackRow = (z, y, h) => {
    for (const x of span(x0 + 0.035, x1 - 0.035, 0.046)) {
      slab(x - 0.019, y, z - 0.024, x + 0.019, y + h, z + 0.024, paint.rack);
      const face = z + 0.0245;
      for (let r = 0; r < 3; r++) {
        box(x, y + h * (0.25 + r * 0.25), face, 0.026, 0.004, 0.002, r === 1 ? paint.ledGreen : paint.led);
      }
    }
  };
  for (const z of [-0.16, -0.06, 0.12]) rackRow(z, y0 + 0.01, 0.1);

  // Upper level: consoles facing the open side, the tape library and the archive core.
  for (const x of span(x0 + 0.17, x1 - 0.05, 0.07)) {
    slab(x - 0.03, mezz + 0.006, -0.09, x + 0.03, mezz + 0.03, -0.06, paint.gun);
    slab(x - 0.024, mezz + 0.03, -0.09, x + 0.024, mezz + 0.062, -0.084, paint.dark);
    box(x, mezz + 0.046, -0.0835, 0.02, 0.026, 0.001, paint.screen);
  }
  slab(x0 + 0.015, mezz + 0.006, -0.21, x0 + 0.14, mezz + 0.1, -0.15, paint.rack);
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 4; j++) {
      box(x0 + 0.03 + i * 0.019, mezz + 0.025 + j * 0.02, -0.1495, 0.012, 0.012, 0.001, paint.amber);
    }
  }
  const core = (x0 + x1) / 2 + 0.06;
  slab(core - 0.04, mezz + 0.006, -0.21, core + 0.04, mezz + 0.11, -0.16, paint.rack);
  slab(core - 0.036, mezz + 0.05, -0.1595, core + 0.036, mezz + 0.056, -0.158, paint.amber);
  for (const z of [-0.18, -0.06, 0.08]) slab(x0 + T, y1 - 0.01, z - 0.007, x1 - T, y1 - 0.006, z + 0.007, paint.steel);
  return kit.mesh();
}

// 05 中段船体与机舱：船壳、机舱平台、主机、发电机组、轴系前段、机舱棚、烟囱
export function midSection() {
  const kit = workshop();
  const { add, slab, column, box } = kit;
  const [x0, x1] = SEGMENTS.mid;
  hullBlock(kit, x0, x1);
  add(bulkhead(ENGINE.x1, 1), paint.rust);
  add(flat(ENGINE.x0, ENGINE.x1, ENGINE.floor), paint.floor);
  add(flat(ENGINE.x1, x1, -0.15), paint.rust);
  slab(ENGINE.x0 + 0.02, 0.04, -0.25, ENGINE.x1 - 0.02, 0.046, -0.13, paint.floor);
  rail(kit, x0 + 0.02, x1 - 0.02);

  const f = ENGINE.floor;
  slab(-1.3, f, -0.065, -1.0, f + 0.12, 0.065, paint.gun);
  slab(-1.29, f + 0.12, -0.045, -1.01, f + 0.18, 0.045, paint.steel);
  for (let k = 0; k < 6; k++) column(-1.27 + k * 0.048, f + 0.18, 0, 0.014, 0.014, 0.018, paint.dark, 10);
  column(-0.97, f, 0, 0.035, 0.035, 0.13, paint.steel, 16);
  column(FUNNEL.x, f + 0.18, 0.0, 0.016, 0.016, deckAt(FUNNEL.x) - f - 0.18, paint.dark, 10);
  for (const x of [-1.28, -1.12]) {
    slab(x - 0.06, f, -0.2, x + 0.06, f + 0.06, -0.13, paint.olive);
    slab(x + 0.06, f, -0.19, x + 0.075, f + 0.05, -0.14, paint.gun);
  }
  add(new CylinderGeometry(0.012, 0.012, 0.08, 10).rotateZ(Math.PI / 2).translate(-1.34, -0.13, 0), paint.steel);

  const d = deckAt(-1.1);
  slab(-1.27, d, -0.12, -0.97, d + 0.05, 0.12, paint.white);
  const funnel = new CylinderGeometry(FUNNEL.rx, FUNNEL.rx * 1.06, FUNNEL.top - d - 0.05, 28)
    .applyMatrix4(new Matrix4().makeScale(1, 1, FUNNEL.rz / FUNNEL.rx));
  add(funnel.translate(FUNNEL.x, (FUNNEL.top + d + 0.05) / 2, 0), paint.funnel);
  const band = new CylinderGeometry(FUNNEL.rx + 0.003, FUNNEL.rx + 0.003, 0.025, 28)
    .applyMatrix4(new Matrix4().makeScale(1, 1, FUNNEL.rz / FUNNEL.rx));
  add(band.translate(FUNNEL.x, FUNNEL.top - 0.06, 0), paint.band);
  for (const z of [-0.02, 0.02]) column(FUNNEL.x - 0.01, FUNNEL.top, z, 0.01, 0.01, 0.025, paint.dark, 10);
  for (const [x, z] of [[-0.86, 0.2], [-0.36, -0.2], [-0.36, 0.2]]) {
    column(x, deckAt(x), z, 0.008, 0.008, 0.035, paint.white, 8);
    box(x, deckAt(x) + 0.04, z, 0.024, 0.01, 0.024, paint.white);
  }
  return kit.mesh();
}

// 06 船尾与舵桨：船壳与尾封板、尾鳍、尾轴、螺旋桨、舵、舵机舱、系泊桩、旗杆
export function sternSection() {
  const kit = workshop();
  const { add, slab, column, strut, ball, box } = kit;
  const [x0, x1] = SEGMENTS.stern;
  hullBlock(kit, x0, x1);
  rail(kit, x0 + 0.01, x1 - 0.01);
  slab(-1.66, 0.0, -0.08, -1.5, 0.08, 0.08, paint.gun);
  slab(-1.62, -0.165, -0.011, -1.46, -0.07, 0.011, paint.hull);
  add(new CylinderGeometry(0.012, 0.012, 0.24, 10).rotateZ(Math.PI / 2).translate(-1.5, -0.13, 0), paint.steel);
  ball(new Vector3(-1.63, -0.13, 0), 0.02, paint.bronze, 1.3, 1, 1);
  for (let k = 0; k < 4; k++) {
    const blade = new BoxGeometry(0.01, 0.06, 0.026).translate(0, 0.04, 0).rotateY(0.5).rotateX(Math.PI / 4 + k * Math.PI / 2);
    add(blade.translate(-1.63, -0.13, 0), paint.bronze);
  }
  slab(-1.71, -0.185, -0.008, -1.665, -0.052, 0.008, paint.hull);
  column(-1.69, -0.055, 0, 0.006, 0.006, 0.04, paint.steel, 8);
  for (const [x, z] of [[-1.62, 0.12], [-1.62, -0.12], [-1.46, 0.16], [-1.46, -0.16]]) {
    const y = deckAt(x);
    column(x - 0.012, y, z, 0.01, 0.01, 0.024, paint.dark, 10);
    column(x + 0.012, y, z, 0.01, 0.01, 0.024, paint.dark, 10);
  }
  slab(-1.56, deckAt(-1.52), -0.05, -1.48, deckAt(-1.52) + 0.035, 0.05, paint.olive);
  const fy = deckAt(-1.705);
  column(-1.7, fy, 0, 0.004, 0.003, 0.2, paint.white, 6);
  box(-1.715, deckAt(-1.715) - 0.01, 0, 0.003, 0.012, 0.03, paint.window);
  strut(new Vector3(-1.7, fy + 0.2, 0), new Vector3(-1.6, fy + 0.03, 0), 0.0012, paint.dark, 4);
  return kit.mesh();
}

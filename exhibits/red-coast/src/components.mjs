import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, LatheGeometry,
  Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3
} from 'three';
import { BLOCK, CLIFF_X, DISH, SITES, heightAt } from './layout.mjs';

const UP = new Vector3(0, 1, 0);
// [r, g, b, reflectance, emission, lamp]
export const paint = {
  snow: [.74, .8, .88, .3, 0, 0],
  concrete: [.6, .62, .64, .25, 0, 0],
  whitewash: [.9, .91, .9, .3, 0, 0],
  dark: [.08, .1, .12, .2, 0, 0],
  gun: [.2, .25, .3, .5, 0, 0],
  steel: [.58, .64, .7, .72, 0, 0],
  olive: [.26, .32, .22, .3, 0, 0],
  pine: [.07, .16, .12, .15, 0, 0],
  copper: [.7, .38, .2, .55, 0, 0],
  ceramic: [.82, .8, .72, .4, 0, 0],
  silver: [.82, .86, .9, .85, 0, 0],
  screen: [.32, 1, .52, .1, 1, 0],
  scope: [.45, .95, .75, .1, .85, 0],
  warm: [1, .8, .5, .1, .9, 0],
  frost: [.55, .85, 1, .3, .7, 0],
  ruby: [1, .16, .2, .3, .9, 0],
  button: [1, .12, .1, .2, .75, 0],
  lamp: [1, .1, .08, .2, .2, 1],
  rope: [.15, .14, .12, .2, 0, 0]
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
  // Vertical cylinder whose base sits at y.
  function column(x, y, z, r1, r2, h, mat, seg = 20) {
    add(new CylinderGeometry(r2, r1, h, seg).translate(x, y + h / 2, z), mat);
  }
  function strut(a, b, r, mat, seg = 8) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function ring(center, normal, r, wire, mat, seg = 48) {
    const geometry = new TorusGeometry(r, wire, 6, seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
  }
  function ball(c, r, mat) {
    add(new SphereGeometry(r, 16, 12).translate(c.x, c.y, c.z), mat);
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
  return { add, box, column, strut, ring, ball, mesh };
}

// Deterministic pseudo-random sequence so every build places trees identically.
function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Closed diorama block: heightfield top, four vertical section faces and a base.
export function terrain() {
  const nx = 112, nz = 78, e = 0.004;
  const { xMin, xMax, zMin, zMax, bottom } = BLOCK;
  const pos = [], norm = [], index = [];
  const vertex = (x, y, z, n) => { pos.push(x, y, z); norm.push(n.x, n.y, n.z); return pos.length / 3 - 1; };
  const n = new Vector3();
  const grid = [];
  for (let j = 0; j <= nz; j++) {
    for (let i = 0; i <= nx; i++) {
      const x = xMin + (xMax - xMin) * i / nx, z = zMin + (zMax - zMin) * j / nz;
      n.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize();
      grid.push(vertex(x, heightAt(x, z), z, n));
    }
  }
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const a = grid[j * (nx + 1) + i], b = a + 1, c = a + nx + 1, d = c + 1;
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
  const along = (count, f) => Array.from({ length: count + 1 }, (_, k) => f(k / count));
  wall(along(nx, t => [xMax - (xMax - xMin) * t, zMin]), new Vector3(0, 0, -1));
  wall(along(nx, t => [xMin + (xMax - xMin) * t, zMax]), new Vector3(0, 0, 1));
  wall(along(nz, t => [xMin, zMin + (zMax - zMin) * t]), new Vector3(-1, 0, 0));
  wall(along(nz, t => [xMax, zMax - (zMax - zMin) * t]), new Vector3(1, 0, 0));
  const down = new Vector3(0, -1, 0);
  const s = pos.length / 3;
  vertex(xMin, bottom, zMin, down); vertex(xMax, bottom, zMin, down);
  vertex(xMax, bottom, zMax, down); vertex(xMin, bottom, zMax, down);
  index.push(s, s + 1, s + 2, s, s + 2, s + 3);

  const data = new BufferGeometry();
  data.setAttribute('position', new Float32BufferAttribute(pos, 3));
  data.setAttribute('normal', new Float32BufferAttribute(norm, 3));
  data.setIndex(index);
  data.computeBoundingSphere();
  return data;
}

// Solid cap across the section plane, so the cut summit reads as rock and clay
// instead of exposing the hollow inside of the terrain block.
export function section() {
  const count = 112;
  const { xMin, xMax, bottom } = BLOCK;
  const data = new BufferGeometry();
  const pos = new Float32BufferAttribute(new Float32Array((count + 1) * 6), 3);
  const norm = new Float32BufferAttribute(new Float32Array((count + 1) * 6), 3);
  const index = [];
  for (let k = 0; k <= count; k++) {
    norm.setXYZ(2 * k, 0, 0, 1);
    norm.setXYZ(2 * k + 1, 0, 0, 1);
    if (k < count) index.push(2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 2, 2 * k + 1, 2 * k + 3);
  }
  data.setAttribute('position', pos);
  data.setAttribute('normal', norm);
  data.setIndex(index);
  function update(z) {
    for (let k = 0; k <= count; k++) {
      const x = xMin + (xMax - xMin) * k / count;
      pos.setXYZ(2 * k, x, heightAt(x, z), z);
      pos.setXYZ(2 * k + 1, x, bottom, z);
    }
    pos.needsUpdate = true;
    data.computeBoundingBox();
    data.computeBoundingSphere();
  }
  update(0);
  return { geometry: data, update };
}

export function treeSpots() {
  const next = random(1969);
  const spots = [];
  for (let tries = 0; spots.length < 90 && tries < 4000; tries++) {
    const x = BLOCK.xMin + 0.06 + next() * (BLOCK.xMax - BLOCK.xMin - 0.12);
    const z = BLOCK.zMin + 0.06 + next() * (BLOCK.zMax - BLOCK.zMin - 0.12);
    const y = heightAt(x, z);
    if (y > -0.1 || x > CLIFF_X - 0.08) continue;
    spots.push({ x, y, z, h: 0.1 + next() * 0.1 });
  }
  return spots;
}

// 01 峰顶地面设施：直升机坪、前沿围墙与岗亭、悬崖铁柱与接地线排、坡面林海
export function summitProps() {
  const { box, column, strut, ring, mesh } = workshop();
  const { helipad: pad, wall, post, ground } = SITES;

  column(pad.x, 0, pad.z, pad.radius, pad.radius, 0.012, paint.concrete, 40);
  ring(new Vector3(pad.x, 0.013, pad.z), UP, pad.radius * 0.82, 0.005, paint.snow);
  box(pad.x - 0.045, 0.014, pad.z, 0.018, 0.004, 0.12, paint.snow);
  box(pad.x + 0.045, 0.014, pad.z, 0.018, 0.004, 0.12, paint.snow);
  box(pad.x, 0.014, pad.z, 0.09, 0.004, 0.018, paint.snow);

  const [g0, g1] = wall.gate;
  for (const [a, b] of [[wall.xMin, g0], [g1, wall.xMax]]) {
    box((a + b) / 2, wall.height / 2, wall.z, b - a, wall.height, 0.018, paint.concrete);
  }
  for (const x of [g0, g1]) column(x, 0, wall.z, 0.014, 0.014, 0.075, paint.gun, 12);
  box(g0 + 0.03, 0.03, wall.z, 0.05, 0.055, 0.006, paint.olive);
  box(g1 - 0.03, 0.03, wall.z, 0.05, 0.055, 0.006, paint.olive);
  for (const x of [g0 - 0.07, g1 + 0.07]) {
    box(x, 0.035, wall.z - 0.05, 0.045, 0.07, 0.045, paint.olive);
    box(x, 0.074, wall.z - 0.05, 0.055, 0.008, 0.055, paint.dark);
  }

  column(post.x, 0, post.z, 0.009, 0.009, 0.07, paint.gun, 10);
  for (const dz of [-0.016, 0, 0.016]) {
    const z = post.z + dz;
    const top = new Vector3(post.x + 0.005, 0.03, z), lip = new Vector3(CLIFF_X + 0.012, 0.004, z);
    const foot = new Vector3(CLIFF_X + 0.014, ground.bottom, z);
    strut(top, lip, 0.0035, paint.rope, 6);
    strut(lip, foot, 0.0035, paint.rope, 6);
  }
  box(CLIFF_X + 0.016, ground.electrode, post.z, 0.008, 0.07, 0.07, paint.copper);

  for (const { x, y, z, h } of treeSpots()) {
    column(x, y - 0.01, z, 0.007, 0.007, 0.03, paint.rope, 6);
    for (let k = 0; k < 2; k++) {
      column(x, y + 0.015 + k * h * 0.32, z, h * (0.34 - k * 0.1), 0.001, h * (0.75 - k * 0.15), paint.pine, 7);
    }
  }
  return mesh();
}

// Dish frame: built with its axis on +y and the reflector vertex at the origin,
// then turned onto DISH.axis in front of the elevation pivot.
const dishTurn = new Quaternion().setFromUnitVectors(UP, DISH.axis);
const dishVertex = DISH.pivot.clone().addScaledVector(DISH.axis, DISH.standoff);
const sag = r => r * r / (4 * DISH.focal);
export function dishPoint(r, angle, lift = 0) {
  return new Vector3(r * Math.cos(angle), sag(r) + lift, r * Math.sin(angle))
    .applyQuaternion(dishTurn).add(dishVertex);
}
export const FEED = dishPoint(0, 0, DISH.focal);
export const LAMP = dishPoint(0, 0, DISH.focal + 0.085);

// 02 巨型抛物面天线：抛物反射面、表面网格、背架、馈源三脚架与警示红灯
export function antenna() {
  const { add, strut, ball, mesh } = workshop();
  const place = geometry => geometry.applyQuaternion(dishTurn).translate(dishVertex.x, dishVertex.y, dishVertex.z);
  const R = DISH.radius;
  const profile = Array.from({ length: 29 }, (_, i) => {
    const r = 0.03 + (R - 0.03) * i / 28;
    return new Vector2(r, sag(r));
  });
  add(place(new LatheGeometry(profile, 96)), paint.steel);

  for (const r of [0.3, 0.5, 0.7]) {
    add(place(new TorusGeometry(r, 0.004, 4, 72).rotateX(Math.PI / 2).translate(0, sag(r) + 0.004, 0)), paint.silver);
  }
  add(place(new TorusGeometry(R, 0.013, 6, 96).rotateX(Math.PI / 2).translate(0, sag(R), 0)), paint.gun);
  for (let k = 0; k < 24; k++) {
    const a = k / 24 * 2 * Math.PI;
    for (let s = 0; s < 4; s++) {
      strut(dishPoint(0.1 + 0.8 * s / 4 * R / 0.9, a, 0.004), dishPoint(0.1 + 0.8 * (s + 1) / 4 * R / 0.9, a, 0.004), 0.003, paint.silver, 4);
    }
  }

  add(place(new CylinderGeometry(0.08, 0.1, DISH.standoff + 0.02, 24).translate(0, -DISH.standoff / 2 + 0.01, 0)), paint.gun);
  for (let k = 0; k < 12; k++) {
    const a = k / 12 * 2 * Math.PI;
    const hub = dishPoint(0.09, a, -0.05), mid = dishPoint(R * 0.5, a, -0.07), rim = dishPoint(R, a, -0.012);
    strut(hub, mid, 0.008, paint.gun, 6);
    strut(mid, rim, 0.006, paint.gun, 6);
    strut(mid, dishPoint(R * 0.5, a, -0.004), 0.005, paint.gun, 6);
  }
  add(place(new TorusGeometry(R * 0.5, 0.007, 5, 64).rotateX(Math.PI / 2).translate(0, sag(R * 0.5) - 0.07, 0)), paint.gun);

  for (const a of [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6]) {
    strut(dishPoint(R * 0.92, a, 0.006), dishPoint(0, 0, DISH.focal - 0.02), 0.007, paint.gun, 6);
  }
  add(place(new CylinderGeometry(0.03, 0.055, 0.08, 20).translate(0, DISH.focal - 0.03, 0)), paint.dark);
  add(place(new CylinderGeometry(0.035, 0.035, 0.06, 16).translate(0, DISH.focal + 0.035, 0)), paint.gun);
  ball(LAMP, 0.022, paint.lamp);
  return mesh();
}

// 03 回转基座与俯仰机构：混凝土墩、方位转盘、四腿塔架、俯仰叉臂与配重
export function pedestal() {
  const { box, column, strut, ring, mesh } = workshop();
  const { x, z, radius } = SITES.pedestal;
  column(x, 0, z, radius, radius * 0.94, 0.05, paint.concrete, 48);
  ring(new Vector3(x, 0.056, z), UP, radius * 0.86, 0.012, paint.gun, 64);
  column(x, 0.05, z, radius * 0.8, radius * 0.8, 0.035, paint.steel, 48);
  for (let k = 0; k < 16; k++) {
    const a = k / 16 * 2 * Math.PI;
    box(x + Math.cos(a) * radius * 0.86, 0.07, z + Math.sin(a) * radius * 0.86, 0.02, 0.02, 0.02, paint.dark);
  }
  const legs = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  const foot = ([sx, sz]) => new Vector3(x + sx * 0.16, 0.085, z + sz * 0.16);
  const head = ([sx, sz]) => new Vector3(x + sx * 0.075, 0.5, z + sz * 0.075);
  legs.forEach((leg, i) => {
    strut(foot(leg), head(leg), 0.016, paint.gun, 8);
    const next = legs[(i + 1) % 4];
    strut(foot(leg), head(next), 0.007, paint.gun, 6);
    strut(new Vector3().lerpVectors(foot(leg), head(leg), 0.5), new Vector3().lerpVectors(foot(next), head(next), 0.5), 0.006, paint.gun, 6);
  });
  box(x, 0.51, z, 0.22, 0.03, 0.22, paint.steel);

  const { pivot, side, axis } = DISH;
  for (const s of [-1, 1]) {
    const top = pivot.clone().addScaledVector(side, s * 0.23);
    const base = new Vector3(x, 0.525, z).addScaledVector(side, s * 0.1);
    strut(base, top, 0.022, paint.steel, 10);
    box(top.x, top.y, top.z, 0.06, 0.06, 0.06, paint.gun);
  }
  strut(pivot.clone().addScaledVector(side, -0.27), pivot.clone().addScaledVector(side, 0.27), 0.018, paint.steel, 12);
  const weight = pivot.clone().addScaledVector(axis, -0.2);
  box(weight.x, weight.y, weight.z, 0.16, 0.09, 0.12, paint.dark);
  strut(pivot, weight, 0.02, paint.gun, 8);
  return mesh();
}

const WALL = 0.012;

// White block building with a door in the front wall, lit windows and a roof
// slab kept as its own geometry so the exploded view can lift it off.
function building({ x: cx, z: cz, size: [w, h, d] }, door, kit) {
  const { box } = kit;
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  box(cx, WALL / 2, cz, w, WALL, d, paint.concrete);
  box(cx, h / 2, z0 + WALL / 2, w, h, WALL, paint.whitewash);
  for (const xs of [x0 + WALL / 2, x1 - WALL / 2]) box(xs, h / 2, cz, WALL, h, d - 2 * WALL, paint.whitewash);
  const [d0, d1] = [door - 0.03, door + 0.03], dh = h * 0.62;
  box((x0 + d0) / 2, h / 2, z1 - WALL / 2, d0 - x0, h, WALL, paint.whitewash);
  box((d1 + x1) / 2, h / 2, z1 - WALL / 2, x1 - d1, h, WALL, paint.whitewash);
  box(door, (dh + h) / 2, z1 - WALL / 2, d1 - d0, h - dh, WALL, paint.whitewash);
  box(door, dh / 2, z1 + 0.004, d1 - d0 + 0.012, dh, 0.004, paint.olive);

  const lit = (count, from, to, place) => {
    for (let k = 0; k < count; k++) place(from + (to - from) * (k + 0.5) / count);
  };
  const sill = h * 0.48, tall = h * 0.26;
  lit(Math.round(w / 0.08), x0 + 0.02, x1 - 0.02, xw => box(xw, sill + tall / 2, z0 - 0.002, 0.03, tall, 0.004, paint.warm));
  for (const [xs, s] of [[x0, -1], [x1, 1]]) {
    lit(Math.round(d / 0.08), z0 + 0.03, z1 - 0.03, zw => box(xs + s * 0.002, sill + tall / 2, zw, 0.004, tall, 0.03, paint.warm));
  }
  for (const [from, to] of [[x0 + 0.02, d0 - 0.01], [d1 + 0.01, x1 - 0.02]]) {
    lit(Math.floor((to - from) / 0.06), from, to, xw => box(xw, sill + tall / 2, z1 + 0.002, 0.03, tall, 0.004, paint.warm));
  }

  const roof = workshop();
  roof.box(cx, h + 0.01, cz, w + 0.02, 0.02, d + 0.02, paint.whitewash);
  for (const [px, pz, sx, sz] of [[cx, z0 - 0.005, w + 0.02, 0.008], [cx, z1 + 0.005, w + 0.02, 0.008],
    [x0 - 0.005, cz, 0.008, d + 0.02], [x1 + 0.005, cz, 0.008, d + 0.02]]) {
    roof.box(px, h + 0.026, pz, sx, 0.012, sz, paint.concrete);
  }
  roof.box(cx - w * 0.25, h + 0.035, cz - d * 0.2, 0.05, 0.03, 0.04, paint.gun);
  roof.box(cx + w * 0.2, h + 0.03, cz + d * 0.15, 0.035, 0.02, 0.035, paint.gun);
  return roof.mesh();
}

// 04 发射主控室：峰顶最大建筑，内有机柜阵列、示波仪控制台、红色发射按钮与磁控管功放
export function controlRoom() {
  const kit = workshop();
  const { box, column } = kit;
  const site = SITES.control, floor = WALL;
  const roof = building(site, site.x + 0.02, kit);
  const rack = (x, z, h = 0.14) => {
    box(x, floor + h / 2, z, 0.055, h, 0.035, paint.gun);
    for (let k = 0; k < 4; k++) {
      box(x - 0.012 + (k % 2) * 0.024, floor + 0.03 + Math.floor(k / 2) * 0.05, z + 0.0185, 0.008, 0.008, 0.002, k % 3 ? paint.screen : paint.warm);
    }
  };
  for (let k = 0; k < 4; k++) rack(0.68 + k * 0.065, -0.118);
  for (let k = 0; k < 4; k++) rack(0.68 + k * 0.065, -0.066, 0.12);
  box(0.775, floor + 0.024, -0.02, 0.26, 0.048, 0.03, paint.gun);
  for (let k = 0; k < 4; k++) box(0.68 + k * 0.06, floor + 0.062, -0.026, 0.038, 0.028, 0.018, paint.dark);
  for (let k = 0; k < 4; k++) box(0.68 + k * 0.06, floor + 0.062, -0.0165, 0.03, 0.02, 0.002, paint.scope);
  box(0.88, floor + 0.05, -0.01, 0.022, 0.005, 0.014, paint.button);
  for (const z of [-0.105, -0.06, -0.015]) {
    column(0.595, floor, z, 0.016, 0.016, 0.11, paint.copper, 16);
    column(0.595, floor + 0.11, z, 0.02, 0.012, 0.02, paint.gun, 16);
  }
  for (let k = 0; k < 3; k++) rack(0.66 + k * 0.08, 0.075, 0.1);
  for (let k = 0; k < 4; k++) box(0.68 + k * 0.06, floor + 0.02, 0.02, 0.03, 0.04, 0.03, paint.olive);
  return { body: kit.mesh(), roof };
}

// 06 监听部：CRT 终端阵列、键盘台、液氦杜瓦罐与红宝石微波激射器
export function listeningRoom() {
  const kit = workshop();
  const { box, column, strut, ring } = kit;
  const site = SITES.listening, floor = WALL;
  const roof = building(site, site.x - 0.06, kit);
  for (let k = 0; k < 4; k++) {
    const x = 0.09 + k * 0.05;
    box(x, floor + 0.04, -0.078, 0.045, 0.08, 0.04, paint.gun);
    box(x, floor + 0.058, -0.057, 0.032, 0.026, 0.003, paint.screen);
  }
  box(0.165, floor + 0.034, -0.035, 0.2, 0.006, 0.035, paint.olive);
  for (const x of [0.075, 0.255]) box(x, floor + 0.016, -0.035, 0.006, 0.032, 0.03, paint.gun);
  for (let k = 0; k < 4; k++) box(0.09 + k * 0.05, floor + 0.039, -0.03, 0.028, 0.003, 0.012, paint.dark);
  column(0.305, floor, -0.06, 0.025, 0.025, 0.11, paint.silver, 24);
  column(0.305, floor + 0.11, -0.06, 0.012, 0.018, 0.02, paint.gun, 16);
  ring(new Vector3(0.305, floor + 0.08, -0.06), UP, 0.027, 0.004, paint.frost, 32);
  box(0.3, floor + 0.015, -0.015, 0.04, 0.03, 0.03, paint.gun);
  strut(new Vector3(0.283, floor + 0.035, -0.015), new Vector3(0.317, floor + 0.035, -0.015), 0.006, paint.ruby, 10);
  for (const x of [0.12, 0.2]) box(x, floor + 0.02, 0.03, 0.03, 0.04, 0.03, paint.olive);
  box(0.28, floor + 0.03, 0.06, 0.06, 0.06, 0.04, paint.gun);
  return { body: kit.mesh(), roof };
}

// 05 电容储能与变电站：电容罐阵列、绝缘子柱、母线、变压器、围栏，以及高压铁塔与上山进线
export function powerYard() {
  const { box, column, strut, ring, mesh } = workshop();
  const { x: cx, z: cz, size: [w, pad, d] } = SITES.yard;
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  box(cx, pad / 2, cz, w, pad, d, paint.concrete);

  for (let j = 0; j < 3; j++) {
    const z = z0 + 0.09 + j * 0.08;
    for (let i = 0; i < 4; i++) {
      const x = x0 + 0.06 + i * 0.07;
      column(x, pad, z, 0.022, 0.022, 0.08, paint.gun, 16);
      column(x, pad + 0.08, z, 0.008, 0.006, 0.025, paint.ceramic, 10);
    }
    strut(new Vector3(x0 + 0.05, pad + 0.108, z), new Vector3(x0 + 0.27, pad + 0.108, z), 0.004, paint.copper, 6);
  }
  for (let k = 0; k < 4; k++) {
    const z = z0 + 0.07 + k * 0.09, x = x1 - 0.06;
    column(x, pad, z, 0.006, 0.006, 0.13, paint.ceramic, 8);
    for (let t = 0; t < 5; t++) ring(new Vector3(x, pad + 0.035 + t * 0.02, z), UP, 0.013, 0.005, paint.ceramic, 16);
  }
  strut(new Vector3(x1 - 0.06, pad + 0.13, z0 + 0.07), new Vector3(x1 - 0.06, pad + 0.13, z0 + 0.34), 0.004, paint.copper, 6);

  const tx = x0 + 0.12, tz = z1 - 0.05;
  box(tx, pad + 0.04, tz, 0.1, 0.08, 0.06, paint.olive);
  for (let k = 0; k < 5; k++) box(tx - 0.04 + k * 0.02, pad + 0.035, tz - 0.033, 0.006, 0.06, 0.006, paint.gun);
  for (let k = 0; k < 3; k++) column(tx - 0.03 + k * 0.03, pad + 0.08, tz, 0.006, 0.004, 0.035, paint.ceramic, 8);

  const fence = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  fence.forEach(([ax, az], i) => {
    const [bx, bz] = fence[(i + 1) % 4];
    const steps = Math.round(Math.hypot(bx - ax, bz - az) / 0.07);
    for (let k = 0; k < steps; k++) column(ax + (bx - ax) * k / steps, pad, az + (bz - az) * k / steps, 0.003, 0.003, 0.05, paint.gun, 4);
    strut(new Vector3(ax, pad + 0.048, az), new Vector3(bx, pad + 0.048, bz), 0.0025, paint.gun, 4);
  });

  const { x: px, z: pz, height: ph } = SITES.pylon;
  const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  const at = (s, h) => new Vector3(px + s[0] * (0.045 - 0.032 * h / ph), h, pz + s[1] * (0.045 - 0.032 * h / ph));
  corners.forEach((c, i) => {
    strut(at(c, 0), at(c, ph), 0.005, paint.gun, 5);
    const n = corners[(i + 1) % 4];
    for (const [a, b] of [[0, 0.14], [0.14, 0.28], [0.28, ph]]) {
      strut(at(c, a), at(n, b), 0.0025, paint.gun, 4);
      strut(at(n, a), at(c, b), 0.0025, paint.gun, 4);
    }
  });
  box(px, ph - 0.05, pz, 0.22, 0.012, 0.012, paint.gun);
  box(px, ph, pz, 0.12, 0.01, 0.01, paint.gun);
  for (const dx of [-0.09, 0, 0.09]) {
    const arm = new Vector3(px + dx, ph - 0.056, pz), hang = new Vector3(px + dx, ph - 0.09, pz);
    strut(arm, hang, 0.004, paint.ceramic, 6);
    const end = new Vector3(px + dx, heightAt(px + dx, BLOCK.zMin) + 0.07, BLOCK.zMin + 0.01);
    const feed = new Vector3(tx + dx * 0.33, pad + 0.115, tz);
    for (const target of [end, feed]) {
      let last = hang;
      for (let k = 1; k <= 8; k++) {
        const t = k / 8;
        const p = new Vector3().lerpVectors(hang, target, t);
        p.y -= Math.sin(Math.PI * t) * 0.035;
        strut(last, p, 0.002, paint.rope, 4);
        last = p;
      }
    }
  }
  return mesh();
}

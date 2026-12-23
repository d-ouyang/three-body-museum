import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, CylinderGeometry, Float32BufferAttribute, LatheGeometry,
  Matrix4, Quaternion, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3
} from 'three';
import { CABLE_ANGLES, CAPSULE, DEWAR, MONITORS, ROUTE, SAIL, sailX } from './layout.mjs';

const X = new Vector3(1, 0, 0), UP = new Vector3(0, 1, 0);
export const SHELL = 0, SOLID = 1, MEMBRANE = 2, CRUST = 3, BRAIN = 4;
// [r, g, b, reflectance, emission, kind]. Kind 0 is a thin shell whose back
// faces read as an inside wall; every other kind is solid and its back faces
// show through a cut as hatched section fill, except the sail membrane.
export const paint = {
  film: [.88, .84, .74, .9, 0, MEMBRANE],
  seam: [.98, .88, .62, .7, .05, SOLID],
  hem: [.8, .66, .4, .6, 0, SOLID],
  cable: [.86, .94, 1, .7, .35, SOLID],
  fitting: [.62, .68, .76, .6, 0, SOLID],
  crust: [.9, .88, .82, .25, 0, CRUST],
  foil: [.86, .7, .38, .75, .06, SHELL],
  steel: [.74, .78, .84, .7, 0, SHELL],
  frost: [.82, .9, 1, .4, .15, SOLID],
  brain: [.95, .78, .78, .2, .12, BRAIN],
  seed: [.62, .86, .42, .3, .3, SOLID],
  gun: [.3, .33, .38, .55, 0, SOLID],
  pale: [.8, .82, .84, .5, 0, SOLID],
  amber: [1, .56, .2, .5, .35, SOLID],
  cyan: [.35, .85, 1, .5, .4, SOLID],
  core: [1, .62, .3, .2, .7, SOLID],
  fusion: [.62, .85, 1, .2, .7, SOLID],
  nozzle: [.2, .22, .26, .5, 0, SOLID],
  panel: [.16, .26, .5, .85, .05, SOLID],
  gold: [.88, .72, .42, .8, 0, SOLID],
  dish: [.9, .9, .88, .5, 0, SOLID]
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
  function box(c, s, mat) {
    add(new BoxGeometry(s[0], s[1], s[2]).translate(c.x, c.y, c.z), mat);
  }
  // Cylinder along the x axis from x0 to x1.
  function barrel(x0, x1, r0, r1, mat, seg = 24, y = 0, z = 0) {
    add(new CylinderGeometry(r1, r0, x1 - x0, seg).rotateZ(-Math.PI / 2).translate((x0 + x1) / 2, y, z), mat);
  }
  function strut(a, b, r, mat, seg = 8) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function ring(center, normal, r, wire, mat, seg = 48, tube = 6) {
    const geometry = new TorusGeometry(r, wire, tube, seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
  }
  function ball(c, r, mat, scale = [1, 1, 1], seg = 18) {
    add(new SphereGeometry(1, seg, Math.ceil(seg * 0.6)).scale(r * scale[0], r * scale[1], r * scale[2]).translate(c.x, c.y, c.z), mat);
  }
  // Solid of revolution about the x axis from [x, r] pairs, listed so that the
  // profile climbs (aft to fore) and the surface winds outward.
  function spin(profile, segments, mat) {
    add(new LatheGeometry(profile.map(([x, r]) => new Vector2(r, x)), segments).rotateZ(-Math.PI / 2), mat);
  }
  function tube(points, r, mat, seg = 64) {
    add(new TubeGeometry(new CatmullRomCurve3(points), seg, r, 6, false), mat);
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
  return { add, box, barrel, strut, ring, ball, spin, tube, mesh };
}

export const rimPoint = a => new Vector3(sailX(SAIL.radius), SAIL.radius * Math.cos(a), SAIL.radius * Math.sin(a));
// Tow lugs sit on the capsule's forward hemisphere, one per cable.
export const lugPoint = a => {
  const polar = 0.95, r = CAPSULE.r + 0.012;
  return new Vector3(CAPSULE.x + r * Math.cos(polar), r * Math.sin(polar) * Math.cos(a), r * Math.sin(polar) * Math.sin(a));
};

// Gores bulge forward between seams and pull the rim into shallow scallops,
// so the film reads as soft cloth rather than a rigid dish.
export function gore(a) {
  const t = a / (Math.PI * 2) * SAIL.seams;
  return Math.sin(Math.PI * (t - Math.floor(t)));
}
const scallop = (r, a) => r * (1 - 0.035 * gore(a) * Math.pow(r / SAIL.radius, 6));
const billow = (r, a) => 0.028 * gore(a) * Math.sin(Math.PI * Math.min(1, r / SAIL.radius));
const onFilm = (r, a, lift = 0) => {
  const rr = scallop(r, a);
  return new Vector3(sailX(r) + billow(r, a) + lift, rr * Math.cos(a), rr * Math.sin(a));
};

// 01 辐射帆：前凸的伞形薄膜（幅间微微鼓起）、径向与环向加强缝线、波状帆缘卷边
export function sail() {
  const { add, tube, mesh } = workshop();
  const rows = 40;
  const profile = Array.from({ length: rows + 1 }, (_, k) => {
    const r = SAIL.radius * (rows - k) / rows;
    return new Vector2(r, sailX(r));
  });
  const film = new LatheGeometry(profile, SAIL.seams * 12).rotateZ(-Math.PI / 2);
  const p = film.attributes.position, v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const r = Math.hypot(v.y, v.z), a = Math.atan2(v.z, v.y);
    if (r < 1e-6) continue;
    p.setXYZ(i, ...onFilm(r, a).toArray());
  }
  film.computeVertexNormals();
  add(film, paint.film);
  for (let k = 0; k < SAIL.seams; k++) {
    const a = k / SAIL.seams * Math.PI * 2;
    tube(Array.from({ length: 12 }, (_, j) => onFilm(0.03 + (SAIL.radius - 0.03) * j / 11, a, 0.003)), 0.0032, paint.seam, 24);
  }
  for (const r of [0.36, 0.7]) {
    tube(Array.from({ length: 193 }, (_, j) => onFilm(r, j / 192 * Math.PI * 2, 0.003)), 0.003, paint.seam, 192);
  }
  tube(Array.from({ length: 257 }, (_, j) => onFilm(SAIL.radius, j / 256 * Math.PI * 2)), 0.008, paint.hem, 256);
  return mesh();
}

// 02 帆索：四根从帆缘拖到舱体的细索，两端带收口件
export function cables() {
  const { strut, ball, mesh } = workshop();
  for (const a of CABLE_ANGLES) {
    const from = rimPoint(a), to = lugPoint(a);
    strut(from, to, 0.0055, paint.cable, 6);
    const dir = to.clone().sub(from).normalize();
    strut(from, from.clone().addScaledVector(dir, 0.06), 0.012, paint.fitting, 8);
    ball(from, 0.02, paint.fitting, [1, 1, 1], 12);
    strut(to.clone().addScaledVector(dir, -0.05), to, 0.01, paint.fitting, 8);
  }
  return mesh();
}

// 03 球形太空舱：蒸发散热层外壳、金箔内壁、拖曳吊耳、种子小管与支撑架
export function capsule() {
  const { ball, strut, barrel, ring: hoop, mesh } = workshop();
  const c = new Vector3(CAPSULE.x, 0, 0);
  ball(c, CAPSULE.r, paint.crust, [1, 1, 1], 48);
  ball(c, CAPSULE.r - CAPSULE.crust, paint.foil, [1, 1, 1], 40);
  hoop(c, X, CAPSULE.r + 0.002, 0.005, paint.fitting, 64, 4);
  for (const a of CABLE_ANGLES) ball(lugPoint(a), 0.012, paint.fitting, [1, 1, 1], 10);
  const inner = CAPSULE.r - CAPSULE.crust - CAPSULE.hull;
  for (const a of CABLE_ANGLES) {
    const d = new Vector3(0, Math.cos(a), Math.sin(a));
    strut(c.clone().addScaledVector(d, DEWAR.r * 0.9), c.clone().addScaledVector(d, inner - 0.004), 0.004, paint.gold, 6);
  }
  for (let k = 0; k < 5; k++) {
    const z = -0.04 + k * 0.02;
    barrel(CAPSULE.x - 0.145, CAPSULE.x - 0.1, 0.008, 0.008, paint.seed, 10, -0.03, z * 1.2);
  }
  barrel(CAPSULE.x - 0.1, CAPSULE.x - 0.094, 0.005, 0.005, paint.gold, 6, -0.03, 0);
  return mesh();
}

// 04 冷冻大脑容器：直立的绝热罐、霜白的顶盖与底座、罐内冷冻的大脑
export function dewar() {
  const { add, ball, mesh } = workshop();
  const { r, h } = DEWAR, x = CAPSULE.x;
  add(new CylinderGeometry(r, r, h, 40, 1, true).translate(x, 0, 0), paint.steel);
  for (const s of [-1, 1]) {
    add(new CylinderGeometry(r + 0.006, r + 0.006, 0.018, 40).translate(x, s * h / 2, 0), paint.frost);
  }
  add(new CylinderGeometry(0.018, 0.024, 0.02, 16).translate(x, h / 2 + 0.019, 0), paint.frost);
  const brain = new SphereGeometry(1, 48, 32);
  const p = brain.attributes.position, v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const fold = 1 + 0.07 * Math.sin(v.x * 17 + Math.sin(v.y * 9) * 2) * Math.sin(v.y * 15 + v.z * 7);
    const fissure = 1 - 0.18 * Math.exp(-Math.pow(v.z / 0.12, 2)) * Math.max(0, v.y + 0.3);
    v.multiplyScalar(fold * fissure);
    p.setXYZ(i, v.x * 0.072, v.y * 0.052 - 0.01, v.z * 0.06);
  }
  brain.computeVertexNormals();
  add(brain.translate(x, 0, 0), paint.brain);
  ball(new Vector3(x - 0.015, -0.066, 0), 0.02, paint.frost, [1.4, 0.6, 1], 12);
  return mesh();
}

// 05 航线核弹：裂变弹与氢弹两种弹体，各带位置控制发动机与天线；以原点为中心沿 x 轴放置
export function bomb(fission = true) {
  const { spin, ball, barrel, strut, ring: hoop, mesh } = workshop();
  const L = ROUTE.length / 2, R = ROUTE.radius;
  const body = fission ? paint.gun : paint.pale;
  spin([[-L, 0.02], [-L + 0.02, R], [L - 0.06, R], [L - 0.02, R * 0.72], [L, 0.012], [L + 0.004, 0]], 28, body);
  hoop(new Vector3(L - 0.075, 0, 0), X, R + 0.002, 0.006, fission ? paint.amber : paint.cyan, 32, 4);
  if (fission) ball(new Vector3(0.0, 0, 0), 0.028, paint.core, [1, 1, 1], 20);
  else {
    ball(new Vector3(0.04, 0, 0), 0.02, paint.core, [1, 1, 1], 16);
    barrel(-0.08, 0.005, 0.026, 0.026, paint.fusion, 20);
  }
  for (let k = 0; k < 4; k++) {
    const a = (k + 0.5) * Math.PI / 2;
    barrel(-L - 0.026, -L + 0.006, 0.013, 0.008, paint.nozzle, 10, Math.cos(a) * 0.026, Math.sin(a) * 0.026);
  }
  hoop(new Vector3(-L + 0.006, 0, 0), X, 0.034, 0.005, paint.fitting, 24, 4);
  strut(new Vector3(0.02, R - 0.004, 0), new Vector3(0.05, R + 0.05, 0), 0.0035, paint.fitting, 6);
  ball(new Vector3(0.05, R + 0.052, 0), 0.007, paint.fitting, [1, 1, 1], 8);
  return mesh();
}

// 06 航线监测器：金箔包覆的箱体、两翼太阳能板、指向帆面的抛物面天线与望远镜
export function monitors() {
  return merge(MONITORS.map(({ at }) => monitor(at)));
}

// Monitors are built in their own workshops, aimed, then merged with their
// per-vertex finishes intact.
function merge(geometries) {
  const data = new BufferGeometry();
  for (const key of ['position', 'normal', 'alloy', 'finish']) {
    const values = geometries.flatMap(g => Array.from(g.getAttribute(key).array));
    data.setAttribute(key, new Float32BufferAttribute(values, 3));
  }
  let offset = 0;
  const index = [];
  for (const g of geometries) {
    for (const i of g.index.array) index.push(i + offset);
    offset += g.getAttribute('position').count;
  }
  data.setIndex(index);
  data.computeBoundingSphere();
  return data;
}

function monitor(at) {
  const spot = workshop();
  spot.box(new Vector3(0, 0, 0), [0.08, 0.07, 0.07], paint.foil);
  for (const s of [-1, 1]) {
    spot.strut(new Vector3(0, 0, s * 0.035), new Vector3(0, 0, s * 0.065), 0.004, paint.fitting, 6);
    spot.box(new Vector3(0, 0, s * 0.15), [0.07, 0.006, 0.17], paint.panel);
    for (let j = 0; j < 4; j++) spot.box(new Vector3(0, 0, s * (0.065 + j * 0.0567)), [0.074, 0.009, 0.004], paint.fitting);
  }
  const dish = Array.from({ length: 9 }, (_, k) => {
    const r = 0.06 * k / 8;
    return new Vector2(r, 0.06 + r * r * 6);
  });
  spot.add(new LatheGeometry(dish, 28).rotateZ(-Math.PI / 2), paint.dish);
  spot.strut(new Vector3(0.04, 0, 0), new Vector3(0.115, 0, 0), 0.004, paint.fitting, 6);
  spot.barrel(-0.075, -0.04, 0.016, 0.016, paint.nozzle, 12, 0.02, 0);
  const geometry = spot.mesh();
  const from = new Vector3(...at);
  const facing = new Quaternion().setFromUnitVectors(X, new Vector3(0.72, 0, 0).sub(from).normalize());
  geometry.applyMatrix4(new Matrix4().compose(from, facing, new Vector3(1, 1, 1)));
  return geometry;
}

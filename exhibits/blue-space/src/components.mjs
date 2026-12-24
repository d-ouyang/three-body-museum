import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, LatheGeometry,
  Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3
} from 'three';
import {
  BRIDGE, ECO, HULL, MAST, NOZZLES, NOZZLE_LENGTH, REACTOR, WING, beam, chord, depth, section
} from './layout.mjs';

const UP = new Vector3(0, 1, 0);
const AFT = new Vector3(-1, 0, 0);
// [r, g, b, reflectance, emission, role]
// role 0 machined metal, 1 ceramic armour, 2 radiator, 3 transmitting glass.
export const paint = {
  ridge: [.28, .35, .43, .62, 0, 1],
  shoulder: [.22, .30, .39, .66, 0, 1],
  silver: [.62, .70, .76, .90, 0, 0],
  belly: [.12, .17, .23, .48, 0, 1],
  gun: [.09, .12, .16, .75, 0, 0],
  steel: [.42, .50, .59, .85, 0, 0],
  lining: [.22, .29, .36, .50, 0, 0],
  frame: [.48, .58, .66, .82, 0, 0],
  window: [1, .72, .39, .35, .90, 0],
  pod: [.25, .58, .82, .42, .70, 0],
  plant: [.25, .43, .30, .15, .12, 0],
  leaf: [.12, .29, .20, .12, .06, 0],
  soil: [.20, .17, .13, .12, 0, 0],
  water: [.18, .48, .67, .70, .45, 0],
  warm: [1, .78, .48, .18, .95, 0],
  plasma: [.38, .70, 1, .30, 1, 0],
  glass: [.24, .43, .46, .95, 0, 3],
  radiator: [.48, .57, .66, .82, 0, 2],
  radiatorAlt: [.34, .43, .53, .76, 0, 2],
  copper: [.48, .30, .17, .75, 0, 0],
  lamp: [.62, .92, 1, .28, 1, 0],
  screen: [.34, .72, .88, .30, .85, 0],
  panel: [.07, .12, .18, .82, 0, 0],
  canister: [.46, .49, .50, .65, 0, 0],
  stripe: [.78, .56, .19, .45, .12, 0]
};

const a = new Vector3(), b = new Vector3(), n = new Vector3(), m = new Vector3();

export function workshop() {
  const pos = [], norm = [], alloy = [], finish = [], index = [];
  function push(p, normal, mat) {
    pos.push(p.x, p.y, p.z);
    norm.push(normal.x, normal.y, normal.z);
    alloy.push(mat[0], mat[1], mat[2]);
    finish.push(mat[3], mat[4], mat[5]);
    return pos.length / 3 - 1;
  }
  function add(geometry, mat) {
    const { position, normal } = geometry.attributes;
    const offset = pos.length / 3;
    for (let i = 0; i < position.count; i++) {
      pos.push(position.getX(i), position.getY(i), position.getZ(i));
      norm.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      alloy.push(mat[0], mat[1], mat[2]);
      finish.push(mat[3], mat[4], mat[5]);
    }
    const indices = geometry.index;
    const count = indices ? indices.count : position.count;
    for (let i = 0; i < count; i++) index.push(offset + (indices ? indices.getX(i) : i));
    geometry.dispose();
  }
  // Copies a geometry produced by another workshop, keeping its own paint.
  function merge(geometry) {
    const offset = pos.length / 3;
    for (const [key, list] of [['position', pos], ['normal', norm], ['alloy', alloy], ['finish', finish]]) {
      list.push(...geometry.getAttribute(key).array);
    }
    for (const i of geometry.index.array) index.push(offset + i);
    geometry.dispose();
  }
  // Flat triangle; when `away` is given the face is turned to point away from it.
  function tri(p0, p1, p2, mat, away) {
    n.crossVectors(a.subVectors(p1, p0), b.subVectors(p2, p0));
    if (n.lengthSq() < 1e-14) return;
    n.normalize();
    if (away) {
      m.copy(p0).add(p1).add(p2).multiplyScalar(1 / 3).sub(away);
      if (n.dot(m) < 0) { n.negate(); [p1, p2] = [p2, p1]; }
    }
    const i0 = push(p0, n, mat), i1 = push(p1, n, mat), i2 = push(p2, n, mat);
    index.push(i0, i1, i2);
  }
  function quad(p0, p1, p2, p3, mat, away) {
    tri(p0, p1, p2, mat, away);
    tri(p0, p2, p3, mat, away);
  }
  // Closed convex slab spanned by a roughly planar quad, `thick` across its normal.
  function slab(p0, p1, p2, p3, thick, mat) {
    const normal = new Vector3().crossVectors(new Vector3().subVectors(p1, p0), new Vector3().subVectors(p3, p0)).normalize();
    const up = normal.clone().multiplyScalar(thick / 2);
    const top = [p0, p1, p2, p3].map(p => p.clone().add(up));
    const bottom = [p0, p1, p2, p3].map(p => p.clone().sub(up));
    const center = new Vector3().add(p0).add(p1).add(p2).add(p3).multiplyScalar(0.25);
    quad(...top, mat, center);
    quad(...bottom, mat, center);
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4;
      quad(top[k], top[j], bottom[j], bottom[k], mat, center);
    }
  }
  function box(x, y, z, sx, sy, sz, mat) {
    add(new BoxGeometry(sx, sy, sz).translate(x, y, z), mat);
  }
  // Cylinder between two points.
  function strut(p0, p1, r, mat, seg = 8, r1 = r) {
    const d = new Vector3().subVectors(p1, p0);
    const geometry = new CylinderGeometry(r1, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((p0.x + p1.x) / 2, (p0.y + p1.y) / 2, (p0.z + p1.z) / 2);
    add(geometry, mat);
  }
  function ring(center, normal, r, wire, mat, seg = 48) {
    const geometry = new TorusGeometry(r, wire, 6, seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
  }
  function ball(c, r, mat, seg = 12) {
    add(new SphereGeometry(r, seg, Math.max(6, seg * 0.75)).translate(c.x, c.y, c.z), mat);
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
  return { add, merge, tri, quad, slab, box, strut, ring, ball, mesh };
}

const v3 = (x, y, z) => new Vector3(x, y, z);

// Stations along the hull, with the breaks of the planform and depth profile included.
function stations() {
  const xs = [];
  for (let x = HULL.stern; x < HULL.bow - 1e-9; x += 0.075) xs.push(x);
  xs.push(HULL.widest, HULL.taper, HULL.bow);
  return [...new Set(xs.map(x => +x.toFixed(4)))].sort((p, q) => p - q);
}
const BANDS = ['ridge', 'shoulder', 'silver', 'silver', 'belly', 'belly', 'belly', 'belly', 'silver', 'silver', 'shoulder', 'ridge'];

// Convex polygon (cross-section ring scaled about the hull axis) as a thin bulkhead frame of struts.
function frameRing(kit, x, scale, r, mat) {
  const ring = section(x).map(([z, y]) => v3(x, y * scale, z * scale));
  ring.forEach((p, i) => kit.strut(p, ring[(i + 1) % ring.length], r, mat, 6));
}

// 01 箭形主舰体：十二点截面放样的蒙皮、舰尾封板、侧缘航行灯；内部肋框、甲板、龙骨、次声波氢弹弹舱
export function hull() {
  const skin = workshop();
  const xs = stations();
  const rings = xs.map(x => section(x).map(([z, y]) => v3(x, y, z)));
  for (let i = 0; i < xs.length - 1; i++) {
    const axis = v3((xs[i] + xs[i + 1]) / 2, 0, 0);
    const r0 = rings[i], r1 = rings[i + 1];
    for (let k = 0; k < 12; k++) {
      const j = (k + 1) % 12;
      skin.quad(r0[k], r0[j], r1[j], r1[k], paint[BANDS[k]], axis);
    }
  }
  const stern = rings[0], hub = v3(HULL.stern - 1, 0, 0);
  for (let k = 0; k < 12; k++) skin.tri(v3(HULL.stern, 0, 0), stern[k], stern[(k + 1) % 12], paint.gun, hub);
  // Navigation strip lights along both silver edge bands.
  for (let x = -1.6; x < 1.7; x += 0.32) {
    for (const s of [-1, 1]) skin.ball(v3(x, 0, s * (beam(x) + 0.004)), 0.011, paint.lamp, 8);
  }
  // Dorsal sensor blister and the stern rim.
  skin.ball(v3(1.35, depth(1.35).top - 0.01, 0), 0.035, paint.steel, 14);
  frameRing(skin, HULL.stern + 0.012, 1.0, 0.009, paint.silver);

  const core = workshop();
  for (let x = -1.75; x < 1.45; x += 0.32) frameRing(core, x, 0.85, 0.006, paint.lining);
  // Main deck and keel.
  for (let x = -1.75; x < 1.15; x += 0.1) {
    const x1 = Math.min(x + 0.1, 1.15), y = -0.04;
    const w0 = chord(x, y, 0.012) * 0.95, w1 = chord(x1, y, 0.012) * 0.95;
    core.slab(v3(x, y, -w0), v3(x1, y, -w1), v3(x1, y, w1), v3(x, y, w0), 0.008, paint.lining);
  }
  core.box(-0.575, -0.07, 0, 2.35, 0.012, 0.02, paint.gun);
  core.box(0.6, 0.06, 0, 0.5, 0.008, 0.06, paint.lining);
  // Infrasonic hydrogen bomb magazines, one rack each side of the belly.
  for (const s of [-1, 1]) {
    for (const dz of [0.2, 0.25, 0.3]) {
      const z = s * dz;
      core.strut(v3(-0.94, -0.05, z), v3(-0.66, -0.05, z), 0.02, paint.canister, 10);
      core.strut(v3(-0.94, -0.05, z), v3(-0.97, -0.05, z), 0.012, paint.stripe, 10);
    }
    for (const x of [-0.9, -0.7]) core.box(x, -0.05, s * 0.25, 0.012, 0.03, 0.15, paint.gun);
  }
  return { shell: skin.mesh(), core: core.mesh() };
}

// Bridge side profile in (x, y); the superstructure narrows toward its roof.
const PROFILE = [[-0.5, 0.15], [0.15, 0.15], [0.03, 0.29], [-0.1, 0.34], [-0.42, 0.33], [-0.5, 0.27]];
const halfAt = y => BRIDGE.half * (1 - 0.45 * (y - BRIDGE.base) / (BRIDGE.roof - BRIDGE.base));

// 02 深海加速舱：舰桥下方舰体内的四列密封舱，舱内灌满发光的加速液
export function accelerationPods() {
  const kit = workshop();
  for (const z of [-0.15, -0.05, 0.05, 0.15]) {
    for (const x of [-0.42, -0.27, -0.12, 0.03]) {
      kit.strut(v3(x - 0.05, 0.05, z), v3(x + 0.05, 0.05, z), 0.026, paint.pod, 12);
      kit.ball(v3(x + 0.05, 0.05, z), 0.026, paint.steel, 10);
      kit.ball(v3(x - 0.05, 0.05, z), 0.026, paint.steel, 10);
    }
    kit.box(-0.195, 0.015, z, 0.56, 0.01, 0.04, paint.gun);
  }
  return kit.mesh();
}

// 02 舰桥：背部上层建筑（外壳、前窗带、侧舷窗、顶部传感罩）；指挥甲板、控制台、全息台、升降井
export function bridge() {
  const shell = workshop();
  const left = PROFILE.map(([x, y]) => v3(x, y, -halfAt(y)));
  const right = PROFILE.map(([x, y]) => v3(x, y, halfAt(y)));
  const center = v3(-0.18, 0.25, 0);
  for (let i = 0; i < PROFILE.length; i++) {
    const j = (i + 1) % PROFILE.length;
    shell.quad(left[i], left[j], right[j], right[i], i === 0 ? paint.gun : paint.ridge, center);
  }
  for (const side of [left, right]) {
    const mid = side.reduce((s, p) => s.add(p), new Vector3()).multiplyScalar(1 / side.length);
    for (let i = 0; i < side.length; i++) shell.tri(mid, side[i], side[(i + 1) % side.length], paint.shoulder, center);
  }
  // Forward window band on the sloped bow face.
  const [p0, p1] = [PROFILE[1], PROFILE[2]];
  const face = new Vector2(p1[0] - p0[0], p1[1] - p0[1]);
  const out = new Vector3(face.y, -face.x, 0).normalize().multiplyScalar(0.004);
  const at = t => [p0[0] + face.x * t, p0[1] + face.y * t];
  const [lo, hi] = [at(0.35), at(0.78)];
  const wl = halfAt(lo[1]) - 0.015, wh = halfAt(hi[1]) - 0.015;
  const panes = 6;
  for (let k = 0; k < panes; k++) {
    const t0 = k / panes + 0.012, t1 = (k + 1) / panes - 0.012;
    const zl = t => -wl + 2 * wl * t, zh = t => -wh + 2 * wh * t;
    shell.slab(v3(lo[0], lo[1], zl(t0)).add(out), v3(lo[0], lo[1], zl(t1)).add(out),
      v3(hi[0], hi[1], zh(t1)).add(out), v3(hi[0], hi[1], zh(t0)).add(out), 0.003, paint.window);
  }
  for (let x = -0.4; x < -0.02; x += 0.06) {
    for (const s of [-1, 1]) shell.box(x, 0.27, s * (halfAt(0.27) + 0.002), 0.03, 0.012, 0.004, paint.window);
  }
  shell.ball(v3(-0.2, 0.34, 0), 0.026, paint.steel, 12);
  shell.strut(v3(-0.35, 0.33, 0), v3(-0.35, 0.39, 0), 0.004, paint.steel, 6);

  const core = workshop();
  core.box(-0.18, BRIDGE.deck, 0, 0.56, 0.01, 0.24, paint.lining);
  for (let k = 0; k < 5; k++) {
    const z = -0.1 + k * 0.05;
    core.box(0.02, BRIDGE.deck + 0.02, z, 0.03, 0.03, 0.04, paint.gun);
    core.box(0.036, BRIDGE.deck + 0.03, z, 0.003, 0.022, 0.034, paint.screen);
  }
  core.add(new CylinderGeometry(0.035, 0.03, 0.025, 20).translate(-0.17, BRIDGE.deck + 0.0175, 0), paint.gun);
  core.add(new CylinderGeometry(0.04, 0.04, 0.004, 24).translate(-0.17, BRIDGE.deck + 0.032, 0), paint.screen);
  for (const z of [-0.08, 0.08]) core.box(-0.3, BRIDGE.deck + 0.02, z, 0.05, 0.03, 0.03, paint.gun);
  core.add(new CylinderGeometry(0.02, 0.02, 0.11, 12).translate(-0.42, 0.115, 0), paint.frame);
  core.merge(accelerationPods());
  return { shell: shell.mesh(), core: core.mesh() };
}

// Deterministic pseudo-random sequence so every build plants trees identically.
function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const ellipse = (rx, rz) => new CylinderGeometry(1, 1, 1, 64).scale(rx, 1, rz);

// 03 生态循环舱：背负式椭球玻璃穹顶与肋架；舱内三层种植梯田、水循环环、人造日光柱与树木
export function ecology() {
  const { x: cx, y: cy, rx, ry, rz } = ECO;
  const glass = workshop();
  glass.add(new SphereGeometry(1, 64, 32).scale(rx, ry, rz).translate(cx, cy, 0), paint.glass);

  const ribs = workshop();
  const on = (u, v, k = 1.006) => v3(cx + rx * k * Math.cos(v) * Math.cos(u), cy + ry * k * Math.sin(v), rz * k * Math.cos(v) * Math.sin(u));
  for (let i = 0; i < 8; i++) {
    const u = i / 8 * Math.PI * 2;
    for (let j = 0; j < 8; j++) ribs.strut(on(u, 0.15 + j * 0.17), on(u, 0.15 + (j + 1) * 0.17), 0.004, paint.frame, 5);
  }
  for (const v of [0.15, 0.75]) {
    for (let i = 0; i < 32; i++) ribs.strut(on(i / 32 * Math.PI * 2, v), on((i + 1) / 32 * Math.PI * 2, v), 0.004, paint.frame, 5);
  }

  const core = workshop();
  core.add(ellipse(rx * 0.74, rz * 0.74).scale(1, 0.01, 1).translate(cx, -0.03, 0), paint.lining);
  const tiers = [[-0.025, 0.0, 0.72], [0.0, 0.03, 0.55], [0.03, 0.06, 0.36]];
  tiers.forEach(([y0, y1, k], i) => {
    core.add(ellipse(rx * k, rz * k).scale(1, y1 - y0, 1).translate(cx, (y0 + y1) / 2, 0), i % 2 ? paint.leaf : paint.plant);
  });
  core.add(new TorusGeometry(1, 0.05, 8, 48).rotateX(Math.PI / 2).scale(0.32, 0.2, 0.135).translate(cx, -0.012, 0), paint.water);
  core.add(new CylinderGeometry(0.01, 0.014, 0.13, 10).translate(cx, 0.125, 0), paint.frame);
  core.ball(v3(cx, 0.19, 0), 0.024, paint.warm, 14);
  const next = random(2208);
  for (let t = 0; t < 34; t++) {
    const tier = tiers[t % 3], inner = t % 3 === 2 ? 0 : tiers[t % 3 + 1][2];
    const k = inner + 0.15 * (tier[2] - inner) + next() * 0.7 * (tier[2] - inner);
    const u = next() * Math.PI * 2;
    const x = cx + rx * k * Math.cos(u), z = rz * k * Math.sin(u), h = 0.018 + next() * 0.022;
    core.add(new CylinderGeometry(0.0005, h * 0.4, h, 6).translate(x, tier[1] + h / 2, z), paint.leaf);
  }
  return { glass: glass.mesh(), shell: ribs.mesh(), core: core.mesh() };
}

// Point on a wing: u runs trailing (0) -> leading (1) edge, s runs root (0) -> tip (1).
function wingPoint(u, s, side, y = 0) {
  const [r0, r1] = WING.root, [t0, t1] = WING.tip;
  const rx = r0[0] + (r1[0] - r0[0]) * u, rz = r0[1] + (r1[1] - r0[1]) * u;
  const tx = t0[0] + (t1[0] - t0[0]) * u, tz = t0[1] + (t1[1] - t0[1]) * u;
  return v3(rx + (tx - rx) * s, y, side * (rz + (tz - rz) * s));
}

function wing(side) {
  const kit = workshop();
  const bands = 9, gap = 0.006;
  for (let k = 0; k < bands; k++) {
    const s0 = k / bands + gap, s1 = (k + 1) / bands - gap;
    for (const [u0, u1] of [[0.03, 0.49], [0.51, 0.97]]) {
      kit.slab(wingPoint(u0, s0, side), wingPoint(u1, s0, side), wingPoint(u1, s1, side), wingPoint(u0, s1, side),
        WING.thick, k % 2 ? paint.radiatorAlt : paint.radiator);
    }
  }
  for (const u of [0.14, 0.38, 0.62, 0.86]) {
    kit.strut(wingPoint(u, 0, side, 0.009), wingPoint(u, 1, side, 0.009), 0.004, paint.copper, 6);
  }
  kit.strut(wingPoint(1, 0, side), wingPoint(1, 1, side), 0.012, paint.gun, 8);
  kit.strut(wingPoint(0, 0, side), wingPoint(0, 1, side), 0.008, paint.gun, 8);
  kit.strut(wingPoint(0, 1, side), wingPoint(1, 1, side), 0.01, paint.gun, 8);
  kit.strut(wingPoint(-0.02, 0, side), wingPoint(1.02, 0, side), 0.02, paint.steel, 10);
  for (const u of [0.2, 0.5, 0.8]) kit.ball(wingPoint(u, 0, side), 0.028, paint.gun, 10);
  kit.ball(wingPoint(0.5, 1, side).add(v3(0, 0, side * 0.012)), 0.016, paint.lamp, 10);
  return kit.mesh();
}

// 04 两翼散热板：左右两翼各为独立几何，拆解时分别向外展开
export function radiators() {
  return { port: wing(-1), starboard: wing(1) };
}

// 05 聚变反应堆：卧式环形等离子体、磁约束线圈、中心柱
export function reactorCore() {
  const kit = workshop();
  const { x, y, radius, tube } = REACTOR;
  kit.add(new TorusGeometry(radius, tube * 0.75, 12, 48).rotateX(Math.PI / 2).translate(x, y, 0), paint.plasma);
  for (let k = 0; k < 12; k++) {
    const t = k / 12 * Math.PI * 2;
    const c = v3(x + radius * Math.cos(t), y, radius * Math.sin(t));
    const tangent = v3(-Math.sin(t), 0, Math.cos(t));
    kit.ring(c, tangent, tube * 1.1, 0.007, paint.copper, 20);
  }
  kit.add(new CylinderGeometry(0.03, 0.03, 0.15, 16).translate(x, y, 0), paint.steel);
  kit.add(new CylinderGeometry(0.06, 0.06, 0.012, 24).translate(x, y + 0.08, 0), paint.gun);
  kit.add(new CylinderGeometry(0.06, 0.06, 0.012, 24).translate(x, y - 0.08, 0), paint.gun);
  return kit.mesh();
}

function nozzle(kit, z, r) {
  const x0 = HULL.stern - 0.03;
  const bell = k => Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    return new Vector2(k * r * (0.55 + 0.45 * Math.pow(t, 0.7)), -t * NOZZLE_LENGTH);
  });
  const turn = new Quaternion().setFromUnitVectors(UP, AFT.clone().negate());
  kit.add(new LatheGeometry(bell(1), 64).applyQuaternion(turn).translate(x0, 0, z), paint.gun);
  kit.add(new LatheGeometry(bell(0.93), 64).applyQuaternion(turn).translate(x0, 0, z), paint.plasma);
  kit.ring(v3(x0 - NOZZLE_LENGTH, 0, z), AFT, r * 1.0, 0.006, paint.steel, 48);
  kit.ring(v3(x0 - NOZZLE_LENGTH * 0.45, 0, z), AFT, r * 0.82, 0.005, paint.copper, 48);
}

// 05 聚变推进段：反应堆、输能管、舰尾推力板与一排四个喷口
export function propulsion() {
  const kit = workshop();
  kit.merge(reactorCore());
  const plate = section(HULL.stern).map(([z, y]) => [z * 0.88, y * 0.88]);
  const back = HULL.stern - 0.03, front = HULL.stern - 0.004;
  const center = v3((back + front) / 2, 0, 0);
  for (let k = 0; k < plate.length; k++) {
    const [z0, y0] = plate[k], [z1, y1] = plate[(k + 1) % plate.length];
    kit.tri(v3(back, 0, 0), v3(back, y0, z0), v3(back, y1, z1), paint.gun, center);
    kit.quad(v3(back, y0, z0), v3(back, y1, z1), v3(front, y1, z1), v3(front, y0, z0), paint.steel, center);
  }
  for (const [z, r] of NOZZLES) {
    nozzle(kit, z, r);
    kit.strut(v3(REACTOR.x - REACTOR.radius * 0.7, REACTOR.y - 0.01, z * 0.5), v3(HULL.stern - 0.03, 0, z), 0.012, paint.copper, 8);
  }
  return { core: kit.mesh() };
}

// 06 通讯与探测阵列：桅杆、底座舱、抛物面天线、两块相控阵板、传感环与鞭状天线
export function commArray() {
  const kit = workshop();
  const { x, base, top } = MAST;
  kit.box(x, base + 0.025, 0, 0.14, 0.05, 0.1, paint.gun);
  kit.box(x, base + 0.051, 0, 0.12, 0.004, 0.08, paint.ridge);
  kit.strut(v3(x, base + 0.05, 0), v3(x, top, 0), 0.018, paint.steel, 12, 0.012);
  kit.ring(v3(x, 0.32, 0), UP, 0.05, 0.005, paint.silver, 32);
  for (const s of [-1, 1]) {
    const p0 = v3(x - 0.05, 0.27, s * 0.025), p1 = v3(x + 0.05, 0.27, s * 0.025);
    const p2 = v3(x + 0.05, 0.37, s * 0.13), p3 = v3(x - 0.05, 0.37, s * 0.13);
    kit.slab(p0, p1, p2, p3, 0.008, paint.panel);
    for (let k = 1; k < 4; k++) {
      const t = k / 4;
      kit.strut(p0.clone().lerp(p3, t).add(v3(0, 0.006, 0)), p1.clone().lerp(p2, t).add(v3(0, 0.006, 0)), 0.0025, paint.screen, 4);
    }
  }
  const axis = v3(0.55, 0.83, 0).normalize();
  const turn = new Quaternion().setFromUnitVectors(UP, axis);
  const vertex = v3(x, top + 0.01, 0);
  const R = 0.12, f = 0.07;
  const dish = Array.from({ length: 13 }, (_, i) => {
    const r = 0.01 + (R - 0.01) * i / 12;
    return new Vector2(r, r * r / (4 * f));
  });
  kit.add(new LatheGeometry(dish, 64).applyQuaternion(turn).translate(vertex.x, vertex.y, vertex.z), paint.silver);
  kit.ring(vertex.clone().addScaledVector(axis, R * R / (4 * f)), axis, R, 0.005, paint.gun, 40);
  kit.strut(vertex, vertex.clone().addScaledVector(axis, f), 0.004, paint.steel, 6);
  kit.ball(vertex.clone().addScaledVector(axis, f), 0.01, paint.lamp, 8);
  for (const [dx, dz] of [[-0.06, 0.04], [-0.06, -0.04], [0.06, 0]]) {
    kit.strut(v3(x + dx, base + 0.05, dz), v3(x + dx * 1.6, 0.5, dz * 1.6), 0.003, paint.silver, 4);
  }
  return { core: kit.mesh() };
}

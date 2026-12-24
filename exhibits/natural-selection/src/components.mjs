import {
  BoxGeometry, BufferGeometry, CapsuleGeometry, CylinderGeometry, Float32BufferAttribute,
  LatheGeometry, Quaternion, RingGeometry, SphereGeometry, TorusGeometry, Vector2, Vector3
} from 'three';
import { BRIDGE, DRIVE, HAB, HULL, RAIL, TANK, hullRadius } from './layout.mjs';

const UP = new Vector3(0, 1, 0);
const AXIS = new Vector3(1, 0, 0);
// [r, g, b, reflectance, emission, channel]; channels are decoded in optics.mjs.
export const paint = {
  hull: [.84, .87, .9, .45, 0, 1],
  graphite: [.19, .21, .24, .5, 0, 0],
  steel: [.56, .61, .67, .72, 0, 0],
  pale: [.74, .77, .8, .5, 0, 0],
  lining: [.11, .13, .16, .3, 0, 0],
  dark: [.07, .08, .1, .25, 0, 0],
  warm: [1, .82, .56, .1, .9, 0],
  holo: [.42, .9, 1, .2, .95, 0],
  console: [.3, .62, .78, .2, .55, 0],
  red: [1, .22, .16, .2, .95, 0],
  green: [.3, 1, .55, .2, .95, 0],
  lamp: [1, 1, 1, .2, 1, 0],
  pod: [.6, .72, .82, .65, 0, 3],
  window: [.2, .3, .38, .5, 0, 3],
  tank: [.4, .45, .51, .6, 0, 4],
  drum: [.48, .52, .57, .5, 0, 5],
  crop: [.22, .38, .18, .15, .08, 7],
  dome: [.32, .65, .82, .85, .08, 6],
  sun: [1, .9, .66, .1, 1, 0],
  coil: [.62, .42, .26, .6, 0, 0],
  glow: [.55, .8, 1, .2, 0, 2],
  band: [.3, .48, .8, .2, 0, 2],
  nozzle: [.15, .16, .18, .6, 0, 0]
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
  function strut(a, b, r, mat, seg = 8) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  // Frustum along the ship axis from x0 (radius r0) to x1 (radius r1).
  function tube(x0, x1, r0, r1, mat, seg = 48, open = false, y = 0, z = 0) {
    const geometry = new CylinderGeometry(r1, r0, Math.abs(x1 - x0), seg, 1, open);
    geometry.rotateZ(x1 > x0 ? -Math.PI / 2 : Math.PI / 2).translate((x0 + x1) / 2, y, z);
    add(geometry, mat);
  }
  // Surface of revolution about the ship axis; profile is [[x, r], ...].
  function lathe(profile, mat, seg = 64) {
    add(new LatheGeometry(profile.map(([x, r]) => new Vector2(r, x)), seg).rotateZ(-Math.PI / 2), mat);
  }
  function ring(center, normal, r, wire, mat, seg = 64, tubular = 8) {
    const geometry = new TorusGeometry(r, wire, tubular, seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
  }
  // Flat annulus across the ship axis; the front face looks along +x, or -x when aft.
  function disc(x, inner, outer, mat, seg = 64, aft = false) {
    add(new RingGeometry(inner, outer, seg).rotateY(aft ? -Math.PI / 2 : Math.PI / 2).translate(x, 0, 0), mat);
  }
  // Box standing on a cylinder wall of radius r around the ship axis, pointing inwards.
  function block(x, r, angle, length, height, width, mat) {
    add(new BoxGeometry(length, height, width).translate(x, r - height / 2, 0).rotateX(angle), mat);
  }
  function ball(c, r, mat, sx = 1) {
    add(new SphereGeometry(r, 20, 14).scale(sx, 1, 1).translate(c.x, c.y, c.z), mat);
  }
  function capsule(c, r, length, mat) {
    add(new CapsuleGeometry(r, length, 4, 12).rotateZ(Math.PI / 2).translate(c.x, c.y, c.z), mat);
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
  return { add, box, strut, tube, lathe, ring, disc, block, ball, capsule, mesh };
}

// Point on a circle of radius r around the ship axis; angle 0 is dorsal (+y).
export function around(x, r, angle) {
  return new Vector3(x, r * Math.cos(angle), r * Math.sin(angle));
}

const BULKHEADS = [HAB.x0 - 0.07, (HAB.x1 + TANK.x0) / 2, (TANK.x1 + BRIDGE.x - BRIDGE.radius * BRIDGE.stretch) / 2];

function analyticHalf(upper) {
  const axial = 160, around = 80;
  const positions = [], normals = [], indices = [];
  for (let i = 0; i <= axial; i++) {
    const x = HULL.stern + (HULL.bow - HULL.stern) * i / axial;
    const r = hullRadius(x), eps = .0005;
    const dr = (hullRadius(Math.min(HULL.bow, x + eps)) - hullRadius(Math.max(HULL.stern, x - eps))) / (2 * eps);
    const scale = 1 / Math.hypot(1, dr);
    for (let j = 0; j <= around; j++) {
      const theta = (j / around + (upper ? 0 : 1)) * Math.PI;
      const sn = j === 0 || j === around ? 0 : Math.sin(theta), cs = Math.cos(theta);
      positions.push(x, r * sn, r * cs);
      normals.push(-dr * scale, sn * scale, cs * scale);
      if (i === axial || j === around) continue;
      const a = i * (around + 1) + j, b = a + around + 1;
      indices.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  return geometry;
}

// 01 主舰体外壳：160×80 解析半壳与连续解析法线；分缝和舷窗由着色器生成。
export function hullHalf(upper) {
  const { add, box, strut, ring, ball, mesh } = workshop();
  add(analyticHalf(upper), paint.hull);
  for (const x of [-0.85, -0.35, 0.15, 0.65, 1.15, 1.6]) {
    const r = hullRadius(x);
    const rim = new TorusGeometry(r + .004, .006, 6, 56, Math.PI).rotateY(Math.PI / 2);
    if (!upper) rim.rotateX(Math.PI);
    add(rim.translate(x, 0, 0), paint.graphite);
  }
  if (upper) {
    for (let x = -0.95; x < 1.45; x += 0.1) {
      const r = hullRadius(x + 0.05);
      box(x + 0.05, r + 0.008, 0, 0.088, 0.018, 0.045, paint.graphite);
      if (Math.round(x * 10) % 3 === 0) box(x + 0.05, r + 0.019, 0, 0.03, 0.006, 0.06, paint.steel);
    }
    for (const s of [-1, 1]) ball(new Vector3(.6, 0, s * (hullRadius(.6) + .008)), .012, s > 0 ? paint.green : paint.red);
    const tip = new Vector3(HULL.mast, 0, 0);
    strut(new Vector3(HULL.bow - .08, 0, 0), tip, .008, paint.steel, 12);
    ring(new Vector3(2.15, 0, 0), AXIS, .03, .004, paint.steel, 40, 6);
    ring(new Vector3(2.22, 0, 0), AXIS, .02, .003, paint.steel, 40, 6);
    ball(tip.clone().setX(HULL.mast - .008), .008, paint.lamp);
  }
  return mesh();
}

// Three pressure bulkheads and their inner ribs stay intact during the cutaway.
export function hullSpine() {
  const { ring, disc, mesh } = workshop();
  for (const x of BULKHEADS) {
    disc(x, hullRadius(x) * .62, hullRadius(x) - .006, paint.lining);
    ring(new Vector3(x, 0, 0), AXIS, hullRadius(x) - .014, .009, paint.steel, 72, 8);
  }
  ring(new Vector3(HULL.stern + .012, 0, 0), AXIS, hullRadius(HULL.stern + .012), .012, paint.graphite, 72, 8);
  return mesh();
}

// Combined geometry is used for measurements and conservative camera bounds.
export function hull() {
  const kit = workshop();
  kit.add(hullHalf(true), paint.hull);
  kit.add(hullHalf(false), paint.hull);
  kit.add(hullSpine(), paint.lining);
  return kit.mesh();
}

// 02 舰桥与作战指挥舱：椭球指挥舱、甲板、环形控制台与座椅、中央全息台、前视屏与后部通道
export function bridge() {
  const { add, box, tube, ring, ball, block, mesh } = workshop();
  const { x, radius: r, stretch } = BRIDGE;
  const gap = 0.8;
  add(new SphereGeometry(r, 36, 20, Math.PI / 2 + gap, Math.PI * 2 - 2 * gap).scale(stretch, 1, 1).translate(x, 0, 0), paint.pale);
  ring(new Vector3(x, 0, 0), AXIS, r + 0.003, 0.006, paint.graphite, 48, 6);
  add(new TorusGeometry(r + 0.002, 0.004, 6, 64).rotateX(Math.PI / 2).scale(stretch, 1, 1).translate(x, 0, 0), paint.graphite);
  for (const phi of [Math.PI / 2 - gap, Math.PI / 2 + gap]) {
    add(new TorusGeometry(r, 0.004, 6, 32, Math.PI).rotateZ(-Math.PI / 2).rotateY(Math.PI + phi).scale(stretch, 1, 1).translate(x, 0, 0), paint.graphite);
  }
  const floor = -0.05;
  add(new CylinderGeometry(0.105, 0.105, 0.008, 40).scale(1.3, 1, 1).translate(x, floor, 0), paint.graphite);
  ring(new Vector3(x, floor + 0.03, 0), UP, 0.075, 0.009, paint.console, 40, 6);
  for (let k = 0; k < 6; k++) {
    const a = (k + 0.5) / 6 * Math.PI * 2;
    const sx = x + Math.cos(a) * 0.05, sz = Math.sin(a) * 0.05;
    box(sx, floor + 0.016, sz, 0.018, 0.024, 0.018, paint.steel);
  }
  tube(x - 0.012, x + 0.012, 0.022, 0.022, paint.graphite, 20, false, floor + 0.018);
  ball(new Vector3(x, floor + 0.07, 0), 0.026, paint.holo);
  ring(new Vector3(x, floor + 0.07, 0), UP, 0.036, 0.002, paint.holo, 32, 4);
  box(x + 0.125, 0.005, 0, 0.005, 0.05, 0.1, paint.holo);
  for (const s of [-1, 1]) box(x + 0.09, 0.0, s * 0.075, 0.04, 0.035, 0.005, paint.console);
  block(x, r * 0.92, 0, 0.12, 0.01, 0.04, paint.lining);
  tube(1.025, x - r * stretch + 0.01, 0.034, 0.034, paint.graphite, 20);
  ring(new Vector3(1.035, 0, 0), AXIS, 0.034, 0.006, paint.steel, 24, 4);
  return mesh();
}

// 03 深海加速液舱：圆柱液舱、外部肋环与观察窗、中央管柱、3 排 × 6 个舰员浸没舱
export function seaTank() {
  const { add, tube, ring, disc, box, strut, capsule, mesh } = workshop();
  const { x0, x1, radius: r, rows, around: count, pod } = TANK;
  // A framed observation opening keeps all 18 immersion pods visible without
  // cutting the internal module itself.
  add(new CylinderGeometry(r, r, x1 - x0, 72, 1, true, .52, Math.PI * 2 - 1.04)
    .rotateZ(-Math.PI / 2).translate((x0 + x1) / 2, 0, 0), paint.tank);
  disc(x0, 0.03, r, paint.tank, 64, true);
  disc(x1, 0.03, r, paint.tank);
  for (let k = 0; k <= 4; k++) ring(new Vector3(x0 + (x1 - x0) * k / 4, 0, 0), AXIS, r + 0.004, 0.008, paint.graphite, 64, 6);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const x = x0 + 0.085 + k * 0.17;
      box(x, 0, s * (r + 0.003), 0.07, 0.04, 0.006, paint.window);
      box(x, s * (r + 0.003), 0, 0.07, 0.006, 0.04, paint.window);
    }
  }
  tube(x0 - 0.02, x1 + 0.02, 0.028, 0.028, paint.steel, 20);
  const pods = [];
  for (const x of rows) {
    ring(new Vector3(x, 0, 0), AXIS, 0.07, 0.006, paint.graphite, 32, 4);
    for (let k = 0; k < count; k++) {
      const a = (k + 0.5) / count * Math.PI * 2;
      const c = around(x, pod, a);
      capsule(c, 0.03, 0.1, paint.pod);
      strut(around(x, 0.028, a), around(x, pod - 0.028, a), 0.006, paint.graphite, 6);
      pods.push(c);
    }
  }
  return { body: mesh(), pods, liquid: { x0: x0 + 0.008, x1: x1 - 0.008, radius: r - 0.008 } };
}

// 04 生态与居住环：鼓形环壁（内壁农田）、居住楼群、两端轮辐、轴心人造日光带
export function habitat() {
  const { add, tube, lathe, ring, strut, block, mesh } = workshop();
  const { x0, x1, radius: r } = HAB;
  // Three stepped agricultural decks. Their open observation sectors reveal
  // successive terraces instead of a single pixel-green drum face.
  for (let k = 0; k < 3; k++) {
    const radius = r - k * .023, gap = .78 + k * .18;
    add(new CylinderGeometry(radius, radius, x1 - x0 - .055, 80, 1, true,
      gap, Math.PI * 2 - gap * 2).rotateZ(-Math.PI / 2).translate((x0 + x1) / 2, 0, 0), paint.crop);
    for (const x of [x0 + .04, x1 - .04]) ring(new Vector3(x, 0, 0), AXIS, radius, .004, k === 0 ? paint.steel : paint.warm, 72, 6);
  }
  // Thin transparent vaulted ends and a structural equatorial collar.
  lathe([[x0 + .015, r * .96], [x0 + .045, r * .75], [x0 + .09, .025]], paint.dome, 72);
  lathe([[x1 - .09, .025], [x1 - .045, r * .75], [x1 - .015, r * .96]], paint.dome, 72);
  for (const x of [x0, x1]) ring(new Vector3(x, 0, 0), AXIS, r, .012, paint.graphite, 72, 8);
  ring(new Vector3((x0 + x1) / 2, 0, 0), AXIS, r + .004, .007, paint.graphite, 72, 6);
  for (const x of [x0 + .02, x1 - .02]) {
    for (let k = 0; k < 6; k++) strut(around(x, .03, k * Math.PI / 3), around(x, r - .005, k * Math.PI / 3), .007, paint.steel, 8);
    ring(new Vector3(x, 0, 0), AXIS, .034, .008, paint.graphite, 32, 6);
  }
  tube(x0 - .03, x0 + .05, .026, .026, paint.steel, 24);
  tube(x1 - .05, x1 + .03, .026, .026, paint.steel, 24);
  tube(x0 + .05, x1 - .05, .03, .03, paint.sun, 32);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8 + 1 / 16) * Math.PI * 2;
    for (let j = 0; j < 5; j++) {
      const x = x0 + .08 + j * .135;
      const tall = .025 + .022 * ((j * 7 + k * 3) % 4) / 3;
      block(x, r - .004, a, .045, tall, .038, paint.pale);
      block(x + .032, r - .004, a + .1, .025, tall * .62, .026, paint.pale);
      block(x, r - tall - .004, a, .034, .003, .029, paint.warm);
    }
  }
  return mesh();
}

// 05 武器系统：腹部双轨电磁动能炮（线圈、炮口、储能舱）、两舷下方 4 座激光炮塔、腹部导弹舱盖
export function weapons() {
  const { add, box, strut, ring, ball, mesh } = workshop();
  const { x0, x1, y, gap } = RAIL;
  for (const s of [-1, 1]) {
    box((x0 + x1) / 2, y, s * gap, x1 - x0, 0.03, 0.022, paint.graphite);
    box((x0 + x1) / 2 + 0.05, y - 0.017, s * gap, x1 - x0 - 0.1, 0.006, 0.012, paint.steel);
  }
  for (let x = x0 + 0.25; x < x1 - 0.05; x += 0.16) ring(new Vector3(x, y, 0), AXIS, 0.07, 0.009, paint.coil, 28, 5);
  box(x1 - 0.02, y, 0, 0.05, 0.07, 0.16, paint.graphite);
  box(x0 + 0.09, y - 0.01, 0, 0.18, 0.08, 0.15, paint.graphite);
  box(x0 + 0.09, y - 0.052, 0, 0.12, 0.006, 0.1, paint.console);
  for (const x of [-0.3, 0.3, 0.9, 1.4]) {
    const top = -hullRadius(x) + 0.008;
    strut(new Vector3(x, y + 0.015, 0), new Vector3(x, top, 0), 0.016, paint.graphite, 8);
    for (const s of [-1, 1]) strut(new Vector3(x, y + 0.015, s * gap), new Vector3(x - 0.08, top - 0.004, s * 0.04), 0.006, paint.steel, 5);
  }

  for (const x of [-0.1, 1.0]) {
    for (const s of [-1, 1]) {
      const a = s * (Math.PI / 2 + 0.55);
      const r = hullRadius(x);
      const normal = around(0, 1, a);
      const base = around(x, r + 0.002, a);
      add(new CylinderGeometry(0.05, 0.056, 0.02, 24)
        .applyQuaternion(new Quaternion().setFromUnitVectors(UP, normal)).translate(base.x, base.y, base.z), paint.graphite);
      const dome = base.clone().addScaledVector(normal, 0.012);
      add(new SphereGeometry(0.042, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)
        .applyQuaternion(new Quaternion().setFromUnitVectors(UP, normal)).translate(dome.x, dome.y, dome.z), paint.pale);
      const side = new Vector3(0, -normal.z, normal.y).multiplyScalar(0.014);
      for (const t of [-1, 1]) {
        const from = dome.clone().addScaledVector(normal, 0.03).addScaledVector(side, t);
        const to = from.clone().add(new Vector3(0.12, 0, 0)).addScaledVector(normal, 0.02);
        strut(from, to, 0.007, paint.steel, 8);
        ball(to, 0.009, paint.holo);
      }
    }
  }

  for (const s of [-1, 1]) {
    const a = Math.PI + s * 0.42;
    for (let k = 0; k < 5; k++) {
      const x = 0.38 + k * 0.13;
      const r = hullRadius(x);
      add(new BoxGeometry(0.085, 0.008, 0.05).translate(x, r + 0.002, 0).rotateX(a), paint.graphite);
      add(new BoxGeometry(0.06, 0.004, 0.03).translate(x, r + 0.007, 0).rotateX(a), paint.dark);
    }
  }
  return mesh();
}

// Nozzle exits, shared by the drive geometry and the forward-four plumes.
export function nozzles() {
  const { ring, nozzles: count, exit, bell, main } = DRIVE;
  const list = Array.from({ length: count }, (_, k) => {
    const c = around(exit, ring.radius, (k + 0.5) / count * Math.PI * 2);
    return { x: exit, y: c.y, z: c.z, r: bell };
  });
  list.push({ x: main.x1, y: 0, z: 0, r: main.radius });
  return list;
}

function bell(kit, x0, x1, r0, r1, y = 0, z = 0) {
  const steps = 10;
  const profile = Array.from({ length: steps + 1 }, (_, k) => {
    const t = k / steps;
    return new Vector2(r0 + (r1 - r0) * Math.pow(t, 0.7), x0 + (x1 - x0) * t);
  });
  const shell = new LatheGeometry(profile, 28).rotateZ(-Math.PI / 2).translate(0, y, z);
  kit.add(shell, paint.nozzle);
  const inner = new LatheGeometry(profile.map(p => new Vector2(p.x * 0.9, p.y)), 28).rotateZ(-Math.PI / 2).translate(0, y, z);
  kit.add(inner, paint.glow);
  kit.add(new CylinderGeometry(r0 * 0.9, r0 * 0.9, 0.004, 24).rotateZ(Math.PI / 2).translate(x0 - 0.004 * Math.sign(x1 - x0), y, z), paint.glow);
}

// 06 聚变推进段：过渡颈段、散热翼、聚变约束线圈堆芯、环形推进环（导流环壁、辉光带、唇环）、轮辐、12 个环形喷口与中央主喷口
export function drive() {
  const kit = workshop();
  const { add, tube, ring, strut, mesh } = kit;
  const { neck, core, ring: band, nozzles: count, exit, bell: radius, main } = DRIVE;
  tube(HULL.stern, neck, hullRadius(HULL.stern) - 0.004, 0.17, paint.pale, 64);
  for (let k = 0; k < 4; k++) {
    const a = (k + 0.5) * Math.PI / 2;
    add(new BoxGeometry(0.3, 0.26, 0.008).translate(-1.22, 0.17 + 0.13, 0).rotateX(a), paint.graphite);
    add(new BoxGeometry(0.3, 0.012, 0.014).translate(-1.22, 0.43, 0).rotateX(a), paint.steel);
  }
  tube(core[0], core[1], 0.17, 0.17, paint.pale, 48);
  for (let x = core[0] - 0.04; x > core[1]; x -= 0.055) ring(new Vector3(x, 0, 0), AXIS, 0.178, 0.014, paint.coil, 48, 6);

  tube(band.x0, band.x1, band.radius, band.radius, paint.pale, 96, true);
  tube(band.x0 + 0.03, band.x1 - 0.03, band.radius - 0.03, band.radius - 0.03, paint.band, 96, true);
  ring(new Vector3(band.x1, 0, 0), AXIS, band.radius, band.lip, paint.pale, 96, 12);
  ring(new Vector3(band.x0, 0, 0), AXIS, band.radius, 0.035, paint.graphite, 96, 8);
  for (let k = 0; k < 24; k++) {
    const a = k / 24 * Math.PI * 2;
    strut(around(band.x0 + 0.02, band.radius + 0.004, a), around(band.x1 - 0.04, band.radius + 0.004, a), 0.006, paint.graphite, 4);
  }
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2;
    strut(around(-1.47, 0.17, a), around(-1.47, band.radius - 0.03, a), 0.024, paint.graphite, 8);
    strut(around(-1.36, 0.17, a), around(-1.62, band.radius - 0.03, a), 0.01, paint.steel, 6);
  }
  for (let k = 0; k < count; k++) {
    const c = around(0, band.radius, (k + 0.5) / count * Math.PI * 2);
    bell(kit, band.x0 + 0.01, exit, radius * 0.6, radius, c.y, c.z);
  }
  bell(kit, main.x0, main.x1, main.radius * 0.55, main.radius);
  ring(new Vector3(main.x1, 0, 0), AXIS, main.radius, 0.01, paint.graphite, 48, 6);
  return mesh();
}

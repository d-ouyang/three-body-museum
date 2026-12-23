import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, IcosahedronGeometry,
  LatheGeometry, Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3
} from 'three';
import { BALL, BASE, COILS, DECK, FRAME } from './layout.mjs';

const UP = new Vector3(0, 1, 0);
const SHELL = 0, SOLID = 1, COIL = 2, CHROME = 3;
// [r, g, b, reflectance, emission, kind]; kind: 0 thin shell, 1 solid,
// 2 coil winding (glows with the motion), 3 polished chrome (2 and 3 are solid).
export const paint = {
  steel: [.5, .52, .56, .55, 0, SOLID],
  brass: [.88, .68, .38, .75, 0, SOLID],
  iron: [.2, .21, .23, .35, 0, SOLID],
  copper: [.82, .46, .27, .5, 0, COIL],
  pole: [.66, .68, .72, .65, 0, SOLID],
  pcb: [.12, .36, .22, .2, 0, SOLID],
  chip: [.09, .09, .1, .3, 0, SOLID],
  led: [.45, 1, .62, .1, .9, SOLID],
  amber: [1, .72, .32, .1, .9, SOLID],
  cap: [.24, .36, .6, .4, 0, SOLID],
  dark: [.13, .13, .15, .25, 0, SOLID],
  wire: [.72, .22, .16, .2, 0, SOLID],
  glass: [.22, .45, .7, .95, .35, SHELL],
  silver: [.93, .94, .96, .95, 0, CHROME],
  cavity: [.74, .76, .8, .3, 0, SHELL],
  north: [.78, .24, .2, .4, 0, SOLID],
  south: [.22, .38, .78, .4, 0, SOLID],
  explosive: [.9, .64, .3, .1, 0, SOLID],
  tamper: [.36, .37, .4, .45, 0, SOLID],
  core: [.7, .48, .4, .5, .3, SOLID]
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
  // Box turned by angle a about the y axis (a = 0 keeps it axis aligned).
  function box(x, y, z, sx, sy, sz, mat, a = 0) {
    add(new BoxGeometry(sx, sy, sz).rotateY(a).translate(x, y, z), mat);
  }
  // Cylinder from point a to point b.
  function rod(a, b, r0, r1, mat, seg = 12) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r1, r0, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    add(geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), mat);
  }
  function hoop(center, normal, r, wire, mat, seg = 64, tube = 8) {
    const geometry = new TorusGeometry(r, wire, tube, seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
  }
  function ball(c, r, mat, seg = 32) {
    add(new SphereGeometry(r, seg, Math.ceil(seg * 0.7)).translate(c.x, c.y, c.z), mat);
  }
  // Inward-facing sphere: the wall of a cavity seen from inside.
  function hollow(r, mat, seg = 32) {
    add(new SphereGeometry(r, seg, Math.ceil(seg * 0.7)).scale(-1, -1, -1), mat);
  }
  // Solid of revolution about the y axis from [radius, y] pairs.
  function turn(profile, segments, mat, phi = [0, Math.PI * 2]) {
    add(new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), segments, phi[0], phi[1]), mat);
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
  return { add, box, rod, hoop, ball, hollow, turn, mesh };
}

const v = (x, y, z) => new Vector3(x, y, z);
const around = (r, a, y) => v(Math.cos(a) * r, y, Math.sin(a) * r);

// 01 金属基座：车削钢制台身（实心壁、可剖出截面）、脚环与腰线金色饰环、正面铭牌、环形散热栅格
export function pedestal() {
  const { box, hoop, turn, mesh } = workshop();
  const inner = 0.455;
  // Closed loop climbing the outside and descending the bore, so the walls
  // are solid and show a hatched face where the section plane cuts them.
  turn([
    [0.0001, 0], ...BASE.outer, [inner + 0.03, BASE.top], [inner, BASE.top - 0.03],
    [inner, BASE.floor], [0.0001, BASE.floor]
  ], 96, paint.steel);
  hoop(v(0, 0.05, 0), UP, 0.6, 0.012, paint.brass, 96);
  hoop(v(0, 0.425, 0), UP, 0.535, 0.01, paint.brass, 96);
  hoop(v(0, 0.1, 0), UP, 0.535, 0.006, paint.brass, 96);
  // Nameplate on the front (+z) and vent slots around the waist.
  box(0, 0.25, 0.478, 0.2, 0.07, 0.012, paint.brass, 0);
  box(0, 0.25, 0.485, 0.15, 0.012, 0.004, paint.dark, 0);
  for (let k = 0; k < 24; k++) {
    const a = (k + 0.5) / 24 * Math.PI * 2;
    if (Math.abs(Math.sin(a) - 1) < 0.08) continue;
    const r = 0.51;
    box(Math.cos(a) * r, 0.18, Math.sin(a) * r, 0.012, 0.11, 0.03, paint.dark, -a);
  }
  return mesh();
}

// 02 控制与电源舱：机架、三块控制电路板（芯片与指示灯）、环形变压器、滤波电容、散热风扇与线束
export function controller() {
  const { box, rod, hoop, mesh, add } = workshop();
  const floor = BASE.floor;
  box(0, floor + 0.01, 0, 0.62, 0.02, 0.42, paint.iron);
  for (const [x, z] of [[-0.29, -0.19], [0.29, -0.19], [-0.29, 0.19], [0.29, 0.19]]) {
    box(x, floor + 0.2, z, 0.022, 0.38, 0.022, paint.iron);
  }
  box(0, floor + 0.39, 0, 0.62, 0.016, 0.42, paint.iron);
  // Three vertical boards facing ±z.
  [-0.12, 0, 0.12].forEach((z, i) => {
    box(0.08, floor + 0.2, z, 0.34, 0.26, 0.012, paint.pcb);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        box(-0.03 + c * 0.1, floor + 0.12 + r * 0.075, z + 0.012, 0.05 + (r + c + i) % 2 * 0.02, 0.035, 0.012, paint.chip);
      }
    }
    for (let k = 0; k < 4; k++) box(-0.06 + k * 0.03, floor + 0.315, z + 0.01, 0.012, 0.012, 0.01, k % 2 ? paint.amber : paint.led);
  });
  // Toroidal transformer and capacitor bank on the left.
  hoop(v(-0.18, floor + 0.07, 0), UP, 0.075, 0.035, paint.copper, 40, 12);
  box(-0.18, floor + 0.07, 0, 0.05, 0.08, 0.05, paint.dark);
  for (const z of [-0.12, 0.12]) {
    for (const x of [-0.24, -0.15]) {
      rod(v(x, floor + 0.12, z), v(x, floor + 0.3, z), 0.032, 0.032, paint.cap, 18);
      rod(v(x, floor + 0.3, z), v(x, floor + 0.306, z), 0.026, 0.026, paint.pole, 18);
    }
  }
  // Cooling fan on the back.
  const fan = v(0.1, floor + 0.2, -0.24);
  hoop(fan, v(0, 0, 1), 0.085, 0.01, paint.dark, 40, 6);
  rod(fan.clone().setZ(-0.25), fan.clone().setZ(-0.23), 0.025, 0.025, paint.dark, 16);
  for (let k = 0; k < 7; k++) {
    add(new BoxGeometry(0.075, 0.03, 0.004).translate(0.05, 0, 0).rotateZ(k / 7 * Math.PI * 2).rotateX(0.35)
      .translate(fan.x, fan.y, fan.z), paint.dark);
  }
  // Harness rising to the coil deck.
  for (let k = 0; k < 5; k++) {
    const x = -0.1 + k * 0.05;
    rod(v(x, floor + 0.39, 0.02), v(x * 1.6, BASE.top - 0.002, 0.04 + k * 0.02), 0.008, 0.008, k % 2 ? paint.wire : paint.dark, 8);
  }
  return mesh();
}

// 03 磁悬浮线圈阵列：铁质磁轭盘、七个铜绕组电磁线圈与极靴、六枚位置传感器、外缘金色压环
export function deck() {
  const { rod, hoop, ball, turn, mesh } = workshop();
  const y0 = DECK.y, y1 = DECK.y + DECK.yoke;
  turn([[0.0001, y0], [DECK.radius, y0], [DECK.radius, y1 - 0.008], [DECK.radius - 0.008, y1], [0.0001, y1]], 96, paint.iron);
  hoop(v(0, y1 - 0.006, 0), UP, DECK.radius - 0.01, 0.008, paint.brass, 96);
  for (const [x, z] of COILS) {
    rod(v(x, y1, z), v(x, y1 + DECK.coilHeight, z), DECK.coil, DECK.coil, paint.copper, 36);
    rod(v(x, y1 + DECK.coilHeight, z), v(x, y1 + DECK.coilHeight + 0.012, z), 0.032, 0.026, paint.pole, 24);
    hoop(v(x, y1 + 0.004, z), UP, DECK.coil + 0.004, 0.005, paint.brass, 36, 6);
  }
  for (let k = 0; k < 6; k++) {
    const p = around(0.42, k / 6 * Math.PI * 2, y1);
    rod(p, p.clone().setY(y1 + 0.014), 0.022, 0.022, paint.dark, 16);
    ball(p.clone().setY(y1 + 0.016), 0.012, paint.glass, 12);
  }
  return mesh();
}

// 04 定位支架：三根立柱与底座脚块、顶部冠环与三根辐条、中央下视传感舱、立柱上的六个朝内传感头
export function frame() {
  const { box, rod, hoop, ball, mesh } = workshop();
  const { radius: r, foot, top, post } = FRAME;
  hoop(v(0, top, 0), UP, r, 0.016, paint.brass, 120, 10);
  for (const a of FRAME.angles) {
    box(Math.cos(a) * r, foot + 0.025, Math.sin(a) * r, 0.06, 0.05, 0.06, paint.steel, -a);
    rod(around(r, a, foot + 0.05), around(r, a, top), post, post, paint.pole, 12);
    rod(around(r, a, top), v(0, top, 0), 0.007, 0.007, paint.pole, 8);
    for (const y of [0.95, 1.45]) {
      const at = around(r - 0.02, a, y);
      box(at.x, at.y, at.z, 0.05, 0.04, 0.04, paint.dark, -a);
      const lens = around(r - 0.055, a, y);
      rod(at, lens, 0.014, 0.012, paint.dark, 14);
      ball(lens, 0.011, paint.glass, 12);
    }
  }
  rod(v(0, top + 0.02, 0), v(0, top - 0.04, 0), 0.04, 0.03, paint.dark, 24);
  ball(v(0, top - 0.045, 0), 0.018, paint.glass, 16);
  hoop(v(0, top, 0), UP, 0.04, 0.007, paint.brass, 24, 6);
  return mesh();
}

// 05 普通银球：镜面薄壳、内腔、赤道加强环、中央永磁体（红蓝两极）与六根支撑辐条
export function plainBall() {
  const { rod, hoop, ball, hollow, mesh } = workshop();
  const R = BALL.radius;
  ball(v(0, 0, 0), R, paint.silver, 48);
  hollow(R - 0.008, paint.cavity, 40);
  hoop(v(0, 0, 0), UP, R - 0.012, 0.005, paint.brass, 48, 6);
  rod(v(0, -0.028, 0), v(0, 0, 0), 0.022, 0.022, paint.south, 20);
  rod(v(0, 0, 0), v(0, 0.028, 0), 0.022, 0.022, paint.north, 20);
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2;
    rod(around(0.02, a, 0), around(R - 0.01, a, 0), 0.0035, 0.0035, paint.pole, 6);
  }
  return mesh();
}

// 06 核弹银球：同样的镜面外壳，内部为常规炸药层、推挤层与裂变核芯，炸药表面布满雷管
export function bombBall() {
  const { rod, ball, mesh } = workshop();
  const R = BALL.radius;
  ball(v(0, 0, 0), R, paint.silver, 48);
  ball(v(0, 0, 0), R - 0.007, paint.tamper, 40);
  ball(v(0, 0, 0), R - 0.012, paint.explosive, 40);
  ball(v(0, 0, 0), 0.05, paint.tamper, 32);
  ball(v(0, 0, 0), 0.026, paint.core, 24);
  const points = new IcosahedronGeometry(1, 1).getAttribute('position');
  const seen = new Set();
  for (let i = 0; i < points.count; i++) {
    const d = v(points.getX(i), points.getY(i), points.getZ(i)).normalize();
    const key = d.toArray().map(n => n.toFixed(3)).join();
    if (seen.has(key)) continue;
    seen.add(key);
    rod(d.clone().multiplyScalar(R - 0.02), d.clone().multiplyScalar(R - 0.011), 0.0045, 0.0045, paint.brass, 6);
  }
  return mesh();
}

import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, LatheGeometry, Quaternion,
  RingGeometry, SphereGeometry, TorusGeometry, Vector2, Vector3
} from 'three';
import { COLUMN, FLEET, PLANET, PLINTH, SUNS, hoops } from './layout.mjs';

const UP = new Vector3(0, 1, 0);
export const SHELL = 0, SOLID = 1, GLOW = 2;
// [r, g, b, reflectance, emission, kind]; kind 0 thin shell, 1 solid, 2 lamp (solid).
export const paint = {
  brass: [.8, .62, .34, .75, 0, SOLID],
  paleBrass: [.86, .74, .5, .6, 0, SOLID],
  bronze: [.46, .32, .2, .5, 0, SOLID],
  steel: [.5, .54, .6, .6, 0, SOLID],
  lacquer: [.08, .075, .09, .45, 0, SHELL],
  lacquerSolid: [.1, .09, .1, .4, 0, SOLID],
  rim: [.72, .55, .3, .7, 0, SHELL],
  gold: [.95, .78, .42, .9, 0, SOLID],
  blue: [.22, .46, .95, .3, .55, SOLID],
  red: [.95, .32, .16, .3, .55, SOLID],
  ivory: [.86, .84, .78, .35, 0, SOLID],
  hullGrey: [.84, .86, .9, .6, 0, SOLID],
  engine: [.55, .8, 1, .1, 1, GLOW]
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
  function box(c, size, mat, yaw = 0) {
    add(new BoxGeometry(...size).rotateY(yaw).translate(c.x, c.y, c.z), mat);
  }
  function strut(a, b, r, mat, seg = 8) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  // Vertical drum from y0 to y1 about (x, z).
  function drum(y0, y1, r0, r1, mat, seg = 32, x = 0, z = 0) {
    add(new CylinderGeometry(r1, r0, y1 - y0, seg).translate(x, (y0 + y1) / 2, z), mat);
  }
  function hoop(center, normal, r, wire, mat, seg = 96, tube = 6) {
    const geometry = new TorusGeometry(r, wire, tube, seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
  }
  function ball(c, r, mat, seg = 16) {
    add(new SphereGeometry(r, seg, Math.ceil(seg * 0.6)).translate(c.x, c.y, c.z), mat);
  }
  // Flat annulus (or arc) in the horizontal plane at height y, facing up or down.
  function disc(y, r0, r1, mat, { down = false, start = 0, length = Math.PI * 2, seg = 64 } = {}) {
    add(new RingGeometry(r0, r1, seg, 1, start, length).rotateX(down ? Math.PI / 2 : -Math.PI / 2).translate(0, y, 0), mat);
  }
  // Solid of revolution about the y axis; profile [r, y] listed bottom to top.
  function spin(profile, segments, mat) {
    add(new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), segments), mat);
  }
  // Spur gear lying flat: drum plus radial teeth.
  function gear(c, r, h, teeth, mat) {
    drum(c.y - h / 2, c.y + h / 2, r, r, mat, Math.max(24, teeth * 2), c.x, c.z);
    for (let k = 0; k < teeth; k++) {
      const a = k / teeth * Math.PI * 2;
      box(new Vector3(c.x + Math.cos(a) * (r + 0.012), c.y, c.z - Math.sin(a) * (r + 0.012)), [0.024, h, 0.018], mat, a);
    }
  }
  function mesh() {
    const data = new BufferGeometry();
    for (const [key, values] of Object.entries({ position: pos, normal: norm, alloy, finish })) {
      data.setAttribute(key, new Float32BufferAttribute(values, 3));
    }
    data.setIndex(index);
    data.computeBoundingSphere();
    data.computeBoundingBox();
    return data;
  }
  return { add, box, strut, drum, hoop, ball, disc, spin, gear, mesh };
}

// 02 三体行星：球体本身；海陆与极冠由行星着色器按方向逐像素生成
export function planet() {
  const geometry = new SphereGeometry(PLANET.radius, 72, 48);
  const count = geometry.attributes.position.count;
  geometry.setAttribute('alloy', new Float32BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('finish', new Float32BufferAttribute(new Float32Array(count * 3).map((_, k) => (k % 3 === 2 ? SOLID : 0)), 3));
  geometry.computeBoundingBox();
  return geometry;
}

// 03 轨道导轨：三道倾斜铜环、恒纪元起点滑块、落在刻度环上的斜撑
export function guides() {
  const { hoop, box, strut, drum, ball, mesh } = workshop();
  const origin = new Vector3();
  hoops().forEach(({ radius, normal, low }, i) => {
    hoop(origin, normal, radius, 0.008, paint.brass, 160, 6);
    hoop(origin, normal, radius, 0.0035, paint.gold, 160, 4);
    const rest = SUNS[i].rest;
    const tangent = new Vector3().crossVectors(normal, rest).normalize();
    for (const s of [-1, 1]) ball(rest.clone().addScaledVector(tangent, s * 0.06 * radius / rest.length()).setLength(radius), 0.016, paint.paleBrass, 10);
    const flat = new Vector2(low.x, low.z);
    const reach = (PLINTH.dial[0] + PLINTH.dial[1]) / 2;
    const foot = new Vector3(flat.x, 0, flat.y).setLength(reach).setY(PLINTH.top + 0.012);
    strut(low, foot, 0.009, paint.bronze, 8);
    drum(PLINTH.top, PLINTH.top + 0.022, 0.026, 0.02, paint.brass, 16, foot.x, foot.z);
    box(low, [0.03, 0.03, 0.03], paint.paleBrass);
  });
  return mesh();
}

// 04 中轴（静态部分）：立柱、三层轴套与齿圈、顶端三爪托架
export function column() {
  const { drum, gear, strut, hoop, ball, mesh } = workshop();
  drum(PLINTH.bottom + 0.03, COLUMN.top, COLUMN.radius, COLUMN.radius, paint.steel, 24);
  for (const y of COLUMN.hubs) {
    drum(y - 0.02, y + 0.02, 0.056, 0.056, paint.brass, 28);
    gear(new Vector3(0, y - 0.034, 0), 0.05, 0.012, 14, paint.bronze);
  }
  drum(PLINTH.top, PLINTH.top + 0.05, 0.07, 0.05, paint.brass, 32);
  drum(COLUMN.top - 0.03, COLUMN.top, 0.034, 0.05, paint.brass, 24);
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * Math.PI * 2 + 0.4;
    const dir = new Vector3(Math.cos(a), 0, Math.sin(a));
    const knee = dir.clone().multiplyScalar(0.075).setY(COLUMN.top - 0.005);
    const tip = dir.clone().multiplyScalar(PLANET.radius * 0.72).setY(-PLANET.radius * 0.69);
    strut(new Vector3(0, COLUMN.top - 0.01, 0), knee, 0.007, paint.brass, 6);
    strut(knee, tip, 0.006, paint.brass, 6);
    ball(tip, 0.009, paint.gold, 8);
  }
  hoop(new Vector3(0, COLUMN.top - 0.012, 0), UP, 0.05, 0.005, paint.gold, 32, 4);
  return mesh();
}

// 04 伸缩托臂：沿 +y 的单位长度杆，pose() 中按太阳位置旋转、拉伸
export function arm() {
  const { drum, mesh } = workshop();
  drum(0, 1, 0.011, 0.011, paint.paleBrass, 10);
  return mesh();
}

// 05 底座与刻度环：黑漆鼓形底座（薄壳）、顶面刻度环与纪元弧段、内藏齿轮组
export function plinth() {
  const { spin, disc, box, gear, drum, hoop, mesh } = workshop();
  const { top, bottom, radius, foot, dial } = PLINTH;
  spin([[foot, bottom], [foot, bottom + 0.04], [radius + 0.02, bottom + 0.07], [radius, bottom + 0.09], [radius, top - 0.04], [radius + 0.025, top - 0.02], [radius, top]], 96, paint.lacquer);
  disc(top, 0.045, radius, paint.lacquer, { seg: 96 });
  disc(bottom, 0, foot, paint.lacquer, { down: true, seg: 96 });
  hoop(new Vector3(0, top - 0.02, 0), UP, radius + 0.025, 0.007, paint.gold, 128, 6);
  hoop(new Vector3(0, bottom + 0.05, 0), UP, radius + 0.04, 0.006, paint.gold, 128, 6);

  for (let k = 0; k < 72; k++) {
    const a = k / 72 * Math.PI * 2, long = k % 6 === 0;
    const r0 = long ? dial[0] : dial[0] + 0.06;
    const c = new Vector3(Math.cos(a) * (r0 + dial[1]) / 2, top + 0.004, -Math.sin(a) * (r0 + dial[1]) / 2);
    box(c, [dial[1] - r0, 0.006, long ? 0.008 : 0.005], paint.gold, a);
  }
  disc(top + 0.003, dial[1], dial[1] + 0.008, paint.gold, { seg: 128 });
  disc(top + 0.003, dial[0] - 0.008, dial[0], paint.gold, { seg: 128 });
  // Era bands: blue arcs for stable eras, red for chaotic ones (fan design).
  const eras = [[0, 0.9, 1], [0.9, 0.55, 0], [1.45, 1.2, 1], [2.65, 0.4, 0], [3.05, 0.7, 1], [3.75, 1.1, 0], [4.85, 0.65, 1], [5.5, 0.783, 0]];
  for (const [start, length, stable] of eras) {
    disc(top + 0.003, 0.5, 0.57, stable ? paint.blue : paint.red, { start: start + 0.02, length: length - 0.04, seg: 32 });
  }
  disc(top + 0.003, 0.2, 0.22, paint.gold, { seg: 64 });

  gear(new Vector3(0, bottom + 0.16, 0), 0.3, 0.03, 40, paint.brass);
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * Math.PI * 2 + 0.5;
    const c = new Vector3(Math.cos(a) * 0.45, bottom + 0.16, Math.sin(a) * 0.45);
    gear(c, 0.12, 0.026, 16, paint.paleBrass);
    drum(bottom, top, 0.012, 0.012, paint.steel, 12, c.x, c.z);
    gear(c.clone().setY(bottom + 0.1), 0.07, 0.02, 10, paint.bronze);
  }
  drum(bottom, bottom + 0.09, 0.08, 0.08, paint.bronze, 24, -0.2, -0.5);
  drum(bottom + 0.09, bottom + 0.13, 0.06, 0.06, paint.steel, 24, -0.2, -0.5);
  return mesh();
}

// 06 远征舰队航向针：刻度盘上的指针、尖端立杆、4×4 方阵小舰与前方航向点
export function fleet() {
  const { add, box, strut, ball, hoop, mesh } = workshop();
  const { heading, reach, lift, rows, gap } = FLEET;
  const dir = new Vector3(Math.cos(heading), 0, Math.sin(heading));
  const side = new Vector3(-dir.z, 0, dir.x);
  const y = PLINTH.top + 0.012;
  const yaw = -heading;
  box(dir.clone().multiplyScalar((0.09 + reach) / 2).setY(y), [reach - 0.09, 0.008, 0.018], paint.gold, yaw);
  box(dir.clone().multiplyScalar(0.27).setY(y), [0.08, 0.01, 0.05], paint.gold, yaw);
  hoop(new Vector3(0, y, 0), UP, 0.085, 0.008, paint.gold, 48, 6);
  const tip = dir.clone().multiplyScalar(reach).setY(y);
  ball(tip, 0.016, paint.paleBrass, 12);
  const center = dir.clone().multiplyScalar(reach).setY(lift);
  strut(tip, center.clone().setY(lift - 0.1), 0.007, paint.brass, 8);
  const half = (rows - 1) / 2 * gap + 0.05;
  const frame = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => center.clone().addScaledVector(side, s * half).add(new Vector3(0, t * half, 0)));
  for (let k = 0; k < 4; k++) strut(frame[k], frame[(k + 1) % 4], 0.0045, paint.brass, 6);
  strut(center.clone().setY(lift - 0.1), frame[0].clone().lerp(frame[1], 0.5), 0.005, paint.brass, 6);
  const q = new Quaternion().setFromUnitVectors(UP, dir);
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < rows; j++) {
      const c = center.clone().addScaledVector(side, (i - (rows - 1) / 2) * gap).add(new Vector3(0, (j - (rows - 1) / 2) * gap, 0));
      add(new CylinderGeometry(0, 0.022, 0.09, 6).applyQuaternion(q).translate(c.x, c.y, c.z), paint.hullGrey);
      ball(c.clone().addScaledVector(dir, -0.048), 0.014, paint.engine, 8);
    }
  }
  for (let k = 1; k <= 4; k++) ball(center.clone().addScaledVector(dir, 0.08 + k * 0.08), 0.012 - k * 0.0018, paint.engine, 8);
  return mesh();
}

export { hoops };

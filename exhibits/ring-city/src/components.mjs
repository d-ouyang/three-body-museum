import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Quaternion,
  SphereGeometry, TorusGeometry, Vector3
} from 'three';
import { ARMORY, CITY, COIL, HUB, SCULPT, polar } from './layout.mjs';

const UP = new Vector3(0, 1, 0);
const SHELL = 0, SOLID = 1, DEFENSE = 2, BEACON = 3, GOLD = 4;
export const paint = {
  hull: [.78, .82, .88, .48, 0, SOLID],
  rib: [.62, .68, .76, .55, 0, SOLID],
  spoke: [.72, .76, .82, .5, 0, SOLID],
  dark: [.12, .14, .18, .32, 0, SOLID],
  glass: [.28, .52, .78, .9, .22, SHELL],
  lawn: [.28, .52, .3, .18, .08, SOLID],
  white: [.92, .93, .94, .35, 0, SOLID],
  blue: [.32, .48, .72, .4, 0, SOLID],
  stone: [.72, .68, .6, .28, 0, SOLID],
  vine: [.28, .48, .26, .2, .06, SOLID],
  water: [.28, .58, .86, .75, .28, SOLID],
  tree: [.22, .46, .24, .16, .05, SOLID],
  bark: [.38, .28, .18, .22, 0, SOLID],
  steel: [.7, .74, .8, .72, 0, SOLID],
  armor: [.55, .58, .62, .6, 0, SOLID],
  blade: [.82, .86, .9, .85, 0, SOLID],
  star: [.95, .9, .62, .2, .7, SOLID],
  coil: [.86, .89, .93, .82, 0, SOLID],
  coilDark: [.42, .48, .56, .6, 0, SOLID],
  gold: [.9, .72, .28, .55, .18, GOLD],
  rifle: [.22, .24, .26, .4, 0, SOLID],
  window: [.95, .82, .48, .2, 0, DEFENSE],
  beacon: [.4, .7, 1, .15, 0, BEACON],
  sky: [.42, .62, .88, .35, .18, SHELL]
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
  function radial(angle, r, z, sx, sy, sz, mat) {
    add(new BoxGeometry(sx, sy, sz).translate(r, 0, z).rotateZ(angle), mat);
  }
  function barrel(x, y, z, r, h, mat, seg = 16) {
    add(new CylinderGeometry(r, r, h, seg).rotateX(Math.PI / 2).translate(x, y, z), mat);
  }
  function strut(a, b, r, mat, seg = 8) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function hoop(center, r, wire, mat, seg = 48, tube = 8) {
    add(new TorusGeometry(r, wire, tube, seg).translate(center.x, center.y, center.z), mat);
  }
  function ball(c, r, mat, scale = [1, 1, 1], seg = 14) {
    add(new SphereGeometry(1, seg, Math.ceil(seg * 0.6)).scale(r * scale[0], r * scale[1], r * scale[2]).translate(c.x, c.y, c.z), mat);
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
  return { add, box, radial, barrel, strut, hoop, ball, mesh };
}

function torusXY(R, tube, segs = 20, rings = 88) {
  return new TorusGeometry(R, tube, segs, rings);
}

// 01 轮辐形城市环：加厚环形隧道、外箍、舷窗与八根辐条
export function cityRing() {
  const kit = workshop();
  const { add, radial, barrel, hoop, ball, mesh } = kit;
  add(torusXY(CITY.R, CITY.tube), paint.hull);
  add(torusXY(CITY.R, CITY.tube - CITY.wall, 16, 72), paint.sky);
  hoop(new Vector3(0, 0, 0), CITY.R + CITY.tube + 0.01, 0.012, paint.rib, 96, 6);
  hoop(new Vector3(0, 0, 0), CITY.R - CITY.tube - 0.008, 0.01, paint.rib, 80, 6);
  for (let k = 0; k < CITY.windows; k++) {
    const a = (k + 0.5) / CITY.windows * Math.PI * 2;
    const [x, y] = polar(a, CITY.R - CITY.tube + 0.01);
    radial(a, CITY.R - CITY.tube + 0.012, 0, 0.018, 0.055, 0.07, paint.window);
    if (k % 3 === 0) {
      ball(new Vector3(x * 1.02, y * 1.02, CITY.tube * 0.72), 0.012, paint.beacon, [1, 1, 1], 8);
    }
  }
  const inner = CITY.R - CITY.tube + 0.02;
  for (let k = 0; k < CITY.spokes; k++) {
    const a = k / CITY.spokes * Math.PI * 2;
    const [x0, y0] = polar(a, HUB.r + 0.02);
    const [x1, y1] = polar(a, inner);
    kit.strut(new Vector3(x0, y0, 0), new Vector3(x1, y1, 0), 0.028, paint.spoke, 8);
    kit.strut(new Vector3(x0, y0, 0.035), new Vector3(x1, y1, 0.028), 0.01, paint.rib, 6);
  }
  barrel(0, 0, 0, HUB.r, HUB.half * 2, paint.hull, 24);
  return mesh();
}

// 02 城内街区：草坪、白/蓝楼群、希腊废墟与树木
export function cityStreets() {
  const kit = workshop();
  const { radial, barrel, ball, box, mesh } = kit;
  const floor = CITY.R + CITY.tube - CITY.wall - 0.05;
  for (let k = 0; k < 28; k++) {
    const a = k / 28 * Math.PI * 2;
    radial(a, floor - 0.012, 0, 0.04, 0.26, 0.28, paint.lawn);
  }
  const blocks = [
    [0.18, 0.16, 0.1, paint.white], [0.42, 0.14, 0.11, paint.blue],
    [0.78, 0.13, 0.09, paint.white], [1.05, 0.17, 0.1, paint.blue],
    [1.38, 0.14, 0.1, paint.white], [1.72, 0.16, 0.11, paint.blue],
    [2.05, 0.13, 0.09, paint.white], [2.42, 0.17, 0.11, paint.blue],
    [2.78, 0.14, 0.1, paint.white], [3.15, 0.16, 0.1, paint.blue],
    [4.55, 0.14, 0.1, paint.white], [4.95, 0.16, 0.11, paint.blue],
    [5.28, 0.13, 0.09, paint.white], [5.62, 0.17, 0.1, paint.blue],
    [5.98, 0.14, 0.1, paint.white], [3.42, 0.15, 0.1, paint.white],
    [3.78, 0.13, 0.09, paint.blue], [4.12, 0.16, 0.1, paint.white]
  ];
  for (const [a, h, w, mat] of blocks) {
    radial(a, floor - h * 0.48, 0.02, h, w, w * 0.9, mat);
    radial(a, floor - h * 0.48, 0.02, h * 0.18, w * 1.08, 0.016, paint.rib);
  }
  const ruin = 0.38;
  radial(ruin, floor - 0.02, -0.02, 0.05, 0.34, 0.28, paint.stone);
  for (let i = 0; i < 5; i++) {
    const t = (i - 2) * 0.055;
    const [x, y] = polar(ruin, floor - 0.1);
    const tx = -Math.sin(ruin), ty = Math.cos(ruin);
    const h = 0.12 + (i % 3) * 0.05;
    barrel(x + tx * t, y + ty * t, -0.02 + h / 2, 0.022, h, paint.stone, 10);
    ball(new Vector3(x + tx * t, y + ty * t, -0.02 + h), 0.028, paint.vine, [1, 1, 0.6], 8);
  }
  {
    const [x, y] = polar(ruin, floor - 0.1);
    barrel(x, y, 0.01, 0.04, 0.022, paint.stone, 12);
    barrel(x, y, 0.05, 0.016, 0.07, paint.water, 10);
  }
  for (let k = 0; k < 16; k++) {
    const a = 0.1 + k * 0.39;
    const [x, y] = polar(a, floor - 0.08);
    barrel(x, y, -0.05, 0.012, 0.07, paint.bark, 6);
    ball(new Vector3(x, y, 0.02), 0.04, paint.tree, [1, 1, 0.85], 8);
  }
  return mesh();
}

// 03 长剑捞星环：水池、戴甲之手、长剑与星环
export function sculpture() {
  const kit = workshop();
  const { barrel, ball, strut, hoop, box, mesh } = kit;
  const [cx, cy] = polar(SCULPT.angle, SCULPT.radius);
  const z0 = SCULPT.z;
  barrel(cx, cy, z0, 0.16, 0.024, paint.stone, 20);
  barrel(cx, cy, z0 + 0.016, 0.13, 0.014, paint.water, 20);
  const hx = cx - 0.02, hy = cy - 0.02;
  ball(new Vector3(hx, hy, z0 + 0.055), 0.038, paint.armor, [1.2, 0.9, 1.05], 12);
  box(hx, hy, z0 + 0.03, 0.05, 0.038, 0.055, paint.armor);
  const tip = new Vector3(cx + 0.015, cy + 0.01, z0 + 0.34);
  const hilt = new Vector3(hx, hy, z0 + 0.07);
  strut(hilt, tip, 0.012, paint.blade, 8);
  box(hx, hy, z0 + 0.078, 0.072, 0.014, 0.014, paint.steel);
  const ringC = new Vector3(cx + 0.01, cy + 0.005, z0 + 0.2);
  hoop(ringC, 0.078, 0.011, paint.star, 28, 8);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    ball(new Vector3(ringC.x + Math.cos(a) * 0.078, ringC.y + Math.sin(a) * 0.078, ringC.z), 0.013, paint.star, [1, 1, 1], 8);
    ball(new Vector3(ringC.x + Math.cos(a) * 0.05, ringC.y + Math.sin(a) * 0.05, z0 + 0.06 + (i % 3) * 0.014), 0.006, paint.water, [1, 1, 1.5], 6);
  }
  return mesh();
}

// 04 环日加速器线圈：三个光洁厚环
export function accelerator() {
  const kit = workshop();
  const { add, hoop, barrel, ball, mesh } = kit;
  const [ox, oy, oz] = COIL.origin;
  for (let i = 0; i < 3; i++) {
    const x = ox - i * COIL.gap;
    const geo = new TorusGeometry(COIL.r, COIL.tube, 14, 64).rotateY(Math.PI / 2).translate(x, oy, oz);
    add(geo, paint.coil);
    add(new TorusGeometry(COIL.r, 0.012, 6, 48).rotateY(Math.PI / 2).translate(x, oy, oz), paint.coilDark);
    barrel(x, oy, oz - COIL.r - 0.08, 0.018, 0.1, paint.coilDark, 8);
    ball(new Vector3(x, oy, oz), 0.016, paint.beacon, [1, 1, 1], 8);
  }
  kit.strut(
    new Vector3(ox + 0.04, oy, oz),
    new Vector3(ox - 2 * COIL.gap - 0.04, oy, oz),
    0.006, paint.coilDark, 6
  );
  return mesh();
}

// 05 轴心太空港
export function spaceport() {
  const kit = workshop();
  const { barrel, hoop, ball, strut, box, mesh } = kit;
  barrel(0, 0, 0, HUB.r * 0.92, HUB.half * 2.2, paint.steel, 28);
  hoop(new Vector3(0, 0, HUB.half + 0.02), HUB.dock + 0.04, 0.012, paint.rib, 36, 6);
  hoop(new Vector3(0, 0, -HUB.half - 0.02), HUB.dock + 0.04, 0.012, paint.rib, 36, 6);
  barrel(0, 0, HUB.half + 0.05, HUB.dock, 0.04, paint.dark, 20);
  barrel(0, 0, -HUB.half - 0.05, HUB.dock, 0.04, paint.dark, 20);
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2;
    const [x, y] = polar(a, HUB.r * 0.7);
    ball(new Vector3(x, y, HUB.half + 0.04), 0.012, paint.beacon, [1, 1, 1], 8);
    strut(new Vector3(x, y, 0), new Vector3(x * 1.15, y * 1.15, 0), 0.01, paint.spoke, 6);
  }
  box(0.04, 0, HUB.half + 0.08, 0.06, 0.04, 0.03, paint.glass);
  return mesh();
}

// 06 反物质武器库：金黄弹链与收纳架，不含实验平台
export function armory() {
  const kit = workshop();
  const { radial, box, barrel, ball, mesh } = kit;
  const a = ARMORY.angle;
  const r = ARMORY.radius;
  radial(a, r, ARMORY.z - 0.06, 0.2, 0.32, 0.03, paint.dark);
  radial(a, r + 0.09, ARMORY.z, 0.03, 0.32, 0.16, paint.steel);
  radial(a, r, ARMORY.z + 0.09, 0.2, 0.32, 0.02, paint.rib);
  for (let row = 0; row < 3; row++) {
    for (let k = 0; k < 10; k++) {
      const t = (k - 4.5) * 0.026;
      const [x, y] = polar(a, r - 0.02);
      const tx = -Math.sin(a), ty = Math.cos(a);
      barrel(x + tx * t, y + ty * t, ARMORY.z - 0.02 + row * 0.034, 0.01, 0.03, paint.gold, 8);
    }
  }
  for (let k = 0; k < 3; k++) {
    const t = (k - 1) * 0.08;
    const [x, y] = polar(a, r - 0.08);
    const tx = -Math.sin(a), ty = Math.cos(a);
    box(x + tx * t, y + ty * t, ARMORY.z + 0.04, 0.014, 0.014, 0.14, paint.rifle);
    ball(new Vector3(x + tx * t, y + ty * t, ARMORY.z + 0.12), 0.012, paint.gold, [1, 1, 1], 6);
  }
  return mesh();
}

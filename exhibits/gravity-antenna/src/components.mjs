import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute,
  Quaternion, SphereGeometry, TorusGeometry, Vector3
} from 'three';
import { ANTENNA, BASE, CONTROL, GROUND, HALL, STRING, SUPPORT } from './layout.mjs';

const UP = new Vector3(0, 1, 0);
const X = new Vector3(1, 0, 0);
const SHELL = 0, SOLID = 1, MIRROR = 1.2, STRING_KIND = 2, GRASS = 3.2;
// finish = [reflectance, emission, kind]
export const paint = {
  mirror: [.86, .9, .94, .92, .04, MIRROR],
  liner: [.58, .62, .66, .4, 0, SOLID],
  hull: [.72, .76, .8, .55, 0, SOLID],
  steel: [.55, .6, .66, .62, 0, SOLID],
  dark: [.16, .18, .2, .28, 0, SOLID],
  bronze: [.72, .55, .32, .7, 0, SOLID],
  string: [.45, .85, 1, .2, .8, STRING_KIND],
  concrete: [.55, .52, .46, .22, 0, SOLID],
  rail: [.4, .46, .52, .5, 0, SOLID],
  glow: [.45, .78, .95, .3, .55, SOLID],
  soil: [.42, .32, .22, .12, 0, SOLID],
  rock: [.38, .34, .3, .16, 0, SOLID],
  mantle: [.46, .28, .2, .14, 0, SOLID],
  hall: [.62, .64, .66, .3, 0, SOLID],
  screen: [.35, .7, .85, .1, .7, SOLID],
  grass: [.28, .48, .22, .08, 0, GRASS],
  sand: [.62, .52, .34, .1, 0, SOLID],
  bunker: [.5, .54, .5, .35, 0, SOLID],
  door: [.22, .24, .26, .4, 0, SOLID]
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
  function barrel(x0, x1, r, mat, seg = 28, y = ANTENNA.y, z = 0) {
    add(new CylinderGeometry(r, r, x1 - x0, seg).rotateZ(-Math.PI / 2).translate((x0 + x1) / 2, y, z), mat);
  }
  function upright(x, y0, y1, r, mat, z = 0, seg = 16) {
    add(new CylinderGeometry(r, r, y1 - y0, seg).translate(x, (y0 + y1) / 2, z), mat);
  }
  function strut(a, b, r, mat, seg = 8) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function ring(center, normal, r, wire, mat, seg = 40, tube = 8) {
    const geometry = new TorusGeometry(r, wire, tube, seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
  }
  function ball(c, r, mat, scale = [1, 1, 1], seg = 16) {
    add(new SphereGeometry(1, seg, Math.ceil(seg * 0.6)).scale(r * scale[0], r * scale[1], r * scale[2]).translate(c.x, c.y, c.z), mat);
  }
  function disc(x, y, z, r, h, mat, seg = 48) {
    add(new CylinderGeometry(r, r, h, seg).translate(x, y, z), mat);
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
  return { add, box, barrel, upright, strut, ring, ball, disc, mesh };
}

// 01 镜面圆柱：两端封口的横卧圆柱，表面按原著做成光洁镜面，端面与箍环用金属。
export function shell() {
  const { barrel, ring, disc, mesh } = workshop();
  const { half, radius, y } = ANTENNA;
  barrel(-half, half, radius, paint.mirror, 64, y, 0);
  barrel(-half + 0.02, half - 0.02, radius - 0.012, paint.liner, 48, y, 0);
  for (const x of [-half, half]) {
    disc(x, y, 0, radius, 0.012, paint.steel, 48);
    ring(new Vector3(x, y, 0), X, radius, 0.008, paint.bronze, 48, 6);
  }
  for (const x of [-half * 0.66, 0, half * 0.66]) {
    ring(new Vector3(x, y, 0), X, radius + 0.002, 0.006, paint.steel, 64, 6);
  }
  return mesh();
}

// 02 简并态振动弦：真实直径只有几纳米，这里放大成沿轴线的细亮柱，两端有锚定座。
export function string() {
  const { barrel, disc, ring, mesh } = workshop();
  barrel(-STRING.half, STRING.half, STRING.radius, paint.string, 16);
  for (const x of [-STRING.half, STRING.half]) {
    disc(x, ANTENNA.y, 0, 0.028, 0.02, paint.bronze, 16);
    ring(new Vector3(x, ANTENNA.y, 0), X, 0.03, 0.004, paint.glow, 20, 6);
  }
  return mesh();
}

// 03 支撑与包裹：原著说天线绝大部分只是支撑和包裹超密弦的材料。环箍、纵梁与隔板为同人推演。
export function support() {
  const { barrel, ring, strut, box, mesh } = workshop();
  const { half, y } = ANTENNA;
  for (let i = 0; i < SUPPORT.rings; i++) {
    const x = -half * 0.86 + (i / (SUPPORT.rings - 1)) * half * 1.72;
    ring(new Vector3(x, y, 0), X, SUPPORT.outer, 0.012, paint.hull, 36, 6);
    ring(new Vector3(x, y, 0), X, SUPPORT.inner, 0.008, paint.steel, 28, 6);
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2;
      const inner = new Vector3(x, y + Math.cos(a) * SUPPORT.inner, Math.sin(a) * SUPPORT.inner);
      const outer = new Vector3(x, y + Math.cos(a) * SUPPORT.outer, Math.sin(a) * SUPPORT.outer);
      strut(inner, outer, 0.005, paint.bronze, 6);
    }
  }
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2 + 0.2;
    const y0 = y + Math.cos(a) * (SUPPORT.inner + SUPPORT.outer) / 2;
    const z0 = Math.sin(a) * (SUPPORT.inner + SUPPORT.outer) / 2;
    barrel(-half * 0.9, half * 0.9, 0.007, paint.steel, 8, y0, z0);
  }
  for (const x of [-0.7, 0.7]) box(x, y, 0, 0.018, SUPPORT.outer * 1.7, SUPPORT.outer * 1.7, paint.dark);
  return mesh();
}

// 04 悬浮基座：早期磁悬浮导轨与后来的反重力场环同时画出，对应原著里两代悬浮方式。
export function pylons() {
  const { box, disc, ring, upright, mesh } = workshop();
  disc(0, GROUND.y - 0.03, 0, GROUND.radius, 0.05, paint.sand, 56);
  disc(0, GROUND.y, 0.02, GROUND.radius * 0.78, 0.03, paint.grass, 48);
  for (const x of BASE.xs) {
    box(x, BASE.height / 2, 0, BASE.width, BASE.height, BASE.depth, paint.concrete);
    box(x, BASE.height + 0.012, 0, BASE.width * 0.86, 0.02, BASE.depth * 0.78, paint.rail);
    ring(new Vector3(x, BASE.height + 0.03, 0), UP, 0.16, 0.012, paint.glow, 32, 6);
    for (const z of [-0.2, 0.2]) upright(x, BASE.height, ANTENNA.y - ANTENNA.radius - 0.01, 0.025, paint.steel, z, 10);
  }
  box(0, 0.035, 0, BASE.xs[1] - BASE.xs[0] + BASE.width, 0.03, 0.08, paint.rail);
  return mesh();
}

// 05 地下设施：后期天线与设备移入地层。地层分层、竖井与舱室布置为同人推演；深度关系只作示意。
export function underground() {
  const { box, upright, mesh } = workshop();
  const { x0, x1, y0, y1, z0, z1 } = HALL;
  const cx = (x0 + x1) / 2;
  const wall = 0.07;
  // Earth shell open toward +z, so the hall reads in the whole view and in section.
  box(cx, (y0 + y1) / 2, z0 - wall / 2, x1 - x0 + wall * 2, y1 - y0, wall, paint.soil);
  box(x0 - wall / 2, (y0 + y1) / 2, (z0 + z1) / 2, wall, y1 - y0, z1 - z0, paint.soil);
  box(x1 + wall / 2, (y0 + y1) / 2, (z0 + z1) / 2, wall, y1 - y0, z1 - z0, paint.rock);
  box(cx, y0 - 0.03, (z0 + z1) / 2, x1 - x0 + wall * 2, 0.08, z1 - z0 + wall, paint.mantle);
  box(cx, y0 + 0.05, (z0 + z1) / 2, x1 - x0, 0.1, z1 - z0, paint.rock);
  box(cx, y1 + 0.01, (z0 + z1) / 2 - 0.04, x1 - x0 + wall * 2, 0.04, z1 - z0, paint.concrete);
  box(cx, y0 + 0.14, (z0 + z1) / 2, x1 - x0 - 0.04, 0.025, z1 - z0 - 0.04, paint.hall);
  box(cx, (y0 + y1) / 2 + 0.02, z0 + 0.03, x1 - x0 - 0.06, y1 - y0 - 0.16, 0.025, paint.hall);
  for (const x of [-0.28, 0, 0.28]) {
    box(x, y0 + 0.26, z0 + 0.14, 0.16, 0.1, 0.08, paint.dark);
    box(x, y0 + 0.32, z0 + 0.1, 0.12, 0.045, 0.012, paint.screen);
  }
  upright(0.38, y1, GROUND.y + 0.05, 0.04, paint.steel, 0.22, 12);
  box(0.38, GROUND.y + 0.06, 0.22, 0.12, 0.02, 0.12, paint.concrete);
  return mesh();
}

// 06 发射控制中心：执剑人启动广播的地面一侧示意。钢门、值班台与天线馈线为同人推演。
export function control() {
  const { box, upright, ball, strut, mesh } = workshop();
  const { x, y, z, size: [sx, sy, sz] } = CONTROL;
  box(x, y, z, sx, sy, sz, paint.bunker);
  box(x, y + sy / 2 + 0.015, z, sx + 0.04, 0.03, sz + 0.04, paint.concrete);
  box(x - sx / 2 - 0.01, y, z, 0.02, sy * 0.62, sz * 0.42, paint.door);
  box(x, y + 0.02, z + sz / 2 + 0.006, sx * 0.55, 0.05, 0.012, paint.screen);
  box(x + 0.04, 0.05, z, 0.1, 0.04, 0.08, paint.dark);
  upright(x - 0.08, y + sy / 2, y + sy / 2 + 0.16, 0.008, paint.steel, z, 8);
  ball(new Vector3(x - 0.08, y + sy / 2 + 0.18, z), 0.02, paint.glow, [1, 0.6, 1], 10);
  strut(new Vector3(x - sx / 2, y, z - 0.04), new Vector3(ANTENNA.half * 0.72, ANTENNA.y - 0.02, 0.02), 0.008, paint.rail, 6);
  return mesh();
}

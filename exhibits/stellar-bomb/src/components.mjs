import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, LatheGeometry,
  Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3
} from 'three';
import { ARM, CASING, CORE, ENGINE, FILM, RECEIVER } from './layout.mjs';

const UP = new Vector3(0, 1, 0), X = new Vector3(1, 0, 0);
const SHELL = 0, SOLID = 1, BEACON = 2;
// [r, g, b, reflectance, emission, kind]; kind: 0 thin shell, 1 solid,
// 2 cradle beacon (solid, dims once the bomb goes off).
export const paint = {
  graphite: [.2, .22, .26, .5, 0, SHELL],
  gold: [.88, .7, .38, .8, 0, SOLID],
  goldShell: [.86, .7, .42, .7, 0, SHELL],
  steel: [.56, .6, .66, .6, 0, SOLID],
  pearl: [.84, .86, .88, .45, 0, SOLID],
  gun: [.28, .31, .36, .5, 0, SOLID],
  dark: [.1, .11, .14, .3, 0, SOLID],
  convect: [.95, .5, .22, .3, .35, SOLID],
  radiate: [1, .76, .36, .3, .55, SOLID],
  star: [1, .95, .78, .2, 1, SOLID],
  channel: [.7, .55, 1, .2, .7, SOLID],
  fuel: [.5, .72, .78, .5, .15, SOLID],
  plasma: [.45, .75, 1, .2, .95, SOLID],
  beacon: [1, .3, .26, .2, .9, BEACON],
  warning: [.95, .78, .2, .4, .1, SOLID]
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
  function box(c, size, mat, q) {
    const geometry = new BoxGeometry(...size);
    if (q) geometry.applyQuaternion(q);
    add(geometry.translate(c.x, c.y, c.z), mat);
  }
  // Upright cylinder from y0 to y1 at (x, z).
  function column(y0, y1, r0, r1, mat, seg = 24, x = 0, z = 0) {
    add(new CylinderGeometry(r1, r0, y1 - y0, seg).translate(x, (y0 + y1) / 2, z), mat);
  }
  function strut(a, b, r, mat, seg = 8) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function hoop(center, normal, r, wire, mat, seg = 48, tube = 6) {
    const geometry = new TorusGeometry(r, wire, tube, seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
  }
  function ball(c, r, mat, seg = 18) {
    add(new SphereGeometry(r, seg, Math.ceil(seg * 0.6)).translate(c.x, c.y, c.z), mat);
  }
  // Thin surface of revolution about y from [y, r] pairs listed bottom to top.
  function spin(profile, segments, mat) {
    add(new LatheGeometry(profile.map(([y, r]) => new Vector2(r, y)), segments), mat);
  }
  // Square lattice beam from a to b with zig-zag bracing.
  function truss(a, b, w, mat, bays = 5) {
    const d = new Vector3().subVectors(b, a).normalize();
    const u = new Vector3(0, 0, 1).cross(d).normalize().multiplyScalar(w);
    const v = new Vector3(0, 0, 1).multiplyScalar(w);
    const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([s, t]) => u.clone().multiplyScalar(s).addScaledVector(v, t));
    const at = (k, c) => a.clone().lerp(b, k / bays).add(corners[c]);
    for (let c = 0; c < 4; c++) strut(at(0, c), at(bays, c), 0.012, mat, 6);
    for (let k = 0; k < bays; k++) {
      for (let c = 0; c < 4; c++) strut(at(k + (c % 2), c), at(k + 1 - (c % 2), (c + 1) % 4), 0.007, mat, 5);
    }
    for (let k = 0; k <= bays; k++) {
      for (let c = 0; c < 4; c++) strut(at(k, c), at(k, (c + 1) % 4), 0.007, mat, 5);
    }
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
  return { add, box, column, strut, hoop, ball, spin, truss, mesh };
}

// 01 油膜物质：包裹整颗氢弹的透明实心球体（单独的薄膜着色器）
export function film() {
  const geometry = new SphereGeometry(FILM.radius, 112, 72);
  geometry.computeBoundingSphere();
  return geometry;
}

// 02 恒星型氢弹弹体：石墨色圆柱壳、两端穹顶、金色箍环、纵向加强筋与舱盖板
export function casing() {
  const { add, box, column, hoop, mesh } = workshop();
  const { radius: r, half, dome } = CASING;
  column(-half, half, r, r, paint.graphite, 40);
  for (const s of [1, -1]) {
    const cap = new SphereGeometry(r, 40, 10, 0, Math.PI * 2, s > 0 ? 0 : Math.PI / 2, Math.PI / 2)
      .scale(1, dome / r, 1).translate(0, s * half, 0);
    add(cap, paint.graphite);
  }
  for (const y of [-0.56, -0.2, 0.2, 0.56]) hoop(new Vector3(0, y, 0), UP, r + 0.004, 0.012, paint.gold, 48, 6);
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) / 8 * Math.PI * 2;
    const q = new Quaternion().setFromAxisAngle(UP, -a);
    box(new Vector3(Math.cos(a) * (r + 0.004), 0, Math.sin(a) * (r + 0.004)), [0.014, 1.2, 0.03], paint.steel, q);
  }
  const front = new Quaternion().setFromAxisAngle(UP, -Math.PI / 2 + 0.3);
  const at = a => new Vector3(Math.cos(a) * (r + 0.006), 0, Math.sin(a) * (r + 0.006));
  box(at(Math.PI / 2 - 0.3).setY(0.38), [0.012, 0.1, 0.09], paint.warning, front);
  box(at(Math.PI / 2 - 0.3).setY(-0.38), [0.012, 0.1, 0.09], paint.gun, front);
  return mesh();
}

// 03 恒星结构聚变芯：三层同心球（对流层、辐射层、核心）、两端裂变触发器、辐射通道、聚变燃料环与支撑盘
export function core() {
  const { ball, column, hoop, mesh } = workshop();
  const [outer, mid, inner] = CORE.shells;
  ball(new Vector3(), outer, paint.convect, 40);
  ball(new Vector3(), mid, paint.radiate, 32);
  ball(new Vector3(), inner, paint.star, 24);
  hoop(new Vector3(), UP, 0.172, 0.018, paint.fuel, 48, 10);
  for (const s of [1, -1]) {
    ball(new Vector3(0, s * CORE.primary, 0), CORE.trigger, paint.gun, 28);
    hoop(new Vector3(0, s * CORE.primary, 0), UP, CORE.trigger + 0.012, 0.014, paint.gold, 32, 6);
    column(s > 0 ? outer - 0.01 : -CORE.primary + CORE.trigger - 0.01, s > 0 ? CORE.primary - CORE.trigger + 0.01 : -outer + 0.01, 0.032, 0.032, paint.channel, 16);
    column(s * CORE.disc - 0.008, s * CORE.disc + 0.008, 0.185, 0.185, paint.dark, 36);
  }
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2;
    column(-0.25, 0.25, 0.012, 0.012, paint.steel, 8, Math.cos(a) * 0.165, Math.sin(a) * 0.165);
  }
  return mesh();
}

// 04 等离子发动机：穿过油膜的推力杆、贴合球面的安装环、发动机舱、喷口钟罩、等离子环与四台姿控喷口
export function engine() {
  const { box, column, hoop, ball, spin, mesh } = workshop();
  const e = ENGINE;
  column(e.collar + 0.02, e.rod - 0.005, 0.035, 0.035, paint.gun, 16);
  column(e.body, e.collar + 0.025, 0.17, 0.15, paint.pearl, 40);
  hoop(new Vector3(0, e.body + 0.004, 0), UP, 0.168, 0.01, paint.gold, 48);
  column(e.throat, e.body, 0.085, 0.1, paint.steel, 32);
  spin([[e.exit, 0.125], [e.exit + 0.05, 0.1], [e.throat - 0.06, 0.072], [e.throat, 0.06]], 40, paint.goldShell);
  hoop(new Vector3(0, e.throat - 0.025, 0), UP, 0.06, 0.012, paint.plasma, 32, 8);
  ball(new Vector3(0, e.exit + 0.04, 0), 0.04, paint.plasma, 16);
  for (let k = 0; k < 4; k++) {
    const a = (k + 0.5) / 4 * Math.PI * 2;
    const c = new Vector3(Math.cos(a) * 0.175, e.body - 0.02, Math.sin(a) * 0.175);
    box(c, [0.04, 0.05, 0.04], paint.gun, new Quaternion().setFromAxisAngle(UP, -a));
    column(c.y - 0.05, c.y - 0.025, 0.016, 0.01, paint.steel, 10, c.x, c.z);
  }
  return mesh();
}

// 05 摇篮信号接收器：穿过油膜的信号电缆、极区安装环、天线桅杆、抛物面天线与馈源、三根鞭状天线、维持信号指示灯
export function receiver() {
  const { add, column, strut, hoop, ball, mesh } = workshop();
  const r = RECEIVER;
  column(r.rod + 0.005, r.collar - 0.02, 0.025, 0.025, paint.gun, 16);
  column(r.collar - 0.02, r.collar + 0.04, 0.14, 0.12, paint.pearl, 36);
  hoop(new Vector3(0, r.collar + 0.036, 0), UP, 0.12, 0.008, paint.gold, 40);
  column(r.collar + 0.04, r.mast, 0.03, 0.025, paint.steel, 16);
  const dish = Array.from({ length: 9 }, (_, k) => {
    const x = 0.17 * k / 8;
    return new Vector2(x, r.mast + x * x * 2.4);
  });
  add(new LatheGeometry(dish, 40), paint.goldShell);
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * Math.PI * 2 + 0.4;
    strut(new Vector3(Math.cos(a) * 0.14, r.mast + 0.047, Math.sin(a) * 0.14), new Vector3(0, r.mast + 0.13, 0), 0.004, paint.steel, 5);
    const foot = new Vector3(Math.cos(a + 1) * 0.11, r.collar + 0.03, Math.sin(a + 1) * 0.11);
    strut(foot, foot.clone().add(new Vector3(Math.cos(a + 1) * 0.12, 0.2, Math.sin(a + 1) * 0.12)), 0.005, paint.steel, 5);
  }
  ball(new Vector3(0, r.mast + 0.13, 0), 0.018, paint.gun, 12);
  ball(new Vector3(0.1, r.collar + 0.05, 0.06), 0.022, paint.beacon, 14);
  return mesh();
}

// 06 释放机械臂：三指夹爪（指节与夹垫）、掌盘、腕节、两段桁架臂与肘关节
export function arm() {
  const { column, strut, hoop, ball, box, truss, add, mesh } = workshop();
  const a = ARM;
  const tipR = FILM.radius + 0.03;
  const tip = new Vector2(-Math.cos(a.grip) * tipR, Math.sin(a.grip) * tipR);
  for (const t of a.fingers) {
    const dir = new Vector3(0, Math.cos(t), Math.sin(t));
    const p = (x, r) => new Vector3(x, 0, 0).addScaledVector(dir, r);
    const root = p(a.palm + 0.02, 0.2), knuckle = p(...a.knuckle), end = p(tip.x, tip.y);
    strut(root, knuckle, 0.026, paint.pearl, 10);
    strut(knuckle, end, 0.02, paint.pearl, 10);
    ball(knuckle, 0.036, paint.gun, 14);
    ball(end, 0.03, paint.gold, 12);
  }
  add(new CylinderGeometry(0.24, 0.22, 0.1, 36).rotateZ(Math.PI / 2).translate(a.palm - 0.05, 0, 0), paint.pearl);
  hoop(new Vector3(a.palm - 0.002, 0, 0), X, 0.2, 0.01, paint.gold, 40);
  add(new CylinderGeometry(0.1, 0.12, a.palm - 0.1 - a.wrist, 24).rotateZ(Math.PI / 2).translate((a.palm - 0.1 + a.wrist) / 2, 0, 0), paint.gun);
  const wrist = new Vector3(a.wrist, 0, 0), elbow = new Vector3(...a.elbow, 0), end = new Vector3(...a.end, 0);
  ball(wrist, 0.1, paint.steel, 20);
  truss(wrist, elbow, 0.07, paint.gold, 5);
  ball(elbow, 0.11, paint.steel, 20);
  truss(elbow, end, 0.07, paint.gold, 4);
  box(end, [0.2, 0.05, 0.2], paint.gun);
  column(end.y - 0.1, end.y - 0.025, 0.05, 0.05, paint.dark, 16, end.x, 0);
  return mesh();
}

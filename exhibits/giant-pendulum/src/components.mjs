import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, IcosahedronGeometry, LatheGeometry,
  Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3
} from 'three';
import {
  AMPLITUDE, BOB, BRIDGE, HALL, PIVOT, PLINTH, STONE, TOWER, WINCH, towerHalf
} from './layout.mjs';

const UP = new Vector3(0, 1, 0);
const PLAIN = 0, MIRROR = 1, STONY = 2, LAMP = 3, COIL = 4;
// [r, g, b, 反射率, 薄壳(1)/实心(0), 材质种类]
export const paint = {
  steel: [.5, .54, .6, .55, 0, PLAIN],
  darkSteel: [.24, .27, .32, .45, 0, PLAIN],
  iron: [.34, .33, .34, .35, 0, PLAIN],
  brass: [.86, .66, .36, .7, 0, PLAIN],
  mirror: [.96, .97, 1, 1, 1, MIRROR],
  mirrorSolid: [.92, .94, 1, 1, 0, MIRROR],
  ballast: [.3, .3, .34, .3, 0, PLAIN],
  granite: [.5, .47, .44, .1, 0, STONY],
  darkGranite: [.34, .32, .31, .1, 0, STONY],
  sandstone: [.62, .5, .36, .05, 0, STONY],
  rope: [.52, .4, .26, .05, 0, PLAIN],
  wood: [.32, .22, .15, .1, 0, PLAIN],
  cable: [.82, .86, .92, .8, 0, PLAIN],
  red: [1, .16, .1, .3, 0, LAMP],
  amber: [1, .72, .32, .3, 0, LAMP],
  coil: [.72, .42, .22, .6, 0, COIL],
  cabinet: [.2, .24, .3, .35, 0, PLAIN]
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
  // 以两点之间的范围给出的长方体
  function slab(x0, x1, y0, y1, z0, z1, mat) {
    box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, mat);
  }
  function strut(a, b, r, mat, seg = 6, r1 = r) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r1, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function ring(center, normal, r, wire, mat, seg = 32, tube = 6, arc = Math.PI * 2) {
    const geometry = new TorusGeometry(r, wire, tube, seg, arc)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
  }
  function ball(c, r, mat, seg = 16) {
    add(new SphereGeometry(r, seg, Math.ceil(seg * 0.6)).translate(c.x, c.y, c.z), mat);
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
  return { add, box, slab, strut, ring, ball, mesh };
}

const v = (x, y, z) => new Vector3(x, y, z);

// 01 金属双塔：四条外凸塔腿、逐层横杆与交叉斜撑、塔脚拱券、两层观景平台与塔顶机房
function lattice(kit, cx) {
  const { strut, slab, ring } = kit;
  const n = TOWER.levels, corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  const heights = Array.from({ length: n + 1 }, (_, k) => TOWER.base + (TOWER.top - TOWER.base) * Math.pow(k / n, 1.15));
  const at = (k, c) => {
    const y = heights[k], h = towerHalf(y);
    return v(cx + corners[c][0] * h, y, corners[c][1] * h);
  };
  for (let k = 0; k < n; k++) {
    const thick = 0.022 - 0.012 * k / n;
    for (let c = 0; c < 4; c++) {
      const d = (c + 1) % 4;
      strut(at(k, c), at(k + 1, c), thick, paint.steel, 6, thick * 0.9);
      strut(at(k, c), at(k + 1, d), 0.0045, paint.darkSteel, 4);
      strut(at(k, d), at(k + 1, c), 0.0045, paint.darkSteel, 4);
      strut(at(k + 1, c), at(k + 1, d), 0.007, paint.steel, 5);
    }
  }
  for (let c = 0; c < 4; c++) strut(at(0, c), at(0, (c + 1) % 4), 0.01, paint.steel, 5);
  // 塔脚拱券：每个立面一道半圆拱
  const yc = TOWER.base + 0.1, r = towerHalf(yc) - 0.01;
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const h = towerHalf(yc);
    const center = v(cx + nx * h, yc, nz * h);
    ring(center, v(nx, 0, nz), r, 0.012, paint.steel, 24, 5, Math.PI);
  }
  // 两层观景平台（带护栏）
  for (const k of [3, 7]) {
    const y = heights[k], h = towerHalf(y) + 0.035;
    slab(cx - h, cx + h, y - 0.012, y + 0.008, -h, h, paint.darkSteel);
    for (let c = 0; c < 4; c++) {
      const a = v(cx + corners[c][0] * h, y + 0.04, corners[c][1] * h);
      const b = v(cx + corners[(c + 1) % 4][0] * h, y + 0.04, corners[(c + 1) % 4][1] * h);
      strut(a, b, 0.004, paint.steel, 4);
    }
  }
  // 塔顶机房与短尖塔
  const top = TOWER.top;
  slab(cx - 0.11, cx + 0.11, top - 0.02, BRIDGE.high + 0.02, -0.11, 0.11, paint.darkSteel);
  slab(cx - 0.125, cx + 0.125, BRIDGE.high + 0.02, BRIDGE.high + 0.04, -0.125, 0.125, paint.steel);
  strut(v(cx, BRIDGE.high + 0.04, 0), v(cx, BRIDGE.high + 0.24, 0), 0.03, paint.steel, 8, 0.002);
  kit.ball(v(cx, BRIDGE.high + 0.07, 0), 0.025, paint.amber, 10);
}

export function towers() {
  const kit = workshop();
  lattice(kit, -TOWER.x);
  lattice(kit, TOWER.x);
  return kit.mesh();
}

// 02 天桥与摆轴：上下弦杆、竖杆与斜腹杆、桥面板，中部两块吊板夹着水平摆轴
export function bridge() {
  const kit = workshop();
  const { slab, strut, add } = kit;
  const { span, low, high, depth } = BRIDGE, c = 0.016;
  for (const y of [low, high]) {
    for (const z of [-depth, depth]) slab(-span, span, y - c, y + c, z - c, z + c, paint.steel);
  }
  const bays = 14;
  for (let k = 0; k <= bays; k++) {
    const x = -span + 2 * span * k / bays;
    for (const z of [-depth, depth]) {
      strut(v(x, low, z), v(x, high, z), 0.006, paint.darkSteel, 4);
      if (k < bays) {
        const x1 = x + 2 * span / bays;
        strut(k % 2 ? v(x, low, z) : v(x, high, z), k % 2 ? v(x1, high, z) : v(x1, low, z), 0.006, paint.darkSteel, 4);
      }
    }
    strut(v(x, low, -depth), v(x, low, depth), 0.005, paint.darkSteel, 4);
  }
  slab(-span, span, high + c, high + c + 0.012, -depth - 0.03, depth + 0.03, paint.darkSteel);
  // 桥面护栏
  for (const z of [-depth - 0.028, depth + 0.028]) {
    strut(v(-span, high + 0.07, z), v(span, high + 0.07, z), 0.004, paint.steel, 4);
    for (let k = 0; k <= 12; k++) {
      const x = -span + 2 * span * k / 12;
      strut(v(x, high + c, z), v(x, high + 0.07, z), 0.003, paint.steel, 4);
    }
  }
  // 摆轴支座：两块吊板与贯通的水平摆轴
  for (const x of [-0.1, 0.1]) slab(x - 0.014, x + 0.014, PIVOT.y - 0.06, low - c, -0.075, 0.075, paint.darkSteel);
  slab(-0.13, 0.13, low - c - 0.02, low - c, -0.1, 0.1, paint.steel);
  add(new CylinderGeometry(0.022, 0.022, 0.26, 16).rotateZ(Math.PI / 2).translate(0, PIVOT.y, 0), paint.brass);
  for (const x of [-0.125, 0.125]) {
    add(new CylinderGeometry(0.04, 0.04, 0.014, 20).rotateZ(Math.PI / 2).translate(x, PIVOT.y, 0), paint.brass);
  }
  return kit.mesh();
}

// 镜面流线体的半径剖面（z 为长轴方向）
export function bobRadius(z, scale = 1) {
  const t = Math.min(1, Math.abs(z) / (BOB.length * scale));
  return BOB.radius * scale * Math.pow(Math.max(0, 1 - t * t), 0.62);
}
function spindle(scale, rings = 40) {
  const points = Array.from({ length: rings + 1 }, (_, k) => {
    const z = -BOB.length * scale + 2 * BOB.length * scale * k / rings;
    return new Vector2(bobRadius(z, scale), z);
  });
  // LatheGeometry 绕 y 轴旋转；再转到 z 轴并移到摆锤中心
  return new LatheGeometry(points, 56).rotateX(Math.PI / 2).translate(0, BOB.y, 0);
}

// 03 镜面摆锤与悬缆：电镀镜面壳、内部配重核与隔框、中心拉杆、顶部缆座与绕摆轴的轮毂
export function pendulum() {
  const kit = workshop();
  const { add, strut, ring } = kit;
  add(spindle(1), paint.mirror);
  add(spindle(0.5, 24), paint.ballast);
  for (const z of [-0.7, -0.35, 0.35, 0.7].map(f => f * BOB.length)) {
    const r = bobRadius(z) - 0.006;
    add(new CylinderGeometry(r, r, 0.012, 40).rotateX(Math.PI / 2).translate(0, BOB.y, z), paint.darkSteel);
  }
  ring(v(0, BOB.y, 0), v(0, 0, 1), BOB.radius - 0.014, 0.008, paint.brass, 40);
  strut(v(0, BOB.y + 0.04, 0), v(0, BOB.y + BOB.radius + 0.012, 0), 0.016, paint.darkSteel, 10);
  // 缆座、悬缆与摆轴轮毂
  const top = BOB.y + BOB.radius;
  strut(v(0, top - 0.01, 0), v(0, top + 0.05, 0), 0.03, paint.mirrorSolid, 16, 0.012);
  strut(v(0, top + 0.04, 0), v(0, PIVOT.y - 0.03, 0), 0.006, paint.cable, 6);
  add(new CylinderGeometry(0.036, 0.036, 0.15, 20).rotateZ(Math.PI / 2).translate(0, PIVOT.y, 0), paint.steel);
  strut(v(0, PIVOT.y - 0.075, 0), v(0, PIVOT.y - 0.02, 0), 0.018, paint.steel, 10, 0.03);
  return kit.mesh();
}

// 04 高架绞车：混凝土基础、四腿格构塔、塔顶绞车房与卷筒、斜伸吊臂、滑轮、细缆和吊钩
export function winch() {
  const kit = workshop();
  const { slab, strut, add, ring, box } = kit;
  const z = WINCH.z, base = 0.06, top = WINCH.top;
  slab(-0.22, 0.22, 0, base, z - 0.22, z + 0.22, paint.darkGranite);
  const half = y => 0.14 - 0.06 * (y - base) / (top - base);
  const n = 7, corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  const at = (k, c) => {
    const y = base + (top - base) * k / n, h = half(y);
    return v(corners[c][0] * h, y, z + corners[c][1] * h);
  };
  for (let k = 0; k < n; k++) {
    for (let c = 0; c < 4; c++) {
      const d = (c + 1) % 4;
      strut(at(k, c), at(k + 1, c), 0.012, paint.steel, 6);
      strut(at(k, c), at(k + 1, d), 0.004, paint.darkSteel, 4);
      strut(at(k, d), at(k + 1, c), 0.004, paint.darkSteel, 4);
      strut(at(k + 1, c), at(k + 1, d), 0.005, paint.steel, 4);
    }
  }
  // 绞车房与卷筒
  slab(-0.13, 0.13, top, top + 0.17, z - 0.13, z + 0.1, paint.cabinet);
  slab(-0.145, 0.145, top + 0.17, top + 0.19, z - 0.145, z + 0.115, paint.darkSteel);
  add(new CylinderGeometry(0.055, 0.055, 0.2, 24).rotateZ(Math.PI / 2).translate(0, top + 0.085, z + 0.15), paint.brass);
  for (const x of [-0.11, 0.11]) {
    add(new CylinderGeometry(0.075, 0.075, 0.02, 24).rotateZ(Math.PI / 2).translate(x, top + 0.085, z + 0.15), paint.darkSteel);
  }
  box(0, top + 0.12, z - 0.03, 0.08, 0.03, 0.12, paint.amber);
  // 吊臂与滑轮
  const [sy, sz] = WINCH.sheave;
  const tip = v(0, sy, sz);
  for (const x of [-0.07, 0.07]) {
    strut(v(x, top + 0.17, z + 0.06), tip.clone().setX(x * 0.25), 0.01, paint.steel, 6);
    strut(v(x, top + 0.02, z + 0.1), tip.clone().setX(x * 0.25), 0.008, paint.steel, 6);
  }
  ring(tip, v(1, 0, 0), 0.035, 0.009, paint.brass, 24);
  add(new CylinderGeometry(0.01, 0.01, 0.06, 10).rotateZ(Math.PI / 2).translate(0, sy, sz), paint.darkSteel);
  strut(v(0, sy - 0.035, sz), v(0, WINCH.hook + 0.03, sz), 0.0035, paint.cable, 5);
  slab(-0.022, 0.022, WINCH.hook - 0.01, WINCH.hook + 0.03, sz - 0.018, sz + 0.018, paint.darkSteel);
  ring(v(0, WINCH.hook - 0.03, sz), v(1, 0, 0), 0.02, 0.006, paint.steel, 16, 5, Math.PI * 1.5);
  return kit.mesh();
}

// 05 纪念碑基座：两级石台、中央机房的四壁与顶板（观测平台）、地下电磁驱动线圈与储能柜、
// 平台上的刻度带、护栏和动力开关台
export function plinth() {
  const kit = workshop();
  const { slab, strut, add, ring, box } = kit;
  const { x: px, z: pz, low, top } = PLINTH;
  slab(-px, px, 0, low, -pz, pz, paint.darkGranite);
  slab(-px + 0.08, px - 0.08, low, top, -pz + 0.08, pz - 0.08, paint.granite);
  const { x, z, wall, floor, ceiling, deck } = HALL;
  slab(-x, x, floor, ceiling, z - wall, z, paint.granite);
  slab(-x, x, floor, ceiling, -z, -z + wall, paint.granite);
  slab(x - wall, x, floor, ceiling, -z + wall, z - wall, paint.granite);
  slab(-x, -x + wall, floor, ceiling, -z + wall, z - wall, paint.granite);
  slab(-x - 0.04, x + 0.04, ceiling, deck, -z - 0.04, z + 0.04, paint.darkGranite);
  // 前壁铭牌
  slab(-0.3, 0.3, 0.15, 0.24, z, z + 0.008, paint.brass);
  // 驱动线圈：沿摆锤最低点下方排成一列
  for (let k = -2; k <= 2; k++) {
    const cz = k * 0.13;
    add(new CylinderGeometry(0.045, 0.05, 0.1, 20).translate(0, floor + 0.05, cz), paint.iron);
    for (const y of [floor + 0.03, floor + 0.055, floor + 0.08]) ring(v(0, y, cz), UP, 0.052, 0.008, paint.coil, 24);
    add(new CylinderGeometry(0.018, 0.018, 0.04, 12).translate(0, floor + 0.12, cz), paint.coil);
  }
  // 储能柜与导线
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      slab(sx * 0.3 - 0.09, sx * 0.3 + 0.09, floor, floor + 0.15, sz * 0.55 - 0.13, sz * 0.55 + 0.13, paint.cabinet);
      box(sx * 0.3 - sx * 0.092, floor + 0.11, sz * 0.55, 0.004, 0.02, 0.18, paint.amber);
      strut(v(sx * 0.21, floor + 0.13, sz * 0.5), v(0.02 * sx, floor + 0.12, sz * 0.26), 0.006, paint.coil, 5);
    }
  }
  // 平台刻度带：标出摆锤投影划过的路径
  for (const sx of [-0.2, 0.2]) {
    slab(sx - 0.012, sx + 0.012, deck, deck + 0.004, -z + 0.06, z - 0.06, paint.brass);
    for (let k = -8; k <= 8; k++) {
      const long = k % 4 === 0 ? 0.05 : 0.028;
      slab(sx - long / 2, sx + long / 2, deck, deck + 0.006, k * 0.1 - 0.004, k * 0.1 + 0.004, paint.brass);
    }
  }
  // 护栏
  const ex = x + 0.02, ez = z + 0.02, rail = deck + 0.06;
  const corners = [v(-ex, rail, -ez), v(ex, rail, -ez), v(ex, rail, ez), v(-ex, rail, ez)];
  for (let c = 0; c < 4; c++) {
    const a = corners[c], b = corners[(c + 1) % 4];
    strut(a, b, 0.005, paint.steel, 5);
    const steps = Math.round(a.distanceTo(b) / 0.14);
    for (let k = 0; k < steps; k++) {
      const p = a.clone().lerp(b, k / steps);
      strut(v(p.x, deck, p.z), p, 0.004, paint.steel, 4);
    }
  }
  // 动力开关台：斜面控制台与红色开关座（拨杆单独成网格）
  slab(-0.48, -0.36, deck, deck + 0.09, 0.62, 0.74, paint.cabinet);
  add(new BoxGeometry(0.14, 0.012, 0.15).rotateX(-0.5).translate(-0.42, deck + 0.1, 0.68), paint.darkSteel);
  box(-0.42, deck + 0.112, 0.68, 0.05, 0.02, 0.05, paint.red);
  return kit.mesh();
}

// 开关拨杆：以开关座为轴，开启时向前扳下
export const LEVER = { at: [-0.42, HALL.deck + 0.12, 0.68], on: -0.75, off: 0.55 };
export function lever() {
  const kit = workshop();
  kit.strut(v(0, 0, 0), v(0, 0.07, 0), 0.007, paint.steel, 6);
  kit.ball(v(0, 0.075, 0), 0.014, paint.red, 12);
  return kit.mesh().translate(...LEVER.at);
}

// 06 朝歌石摆对照模型：展台、两座细高石塔与石梁（静止部分）
export function stoneFrame() {
  const kit = workshop();
  const { slab, add } = kit;
  const { x, z, pivot, gap } = STONE;
  slab(x - 0.36, x + 0.36, 0, 0.05, z - 0.22, z + 0.22, paint.wood);
  slab(x - 0.34, x + 0.34, 0.05, 0.06, z - 0.2, z + 0.2, paint.darkGranite);
  for (const s of [-1, 1]) {
    const cx = x + s * gap;
    const courses = 7;
    for (let k = 0; k < courses; k++) {
      const y0 = 0.06 + (pivot - 0.06) * k / courses, y1 = 0.06 + (pivot - 0.06) * (k + 1) / courses;
      const w0 = 0.05 - 0.016 * k / courses, w1 = 0.05 - 0.016 * (k + 1) / courses;
      add(new CylinderGeometry(w1 * Math.SQRT2, w0 * Math.SQRT2, y1 - y0 - 0.004, 4).rotateY(Math.PI / 4)
        .translate(cx, (y0 + y1) / 2, z), k % 2 ? paint.sandstone : paint.granite);
    }
  }
  slab(x - gap - 0.06, x + gap + 0.06, pivot, pivot + 0.05, z - 0.045, z + 0.045, paint.sandstone);
  slab(x - gap - 0.045, x + gap + 0.045, pivot + 0.05, pivot + 0.07, z - 0.035, z + 0.035, paint.granite);
  return kit.mesh();
}

// 石摆摆动部分：一大束绳索与粗糙巨石，跟随主摆同步摆动
export function stoneBob() {
  const kit = workshop();
  const { x, z, pivot, bob } = STONE;
  const top = v(x, bob + 0.07, z);
  for (let k = 0; k < 7; k++) {
    const a = k / 7 * Math.PI * 2;
    const r = k === 0 ? 0 : 0.012;
    kit.strut(v(x + Math.cos(a) * r * 2.2, pivot, z + Math.sin(a) * r), top.clone().add(v(Math.cos(a) * r, 0, Math.sin(a) * r * 0.6)), 0.004, paint.rope, 4);
  }
  kit.add(new TorusGeometry(0.03, 0.008, 6, 16).rotateX(Math.PI / 2).translate(x, bob + 0.07, z), paint.rope);
  let rock = new IcosahedronGeometry(1, 1);
  const p = rock.attributes.position;
  const shift = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!shift.has(key)) shift.set(key, 0.82 + 0.3 * Math.abs(Math.sin(i * 12.9898 + shift.size * 78.233) * 43758.5453 % 1));
    const s = shift.get(key);
    p.setXYZ(i, p.getX(i) * s * 0.1, p.getY(i) * s * 0.085, p.getZ(i) * s * 0.115);
  }
  rock.computeVertexNormals();
  kit.add(rock.translate(x, bob, z), paint.granite);
  return kit.mesh();
}

// 摆动部分的包围盒在 [-A, A] 内扫过的范围（绕过 (pivotY, pivotZ) 的 x 轴）
export function sweepBox(box, pivotY, pivotZ = 0, amplitude = AMPLITUDE, steps = 24) {
  const out = box.clone().makeEmpty();
  const corner = new Vector3();
  for (let s = 0; s <= steps; s++) {
    const a = -amplitude + 2 * amplitude * s / steps, c = Math.cos(a), sn = Math.sin(a);
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
      const y = corner.y - pivotY, zz = corner.z - pivotZ;
      out.expandByPoint(new Vector3(corner.x, pivotY + y * c - zz * sn, pivotZ + y * sn + zz * c));
    }
  }
  return out;
}

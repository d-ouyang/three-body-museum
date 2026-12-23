import {
  BoxGeometry, BufferGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry,
  Quaternion, Shape, SphereGeometry, TorusGeometry, Vector2, Vector3
} from 'three';
import { BEACONS, COVER, DOOR, HALL, HOLO, OUTER, PEDESTAL, SEAT, SWITCH } from './layout.mjs';

const UP = new Vector3(0, 1, 0);
export const SHELL = 0, SOLID = 1, ICE = 2, BEACON = 3, HOLOGRAM = 4, ARMED = 5;
// [r, g, b, reflectance, emission, kind]; kind: 0 thin shell, 1 solid,
// 2 ice-like display wall, 3 warning beacon, 4 hologram, 5 arming button.
// Kinds 2, 3 and 5 are closed solids too.
export const paint = {
  white: [.9, .91, .93, .25, 0, SOLID],
  floor: [.86, .87, .9, .35, 0, SOLID],
  ice: [.86, .92, .97, .7, 0, ICE],
  cornice: [.7, .74, .8, .4, 0, SOLID],
  red: [.82, .08, .07, .75, 0, SHELL],
  redSolid: [.78, .07, .06, .7, 0, SOLID],
  button: [.92, .9, .84, .5, 0, ARMED],
  graphite: [.17, .18, .21, .55, 0, SOLID],
  black: [.06, .065, .075, .75, 0, SOLID],
  steel: [.46, .5, .56, .65, 0, SOLID],
  gold: [.86, .68, .36, .8, 0, SOLID],
  board: [.12, .36, .26, .2, 0, SOLID],
  letter: [.95, .95, .95, .1, .5, SOLID],
  beacon: [1, .16, .1, .5, 0, BEACON],
  holo: [.35, 1, .55, .1, 0, HOLOGRAM],
  pad: [.22, .25, .28, .5, 0, SOLID],
  glass: [.72, .84, .94, .9, 0, SHELL],
  rock0: [.14, .2, .15, .2, 0, SOLID],
  rock1: [.24, .3, .2, .2, 0, SOLID],
  rock2: [.18, .22, .17, .2, 0, SOLID],
  pipe: [.4, .52, .6, .6, 0, SOLID]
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
  // Vertical cylinder from y0 to y1.
  function post(x, z, y0, y1, r0, r1, mat, seg = 24) {
    add(new CylinderGeometry(r1, r0, y1 - y0, seg).translate(x, (y0 + y1) / 2, z), mat);
  }
  function strut(a, b, r, mat, seg = 8) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function ball(c, r, mat, scale = [1, 1, 1], seg = 18) {
    add(new SphereGeometry(1, seg, Math.ceil(seg * 0.6)).scale(r * scale[0], r * scale[1], r * scale[2]).translate(c.x, c.y, c.z), mat);
  }
  // Plan-view shape (x, s) extruded upward from y0 to y1; s maps to -z.
  function slab(shape, y0, y1, mat, curveSegments = 96) {
    add(new ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false, curveSegments })
      .rotateX(-Math.PI / 2).translate(0, y0, 0), mat);
  }
  // Horizontal arc of tube about the hall centre, on the z <= 0 side.
  function arc(radius, y, tube, mat, seg = 96) {
    add(new TorusGeometry(radius, tube, 8, seg, Math.PI).rotateX(-Math.PI / 2).translate(0, y, 0), mat);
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
  return { add, box, post, strut, ball, slab, arc, mesh };
}

function facet(geometry) {
  const flat = geometry.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

// Floor plan of the hall: half disc toward -z plus the straight-wall strip.
function plan(radius = OUTER, front = HALL.front) {
  const shape = new Shape();
  shape.moveTo(radius, -front);
  shape.lineTo(radius, 0);
  shape.absarc(0, 0, radius, 0, Math.PI, false);
  shape.lineTo(-radius, -front);
  shape.closePath();
  return shape;
}

// Seven-segment glyph mask, bits a b c d e f g.
export const SEGMENTS = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111];
// Segment boxes for a w × h digit centred on the origin: [cx, cy, sx, sy].
export function segmentBoxes(n, w, h, stroke) {
  const hw = w / 2, hh = h / 2, mask = SEGMENTS[n];
  const long = w - stroke, tall = hh - stroke;
  const all = [
    [0, hh - stroke / 2, long, stroke], [hw - stroke / 2, hh / 2, stroke, tall], [hw - stroke / 2, -hh / 2, stroke, tall],
    [0, -hh + stroke / 2, long, stroke], [-hw + stroke / 2, -hh / 2, stroke, tall], [-hw + stroke / 2, hh / 2, stroke, tall],
    [0, 0, long, stroke]
  ];
  return all.filter((_, k) => mask & (1 << k));
}

// 01 红色开关：八棱剑柄式条状握把、护手凸缘、三枚侧键与顶端按钮；内部按键柱、电路板与电池
export function grip() {
  const { add, box, strut, ball, mesh } = workshop();
  const { y, z0, z1, radius: r } = SWITCH;
  const mid = (z0 + z1) / 2, half = (z1 - z0) / 2;
  const profile = [
    [0, -1], [0.7, -1], [1.2, -0.94], [1.3, -0.82], [1.06, -0.7], [1, -0.62],
    [1, 0.56], [1.18, 0.66], [1.35, 0.74], [1.35, 0.86], [1.08, 0.93], [0.85, 1], [0, 1]
  ].map(([k, t]) => new Vector2(k * r, t * half));
  add(facet(new LatheGeometry(profile, 8, Math.PI / 8)).rotateX(Math.PI / 2).translate(0, y, mid), paint.red);

  const flat = r * Math.cos(Math.PI / 8);
  for (const dz of [-0.055, -0.005, 0.045]) {
    const z = mid + dz;
    add(new CylinderGeometry(0.0085, 0.0095, 0.012, 20).translate(0, y + flat + 0.004, z), paint.button);
    strut(new Vector3(0, y + flat - 0.002, z), new Vector3(0, y + 0.002, z), 0.0035, paint.steel, 8);
  }
  add(new CylinderGeometry(0.011, 0.012, 0.012, 20).rotateX(Math.PI / 2).translate(0, y, z0 - 0.004), paint.button);
  strut(new Vector3(0, y, z0 + 0.002), new Vector3(0, y, z0 + 0.03), 0.004, paint.steel, 8);
  box(0, y + 0.004, mid - 0.005, 0.018, 0.004, 0.15, paint.board);
  add(new CylinderGeometry(0.011, 0.011, 0.07, 16).rotateX(Math.PI / 2).translate(0, y - 0.008, mid + 0.06), paint.gold);
  ball(new Vector3(0, y - 0.008, mid - 0.085), 0.006, paint.gold, [1, 1, 1], 10);
  return mesh();
}

// 02 开关座与护盖：八棱立柱、托架与夹轨、铰链、指示灯（护盖另行建模，可绕铰链开启）
export function pedestal() {
  const { add, box, post, strut, mesh } = workshop();
  const { top, radius, foot } = PEDESTAL;
  const column = [
    [0, 0], [foot, 0], [foot, 0.018], [radius * 1.08, 0.04], [radius * 0.82, 0.08],
    [radius * 0.82, 0.15], [radius * 1.08, 0.185], [radius * 1.12, top], [0, top]
  ].map(([r, h]) => new Vector2(r, h));
  add(facet(new LatheGeometry(column, 8, Math.PI / 8)).translate(SEAT.x, 0, SEAT.z), paint.graphite);
  box(SEAT.x, top + 0.006, SEAT.z - 0.005, 0.12, 0.012, 0.32, paint.steel);
  for (const s of [-1, 1]) box(SEAT.x + s * 0.034, top + 0.0235, SEAT.z, 0.01, 0.023, 0.24, paint.graphite);
  strut(new Vector3(COVER.hingeX - 0.004, COVER.hingeY, COVER.hingeZ + 0.02), new Vector3(COVER.hingeX - 0.004, COVER.hingeY, COVER.hingeZ + COVER.length - 0.02), 0.006, paint.steel, 12);
  post(SEAT.x, SEAT.z + 0.13, top + 0.012, top + 0.02, 0.008, 0.008, paint.beacon, 16);
  return mesh();
}

// Protective lid, built about its hinge line (the lower left edge, along z):
// x across to the right, y up, z toward the front.
export function lid() {
  const glass = workshop(), frame = workshop();
  const { length: l, half: w, rise: h } = COVER;
  const t = 0.004, e = 0.008;
  glass.box(w, h - t / 2, l / 2, 2 * w, t, l, paint.glass);
  for (const x of [t / 2, 2 * w - t / 2]) glass.box(x, h / 2, l / 2, t, h, l, paint.glass);
  for (const z of [t / 2, l - t / 2]) glass.box(w, h / 2, z, 2 * w, h, t, paint.glass);
  for (const x of [0, 2 * w]) {
    for (const y of [e / 2, h - e / 2]) frame.box(x, y, l / 2, e, e, l, paint.steel);
    for (const z of [0, l]) frame.box(x, h / 2, z, e, h, e, paint.steel);
  }
  for (const z of [0, l]) for (const y of [e / 2, h - e / 2]) frame.box(w, y, z, 2 * w, e, e, paint.steel);
  frame.box(w, h * 0.45, l + 0.006, 0.05, 0.012, 0.006, paint.redSolid);
  return { glass: glass.mesh(), frame: frame.mesh() };
}

// 03 全息按钮：五个悬浮的绿色数字 1–5 与地面投影台
export function holo() {
  const { add, post, mesh } = workshop();
  const { x, y, z, digit: h, pad } = HOLO;
  post(x, z, 0, 0.012, pad, pad * 0.96, paint.pad, 40);
  add(new TorusGeometry(pad * 0.78, 0.005, 6, 48).rotateX(Math.PI / 2).translate(x, 0.013, z), paint.holo);
  post(x, z, 0.012, 0.02, 0.03, 0.03, paint.holo, 24);
  const w = h * 0.58, stroke = h * 0.13, radius = 0.22;
  for (let k = 0; k < 5; k++) {
    const a = (k - 2) * 0.27;
    const cx = x + radius * Math.sin(a), cz = z - radius + radius * Math.cos(a) + 0.06;
    for (const [sx0, sy0, sx, sy] of segmentBoxes(k + 1, w, h, stroke)) {
      add(new BoxGeometry(sx, sy, 0.006).translate(sx0, sy0, 0).rotateY(a).translate(cx, y + (k % 2) * 0.012, cz), paint.holo);
    }
  }
  return mesh();
}

// 04 弧形白墙：半圆环墙体、顶部压檐、三盏警示灯、墙外冷却管
export function wall() {
  const { slab, post, ball, arc, mesh } = workshop();
  const { R, T, H } = HALL;
  const ring = (r0, r1) => {
    const shape = new Shape();
    shape.moveTo(r1, 0);
    shape.absarc(0, 0, r1, 0, Math.PI, false);
    shape.lineTo(-r0, 0);
    shape.absarc(0, 0, r0, Math.PI, 0, true);
    shape.closePath();
    return shape;
  };
  slab(ring(R, OUTER), 0, H, paint.ice, 128);
  slab(ring(R - 0.01, OUTER + 0.012), H, H + 0.014, paint.cornice, 128);
  const mid = R + T / 2;
  for (const a of BEACONS) {
    const bx = mid * Math.cos(a), bz = -mid * Math.sin(a);
    post(bx, bz, H + 0.014, H + 0.03, 0.026, 0.024, paint.graphite, 16);
    ball(new Vector3(bx, H + 0.03, bz), 0.022, paint.beacon, [1, 1.1, 1], 16);
  }
  for (const y of [0.09, 0.2, 0.31]) arc(OUTER + 0.02, y, 0.011, paint.pipe);
  for (let k = 1; k < 12; k++) {
    const a = k / 12 * Math.PI, r = OUTER + 0.014;
    post(r * Math.cos(a), -r * Math.sin(a), 0, H, 0.012, 0.012, paint.cornice, 8);
  }
  return mesh();
}

// 05 黑色钢门：一米多厚的黑色钢门、门框与滑轨、白色门额大字（抽象为字块）与两枚徽标
export function door() {
  const { box, add, post, ball, mesh } = workshop();
  const { half, height, z0, z1 } = DOOR;
  box(0, height / 2, (z0 + z1) / 2, 2 * half - 0.004, height - 0.002, z1 - z0, paint.black);
  const face = z1 + 0.002;
  for (let k = 0; k < 14; k++) {
    const x = (k - 6.5) * 0.019;
    box(x, height * 0.82, face, 0.014, 0.016, 0.004, paint.letter);
  }
  box(0, height * 0.74, face, 0.24, 0.003, 0.003, paint.letter);
  add(new TorusGeometry(0.032, 0.004, 6, 40).translate(-0.065, height * 0.48, face), paint.letter);
  add(new TorusGeometry(0.02, 0.0025, 6, 32).translate(-0.065, height * 0.48, face), paint.letter);
  box(-0.065, height * 0.48, face, 0.04, 0.003, 0.003, paint.letter);
  box(-0.065, height * 0.48, face, 0.003, 0.04, 0.003, paint.letter);
  add(new TorusGeometry(0.032, 0.004, 6, 40).translate(0.065, height * 0.48, face), paint.letter);
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * Math.PI * 2 + Math.PI / 2;
    box(0.065 + Math.cos(a) * 0.01, height * 0.48 + Math.sin(a) * 0.01, face, 0.006, 0.006, 0.003, paint.letter);
  }
  for (const s of [-1, 1]) box(s * (half + 0.02), (height + 0.04) / 2, HALL.front + 0.02, 0.04, height + 0.04, 0.04, paint.steel);
  box(0, height + 0.03, HALL.front + 0.02, 2 * half + 0.08, 0.02, 0.04, paint.steel);
  box(0.12, height + 0.052, HALL.front + 0.03, 0.62, 0.014, 0.02, paint.graphite);
  post(0, HALL.front + 0.03, height + 0.06, height + 0.07, 0.012, 0.012, paint.graphite, 12);
  ball(new Vector3(0, height + 0.072, HALL.front + 0.03), 0.014, paint.beacon, [1, 1, 1], 14);
  return mesh();
}

// 06 半圆大厅与岩基：白色地板与直墙、门洞、地幔橄榄岩岩基三层
export function hall() {
  const { slab, box, add, mesh } = workshop();
  const { H, floor, base, front } = HALL;
  slab(plan(), -floor, 0, paint.floor);
  const rocks = [paint.rock2, paint.rock1, paint.rock0];
  const band = (base - floor) / 3;
  rocks.forEach((rock, k) => slab(plan(OUTER + 0.01 + k * 0.012, front + 0.01 + k * 0.012), -floor - band * (k + 1), -floor - band * k, rock));
  const side = OUTER - DOOR.half;
  for (const s of [-1, 1]) box(s * (DOOR.half + side / 2), H / 2, front / 2, side, H, front, paint.white);
  box(0, (DOOR.height + H) / 2, front / 2, 2 * DOOR.half, H - DOOR.height, front, paint.white);
  add(new TorusGeometry(0.17, 0.004, 6, 64).rotateX(Math.PI / 2).translate(SEAT.x, 0.002, SEAT.z), paint.cornice);
  return mesh();
}

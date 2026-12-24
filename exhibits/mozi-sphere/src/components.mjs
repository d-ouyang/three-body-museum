import {
  BoxGeometry, BufferGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry,
  Matrix4, Path, Quaternion, Shape, SphereGeometry, TorusGeometry, Vector2, Vector3
} from 'three';
import {
  CROWN, FLOOR, FRAME, INNER, LAMP, LAMP_DIR, OUTER, PINION, PIT, RECORDER, ROLLER, TABLE, rollerCentre
} from './layout.mjs';

const UP = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
export const KIND = { SHELL: 0, SOLID: 1, COPPER: 2, PLASTER: 3, SEAM: 4, LAMP: 5, FIRE: 6, STONE: 7 };
// [r, g, b, reflectance, emission, kind]; every kind above 0 is a closed solid.
// The shader gives cut metal a machined relief and plaster a porous mineral
// section; COPPER additionally carries four-octave patina and a ribbed lining.
export const paint = {
  copper: [.74, .4, .21, .9, 0, KIND.COPPER],
  copperIn: [.56, .31, .17, .52, 0, KIND.COPPER],
  bronze: [.7, .51, .28, .88, 0, KIND.SOLID],
  seam: [.78, .56, .31, .92, .04, KIND.SEAM],
  darkBronze: [.34, .245, .145, .68, 0, KIND.SOLID],
  plaster: [.9, .88, .82, .12, 0, KIND.PLASTER],
  wood: [.46, .3, .18, .15, 0, KIND.SOLID],
  paleWood: [.66, .5, .32, .12, 0, KIND.SOLID],
  robe: [.13, .13, .15, .2, 0, KIND.SOLID],
  skin: [.78, .6, .46, .1, 0, KIND.SOLID],
  silk: [.92, .86, .68, .1, .1, KIND.SOLID],
  labourer: [.42, .32, .24, .1, 0, KIND.SOLID],
  stone: [.58, .5, .4, .08, 0, KIND.STONE],
  darkStone: [.4, .34, .28, .05, 0, KIND.STONE],
  lamp: [.82, 1, .86, .2, 0, KIND.LAMP],
  bowl: [.74, .56, .3, .8, 0, KIND.SHELL],
  capShell: [.72, .56, .32, .7, 0, KIND.SHELL],
  ember: [1, .55, .2, .1, 0, KIND.FIRE],
  iron: [.22, .235, .25, .86, 0, KIND.SOLID]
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
  function strut(a, b, r, mat, seg = 8, r2 = r) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r2, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function hoop(center, normal, r, wire, mat, seg = 48, tube = 6, arc = Math.PI * 2) {
    const geometry = new TorusGeometry(r, wire, tube, seg, arc)
      .applyQuaternion(new Quaternion().setFromUnitVectors(Z, normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
  }
  function ball(c, r, mat, scale = [1, 1, 1], seg = 16) {
    add(new SphereGeometry(1, seg, Math.ceil(seg * 0.6)).scale(r * scale[0], r * scale[1], r * scale[2]).translate(c.x, c.y, c.z), mat);
  }
  // Solid of revolution about y from [r, y] pairs (climbing profiles wind outward).
  function spin(profile, segments, mat, matrix) {
    const geometry = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), segments);
    if (matrix) geometry.applyMatrix4(matrix);
    add(geometry, mat);
  }
  function mesh() {
    const data = new BufferGeometry();
    for (const [key, values] of Object.entries({ position: pos, normal: norm, alloy, finish })) {
      data.setAttribute(key, new Float32BufferAttribute(values, 3));
    }
    data.setIndex(index);
    data.computeBoundingBox();
    data.computeBoundingSphere();
    return data;
  }
  return { add, box, strut, hoop, ball, spin, mesh };
}

// A piece is one mesh of a part: geometry in its own frame, a rest placement
// inside the part, and an optional motion (see model.mjs).
const piece = (geometry, motion = null, place = new Matrix4()) => ({ geometry, motion, place });

// Closed spherical shell between radii a < b, revolved about y.
function shellProfile(a, b, steps = 48) {
  const outer = Array.from({ length: steps + 1 }, (_, k) => {
    const t = -Math.PI / 2 + k / steps * Math.PI;
    return [Math.max(1e-4, b * Math.cos(t)), b * Math.sin(t)];
  });
  const inner = Array.from({ length: steps + 1 }, (_, k) => {
    const t = Math.PI / 2 - k / steps * Math.PI;
    return [Math.max(1e-4, a * Math.cos(t)), a * Math.sin(t)];
  });
  return [...outer, ...inner, outer[0]];
}

function toothed(r, teeth, depth, holes = 5) {
  const shape = new Shape();
  const pitch = Math.PI * 2 / teeth, root = r - depth;
  for (let i = 0; i < teeth; i++) {
    const a = i * pitch;
    const pts = [[root, a], [r, a + pitch * 0.22], [r, a + pitch * 0.5], [root, a + pitch * 0.72]];
    pts.forEach(([rr, aa], k) => {
      const x = rr * Math.cos(aa), y = rr * Math.sin(aa);
      if (i === 0 && k === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    });
  }
  shape.closePath();
  const axle = new Path();
  axle.absarc(0, 0, r * 0.12, 0, Math.PI * 2, true);
  shape.holes.push(axle);
  for (let k = 0; k < holes; k++) {
    const a = (k + 0.5) / holes * Math.PI * 2, hole = new Path();
    hole.absarc(Math.cos(a) * root * 0.55, Math.sin(a) * root * 0.55, root * 0.2, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  return shape;
}

// Gear in the local xy plane, turning about z, with hub and axle stub.
export function gear(r, width, { teeth = Math.max(10, Math.round(r * 80)), holes = 5, mat = paint.bronze, axle = 0 } = {}) {
  const { add, mesh } = workshop();
  const depth = Math.min(0.03, r * 0.16);
  add(new ExtrudeGeometry(toothed(r, teeth, depth, r > 0.1 ? holes : 0), { depth: width, bevelEnabled: false, curveSegments: 6 })
    .translate(0, 0, -width / 2), mat);
  add(new CylinderGeometry(r * 0.22, r * 0.22, width * 1.5, 20).rotateX(Math.PI / 2), paint.darkBronze);
  if (axle) add(new CylinderGeometry(r * 0.1, r * 0.1, axle, 12).rotateX(Math.PI / 2), paint.iron);
  return mesh();
}

// Rest placement of a gear: centre c, turning axis `axis`, `side` lying in the gear plane.
function gearPlace(c, axis, side) {
  const x = side.clone().normalize(), z = axis.clone().normalize(), y = new Vector3().crossVectors(z, x);
  return new Matrix4().makeBasis(x, y, z).setPosition(c);
}

// 01 铜质外壳：双面实心铜球壳、12 道经向铆接筋、赤道箍、南北极铜冠与铆钉
export function outerShell() {
  const { add, hoop, ball, spin, mesh } = workshop();
  spin(shellProfile(OUTER.inner, OUTER.r, 64), 128, paint.copper);
  const ribs = OUTER.ribs;
  for (let k = 0; k < ribs; k++) {
    const a = k / ribs * Math.PI * 2;
    const geometry = new TorusGeometry(OUTER.r + 0.004, 0.011, 5, 72, Math.PI * 0.86)
      .rotateZ(-Math.PI / 2 + Math.PI * 0.07).rotateY(-a);
    add(geometry, paint.seam);
    for (let j = 1; j < 12; j++) {
      const t = -Math.PI / 2 + j / 12 * Math.PI;
      if (Math.abs(t) > Math.PI * 0.42) continue;
      const c = new Vector3(Math.cos(t) * Math.cos(a), Math.sin(t), Math.cos(t) * Math.sin(a)).multiplyScalar(OUTER.r + 0.014);
      ball(c, 0.009, paint.bronze, [1, 1, 1], 6);
    }
  }
  hoop(new Vector3(), UP, OUTER.r + 0.006, 0.02, paint.seam, 160, 8);
  const capAngle = Math.PI * 0.07;
  for (const s of [1, -1]) {
    const cap = new SphereGeometry(OUTER.r + 0.008, 48, 5, 0, Math.PI * 2, 0, capAngle);
    if (s < 0) cap.rotateX(Math.PI);
    add(cap, paint.capShell);
    hoop(new Vector3(0, s * Math.cos(capAngle) * OUTER.r, 0), UP, Math.sin(capAngle) * OUTER.r + 0.008, 0.012, paint.seam, 64, 6);
    ball(new Vector3(0, s * (OUTER.r + 0.01), 0), 0.045, paint.darkBronze, [1, 0.7, 1], 14);
  }
  return [piece(mesh(), 'outer')];
}

// 02 石膏内壳：半透明石膏球层（星孔由着色器按 STARS 开出）、两道铜箍、六枚传动轴钉
export function innerShell() {
  const { hoop, strut, ball, spin, mesh } = workshop();
  spin(shellProfile(INNER.inner, INNER.r, 64), 112, paint.plaster);
  hoop(new Vector3(), UP, INNER.r + 0.004, 0.008, paint.bronze, 112, 5);
  hoop(new Vector3(), new Vector3(1, 0, 0), INNER.r + 0.004, 0.008, paint.bronze, 112, 5);
  const studs = [[1, 0, 0], [-1, 0, 0], [0, 0.5, 0.86], [0, 0.5, -0.86], [0, -0.5, 0.86], [0, -0.5, -0.86]];
  for (const s of studs) {
    const d = new Vector3(...s).normalize();
    strut(d.clone().multiplyScalar(INNER.r - 0.005), d.clone().multiplyScalar(INNER.stud), 0.014, paint.darkBronze, 10);
    ball(d.clone().multiplyScalar(INNER.stud), 0.024, paint.bronze, [1, 1, 1], 12);
  }
  return [piece(mesh(), 'inner')];
}

// 03 萤火冷光源：装在外壳内壁的铜反光碗、荧光材料发光盘、三爪支架与壁座
export function lamp() {
  const { add, strut, ball, spin, mesh } = workshop();
  const { bowl, depth, seat } = LAMP;
  const turn = new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(UP, LAMP_DIR.clone().negate()));
  const at = LAMP_DIR.clone().multiplyScalar(seat - 0.015);
  const m = new Matrix4().copy(turn).setPosition(at);
  const cup = Array.from({ length: 9 }, (_, k) => {
    const r = bowl * k / 8;
    return [Math.max(1e-4, r), depth * (r / bowl) ** 2];
  });
  spin(cup, 40, paint.bowl, m);
  add(new SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(bowl * 0.62, depth * 0.9, bowl * 0.62).translate(0, depth * 0.35, 0).applyMatrix4(m), paint.lamp);
  add(new TorusGeometry(bowl, 0.008, 6, 40).rotateX(Math.PI / 2).translate(0, depth, 0).applyMatrix4(m), paint.bronze);
  const side = new Vector3().crossVectors(LAMP_DIR, UP).normalize();
  const other = new Vector3().crossVectors(LAMP_DIR, side).normalize();
  const wall = LAMP_DIR.clone().multiplyScalar(OUTER.inner + 0.004);
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * Math.PI * 2;
    const rim = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a));
    const near = at.clone().addScaledVector(rim, bowl * 0.95).addScaledVector(LAMP_DIR, -depth);
    const foot = wall.clone().addScaledVector(rim, bowl * 1.25).setLength(OUTER.inner);
    strut(near, foot, 0.007, paint.darkBronze, 6);
    ball(foot, 0.014, paint.bronze, [1, 1, 1], 8);
  }
  strut(at, wall, 0.016, paint.darkBronze, 10);
  add(new CylinderGeometry(bowl * 0.7, bowl * 0.8, 0.012, 32).applyMatrix4(new Matrix4().copy(turn).setPosition(LAMP_DIR.clone().multiplyScalar(OUTER.inner - 0.004))), paint.bronze);
  return [piece(mesh(), 'outer')];
}

// 04 齿轮托架：四只托球大齿轮、四只立式小齿轮、水平冠状齿轮、侧面变速齿轮组、方形铜木机架
export function cradle() {
  const { box, strut, ball, mesh } = workshop();
  const P = FRAME.post;
  for (const x of [-P, P]) for (const z of [-P, P]) {
    box(x, (FLOOR + FRAME.top) / 2, z, 0.08, FRAME.top - FLOOR, 0.08, paint.wood);
    ball(new Vector3(x, FRAME.top + 0.04, z), 0.04, paint.bronze, [1, 1, 1], 10);
    box(x, FLOOR + 0.02, z, 0.14, 0.04, 0.14, paint.darkBronze);
  }
  for (const s of [-P, P]) {
    box(0, FRAME.top, s, 2 * P + 0.06, 0.06, 0.06, paint.wood);
    box(s, FRAME.top, 0, 0.06, 0.06, 2 * P + 0.06, paint.wood);
  }
  const pieces = [];
  for (const a of ROLLER.azimuths) {
    const d = new Vector3(Math.cos(a), 0, Math.sin(a)), t = new Vector3(-Math.sin(a), 0, Math.cos(a));
    const c = rollerCentre(a);
    const ringOuter = new Vector3(P, FRAME.low, P).multiplyScalar(1).setX(P * Math.sign(d.x)).setZ(P * Math.sign(d.z));
    const beamEnd = d.clone().multiplyScalar(0.72).setY(FRAME.low);
    strut(ringOuter, beamEnd, 0.03, paint.wood, 6);
    const fork = d.clone().multiplyScalar(Math.hypot(c.x, c.z)).setY(FRAME.low + 0.03);
    for (const s of [-1, 1]) {
      const end = c.clone().addScaledVector(t, s * (ROLLER.width / 2 + 0.03));
      strut(end, fork.clone().addScaledVector(t, s * 0.07), 0.014, paint.darkBronze, 6);
      ball(end, 0.022, paint.bronze, [1, 1, 1], 10);
    }
    pieces.push(piece(gear(ROLLER.r, ROLLER.width, { teeth: 30, holes: 6, axle: ROLLER.width + 0.08 }), { axle: 0.55 }, gearPlace(c, t, d)));
    const p = c.clone().addScaledVector(d, Math.cos(PINION.angle) * PINION.offset).add(new Vector3(0, Math.sin(PINION.angle) * PINION.offset, 0));
    pieces.push(piece(gear(PINION.r, 0.05, { teeth: 12, axle: 0.14 }), { axle: -0.55 * ROLLER.r / PINION.r }, gearPlace(p, t, d)));
    for (const s of [-1, 1]) strut(p.clone().addScaledVector(t, s * 0.07), beamEnd.clone().addScaledVector(d, 0.05).addScaledVector(t, s * 0.05), 0.01, paint.darkBronze, 6);
  }
  pieces.push(piece(gear(CROWN.r, CROWN.width, { teeth: 48, holes: 8 }), { axle: 0.3 }, gearPlace(new Vector3(0, CROWN.y, 0), UP, new Vector3(1, 0, 0))));
  // Side gear trains hung below the top beams, on the back and side faces.
  const sides = [[new Vector3(1, 0, 0), 1], [new Vector3(-1, 0, 0), -1], [new Vector3(0, 0, -1), 1]];
  for (const [n, sign] of sides) {
    const along = new Vector3().crossVectors(UP, n);
    const big = n.clone().multiplyScalar(P + 0.05).setY(FRAME.top - 0.2);
    const small = big.clone().addScaledVector(along, 0.24).setY(FRAME.top - 0.13);
    const tiny = big.clone().addScaledVector(along, -0.23).setY(FRAME.top - 0.25);
    pieces.push(piece(gear(0.16, 0.03, { teeth: 18 }), { axle: 0.8 * sign }, gearPlace(big, n, along)));
    pieces.push(piece(gear(0.09, 0.03, { teeth: 11 }), { axle: -0.8 * sign * 0.16 / 0.09 }, gearPlace(small, n, along)));
    pieces.push(piece(gear(0.075, 0.03, { teeth: 9 }), { axle: -0.8 * sign * 0.16 / 0.075 }, gearPlace(tiny, n, along)));
    for (const g of [big, small, tiny]) strut(g, g.clone().setY(FRAME.top).addScaledVector(n, -0.05), 0.012, paint.darkBronze, 6);
  }
  pieces.unshift(piece(mesh()));
  return pieces;
}

// 05 记录员滑轮架：四腿木架、底部滑轮、中心平台、站立的记录员、书案与绢卷
export function recorder() {
  const { box, strut, ball, hoop, add, mesh } = workshop();
  const deck = RECORDER.deck;
  box(0, deck, 0, 0.32, 0.025, 0.32, paint.paleWood);
  const feet = [];
  for (let k = 0; k < 4; k++) {
    const a = (k + 0.5) / 4 * Math.PI * 2;
    const d = new Vector3(Math.cos(a), 0, Math.sin(a));
    const foot = d.clone().multiplyScalar(RECORDER.foot * Math.sin(RECORDER.polar)).setY(-RECORDER.foot * Math.cos(RECORDER.polar));
    const top = new Vector3(Math.cos(a) * 0.19, deck - 0.01, Math.sin(a) * 0.19);
    strut(top, foot, 0.012, paint.wood, 8);
    const axis = new Vector3(-Math.sin(a), 0, Math.cos(a));
    hoop(foot, axis, 0.04, 0.012, paint.darkBronze, 20, 6);
    ball(foot, 0.014, paint.bronze, [1, 1, 1], 8);
    feet.push(foot);
  }
  for (let k = 0; k < 4; k++) {
    const a = feet[k].clone().lerp(new Vector3(0, deck, 0), 0.45), b = feet[(k + 1) % 4].clone().lerp(new Vector3(0, deck, 0), 0.45);
    strut(a, b, 0.007, paint.wood, 6);
  }
  // Recorder (schematic figure, scaled by k), facing +x toward the desk.
  const base = deck + 0.0125, k = RECORDER.figure;
  const at = (x, y, z) => new Vector3(x * k, base + y * k, z * k);
  add(new CylinderGeometry(0.038 * k, 0.072 * k, 0.2 * k, 18).translate(-0.04 * k, base + 0.1 * k, 0), paint.robe);
  add(new CylinderGeometry(0.03 * k, 0.04 * k, 0.09 * k, 16).translate(-0.04 * k, base + 0.245 * k, 0), paint.robe);
  ball(at(-0.04, 0.32, 0), 0.032 * k, paint.skin, [1, 1.1, 1], 14);
  ball(at(-0.045, 0.36, 0), 0.016 * k, paint.robe, [1, 1, 1], 10);
  for (const s of [-1, 1]) strut(at(-0.04, 0.27, s * 0.035), at(0.03, 0.19, s * 0.03), 0.011 * k, paint.robe, 6);
  // Desk and silk scroll.
  box(0.08 * k, base + 0.17 * k, 0, 0.09 * k, 0.012 * k, 0.16 * k, paint.wood);
  for (const z of [-0.07, 0.07]) box(0.08 * k, base + 0.085 * k, z * k, 0.07 * k, 0.17 * k, 0.012 * k, paint.wood);
  box(0.08 * k, base + 0.18 * k, 0, 0.07 * k, 0.004 * k, 0.11 * k, paint.silk);
  for (const z of [-0.06, 0.06]) add(new CylinderGeometry(0.008 * k, 0.008 * k, 0.08 * k, 10).rotateZ(Math.PI / 2).translate(0.08 * k, base + 0.185 * k, z * k), paint.wood);
  return [piece(mesh())];
}

// 06 方坑与人力转盘：带剖开前壁的石砌方坑、地台、转盘与竖轴、四名推盘人、两只火盆
export function pit() {
  const { box, ball, mesh } = workshop();
  const { hole, wall, rim, slab, bottom, floor } = PIT;
  const y = FLOOR - slab / 2, band = rim - hole;
  box(0, y, -(hole + band / 2), 2 * rim, slab, band, paint.stone);
  box(0, y, hole + band / 2, 2 * rim, slab, band, paint.stone);
  for (const s of [-1, 1]) box(s * (hole + band / 2), y, 0, band, slab, 2 * hole, paint.stone);
  const h = FLOOR - slab - bottom, cy = (FLOOR - slab + bottom) / 2, t = wall - hole;
  box(0, cy, -(hole + t / 2), 2 * wall, h, t, paint.darkStone);
  for (const s of [-1, 1]) box(s * (hole + t / 2), cy, t / 2, t, h, 2 * hole + t, paint.darkStone);
  box(0, bottom - floor / 2, 0, 2 * wall, floor, 2 * wall, paint.darkStone);
  const braziers = [];
  for (const x of [-0.55, 0.55]) {
    const c = new Vector3(x, bottom, -0.55);
    braziers.push(c);
  }
  const fixed = workshop();
  for (const c of braziers) {
    fixed.add(new CylinderGeometry(0.02, 0.03, 0.16, 8).translate(c.x, c.y + 0.08, c.z), paint.iron);
    fixed.add(new CylinderGeometry(0.075, 0.04, 0.05, 20).translate(c.x, c.y + 0.185, c.z), paint.iron);
    fixed.ball(new Vector3(c.x, c.y + 0.21, c.z), 0.06, paint.ember, [1, 0.45, 1], 14);
  }
  const ground = mesh();
  const coals = fixed.mesh();

  const turn = workshop();
  turn.add(new CylinderGeometry(0.03, 0.03, CROWN.y - bottom, 12).translate(0, (CROWN.y + bottom) / 2, 0), paint.iron);
  turn.add(new CylinderGeometry(0.08, 0.08, 0.08, 20).translate(0, TABLE.y, 0), paint.darkBronze);
  turn.hoop(new Vector3(0, TABLE.y, 0), UP, TABLE.rim, 0.018, paint.wood, 48, 6);
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2;
    turn.strut(new Vector3(0, TABLE.y, 0), new Vector3(Math.cos(a) * TABLE.rim, TABLE.y, Math.sin(a) * TABLE.rim), 0.012, paint.wood, 6);
  }
  for (let k = 0; k < 4; k++) {
    const a = k / 4 * Math.PI * 2 + Math.PI / 4;
    const d = new Vector3(Math.cos(a), 0, Math.sin(a)), side = new Vector3(-Math.sin(a), 0, Math.cos(a));
    turn.strut(new Vector3(0, TABLE.y, 0), d.clone().multiplyScalar(TABLE.bar).setY(TABLE.y), 0.016, paint.paleWood, 8);
    // Schematic labourer leaning on the bar end, pushing along -side.
    const foot = d.clone().multiplyScalar(TABLE.bar - 0.08).addScaledVector(side, 0.2).setY(bottom);
    const hip = foot.clone().addScaledVector(side, -0.05).setY(bottom + 0.22);
    const neck = hip.clone().addScaledVector(side, -0.12).setY(bottom + 0.38);
    for (const s of [-1, 1]) turn.strut(foot.clone().addScaledVector(d, s * 0.03).addScaledVector(side, s * 0.04), hip, 0.016, paint.labourer, 6);
    turn.strut(hip, neck, 0.045, paint.labourer, 8, 0.036);
    turn.ball(neck.clone().addScaledVector(side, -0.04).setY(bottom + 0.43), 0.036, paint.labourer, [1, 1, 1], 10);
    for (const s of [-1, 1]) {
      const grip = d.clone().multiplyScalar(TABLE.bar - 0.08 + s * 0.05).setY(TABLE.y);
      turn.strut(neck.clone().addScaledVector(d, s * 0.03), grip, 0.012, paint.labourer, 6);
    }
  }
  return [piece(ground), piece(coals), piece(turn.mesh(), { table: 0.3 })];
}

export const builders = [outerShell, innerShell, lamp, cradle, recorder, pit];

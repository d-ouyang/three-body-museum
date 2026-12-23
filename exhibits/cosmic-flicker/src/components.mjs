import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute,
  LatheGeometry, Path, Quaternion, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3
} from 'three';
import {
  AIM, BIG, CASE, GLASSES, LAB, PLACARD, ROW, SIDE, SMALL, STAGE, STAND, rowPoint
} from './layout.mjs';

const UP = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const SHELL = 0, SOLID = 1, LENS = 2;
// [r, g, b, reflectance, flat, kind]; kind: 0 thin shell, 1 solid, 2 3K lens
// (glows with the flicker), 3 screen (see screen()).
export const paint = {
  graphite: [.17, .18, .22, .6, 0, SOLID],
  rubber: [.07, .07, .08, .12, 0, SOLID],
  silver: [.78, .8, .84, .85, 0, SOLID],
  switch: [.86, .2, .16, .4, .2, SOLID],
  copperShell: [.86, .58, .32, .8, 0, SHELL],
  copper: [.82, .55, .3, .7, 0, SOLID],
  board: [.1, .36, .24, .3, 0, SOLID],
  chip: [.08, .09, .1, .4, 0, SOLID],
  gun: [.3, .33, .38, .5, 0, SOLID],
  lens: [.6, .12, .08, .9, 0, LENS],
  dish: [.86, .88, .9, .45, 0, SHELL],
  white: [.84, .86, .87, .35, 0, SOLID],
  concrete: [.5, .52, .55, .2, 0, SOLID],
  steel: [.55, .6, .66, .6, 0, SOLID],
  slate: [.12, .13, .17, .35, 0, SOLID],
  brass: [.84, .66, .36, .85, 0, SOLID],
  aluminium: [.66, .69, .74, .7, 0, SOLID],
  foam: [.05, .05, .06, .05, 0, SOLID],
  paper: [.95, .95, .92, .1, .35, SOLID],
  led: [.35, 1, .55, .1, 1, SOLID],
  amber: [1, .7, .3, .1, 1, SOLID],
  strap: [.2, .21, .25, .3, 0, SHELL]
};
// Screens reuse the colour slots: [centre y, half height, 0].
export function screen(cy, half) {
  return [cy, half, 0, .1, 0, 3];
}

export function workshop() {
  const pos = [], norm = [], alloy = [], finish = [], index = [];
  // material omitted: copy the geometry's own alloy/finish (a merged sub-model).
  function add(geometry, material) {
    const { position, normal } = geometry.attributes;
    const own = material ? null : [geometry.attributes.alloy, geometry.attributes.finish];
    const offset = pos.length / 3;
    for (let i = 0; i < position.count; i++) {
      pos.push(position.getX(i), position.getY(i), position.getZ(i));
      norm.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      if (own) {
        alloy.push(own[0].getX(i), own[0].getY(i), own[0].getZ(i));
        finish.push(own[1].getX(i), own[1].getY(i), own[1].getZ(i));
      } else {
        alloy.push(material[0], material[1], material[2]);
        finish.push(material[3], material[4], material[5]);
      }
    }
    const indices = geometry.index;
    const count = indices ? indices.count : position.count;
    for (let i = 0; i < count; i++) index.push(offset + (indices ? indices.getX(i) : i));
    geometry.dispose();
  }
  function box(x, y, z, sx, sy, sz, mat) {
    add(new BoxGeometry(sx, sy, sz).translate(x, y, z), mat);
  }
  // Vertical cylinder whose base sits at y.
  function column(x, y, z, r1, r2, h, mat, seg = 24) {
    add(new CylinderGeometry(r2, r1, h, seg).translate(x, y + h / 2, z), mat);
  }
  // Cylinder from a to b; open = thin tube without end caps.
  function strut(a, b, r, mat, seg = 8, r2 = r, open = false) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r2, r, d.length(), seg, 1, open)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function ring(center, normal, r, wire, mat, seg = 48, tube = 6) {
    const geometry = new TorusGeometry(r, wire, tube, seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(Z, normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
  }
  function ball(c, r, mat, seg = 14) {
    add(new SphereGeometry(r, seg, Math.ceil(seg * 0.7)).translate(c.x, c.y, c.z), mat);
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
  return { add, box, column, strut, ring, ball, mesh };
}

// Goggle outline in the xy plane: a rounded rectangle with a nose arch cut
// into the bottom edge. `inset` shrinks it evenly for inner walls.
export function goggle(inset = 0, scale = 1) {
  const a = GLASSES.half - inset, b = GLASSES.height - inset, r = 0.075 - inset * 0.6;
  const pts = [];
  const corner = (cx, cy, from) => {
    for (let k = 0; k <= 8; k++) {
      const t = from + k / 8 * Math.PI / 2;
      pts.push(new Vector2(cx + r * Math.cos(t), cy + r * Math.sin(t)));
    }
  };
  corner(a - r, -b + r, -Math.PI / 2);
  corner(a - r, b - r, 0);
  corner(-a + r, b - r, Math.PI / 2);
  corner(-a + r, -b + r, Math.PI);
  const nr = 0.085 + inset, dy = inset;
  const alpha = Math.atan2(dy, Math.sqrt(nr * nr - dy * dy));
  for (let k = 0; k <= 14; k++) {
    const t = Math.PI - alpha + (2 * alpha - Math.PI) * k / 14;
    pts.push(new Vector2(nr * Math.cos(t), -GLASSES.height + nr * Math.sin(t)));
  }
  return pts.map(p => p.multiplyScalar(scale));
}

function extrude(outline, holes, depth, z0) {
  const shape = new Shape(outline);
  for (const hole of holes) shape.holes.push(hole);
  const geometry = new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 28 });
  return geometry.translate(0, 0, z0);
}
const circle = (x, y, r) => new Path().absarc(x, y, r, 0, Math.PI * 2, true);

// Glasses are built facing +z, then tipped back and set on the stand.
function placeGlasses(geometry) {
  const s = GLASSES.scale;
  return geometry.scale(s, s, s).rotateX(GLASSES.tilt).translate(GLASSES.center.x, GLASSES.center.y, GLASSES.center.z);
}

// 01 3K 眼镜外壳：头显式护目镜壳、前面板、面罩软垫、头带、左侧开关与右侧光度旋钮
export function glassesShell() {
  const { add, box, ball, mesh } = workshop();
  const { half, height, depth, eye } = GLASSES;
  add(extrude(goggle(0), [new Path(goggle(0.02))], depth * 2, -depth), paint.graphite);
  add(extrude(goggle(-0.005), [new Path(goggle(0.012))], 0.018, -0.03), paint.silver);
  add(extrude(goggle(0), [circle(-eye, 0, 0.045), circle(eye, 0, 0.045)], 0.025, -depth - 0.025), paint.graphite);
  add(extrude(goggle(0.004), [circle(-eye, 0, 0.074), circle(eye, 0, 0.074)], 0.035, depth), paint.rubber);

  // Left button switches the glasses on; the right knob sets the brightness.
  add(new CylinderGeometry(0.022, 0.024, 0.022, 20).rotateZ(Math.PI / 2).translate(-half - 0.009, 0.02, -0.03), paint.switch);
  add(new CylinderGeometry(0.03, 0.03, 0.028, 18).rotateZ(Math.PI / 2).translate(half + 0.012, 0.02, -0.03), paint.silver);
  for (let k = 0; k < 12; k++) {
    const t = k / 12 * Math.PI * 2;
    box(half + 0.012, 0.02 + Math.cos(t) * 0.031, -0.03 + Math.sin(t) * 0.031, 0.026, 0.006, 0.006, paint.gun);
  }
  box(0.2, height + 0.014, -0.035, 0.14, 0.028, 0.1, paint.graphite);
  box(0.2, height + 0.029, -0.035, 0.1, 0.004, 0.07, paint.gun);
  ball(new Vector3(-0.24, height + 0.004, -0.05), 0.011, paint.lens);

  for (const s of [-1, 1]) box(s * (half + 0.004), 0, 0.06, 0.016, 0.05, 0.06, paint.gun);
  const strap = [
    [-half + 0.004, 0, 0.06], [-half - 0.03, -0.02, 0.19], [-0.24, -0.05, 0.32], [0, -0.065, 0.37],
    [0.24, -0.05, 0.32], [half + 0.03, -0.02, 0.19], [half - 0.004, 0, 0.06]
  ].map(p => new Vector3(...p));
  const band = new TubeGeometry(new CatmullRomCurve3(strap), 64, 0.011, 8, false);
  band.scale(1, 1.8, 1);
  add(band, paint.strap);
  return placeGlasses(mesh());
}

// 02 镜片与波长转换模块：两只微缩喇叭天线、转换管、中央转换器与暗红镜片
export function lensModule() {
  const { add, box, strut, ring, mesh } = workshop();
  const { depth, eye } = GLASSES;
  for (const s of [-1, 1]) {
    const x = s * eye;
    // Square horn, open at the mouth; outer and inner walls so the cut shows its thickness.
    const outer = new CylinderGeometry(0.088, 0.036, 0.15, 4, 1, true).rotateY(Math.PI / 4).rotateX(-Math.PI / 2);
    add(outer.translate(x, 0, -depth - 0.025 - 0.075), paint.copperShell);
    const inner = new CylinderGeometry(0.08, 0.03, 0.15, 4, 1, true).rotateY(Math.PI / 4).rotateX(-Math.PI / 2);
    add(inner.translate(x, 0, -depth - 0.025 - 0.075), paint.copperShell);
    box(x, 0, -depth - 0.006, 0.07, 0.07, 0.012, paint.copper);
    add(new CylinderGeometry(0.042, 0.042, 0.19, 28).rotateX(Math.PI / 2).translate(x, 0, -0.005), paint.gun);
    for (const z of [-0.07, 0, 0.06]) {
      ring(new Vector3(x, 0, z), Z, 0.043, 0.005, paint.copper, 28, 5);
    }
    add(new CylinderGeometry(0.07, 0.07, 0.022, 40).rotateX(Math.PI / 2).translate(x, 0, depth + 0.012), paint.lens);
    ring(new Vector3(x, 0, depth + 0.024), Z, 0.071, 0.006, paint.silver, 40, 6);
    strut(new Vector3(x - s * 0.04, 0, -0.03), new Vector3(s * 0.07, 0, -0.03), 0.012, paint.copper, 10);
  }
  // Converter between the eyes: board, chips and a heat sink.
  // It sits above the nose arch.
  box(0, 0.03, -0.02, 0.13, 0.07, 0.15, paint.board);
  for (const [x, z] of [[-0.03, -0.065], [0.03, -0.065], [-0.03, -0.02], [0.03, -0.02]]) box(x, 0.068, z, 0.04, 0.006, 0.035, paint.chip);
  for (let k = 0; k < 5; k++) box(-0.04 + k * 0.02, 0.072, 0.03, 0.006, 0.014, 0.05, paint.silver);
  return placeGlasses(mesh());
}

const sag = (r, focal) => r * r / (4 * focal);

// Paraboloid dish with its axis on +y and the vertex at the origin.
function reflector(kit, radius, focal, segments = 48) {
  const profile = Array.from({ length: 22 }, (_, i) => {
    const r = radius * (0.04 + 0.96 * i / 21);
    return new Vector2(r, sag(r, focal));
  });
  kit.add(new LatheGeometry(profile, segments), paint.dish);
  kit.add(new TorusGeometry(radius, radius * 0.035, 5, segments).rotateX(Math.PI / 2).translate(0, sag(radius, focal), 0), paint.white);
}
const dishPoint = (r, angle, focal, lift = 0) => new Vector3(r * Math.cos(angle), sag(r, focal) + lift, r * Math.sin(angle));
function aimed(geometry, vertex) {
  return geometry.applyQuaternion(new Quaternion().setFromUnitVectors(UP, AIM)).translate(vertex.x, vertex.y, vertex.z);
}

// 03 九米天线阵列：一字排开、同一仰角的小口径抛物面天线
export function dishRow() {
  const main = workshop();
  const { radius, focal, mast } = SMALL;
  for (let k = 0; k < ROW.count; k++) {
    const p = rowPoint(k * ROW.step);
    main.box(p.x, 0.012, p.z, 0.07, 0.024, 0.07, paint.concrete);
    main.column(p.x, 0.024, p.z, 0.014, 0.011, mast - 0.024, paint.white, 14);
    const head = new Vector3(p.x, mast, p.z);
    main.box(head.x, head.y, head.z, 0.035, 0.03, 0.035, paint.steel);
    main.strut(head.clone().addScaledVector(SIDE, -0.03), head.clone().addScaledVector(SIDE, 0.03), 0.007, paint.steel, 8);

    const dish = workshop();
    reflector(dish, radius, focal);
    for (let t = 0; t < 3; t++) {
      const a = t / 3 * Math.PI * 2 + Math.PI / 2;
      dish.strut(dishPoint(radius * 0.92, a, focal, 0.002), new Vector3(0, focal - 0.004, 0), 0.0025, paint.steel, 4);
    }
    dish.add(new CylinderGeometry(0.008, 0.011, 0.02, 12).translate(0, focal, 0), paint.gun);
    dish.add(new CylinderGeometry(0.016, 0.02, 0.022, 14).translate(0, -0.009, 0), paint.steel);
    main.add(aimed(dish.mesh(), head.clone().addScaledVector(AIM, 0.02)));
  }
  return main.mesh();
}

// 04 五十米射电望远镜：阵列尽头的两台大口径天线，含底座机房、塔座、叉臂、背架与四脚馈源支撑
export function bigDishes() {
  const main = workshop();
  const { radius, focal, mast } = BIG;
  for (const s of BIG.at) {
    const p = rowPoint(s);
    main.box(p.x, 0.04, p.z, 0.24, 0.08, 0.24, paint.white);
    main.box(p.x, 0.045, p.z + 0.121, 0.05, 0.06, 0.004, paint.gun);
    main.column(p.x, 0.08, p.z, 0.075, 0.06, mast - 0.16, paint.white, 32);
    main.ring(new Vector3(p.x, mast - 0.08, p.z), UP, 0.07, 0.012, paint.steel, 40);
    const top = new Vector3(p.x, mast - 0.07, p.z);
    main.box(top.x, top.y, top.z, 0.16, 0.03, 0.16, paint.steel);
    const axle = new Vector3(p.x, mast, p.z);
    for (const k of [-1, 1]) {
      main.strut(top.clone().addScaledVector(SIDE, k * 0.07), axle.clone().addScaledVector(SIDE, k * 0.13), 0.02, paint.white, 8);
    }
    main.strut(axle.clone().addScaledVector(SIDE, -0.15), axle.clone().addScaledVector(SIDE, 0.15), 0.018, paint.steel, 12);
    const weight = axle.clone().addScaledVector(AIM, -0.11);
    main.strut(axle, weight, 0.016, paint.steel, 8);
    main.box(weight.x, weight.y, weight.z, 0.1, 0.05, 0.08, paint.gun);

    const dish = workshop();
    reflector(dish, radius, focal, 80);
    for (const r of [0.12, 0.21]) {
      dish.add(new TorusGeometry(r, 0.0025, 4, 64).rotateX(Math.PI / 2).translate(0, sag(r, focal) + 0.002, 0), paint.steel);
    }
    dish.add(new CylinderGeometry(0.05, 0.045, 0.06, 24).translate(0, -0.03, 0), paint.steel);
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2;
      const hub = new Vector3(0.045 * Math.cos(a), -0.05, 0.045 * Math.sin(a));
      dish.strut(hub, dishPoint(radius * 0.96, a, focal, -0.008), 0.005, paint.steel, 4);
      dish.strut(dishPoint(radius * 0.5, a, focal, -0.006), new Vector3(0.12 * Math.cos(a), -0.05, 0.12 * Math.sin(a)), 0.0035, paint.steel, 4);
    }
    dish.add(new TorusGeometry(0.12, 0.004, 4, 48).rotateX(Math.PI / 2).translate(0, -0.05, 0), paint.steel);
    for (let k = 0; k < 4; k++) {
      const a = (k + 0.5) / 4 * Math.PI * 2;
      dish.strut(dishPoint(radius * 0.88, a, focal, 0.003), new Vector3(0, focal - 0.01, 0), 0.0045, paint.white, 6);
    }
    dish.add(new CylinderGeometry(0.04, 0.02, 0.025, 28).translate(0, focal, 0), paint.white);
    dish.add(new CylinderGeometry(0.035, 0.018, 0.08, 20).translate(0, 0.04, 0), paint.gun);
    main.add(aimed(dish.mesh(), axle.clone().addScaledVector(AIM, 0.06)));
  }
  return main.mesh();
}

// 05 卫星数据实验室：白色机房、三台卫星数据终端、接收设备机柜、激光打印机与屋顶接收天线
export function laboratory() {
  const kit = workshop();
  const { box, column } = kit;
  const { x: cx, z: cz, size: [w, h, d], wall } = LAB;
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  box(cx, wall / 2, cz, w, wall, d, paint.concrete);
  box(cx, h / 2, z0 + wall / 2, w, h, wall, paint.white);
  for (const xs of [x0 + wall / 2, x1 - wall / 2]) box(xs, h / 2, cz, wall, h, d - 2 * wall, paint.white);
  const [wx0, wx1, wy0, wy1] = [x0 + 0.05, x1 - 0.05, 0.07, 0.185];
  box(cx, wy0 / 2, z1 - wall / 2, w, wy0, wall, paint.white);
  box(cx, (wy1 + h) / 2, z1 - wall / 2, w, h - wy1, wall, paint.white);
  for (const [a, b] of [[x0, wx0], [wx1, x1]]) box((a + b) / 2, (wy0 + wy1) / 2, z1 - wall / 2, b - a, wy1 - wy0, wall, paint.white);
  for (let k = 0; k <= 4; k++) box(wx0 + (wx1 - wx0) * k / 4, (wy0 + wy1) / 2, z1 - wall / 2, 0.006, wy1 - wy0, wall * 0.6, paint.gun);
  box(cx, wy0 + 0.002, z1 + 0.004, wx1 - wx0 + 0.02, 0.006, 0.014, paint.gun);

  // Desk along the back wall carrying the COBE, WMAP and Planck terminals.
  const floor = wall, top = floor + 0.06;
  box(cx + 0.02, top, z0 + 0.065, w - 0.12, 0.008, 0.09, paint.gun);
  for (const xs of [cx - 0.16, cx + 0.2]) box(xs, floor + 0.03, z0 + 0.065, 0.008, 0.06, 0.08, paint.gun);
  for (let k = 0; k < 3; k++) {
    const x = cx - 0.13 + k * 0.105;
    box(x, top + 0.01, z0 + 0.06, 0.03, 0.012, 0.025, paint.gun);
    box(x, top + 0.052, z0 + 0.05, 0.092, 0.07, 0.022, paint.chip);
    kit.add(new BoxGeometry(0.08, 0.058, 0.004).translate(x, top + 0.052, z0 + 0.062), screen(top + 0.052, 0.029));
    box(x, top + 0.006, z0 + 0.095, 0.07, 0.004, 0.022, paint.chip);
  }
  // Receiver racks with status lamps along the left wall.
  for (const z of [z0 + 0.13, z0 + 0.25]) {
    box(x0 + 0.05, floor + 0.08, z, 0.065, 0.16, 0.1, paint.gun);
    for (let k = 0; k < 4; k++) box(x0 + 0.084, floor + 0.04 + k * 0.03, z - 0.025 + (k % 2) * 0.05, 0.004, 0.008, 0.012, k % 2 ? paint.led : paint.amber);
  }
  // Laser printer and the first sheet of curves; the laptop linked to Urumqi.
  box(x1 - 0.07, floor + 0.022, z1 - 0.08, 0.075, 0.044, 0.06, paint.white);
  kit.add(new BoxGeometry(0.05, 0.002, 0.05).rotateX(-0.25).translate(x1 - 0.07, floor + 0.05, z1 - 0.04), paint.paper);
  box(cx + 0.175, top + 0.006, z0 + 0.09, 0.065, 0.004, 0.045, paint.silver);
  kit.add(new BoxGeometry(0.065, 0.046, 0.003).rotateX(-0.25).translate(cx + 0.175, top + 0.03, z0 + 0.066), screen(top + 0.03, 0.02));
  column(cx - 0.02, floor, z1 - 0.12, 0.018, 0.018, 0.045, paint.gun, 12);
  box(cx - 0.02, floor + 0.05, z1 - 0.12, 0.05, 0.008, 0.05, paint.rubber);

  const roof = workshop();
  roof.box(cx, h + 0.012, cz, w + 0.03, 0.024, d + 0.03, paint.white);
  for (const [px, pz, sx, sz] of [[cx, z0 - 0.01, w + 0.03, 0.01], [cx, z1 + 0.01, w + 0.03, 0.01],
    [x0 - 0.01, cz, 0.01, d + 0.03], [x1 + 0.01, cz, 0.01, d + 0.03]]) {
    roof.box(px, h + 0.03, pz, sx, 0.014, sz, paint.concrete);
  }
  roof.box(cx + 0.14, h + 0.045, cz - 0.06, 0.08, 0.042, 0.07, paint.gun);
  roof.column(cx - 0.12, h + 0.024, cz, 0.012, 0.012, 0.07, paint.steel, 12);
  const mini = workshop();
  const lift = new Vector3(cx - 0.12, h + 0.1, cz);
  mini.add(new LatheGeometry(Array.from({ length: 10 }, (_, i) => {
    const r = 0.004 + 0.06 * i / 9;
    return new Vector2(r, sag(r, 0.05));
  }), 36), paint.dish);
  mini.strut(dishPoint(0.055, Math.PI / 2, 0.05), new Vector3(0, 0.045, 0), 0.003, paint.steel, 4);
  mini.add(new CylinderGeometry(0.008, 0.008, 0.015, 10).translate(0, 0.045, 0), paint.gun);
  const turn = new Quaternion().setFromUnitVectors(UP, new Vector3(-0.3, 0.8, -0.5).normalize());
  roof.add(mini.mesh().applyQuaternion(turn).translate(lift.x, lift.y, lift.z));
  return { body: kit.mesh(), roof: roof.mesh() };
}

// 06 天文馆展台：圆形展台、眼镜展架、展牌与装着另外四副眼镜的手提箱
export function plinth() {
  const { add, box, column, ring, mesh } = workshop();
  const { radius, base } = STAGE;
  add(new CylinderGeometry(radius, radius + 0.03, -base, 128).translate(0, base / 2, 0), paint.slate);
  ring(new Vector3(0, 0.002, 0), UP, radius - 0.05, 0.006, paint.brass, 160);
  ring(new Vector3(0, base + 0.03, 0), UP, radius + 0.02, 0.008, paint.brass, 160);
  for (let k = 0; k < 48; k++) {
    const a = k / 48 * Math.PI * 2;
    const len = k % 4 ? 0.03 : 0.07;
    box(Math.cos(a) * (radius - 0.09 - len / 2), 0.002, Math.sin(a) * (radius - 0.09 - len / 2), len, 0.004, 0.006, paint.brass);
  }

  // Stand: weighted disc, post, crossbar and two padded prongs.
  const { x, z, top, cradle, prong } = STAND;
  column(x, 0, z, 0.17, 0.17, 0.024, paint.gun, 48);
  ring(new Vector3(x, 0.026, z), UP, 0.15, 0.005, paint.brass, 48);
  column(x, 0.024, z, 0.028, 0.024, top - 0.024, paint.silver, 20);
  box(x, top, z, prong * 2 + 0.06, 0.026, 0.05, paint.gun);
  for (const s of [-1, 1]) {
    column(x + s * prong, top, z, 0.016, 0.014, cradle - top - 0.008, paint.silver, 14);
    box(x + s * prong, cradle - 0.004, z, 0.05, 0.012, 0.07, paint.rubber);
  }

  // Exhibit label on a sloped lectern.
  box(0, 0.025, PLACARD.z, 0.3, 0.05, 0.08, paint.gun);
  add(new BoxGeometry(0.36, 0.012, 0.13).rotateX(0.45).translate(0, 0.066, PLACARD.z), paint.brass);
  add(new BoxGeometry(0.3, 0.004, 0.09).rotateX(0.45).translate(0, 0.074, PLACARD.z + 0.004), paint.slate);

  // Hard case that carried five pairs: four still lie in the foam.
  const kit = workshop();
  kit.box(0, 0.035, 0, 0.46, 0.07, 0.3, paint.aluminium);
  kit.box(0, 0.071, 0, 0.43, 0.004, 0.27, paint.foam);
  kit.box(0, 0.035, 0.152, 0.47, 0.012, 0.006, paint.gun);
  kit.box(0, 0.05, 0.165, 0.1, 0.012, 0.016, paint.gun);
  for (const s of [-1, 1]) kit.box(s * 0.15, 0.05, 0.153, 0.03, 0.02, 0.008, paint.silver);
  for (const [gx, gz] of [[-0.11, -0.07], [0.11, -0.07], [-0.11, 0.07], [0.11, 0.07]]) {
    kit.add(extrude(goggle(0, 0.27), [], 0.03, 0).rotateX(-Math.PI / 2).translate(gx, 0.073, gz), paint.graphite);
    for (const s of [-1, 1]) {
      kit.add(new CylinderGeometry(0.018, 0.018, 0.004, 20).translate(gx + s * 0.047, 0.104, gz), paint.lens);
    }
  }
  kit.add(new BoxGeometry(0.46, 0.3, 0.025).translate(0, 0.15, 0.0125).rotateX(-0.22).translate(0, 0.07, -0.15), paint.aluminium);
  kit.add(new BoxGeometry(0.42, 0.26, 0.004).translate(0, 0.15, 0.027).rotateX(-0.22).translate(0, 0.07, -0.15), paint.foam);
  add(kit.mesh().rotateY(CASE.yaw).translate(CASE.x, 0, CASE.z));
  return mesh();
}

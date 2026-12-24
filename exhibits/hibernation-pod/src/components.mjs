import { BoxGeometry, CatmullRomCurve3, CylinderGeometry, Euler, Matrix4, Vector3 } from 'three';
import { block, loft, paint, workshop } from './kit.mjs';
import { BASE, CANOPY, COOLER, PUMP, SCREEN, TUB, across } from './layout.mjs';

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0);
const v = (x, y, z) => new Vector3(x, y, z);
const curve = points => new CatmullRomCurve3(points.map(p => v(...p)), false, 'centripetal');

// Canopy rings from the rim to the crown: superellipse plan shrinking along a
// rounded profile. Shared by the glass, the ribs and the fog inside.
export function domeRings(inset = 0, steps = 32) {
  const { a, b, height } = CANOPY;
  return Array.from({ length: steps + 1 }, (_, k) => {
    const phi = k / steps * Math.PI / 2;
    const s = Math.pow(Math.cos(phi), 0.8);
    return [Math.max(0, (a - inset) * s), Math.max(0, (b - inset) * s), 0.03 + (height - inset) * Math.pow(Math.sin(phi), 0.9)];
  });
}

// 01 透明舱盖：超椭圆穹顶玻璃、底部金属框、两道横跨的弧形肋、前沿把手与后侧铰链
export function canopy() {
  const kit = workshop();
  const glass = workshop();
  const { a, b, n, ribs } = CANOPY;
  glass.add(loft(domeRings(), { n }), paint.white);

  for (const g of block([[0.955, 0.315, 0], [1.0, 0.36, 0], [1.0, 0.36, 0.035], [0.955, 0.315, 0.035], [0.955, 0.315, 0]], { n })) kit.add(g, paint.steel);
  for (const x of ribs) {
    const rings = domeRings(-0.006, 64).filter(([ra]) => ra > Math.abs(x) + 1e-3);
    const front = rings.map(([ra, rb, y]) => [x, y, across(x, ra, rb, n)]);
    const back = [...front].reverse().map(([px, py, pz]) => [px, py, -pz]);
    kit.tube(curve([...front, ...back]), 0.011, paint.steel, 96);
  }
  kit.box(0, 0.05, b + 0.035, 0.24, 0.018, 0.02, paint.gun);
  for (const x of [-0.11, 0.11]) kit.box(x, 0.03, b + 0.02, 0.022, 0.04, 0.04, paint.gun);
  for (const x of [-0.6, 0.6]) {
    kit.box(x, 0.03, -b - 0.025, 0.12, 0.05, 0.05, paint.gun);
    kit.add(new CylinderGeometry(0.018, 0.018, 0.16, 64).rotateZ(Math.PI / 2).translate(x, 0.04, -b - 0.045), paint.steel);
  }
  return { body: kit.mesh(), glass: glass.mesh() };
}

// 02 舱体与卧床：圆角浴盆形舱体（实心壁）、环舱状态灯带、床垫、枕头与冬眠者
export function tub() {
  const { add, ball, strut, box, post, mesh } = workshop();
  const { n } = TUB;
  add(loft([[0, 0, TUB.bottom], [0.9, 0.28, TUB.bottom]], { n }), paint.white);
  add(loft([[0.9, 0.28, TUB.bottom], [0.95, 0.32, -0.27], [0.985, 0.35, -0.16], [1, 0.36, -0.02]], { n }), paint.white);
  for (const g of block([[1, 0.36, -0.02], [1, 0.36, 0], [0.94, 0.3, 0], [0.92, 0.28, -0.17], [0.88, 0.25, TUB.floor], [0, 0, TUB.floor]], { n })) add(g, paint.white);
  // Status band and a dark trim line proud of the outer wall.
  for (const g of block([[0.97, 0.335, -0.21], [0.993, 0.358, -0.21], [0.993, 0.358, -0.19], [0.98, 0.346, -0.19]], { n })) add(g, paint.lamp);
  for (const g of block([[0.995, 0.356, -0.07], [1.006, 0.367, -0.07], [1.006, 0.367, -0.05], [0.998, 0.36, -0.05]], { n })) add(g, paint.gun);

  for (const g of block([[0, 0, TUB.floor], [0.84, 0.215, TUB.floor], [0.84, 0.215, -0.168], [0.815, 0.19, -0.15], [0, 0, -0.15]], { n: 6 })) add(g, paint.mattress);
  ball(v(0.68, -0.138, 0), 1, paint.pillow, [0.1, 0.026, 0.15]);
  // Contoured headrest cheeks, woven restraint straps and raised metal buckles.
  for (const z of [-0.112, 0.112]) ball(v(0.68, -0.116, z), 1, paint.pillow, [0.092, 0.036, 0.034], 64);
  box(0.25, -0.034, 0, 0.043, 0.014, 0.315, paint.webbing);
  box(-0.38, -0.061, 0, 0.046, 0.012, 0.19, paint.webbing);
  for (const [x, y, z] of [[0.25, -0.024, 0.108], [-0.38, -0.052, 0.058]]) {
    box(x, y, z, 0.052, 0.012, 0.039, paint.steel);
    box(x, y + 0.007, z, 0.029, 0.005, 0.02, paint.dark);
  }
  // Flush titanium fasteners along the rim catch narrow highlights in solo view.
  for (const x of [-0.78, -0.42, 0, 0.42, 0.78]) for (const side of [-1, 1]) {
    post(x, side * across(x, 0.972, 0.332, n), -0.008, 0.002, 0.007, 0.007, paint.steel, 64);
  }

  // Sleeper, head toward the circulation tower.
  const s = paint.skin;
  ball(v(0.665, -0.062, 0), 0.066, s, [1.12, 0.95, 0.88], 28);
  strut(v(0.6, -0.08, 0), v(0.54, -0.09, 0), 0.03, s);
  ball(v(0.43, -0.093, 0), 1, s, [0.11, 0.058, 0.15], 24);
  ball(v(0.24, -0.095, 0), 1, s, [0.22, 0.055, 0.12], 24);
  ball(v(0.03, -0.1, 0), 1, s, [0.12, 0.052, 0.12], 24);
  for (const z of [-0.058, 0.058]) {
    strut(v(0.02, -0.105, z), v(-0.38, -0.112, z), 0.047, s, 14);
    ball(v(-0.38, -0.112, z), 0.044, s, [1, 1, 1], 14);
    strut(v(-0.38, -0.115, z), v(-0.76, -0.12, z * 0.95), 0.037, s, 14);
    ball(v(-0.79, -0.1, z * 0.95), 1, s, [0.03, 0.05, 0.032], 12);
    const side = Math.sign(z);
    strut(v(0.44, -0.105, side * 0.15), v(0.2, -0.113, side * 0.158), 0.03, s, 12);
    ball(v(0.2, -0.113, side * 0.158), 0.029, s, [1, 1, 1], 12);
    strut(v(0.2, -0.116, side * 0.158), v(-0.02, -0.12, side * 0.14), 0.026, s, 12);
    ball(v(-0.07, -0.122, side * 0.13), 1, s, [0.048, 0.02, 0.03], 12);
  }
  return { body: mesh() };
}

// 03 体外循环系统：底座、三根透明储液柱（不冻液）、泵鼓、穿入舱壁并接到手臂的循环管路
export function pump() {
  const kit = workshop();
  const glass = workshop();
  const { post, strut, hoop, tube, add, mesh } = kit;
  const cx = 1.27, cz = -0.21;
  for (const g of block([[0, 0, BASE.top], [0.2, 0.2, BASE.top], [0.2, 0.2, -0.4], [0.18, 0.18, -0.37], [0, 0, -0.37]], { n: 6, cx, cz })) add(g, paint.white);
  for (const [x, z] of PUMP.columns) {
    post(x, z, -0.37, -0.32, 0.076, 0.072, paint.steel, 28);
    post(x, z, PUMP.high - 0.04, PUMP.high + 0.02, 0.072, 0.076, paint.steel, 28);
    post(x, z, PUMP.high + 0.02, PUMP.high + 0.04, 0.03, 0.03, paint.gun, 16);
    post(x, z, -0.32, 0.12, 0.05, 0.05, paint.fluid, 28);
    for (let k = 0; k < 3; k++) {
      const t = k / 3 * Math.PI * 2 + 0.5;
      strut(v(x + Math.cos(t) * 0.07, -0.32, z + Math.sin(t) * 0.07), v(x + Math.cos(t) * 0.07, PUMP.high - 0.04, z + Math.sin(t) * 0.07), 0.006, paint.steel, 6);
    }
    for (const y of [-0.12, 0.06]) hoop(v(x, y, z), Y, PUMP.radius + 0.004, 0.006, paint.gun, 128, 16);
    // Compression fittings, graduated collars and a real four-spoke valve wheel.
    post(x, z, 0.13, 0.17, 0.026, 0.026, paint.steel, 64);
    hoop(v(x, 0.178, z), Y, 0.034, 0.005, paint.coil, 128, 16);
    for (let k = 0; k < 4; k++) {
      const t = k * Math.PI / 4;
      strut(v(x - Math.cos(t) * 0.03, 0.178, z - Math.sin(t) * 0.03), v(x + Math.cos(t) * 0.03, 0.178, z + Math.sin(t) * 0.03), 0.0035, paint.steel, 64);
    }
    for (const y of [-0.26, -0.2, -0.02]) hoop(v(x, y, z), Y, PUMP.radius + 0.001, 0.0018, paint.steel, 128, 16);
    glass.add(new CylinderGeometry(PUMP.radius, PUMP.radius, PUMP.high - 0.04 + 0.32, 64, 1, true).translate(x, (PUMP.high - 0.04 - 0.32) / 2, z), paint.white);
  }
  // Pump drum on the front of the base block.
  kit.add(new CylinderGeometry(0.058, 0.058, 0.26, 64).rotateZ(Math.PI / 2).translate(cx, -0.49, 0.02), paint.steel);
  for (const x of [cx - 0.13, cx + 0.13]) hoop(v(x, -0.49, 0.02), X, 0.058, 0.01, paint.gun, 28, 6);
  post(cx, 0.02, -0.44, -0.37, 0.02, 0.02, paint.gun, 12);

  const [c1, c2, c3] = PUMP.columns;
  const top = PUMP.high + 0.04;
  tube(curve([[c3[0], top, c3[1]], [1.21, top + 0.05, -0.22], [c1[0], top, c1[1]]]), 0.013, paint.fluid, 32, true);
  tube(curve([[c1[0], top, c1[1]], [1.12, top + 0.1, -0.2], [1.0, 0.2, -0.39], [0.82, -0.02, -0.4], [0.72, -0.08, -0.36], [0.7, -0.085, -0.3]]), 0.014, paint.fluid, 80, true);
  tube(curve([[c2[0], top, c2[1]], [1.33, top + 0.12, -0.24], [1.12, 0.26, -0.44], [0.86, -0.02, -0.43], [0.62, -0.1, -0.36], [0.6, -0.105, -0.3]]), 0.014, paint.fluid, 80, true);
  for (const [x, y] of [[0.71, -0.083], [0.61, -0.103]]) {
    const z = -across(x, 1, 0.36, TUB.n);
    hoop(v(x, y, z - 0.004), new Vector3(0, 0, 1), 0.022, 0.007, paint.steel, 20, 6);
  }
  tube(curve([[0.7, -0.085, -0.3], [0.5, -0.105, -0.25], [0.24, -0.11, -0.2], [0.12, -0.112, -0.17]]), 0.009, paint.fluid, 48, true);
  tube(curve([[0.6, -0.105, -0.3], [0.42, -0.115, -0.24], [0.16, -0.117, -0.2], [0.02, -0.118, -0.16]]), 0.009, paint.fluid, 48, true);
  return { body: mesh(), glass: glass.mesh() };
}

// 04 冷却机组：圆角机箱（薄壁）、顶部风扇罩、前侧百叶、内部压缩机与蛇形冷凝盘管、通向舱尾的冷媒管
export function cooler() {
  const { add, box, post, hoop, tube, strut, mesh } = workshop();
  const { x: cx, a, b, top, fan } = COOLER;
  for (const g of block([[a, b, BASE.top], [a, b, top - 0.03], [a - 0.02, b - 0.02, top], [0, 0, top]], { n: 8, cx })) add(g, paint.shellWhite);
  post(cx, 0, top - 0.004, top + 0.002, fan + 0.01, fan + 0.01, paint.dark, 40);
  hoop(v(cx, top + 0.012, 0), Y, fan + 0.012, 0.012, paint.steel, 48, 8);
  for (let k = 0; k < 4; k++) {
    const t = k / 4 * Math.PI;
    strut(v(cx + Math.cos(t) * fan, top + 0.03, Math.sin(t) * fan), v(cx - Math.cos(t) * fan, top + 0.03, -Math.sin(t) * fan), 0.004, paint.gun, 6);
  }
  hoop(v(cx, top + 0.03, 0), Y, fan * 0.55, 0.004, paint.gun, 36, 5);
  for (let y = -0.52; y < -0.08; y += 0.042) box(cx, y, b + 0.004, 0.3, 0.014, 0.012, paint.gun);
  box(cx, -0.03, b + 0.003, 0.26, 0.022, 0.008, paint.lamp);
  for (const z of [-0.18, 0, 0.18]) box(cx - a - 0.003, -0.3, z, 0.008, 0.46, 0.06, paint.steel);
  for (const x of [cx - 0.145, cx + 0.145]) for (const y of [-0.535, -0.065]) {
    add(new CylinderGeometry(0.008, 0.008, 0.008, 64).rotateX(Math.PI / 2).translate(x, y, b + 0.012), paint.steel);
  }

  // Horizontal hermetic compressor: rolled shell, end caps, cooling fins,
  // mounting feet and a copper manifold remain readable in the z=0 section.
  add(new CylinderGeometry(0.075, 0.075, 0.25, 64).rotateZ(Math.PI / 2).translate(cx - 0.025, -0.44, -0.075), paint.gun);
  for (const x of [cx - 0.15, cx + 0.1]) {
    hoop(v(x, -0.44, -0.075), X, 0.075, 0.008, paint.steel, 128, 16);
    box(x, -0.535, -0.075, 0.045, 0.035, 0.15, paint.steel);
  }
  for (let k = 0; k < 6; k++) {
    add(new CylinderGeometry(0.081, 0.081, 0.007, 64).rotateZ(Math.PI / 2).translate(cx - 0.115 + k * 0.036, -0.44, -0.075), paint.steel);
  }
  tube(curve([[cx - 0.12, -0.37, -0.075], [cx - 0.14, -0.32, -0.08], [cx - 0.14, -0.29, -0.14]]), 0.014, paint.coil, 64);
  for (const z of [-0.16, 0.14]) {
    const points = [];
    for (let k = 0; k <= 6; k++) {
      const y = -0.3 + k * 0.045;
      points.push([cx - 0.14, y, z], [cx + 0.14, y + 0.0225, z]);
    }
    tube(curve(points), 0.012, paint.coil, 160);
  }
  const wall = -0.985;
  for (const z of [-0.12, 0.12]) {
    add(new CylinderGeometry(0.024, 0.024, cx + a - wall + 0.05, 64).rotateZ(Math.PI / 2).translate((cx + a + wall) / 2 - 0.02, -0.14, z), paint.coil);
    for (const x of [cx + a + 0.01, wall - 0.012]) hoop(v(x, -0.14, z), X, 0.026, 0.008, paint.steel, 20, 6);
  }
  return { body: mesh() };
}

// Fan rotor for the cooler, centred on its hub; effects.mjs spins it.
export function fanBlades() {
  const { add, post, mesh } = workshop();
  const { fan } = COOLER;
  for (let k = 0; k < 7; k++) {
    add(new BoxGeometry(fan * 0.88, 0.006, 0.042).translate(fan * 0.48, 0, 0).rotateX(0.35).rotateY(k / 7 * Math.PI * 2), paint.steel);
  }
  post(0, 0, -0.006, 0.008, 0.03, 0.03, paint.gun, 18);
  return mesh();
}

// 05 控制面板：从循环塔后方升起的立柱与悬臂、倾斜显示屏（体温读数）、屏下按键条
export function consolePanel() {
  const kit = workshop();
  const { add, strut, ball, post, mesh } = kit;
  const [px, pz] = SCREEN.post;
  const [w, h] = SCREEN.size;
  post(px, pz, -0.37, -0.34, 0.05, 0.045, paint.gun, 20);
  post(px, pz, -0.34, 0.56, 0.02, 0.02, paint.steel, 16);
  ball(v(px, 0.57, pz), 0.03, paint.gun);
  const mount = screenMatrix();
  const back = v(0, 0, -0.06).applyMatrix4(mount);
  strut(v(px, 0.57, pz), back, 0.016, paint.steel);
  ball(back, 0.024, paint.gun);
  const piece = (geometry, mat) => add(geometry.applyMatrix4(mount), mat);
  piece(new BoxGeometry(w, h, 0.03), paint.gun);
  piece(new BoxGeometry(0.1, 0.07, 0.04).translate(0, 0, -0.035), paint.gun);
  // Separate elastomer gasket, machined bezel, glass display and tactile keys.
  piece(new BoxGeometry(w - 0.018, h - 0.04, 0.007).translate(0, 0.01, 0.015), paint.rubber);
  piece(new BoxGeometry(w - 0.03, h - 0.06, 0.004).translate(0, 0.012, 0.02), paint.screen);
  for (const y of [-h / 2 + 0.009, h / 2 - 0.009]) piece(new BoxGeometry(w - 0.012, 0.014, 0.013).translate(0, y, 0.021), paint.steel);
  for (const x of [-w / 2 + 0.009, w / 2 - 0.009]) piece(new BoxGeometry(0.014, h - 0.025, 0.013).translate(x, 0, 0.021), paint.steel);
  for (let k = 0; k < 5; k++) {
    piece(new CylinderGeometry(0.012, 0.014, 0.009, 64).rotateX(Math.PI / 2).translate(-0.12 + k * 0.06, -h / 2 + 0.022, 0.033), k === 4 ? paint.lamp : paint.gun);
  }
  for (const x of [-w / 2 + 0.024, w / 2 - 0.024]) for (const y of [-h / 2 + 0.025, h / 2 - 0.025]) {
    piece(new CylinderGeometry(0.0045, 0.0045, 0.006, 64).rotateX(Math.PI / 2).translate(x, y, 0.03), paint.dark);
  }
  return { body: mesh() };
}

export function screenMatrix() {
  const [sx, sy, sz] = SCREEN.center;
  return new Matrix4().makeRotationFromEuler(new Euler(SCREEN.tilt, 0.22, 0, 'YXZ')).setPosition(sx, sy, sz);
}

// 06 底座：圆角平台、平台侧面状态灯带、舱体下方收腰承台与四个支脚
export function base() {
  const { add, box, mesh } = workshop();
  const { a, b, top, bottom, n } = BASE;
  for (const g of block([[0, 0, bottom], [a, b, bottom], [a, b, top - 0.04], [a - 0.03, b - 0.03, top], [0, 0, top]], { n })) add(g, paint.pearl);
  for (const g of block([[a - 0.004, b - 0.004, -0.69], [a + 0.006, b + 0.006, -0.69], [a + 0.006, b + 0.006, -0.675], [a - 0.004, b - 0.004, -0.675]], { n })) add(g, paint.lamp);
  for (const g of block([[0, 0, top], [0.78, 0.23, top], [0.8, 0.24, -0.38], [0.9, 0.29, TUB.bottom], [0, 0, TUB.bottom]], { n: 5 })) add(g, paint.steel);
  for (const g of block([[0.8, 0.242, -0.5], [0.81, 0.248, -0.5], [0.81, 0.248, -0.47], [0.8, 0.242, -0.47]], { n: 5 })) add(g, paint.gun);
  for (const x of [-1.35, 1.35]) for (const z of [-0.36, 0.36]) box(x, bottom - 0.012, z, 0.14, 0.024, 0.1, paint.rubber);
  return { body: mesh() };
}

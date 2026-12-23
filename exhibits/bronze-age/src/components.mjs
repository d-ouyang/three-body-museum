import { CylinderGeometry, Vector3 } from 'three';
import { corner, paint, workshop } from './kit.mjs';
import { BOW, DECKS, ENGINE, ENGINE_ROOM, HULL, MAST, PLAZA, POD, SEC, SPHERE, chord } from './layout.mjs';

const X = new Vector3(1, 0, 0);

// Point on the hexagonal face whose outward normal points at angle phi (in
// the z-y plane, measured from +z toward +y), at height y, for apothem `a`.
function onFace(phi, y, a) {
  return (a - y * Math.sin(phi)) / Math.cos(phi);
}

// Bronze edge stripes along the six longitudinal hull edges between x0 and x1.
function edges(kit, x0, x1, r0, r1, mat, { cy = 0, cz = 0, size = 0.022 } = {}) {
  for (let k = 0; k < 6; k++) {
    const [ya, za] = corner(k, r0 + 0.004, 6, 0, cy, cz), [yb, zb] = corner(k, r1 + 0.004, 6, 0, cy, cz);
    kit.strut(new Vector3(x0, ya, za), new Vector3(x1, yb, zb), size / 2, mat, 6);
  }
}

// Interpolated radius of a piecewise-linear [x, r] profile.
export function radiusAt(profile, x) {
  for (let k = 0; k < profile.length - 1; k++) {
    const [xa, ra] = profile[k], [xb, rb] = profile[k + 1];
    if (x >= xa && x <= xb) return ra + (rb - ra) * (x - xa) / (xb - xa || 1);
  }
  return 0;
}

// Deck-light window rows on the hull: [face normal angle, height, switch-on order].
export const WINDOW_ROWS = [
  [-Math.PI / 6, -0.1, 0.04], [Math.PI + Math.PI / 6, -0.1, 0.04],
  [Math.PI / 6, 0.1, 0.3], [Math.PI - Math.PI / 6, 0.1, 0.3],
  [Math.PI / 6, 0.29, 0.55], [Math.PI - Math.PI / 6, 0.29, 0.55]
];
export const RIBS = [-1.28, -0.22, 0.74];

// 01 多棱柱主舰体：六棱柱厚壁舰壳、三道装甲箍、铜绿棱线、三层甲板舷窗；舱内三层甲板、隔舱、深海加速舱、餐厅与指挥舱
export function hull({ interior = true } = {}) {
  const kit = workshop();
  const { tube, prism, box, add, mesh } = kit;
  const { aft, fore, r, thick, inner } = HULL;
  tube([[aft, r], [fore, r]], thick, paint.bronze);
  for (const x of RIBS) tube([[x - 0.045, r + 0.02], [x + 0.045, r + 0.02]], 0.045, paint.armor);
  edges(kit, aft + 0.02, fore - 0.02, r, r, paint.verdigris);
  const apothem = r * SEC + 0.004;
  for (const [phi, y, level] of WINDOW_ROWS) {
    const z = onFace(phi, y, apothem);
    const turn = Math.atan2(Math.cos(phi), Math.sin(phi));
    for (let x = -0.76; x < fore - 0.06; x += 0.074) {
      if (RIBS.some(rib => Math.abs(x - rib) < 0.08)) continue;
      box(x, y, z, 0.044, 0.012, 0.03, paint.light(level), turn);
    }
  }
  if (!interior) return mesh();

  // Bulkheads: fore wall, engine-room wall, and an aft wall pierced for the conduit.
  prism([[fore - 0.04, inner], [fore - 0.02, inner]], paint.wall);
  prism([[ENGINE_ROOM - 0.01, inner], [ENGINE_ROOM + 0.01, inner]], paint.wall);
  tube([[aft + 0.02, inner], [aft + 0.04, inner]], (inner - 0.1) * SEC, paint.wall);
  for (const y of DECKS) {
    const x0 = ENGINE_ROOM + 0.01, x1 = fore - 0.04;
    box((x0 + x1) / 2, y, 0, x1 - x0, 0.014, 2 * chord(y, 0.004), paint.deck);
  }
  // Compartment partitions between decks.
  for (let b = 0; b < 2; b++) {
    const y0 = DECKS[b], y1 = DECKS[b + 1], mid = (y0 + y1) / 2;
    for (const x of [-0.3, 0.25, 0.8]) box(x + b * 0.12, mid, 0, 0.012, y1 - y0 - 0.014, 2 * chord(Math.max(Math.abs(y0), Math.abs(y1)), 0.006), paint.wall);
  }
  // Lowest hold: two rows of deep-sea acceleration tanks.
  for (let x = -0.72; x < 0.95; x += 0.1) {
    for (const z of [-0.16, 0.16]) {
      add(new CylinderGeometry(0.038, 0.038, 0.13, 14).translate(x, -0.29, z), paint.tank);
    }
  }
  box(0.12, -0.36, 0, 1.7, 0.02, 0.5, paint.gun);
  // Lower deck: one of the four mess halls (long tables) and crew berths.
  for (let x = -0.68; x < -0.32; x += 0.11) box(x, -0.17, 0, 0.07, 0.04, 0.5, paint.wall);
  for (const z of [-0.18, 0, 0.18]) box(0.0, -0.17, z, 0.42, 0.02, 0.06, paint.brass);
  for (let x = 0.36; x < 1.1; x += 0.12) for (const z of [-0.2, 0.2]) box(x, -0.165, z, 0.08, 0.05, 0.12, paint.verdigris);
  // Middle deck: holographic garden panels and a fountain basin.
  for (const z of [-0.33, 0.33]) box(-0.05, 0.1, z, 0.5, 0.15, 0.012, paint.leaf);
  add(new CylinderGeometry(0.07, 0.08, 0.03, 20).translate(0.55, 0.025, 0), paint.water);
  add(new CylinderGeometry(0.012, 0.012, 0.12, 8).translate(0.55, 0.07, 0), paint.water);
  for (let x = -0.68; x < -0.3; x += 0.09) box(x, 0.04, 0.15, 0.06, 0.06, 0.06, paint.verdigris);
  // Upper deck: command centre facing a screen wall at the fore bulkhead.
  box(fore - 0.07, 0.3, 0, 0.02, 0.12, 0.36, paint.screen);
  for (const z of [-0.14, 0, 0.14]) box(1.0, 0.235, z, 0.07, 0.05, 0.08, paint.gun);
  for (let x = -0.68; x < 0.5; x += 0.16) box(x, 0.24, 0, 0.1, 0.06, 0.3, paint.wall);
  return mesh();
}

// 02 舰首装甲与武器舱：楔形厚装甲舰首、两层叠甲、铜绿棱线、首端六个发射口；舱内次声波氢弹弹架
export function bow({ interior = true } = {}) {
  const kit = workshop();
  const { tube, prism, barrel, hoop, ball, mesh } = kit;
  const { profile, thick } = BOW;
  tube(profile, thick, paint.armor);
  for (const [x0, x1] of [[1.28, 1.46], [1.56, 1.74]]) {
    tube([[x0, radiusAt(profile, x0) + 0.02], [x1, radiusAt(profile, x1) + 0.02]], 0.035, paint.darkBronze);
  }
  for (let k = 0; k < profile.length - 1; k++) {
    const [x0, r0] = profile[k], [x1, r1] = profile[k + 1];
    edges(kit, x0, x1, r0, r1, paint.verdigris);
  }
  const nose = BOW.nose;
  prism([[nose - 0.03, 0.235], [nose + 0.02, 0.2]], paint.darkBronze);
  barrel(nose + 0.02, nose + 0.026, 0.04, 0.04, paint.dark, 16);
  for (let k = 0; k < 6; k++) {
    const [y, z] = corner(k + 0.5, 0.125);
    barrel(nose + 0.012, nose + 0.024, 0.03, 0.03, paint.dark, 14, y, z);
  }
  if (!interior) return mesh();
  // Weapons bay: six infrasound H-bombs in a ring rack, plus the centre launch tube.
  for (let k = 0; k < 6; k++) {
    const [y, z] = corner(k + 0.5, 0.16);
    barrel(1.3, 1.66, 0.036, 0.036, paint.bomb, 16, y, z);
    ball(new Vector3(1.66, y, z), 0.036, paint.brass, [2.2, 1, 1], 14);
  }
  for (const x of [1.38, 1.58]) hoop(new Vector3(x, 0, 0), X, 0.16, 0.012, paint.gun, 36, 6);
  barrel(1.3, nose - 0.03, 0.05, 0.05, paint.gun, 16);
  prism([[1.27, HULL.inner - 0.01], [1.29, HULL.inner - 0.01]], paint.wall);
  return mesh();
}

// 03 侧舷生态舱段：左右两条六棱舱，舱顶与外侧的生态舷窗、连接挂架；舱内草地、树木、喷泉鱼池与冬眠舱
export function pod(side, { interior = true } = {}) {
  const kit = workshop();
  const { tube, prism, box, barrel, ball, add, mesh } = kit;
  const { aft, fore, r, thick, y: cy } = POD;
  const cz = side * POD.z;
  const at = { cy, cz };
  const profile = [[aft, 0.11], [aft + 0.1, r], [fore - 0.1, r], [fore, 0.11]];
  tube(profile, thick, paint.bronze, at);
  for (const x of [aft, fore]) prism([[x - 0.006, 0.112], [x + 0.006, 0.112]], paint.darkBronze, at);
  for (const x of [-0.45, 0.3]) kit.tube([[x - 0.03, r + 0.014], [x + 0.03, r + 0.014]], 0.03, paint.armor, at);
  edges(kit, aft + 0.1, fore - 0.1, r, r, paint.verdigris, { ...at, size: 0.014 });
  // Garden windows on the top face and the outboard upper face.
  const apothem = r * SEC + 0.003;
  const faces = [Math.PI / 2, side > 0 ? Math.PI / 6 : Math.PI - Math.PI / 6];
  for (const phi of faces) {
    const turn = Math.atan2(Math.cos(phi), Math.sin(phi));
    const y = phi === Math.PI / 2 ? apothem : 0.075;
    const z = phi === Math.PI / 2 ? 0 : onFace(phi, y, apothem);
    for (let x = aft + 0.16; x < fore - 0.12; x += 0.07) {
      if (Math.abs(x + 0.45) < 0.06 || Math.abs(x - 0.3) < 0.06) continue;
      box(x, cy + y, cz + z, 0.05, 0.01, phi === Math.PI / 2 ? 0.07 : 0.05, paint.light(0.72), turn);
    }
  }
  // Pylons tying the pod to the hull's side edge.
  for (const x of [-0.62, 0.42]) {
    const z0 = side * (HULL.r - 0.02), z1 = side * (POD.z - r * SEC + 0.01);
    box(x, cy, (z0 + z1) / 2, 0.16, 0.06, Math.abs(z1 - z0), paint.darkBronze);
    box(x, cy, (z0 + z1) / 2, 0.18, 0.02, Math.abs(z1 - z0) + 0.02, paint.verdigris);
  }
  if (!interior) return mesh();
  const floor = cy - 0.07, half = POD.r - thick / SEC - 0.07 / Math.sqrt(3) - 0.004;
  box((aft + fore) / 2, floor, cz, fore - aft - 0.24, 0.012, 2 * half, paint.leaf);
  box(-0.28, cy, cz, 0.012, 0.14, 2 * half, paint.wall);
  // Fore garden: trees, a fountain and a fish pond.
  for (const [x, dz, s] of [[0.0, -0.06, 1], [0.16, 0.06, 0.8], [0.62, -0.05, 0.9], [0.68, 0.07, 0.7], [-0.12, 0.07, 0.75]]) {
    add(new CylinderGeometry(0.006, 0.009, 0.07 * s, 6).translate(x, floor + 0.035 * s, cz + dz), paint.trunk);
    ball(new Vector3(x, floor + 0.08 * s, cz + dz), 0.04 * s, paint.leaf, [1, 0.9, 1], 10);
  }
  box(0.4, floor + 0.009, cz, 0.16, 0.008, 0.12, paint.water);
  add(new CylinderGeometry(0.008, 0.008, 0.08, 8).translate(0.4, floor + 0.045, cz), paint.water);
  ball(new Vector3(0.4, floor + 0.09, cz), 0.014, paint.water, [1, 1, 1], 8);
  // Aft: hibernation capsules.
  for (let x = aft + 0.2; x < -0.34; x += 0.1) {
    for (const dz of [-0.06, 0.06]) {
      barrel(x - 0.035, x + 0.035, 0.026, 0.026, paint.pod, 12, floor + 0.03, cz + dz);
    }
  }
  return mesh();
}

// 04 舰尾广场与舷窗：舰尾六棱舱段，朝后的环形大舷窗与窗棂、中央导管井、环形回廊与灯带
export function plaza({ interior = true } = {}) {
  const kit = workshop();
  const { tube, cap, box, mesh } = kit;
  const { aft, window: [w0, w1] } = PLAZA;
  const fore = PLAZA.fore - 0.003, { r, thick, inner } = HULL;
  tube([[aft, r], [fore, r]], thick, paint.bronze);
  tube([[aft - 0.025, r + 0.02], [aft + 0.06, r + 0.02]], 0.045, paint.armor);
  edges(kit, aft + 0.06, fore, r, r, paint.verdigris);
  // Aft wall: outer frame, glass ring, inner frame around the conduit shaft.
  tube([[aft, inner], [aft + 0.03, inner]], (inner - w1) * SEC, paint.darkBronze);
  tube([[aft, w0], [aft + 0.03, w0]], (w0 - 0.2) * SEC, paint.darkBronze);
  cap(aft + 0.008, w1, w0, -1, paint.light(0.86));
  cap(aft + 0.02, w1, w0, 1, paint.light(0.86));
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2 + Math.PI / 6, m = (w0 + w1) / 2;
    box(aft + 0.014, Math.sin(a) * m, Math.cos(a) * m, 0.03, w1 - w0 + 0.02, 0.014, paint.brass, -a + Math.PI / 2);
  }
  tube([[aft, 0.2], [fore, 0.2]], 0.02, paint.darkBronze);
  if (!interior) return mesh();
  // Gallery ledge and lamp ring inside the hall.
  tube([[-1.62, inner], [-1.6, inner]], 0.07 * SEC, paint.deck);
  tube([[-1.585, inner - 0.002], [-1.575, inner - 0.002]], 0.008, paint.light(0.86));
  for (let k = 0; k < 6; k++) {
    const [y, z] = corner(k + 0.5, 0.31);
    box(-1.5, y, z, 0.06, 0.03, 0.03, paint.wall);
  }
  return mesh();
}

// 05 聚变星际引擎：舱内托卡马克聚变环与极向线圈、燃料球罐、中央导管、舰尾引擎座与七个喷口
export function engine() {
  const { hoop, ball, barrel, prism, mesh } = workshop();
  const { reactor, major, tube: wire, mount, exit } = ENGINE;
  hoop(new Vector3(reactor, 0, 0), X, major, wire, paint.plasma, 64, 14);
  for (let k = 0; k < 10; k++) {
    const a = k / 10 * Math.PI * 2;
    hoop(new Vector3(reactor, Math.cos(a) * major, Math.sin(a) * major), new Vector3(0, -Math.sin(a), Math.cos(a)), wire + 0.022, 0.011, paint.brass, 20, 5);
  }
  for (const [y, z] of [[0.2, 0.2], [0.2, -0.2], [-0.2, 0.2], [-0.2, -0.2]]) ball(new Vector3(-0.93, y, z), 0.07, paint.bronze);
  barrel(mount, reactor + 0.06, 0.07, 0.07, paint.gun, 18);
  barrel(-1.0, -0.86, 0.04, 0.04, paint.gun, 12);
  prism([[mount - 0.12, 0.29], [mount + 0.02, 0.27]], paint.darkBronze);
  for (const [y, z, r] of ENGINE.nozzles) {
    barrel(exit, mount - 0.12, r * 1.25, r * 0.62, paint.gun, 24, y, z);
    barrel(exit - 0.006, exit + 0.004, r * 1.12, r * 1.12, paint.thruster, 24, y, z);
    barrel(mount - 0.16, mount - 0.12, r * 0.8, r * 0.8, paint.brass, 20, y, z);
  }
  return mesh();
}

// 06 超远程通信系统：背部桁架天线塔、主副抛物面天线、相控阵板；与之相连的球形通信舱及舱内操作台
export function comm() {
  const { strut, bowl, ball, box, hoop, mesh } = workshop();
  const { x, base, top, dish } = MAST;
  box(x, base + 0.02, 0, 0.2, 0.04, 0.2, paint.darkBronze);
  const feet = [[-0.07, -0.07], [-0.07, 0.07], [0.07, 0.07], [0.07, -0.07]];
  const heads = feet.map(([dx, dz]) => new Vector3(x + dx * 0.4, top - 0.06, dz * 0.4));
  feet.forEach(([dx, dz], k) => {
    const foot = new Vector3(x + dx, base + 0.04, dz);
    strut(foot, heads[k], 0.008, paint.brass, 6);
    const next = feet[(k + 1) % 4];
    for (const t of [0.3, 0.62]) {
      const a = foot.clone().lerp(heads[k], t), b = new Vector3(x + next[0], base + 0.04, next[1]).lerp(heads[(k + 1) % 4], t);
      strut(a, b, 0.005, paint.brass, 5);
    }
  });
  // Main dish faces up and aft, toward home.
  const profile = Array.from({ length: 9 }, (_, k) => { const s = dish * k / 8; return [s, s * s * 1.3]; });
  const tilt = 0.75;
  const main = new Vector3(x, top, 0);
  bowl(profile, paint.shell, 40, g => g.rotateZ(tilt).translate(main.x, main.y, main.z));
  const axis = new Vector3(-Math.sin(tilt), Math.cos(tilt), 0);
  strut(main, main.clone().addScaledVector(axis, 0.16), 0.006, paint.gun, 6);
  ball(main.clone().addScaledVector(axis, 0.165), 0.016, paint.brass, [1, 1, 1], 10);
  hoop(main.clone().addScaledVector(axis, dish * dish * 1.3), axis, dish, 0.006, paint.brass, 48, 4);
  // Secondary dish on a side arm.
  const arm = new Vector3(x, top - 0.2, -0.12);
  strut(new Vector3(x, top - 0.2, -0.02), arm, 0.006, paint.brass, 6);
  bowl(profile.slice(0, 5).map(([s, h]) => [s * 0.8, h * 0.8]), paint.shell, 24, g => g.rotateX(-1.1).translate(arm.x, arm.y, arm.z - 0.005));
  // Phased-array panels along the dorsal face, aft of the mast.
  for (let k = 0; k < 4; k++) {
    const px = -0.95 + k * 0.17;
    box(px, base + 0.03, 0, 0.13, 0.02, 0.3, paint.verdigris, 0);
    box(px, base + 0.012, 0, 0.03, 0.024, 0.08, paint.gun);
  }
  // Spherical comms cabin, a thin shell so a section shows the console inside.
  const { x: sx, y: sy, r } = SPHERE;
  ball(new Vector3(sx, sy, 0), r, paint.shell, [1, 1, 1], 32);
  hoop(new Vector3(sx, base + 0.006, 0), new Vector3(0, 1, 0), Math.sqrt(r * r - (base - sy) ** 2) + 0.004, 0.012, paint.brass, 40, 6);
  hoop(new Vector3(sx, sy, 0), new Vector3(1, 0, 0), r + 0.002, 0.006, paint.verdigris, 40, 4);
  box(sx, sy - 0.02, 0, 0.012, 0.012, 2 * Math.sqrt(r * r - 0.0004) - 0.01, paint.wall);
  box(sx + 0.05, sy + 0.01, 0, 0.012, 0.06, 0.1, paint.screen);
  box(sx - 0.01, sy - 0.0, 0, 0.04, 0.03, 0.05, paint.gun);
  return mesh();
}

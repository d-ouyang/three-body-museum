import {
  BoxGeometry, BufferGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry,
  Matrix4, Quaternion, Shape, SphereGeometry, TorusGeometry, Vector2, Vector3
} from 'three';
import { CABIN, ECO, HUB, LANDER, REACTOR, RING, SPOKES, VANES, bandRadius } from './layout.mjs';

const X = new Vector3(1, 0, 0), UP = new Vector3(0, 1, 0);
const SHELL = 0, SOLID = 1, EMITTER = 2, THRUSTER = 3;
// [r, g, b, reflectance, emission, kind]; kind: 0 thin shell, 1 solid,
// 2 warp emitter, 3 thruster glow (2 and 3 are solid too).
export const paint = {
  hull: [.86, .89, .93, .45, 0, SHELL],
  ivory: [.9, .9, .86, .4, 0, SOLID],
  pearl: [.8, .85, .9, .6, 0, SOLID],
  gold: [.88, .72, .42, .8, 0, SOLID],
  paleGold: [.86, .78, .58, .55, 0, SOLID],
  goldShell: [.86, .76, .52, .6, 0, SHELL],
  gun: [.26, .3, .36, .55, 0, SOLID],
  dark: [.1, .12, .16, .3, 0, SOLID],
  glass: [.2, .42, .66, .95, .28, SHELL],
  greenGlass: [.45, .95, .62, .5, .65, SHELL],
  leaf: [.3, .78, .38, .2, .45, SOLID],
  tray: [.62, .66, .6, .3, 0, SOLID],
  water: [.3, .62, 1, .7, .4, SOLID],
  screen: [.4, .9, 1, .1, .9, SOLID],
  plasma: [.86, .6, 1, .2, 1, SOLID],
  heat: [1, .7, .38, .5, .22, SOLID],
  emitter: [.55, .78, .9, .6, 0, EMITTER],
  thruster: [.4, .6, .9, .2, 0, THRUSTER]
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
  // Box centred at axial x and radius r, turned to angle a about the x axis;
  // sy runs radially, sz tangentially.
  function plate(x, r, a, sx, sy, sz, mat) {
    add(new BoxGeometry(sx, sy, sz).translate(x, r, 0).rotateX(a), mat);
  }
  // Cylinder along the x axis from x0 to x1.
  function barrel(x0, x1, r0, r1, mat, seg = 24, y = 0, z = 0) {
    add(new CylinderGeometry(r1, r0, x1 - x0, seg).rotateZ(-Math.PI / 2).translate((x0 + x1) / 2, y, z), mat);
  }
  function strut(a, b, r, mat, seg = 8) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function ring(center, normal, r, wire, mat, seg = 48, tube = 6) {
    const geometry = new TorusGeometry(r, wire, tube, seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
  }
  function ball(c, r, mat, scale = [1, 1, 1], seg = 18) {
    add(new SphereGeometry(1, seg, Math.ceil(seg * 0.6)).scale(r * scale[0], r * scale[1], r * scale[2]).translate(c.x, c.y, c.z), mat);
  }
  // Solid of revolution about the x axis from [x, r] pairs. faceted = flat
  // shading on few segments; phi = [start, length] for partial bands.
  function spin(profile, segments, mat, { faceted = false, phi = [0, Math.PI * 2], lift = 0 } = {}) {
    const points = profile.map(([x, r]) => new Vector2(r + lift, x));
    let geometry = new LatheGeometry(points, segments, phi[0], phi[1]).rotateZ(-Math.PI / 2);
    if (faceted) {
      geometry = geometry.toNonIndexed();
      geometry.computeVertexNormals();
    }
    add(geometry, mat);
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
  return { add, box, plate, barrel, strut, ring, ball, spin, mesh };
}

// Profiles are listed fore to aft; LatheGeometry winds outward when the
// profile climbs, so hulls are revolved from aft to fore.
const aftward = profile => [...profile].reverse();

// 01 曲率引擎环：超椭圆截面的扁平环带、内侧 24 片曲率发射片、外侧淡金肋条与饰带、三根辐条与轮毂套环
export function band() {
  const b = RING.width / 2, a = RING.outer - RING.mid, p = RING.round;
  const section = Array.from({ length: 65 }, (_, k) => {
    const t = k / 64 * Math.PI * 2 - Math.PI / 2;
    const c = Math.cos(t), s = Math.sin(t);
    return new Vector2(RING.mid + a * Math.sign(c) * Math.pow(Math.abs(c), p), b * Math.sign(s) * Math.pow(Math.abs(s), p));
  });
  return new LatheGeometry(section, 160).rotateZ(-Math.PI / 2);
}

export function ring() {
  const kit = workshop();
  const { add, plate, ring: hoop, strut, mesh } = kit;
  add(band(), paint.pearl);

  const n = RING.emitters, inner = bandRadius(0, false);
  for (let k = 0; k < n; k++) {
    const angle = (k + 0.5) / n * Math.PI * 2;
    plate(0, inner - 0.006, angle, 0.22, 0.012, 2 * Math.PI * inner / n * 0.72, paint.emitter);
  }
  for (let k = 0; k < 24; k++) plate(0, RING.outer + 0.001, k / 24 * Math.PI * 2, 0.26, 0.01, 0.016, paint.gold);
  for (const x of [-0.13, 0.13]) hoop(new Vector3(x, 0, 0), X, bandRadius(x), 0.008, paint.gold, 160);

  const hub = [[-HUB.width / 2, HUB.inner], [-HUB.width / 2, HUB.outer], [HUB.width / 2, HUB.outer], [HUB.width / 2, HUB.inner]];
  const loop = [...hub, hub[0]].map(([x, r]) => new Vector2(r, x));
  add(new LatheGeometry(loop, 48).rotateZ(-Math.PI / 2), paint.paleGold);
  for (const x of [-0.05, 0.05]) hoop(new Vector3(x, 0, 0), X, HUB.outer, 0.008, paint.gold, 48);

  for (const angle of SPOKES) {
    const from = HUB.outer - 0.015, to = inner + 0.005;
    plate(0, (from + to) / 2, angle, 0.05, to - from, 0.075, paint.pearl);
    const dir = new Vector3(0, Math.cos(angle), Math.sin(angle));
    const side = new Vector3(0, -Math.sin(angle), Math.cos(angle)).multiplyScalar(0.046);
    for (const s of [1, -1]) {
      strut(dir.clone().multiplyScalar(from + 0.02).addScaledVector(side, s), dir.clone().multiplyScalar(to - 0.02).addScaledVector(side, s), 0.007, paint.gold, 6);
    }
  }
  return mesh();
}

// 02 乘员舱与驾驶舱：8 棱面舱壳、棱锥机首与舷窗、甲板、两把座椅、操纵台、休眠舱、后舱口与舱顶通信天线
export function cabin() {
  const { box, barrel, ring: hoop, ball, spin, strut, add, mesh } = workshop();
  const facet = Math.PI * 2 / 8;
  spin(aftward(CABIN.profile), 8, paint.hull, { faceted: true });
  spin([[0.56, 0.09], [0.44, 0.14]].reverse(), 3, paint.glass, { faceted: true, phi: [5 * facet, 3 * facet], lift: 0.004 });
  spin([[0.3, 0.16], [0.2, 0.16]].reverse(), 8, paint.goldShell, { faceted: true, lift: 0.002 });

  const deck = -0.075;
  box(0.15, deck, 0, 0.54, 0.01, 0.2, paint.gun);
  for (const z of [-0.052, 0.052]) {
    box(0.33, deck + 0.025, z, 0.06, 0.04, 0.05, paint.ivory);
    box(0.298, deck + 0.075, z, 0.012, 0.08, 0.05, paint.ivory);
    box(0.33, deck + 0.05, z, 0.05, 0.008, 0.044, paint.paleGold);
  }
  box(0.43, deck + 0.04, 0, 0.04, 0.07, 0.14, paint.dark);
  for (const z of [-0.04, 0, 0.04]) box(0.448, deck + 0.075, z, 0.003, 0.028, 0.032, paint.screen);
  for (const z of [-0.088, 0.088]) {
    barrel(-0.02, 0.17, 0.032, 0.032, paint.ivory, 16, 0.025, z);
    barrel(0.03, 0.12, 0.033, 0.033, paint.glass, 16, 0.025, z);
  }
  hoop(new Vector3(-0.12, 0, 0), X, 0.1, 0.012, paint.gold, 32);

  const mast = new Vector3(0.3, CABIN.radius - 0.02, 0), top = new Vector3(0.3, 0.205, 0);
  strut(mast, top, 0.008, paint.gun, 8);
  const dish = Array.from({ length: 7 }, (_, k) => {
    const r = 0.055 * k / 6;
    return new Vector2(r, 0.205 + r * r * 5);
  });
  add(new LatheGeometry(dish, 24).translate(0.3, 0, 0), paint.goldShell);
  ball(new Vector3(0.3, 0.232, 0), 0.008, paint.gun, [1, 1, 1], 10);
  return mesh();
}

// 03 生态维生舱：12 棱面舱壳、前后隔板、两道温室舷窗、金色饰环、中央水柱与环绕种植架
export function ecology() {
  const { barrel, plate, ring: hoop, ball, spin, mesh } = workshop();
  const facet = Math.PI * 2 / 12;
  spin(aftward(ECO.profile), 12, paint.hull, { faceted: true });
  for (const [x0, x1] of [[-0.24, -0.32], [-0.44, -0.52]]) {
    for (let k = 0; k < 12; k += 2) {
      spin([[x1, 0.195], [x0, 0.195]], 1, paint.greenGlass, { faceted: true, phi: [k * facet, facet], lift: 0.004 });
    }
  }
  for (const x of [-0.2, -0.56]) hoop(new Vector3(x, 0, 0), X, 0.194, 0.006, paint.gold, 12, 4);
  barrel(-0.15, -0.142, 0.148, 0.148, paint.paleGold, 24);
  barrel(-0.618, -0.61, 0.168, 0.168, paint.paleGold, 24);

  barrel(-0.6, -0.16, 0.035, 0.035, paint.water, 20);
  for (const x of [-0.19, -0.57]) barrel(x - 0.01, x + 0.01, 0.05, 0.05, paint.gun, 20);
  for (let k = 0; k < 6; k++) {
    const a = (k + 0.5) / 6 * Math.PI * 2;
    plate(-0.38, 0.13, a, 0.36, 0.012, 0.08, paint.tray);
    const dir = new Vector3(0, Math.cos(a), Math.sin(a));
    for (let j = 0; j < 6; j++) {
      const c = dir.clone().multiplyScalar(0.108).setX(-0.53 + j * 0.06);
      ball(c, 0.02, paint.leaf, [1.3, 0.8, 1.3], 8);
    }
  }
  return mesh();
}

// 04 聚变动力舱：鼓形舱壳、托卡马克聚变环与极向线圈、中央导管、燃料球罐、推进喷管
export function reactor({ shell = true } = {}) {
  const { barrel, ring: hoop, ball, spin, mesh } = workshop();
  const x0 = REACTOR.torus, major = 0.13;
  hoop(new Vector3(x0, 0, 0), X, major, 0.035, paint.plasma, 64, 12);
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2;
    hoop(new Vector3(x0, Math.cos(a) * major, Math.sin(a) * major), new Vector3(0, -Math.sin(a), Math.cos(a)), 0.052, 0.008, paint.gold, 20, 5);
  }
  barrel(-1.08, -0.64, 0.025, 0.025, paint.gun, 16);
  for (const y of [-0.1, 0.1]) ball(new Vector3(-0.72, y, 0), 0.05, paint.pearl);
  if (!shell) return mesh();

  spin(aftward(REACTOR.profile), 16, paint.hull, { faceted: true });
  hoop(new Vector3(-0.875, 0, 0), X, 0.235, 0.008, paint.gold, 64);
  barrel(REACTOR.aft, REACTOR.nozzle, 0.13, 0.07, paint.gun, 24);
  barrel(REACTOR.aft, REACTOR.aft + 0.006, 0.12, 0.12, paint.thruster, 24);
  return mesh();
}

// 05 辐射散热翼：X 形布置的四片后掠梯形翼板、热管条纹、前缘与翼尖骨架、尾部连接环
export function radiators() {
  const { add, plate, strut, ring: hoop, mesh } = workshop();
  const { root, tip, span } = VANES;
  const shape = new Shape([
    new Vector2(root[1], span[0]), new Vector2(root[0], span[0]),
    new Vector2(tip[0], span[1]), new Vector2(tip[1], span[1])
  ]);
  const thick = 0.014;
  const fore = r => root[0] + (tip[0] - root[0]) * (r - span[0]) / (span[1] - span[0]);
  const aft = r => root[1] + (tip[1] - root[1]) * (r - span[0]) / (span[1] - span[0]);
  for (const angle of VANES.angles) {
    const dir = new Vector3(0, Math.cos(angle), Math.sin(angle));
    const side = new Vector3(0, -Math.sin(angle), Math.cos(angle));
    const basis = new Matrix4().makeBasis(X, dir, side);
    add(new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2).applyMatrix4(basis), paint.paleGold);
    for (let r = 0.27; r < span[1] - 0.02; r += 0.075) {
      const x0 = aft(r) + 0.03, x1 = fore(r) - 0.03;
      plate((x0 + x1) / 2, r, angle, x1 - x0, 0.01, thick + 0.008, paint.heat);
    }
    const lead = [new Vector3(root[0], 0, 0).addScaledVector(dir, span[0]), new Vector3(tip[0], 0, 0).addScaledVector(dir, span[1])];
    const end = new Vector3(tip[1], 0, 0).addScaledVector(dir, span[1]);
    strut(lead[0], lead[1], 0.009, paint.gun, 6);
    strut(lead[1], end, 0.009, paint.gun, 6);
  }
  hoop(new Vector3(-1.5, 0, 0), X, VANES.inner, 0.012, paint.gun, 48);
  return mesh();
}

// 06 穿梭着陆艇：扁平升力体艇身、座舱罩、下斜尾翼、尾部推进器与对接支架
export function lander() {
  const { box, barrel, ball, strut, add, mesh } = workshop();
  const { x, y, size: [sx, sy, sz] } = LANDER;
  ball(new Vector3(x, y, 0), 1, paint.ivory, [sx, sy, sz], 28);
  ball(new Vector3(x - 0.02, y + 0.032, 0), 1, paint.pearl, [0.09, 0.03, 0.055], 18);
  ball(new Vector3(x + 0.085, y + 0.026, 0), 1, paint.glass, [0.05, 0.022, 0.04], 16);
  for (const s of [-1, 1]) {
    add(new BoxGeometry(0.08, 0.05, 0.006).rotateX(s * 0.7).translate(x - 0.14, y - 0.03, s * 0.072), paint.paleGold);
    barrel(x - 0.205, x - 0.15, 0.018, 0.02, paint.gun, 12, y, s * 0.04);
  }
  ball(new Vector3(x + 0.02, y - 0.01, 0), 1, paint.gold, [0.15, 0.03, 0.112], 20);
  for (const dx of [-0.035, 0.035]) {
    strut(new Vector3(x + dx, y + sy * 0.6, 0), new Vector3(x + dx * 0.6, -0.19, 0), 0.007, paint.paleGold, 8);
  }
  box(x, -0.2, 0, 0.06, 0.012, 0.03, paint.gun);
  return mesh();
}

import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, Euler, Float32BufferAttribute,
  IcosahedronGeometry, LatheGeometry, Matrix4, Quaternion, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3
} from 'three';
import { ALGAE_BALLS, BOTTLE, LANDS, SHELL, SUN } from './layout.mjs';

const UP = new Vector3(0, 1, 0);
const SHELLKIND = 0, SOLID = 1, GLOW = 2;
// [r, g, b, reflectance, emission, kind]
export const paint = {
  steel: [.74, .77, .8, .7, 0, SOLID],
  darkSteel: [.32, .35, .4, .5, 0, SOLID],
  brass: [.86, .7, .42, .75, 0, SOLID],
  brassShell: [.9, .76, .48, .8, 0, SHELLKIND],
  bulb: [1, .9, .62, 0, 1, GLOW],
  orange: [1, .5, .2, .55, .1, SOLID],
  gold: [1, .78, .3, .6, .08, SOLID],
  silver: [.86, .9, .94, .8, .05, SOLID],
  fin: [1, .66, .4, .3, .12, SOLID],
  eye: [.04, .04, .05, .6, 0, SOLID],
  algae: [.28, .72, .34, .2, .08, SOLID],
  deepAlgae: [.16, .5, .3, .2, .05, SOLID],
  soil: [.42, .3, .2, .1, 0, SOLID],
  rock: [.5, .46, .4, .15, 0, SOLID],
  grass: [.42, .86, .32, .15, .1, SOLID],
  youngGrass: [.62, .94, .4, .15, .14, SOLID],
  dew: [.8, .95, 1, .95, .35, SOLID],
  board: [.12, .28, .22, .3, 0, SOLID],
  chip: [.1, .1, .12, .5, 0, SOLID],
  core: [.45, .95, 1, 0, 1, GLOW],
  lamp: [.55, 1, .7, 0, 1, GLOW],
  lens: [.6, .85, 1, 0, 1, GLOW]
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
  function box(c, s, mat) {
    add(new BoxGeometry(s[0], s[1], s[2]).translate(c[0], c[1], c[2]), mat);
  }
  function strut(a, b, r0, mat, seg = 8, r1 = r0) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r1, r0, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function ball(c, r, mat, scale = [1, 1, 1], seg = 18) {
    add(new SphereGeometry(1, seg, Math.ceil(seg * 0.6)).scale(r * scale[0], r * scale[1], r * scale[2]).translate(c[0], c[1], c[2]), mat);
  }
  function hoop(c, r, wire, mat, seg = 64, axis = 'y') {
    const geometry = new TorusGeometry(r, wire, 8, seg);
    if (axis === 'y') geometry.rotateX(Math.PI / 2);
    if (axis === 'x') geometry.rotateY(Math.PI / 2);
    add(geometry.translate(c[0], c[1], c[2]), mat);
  }
  // Solid of revolution about the y axis from [y, r] pairs, listed bottom to top.
  function spin(profile, segments, mat, y0 = 0) {
    add(new LatheGeometry(profile.map(([y, r]) => new Vector2(r, y + y0)), segments), mat);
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
  return { add, box, strut, ball, hoop, spin, mesh };
}

// Small deterministic generator so the model is identical on every load.
function random(seed) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

// 01 透明球壳：上下两个玻璃半球（透明面单独渲染）与金属密封环；下半球底部有注水密封口
export function hemisphere(upper) {
  const { radius } = SHELL;
  const geometry = new SphereGeometry(radius, 96, 36, 0, Math.PI * 2, upper ? 0 : Math.PI / 2, Math.PI / 2);
  const { add, mesh } = workshop();
  add(geometry, paint.steel);
  return mesh();
}

export function shellMetal(upper) {
  const { hoop, spin, strut, mesh } = workshop();
  const s = upper ? 1 : -1;
  hoop([0, s * 0.012, 0], SHELL.radius + 0.004, SHELL.flange, paint.steel, 128);
  hoop([0, s * 0.034, 0], SHELL.radius - 0.004, 0.006, paint.brass, 128);
  if (!upper) {
    spin([[-1.05, 0], [-1.05, 0.04], [-1.03, 0.055], [-0.99, 0.055], [-0.975, 0.07], [-0.965, 0]], 24, paint.darkSteel);
    hoop([0, -0.985, 0], 0.07, 0.008, paint.brass, 32);
    strut(new Vector3(0, -1.05, 0), new Vector3(0, -1.08, 0), 0.016, paint.steel, 12);
  }
  return mesh();
}

// 02 小太阳：顶部外罩与散热鳍、穿过球壳的吊杆、金色反光碗与发光灯球
export function sun() {
  const { spin, box, strut, ball, hoop, add, mesh } = workshop();
  const [, by] = SUN.bulb;
  spin([[0.975, 0.02], [0.975, SUN.cap], [1.0, SUN.cap + 0.006], [1.05, 0.15], [1.085, 0.1], [SUN.top, 0.04], [SUN.top + 0.004, 0]], 40, paint.steel);
  hoop([0, 0.99, 0], SUN.cap + 0.004, 0.009, paint.brass, 48);
  for (let k = 0; k < 10; k++) {
    const a = k / 10 * Math.PI * 2;
    add(new BoxGeometry(0.006, 0.05, 0.06).translate(0, 1.055, 0.12).rotateY(a), paint.darkSteel);
  }
  ball([0, SUN.top + 0.012, 0], 0.022, paint.lamp, [1, 0.6, 1], 12);
  strut(new Vector3(0, 0.98, 0), new Vector3(0, by + 0.07, 0), 0.016, paint.darkSteel, 12);
  const bowl = Array.from({ length: 9 }, (_, k) => {
    const r = 0.03 + 0.11 * k / 8;
    return [by + 0.1 - 0.075 * (k / 8) ** 1.6, r];
  });
  spin(bowl.slice().reverse(), 40, paint.brassShell);
  hoop([0, bowl[8][0], 0], 0.14, 0.006, paint.brass, 48);
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * Math.PI * 2 + 0.5;
    strut(new Vector3(0, by + 0.085, 0), new Vector3(Math.cos(a) * 0.06, by + 0.045, Math.sin(a) * 0.06), 0.004, paint.brass, 6);
  }
  ball(SUN.bulb, SUN.radius, paint.bulb, [1, 1, 1], 28);
  box([0, by + 0.075, 0], [0.04, 0.02, 0.04], paint.darkSteel);
  return mesh();
}

// Water balls of one kind, merged into a single veil geometry.
export function waterBalls(balls) {
  const { ball, mesh } = workshop();
  for (const { c, r } of balls) ball(c, r, paint.dew, [1, 1, 1], 48);
  return mesh();
}

// 03 小鱼：纺锤形鱼身、叉形尾鳍、背鳍与眼睛；头朝 +x，以原点为中心
export function fish(color) {
  const { ball, add, mesh } = workshop();
  const body = paint[color];
  ball([0, 0, 0], 1, body, [0.04, 0.017, 0.012], 16);
  ball([0.024, 0.002, 0], 1, body, [0.02, 0.014, 0.011], 12);
  for (const s of [1, -1]) {
    add(new ConeGeometry(0.013, 0.032, 4).scale(1, 1, 0.25).rotateZ(Math.PI / 2 + s * 0.55).translate(-0.05, s * 0.01, 0), paint.fin);
    ball([0.03, 0.005, s * 0.0095], 0.0035, paint.eye, [1, 1, 1], 8);
  }
  add(new ConeGeometry(0.008, 0.02, 4).scale(1.6, 1, 0.2).rotateZ(-0.3).translate(0.002, 0.02, 0), paint.fin);
  const geometry = mesh().scale(1.6, 1.6, 1.6);
  geometry.computeBoundingBox();
  return geometry;
}

// 04 绿藻：漂在水球里的丝状藻团，细丝从中心向外弯曲舒展
export function algae() {
  const { add, ball, mesh } = workshop();
  ALGAE_BALLS.forEach(({ c, r }, b) => {
    const rand = random(20 + b * 7);
    const center = new Vector3(...c);
    ball(c, r * 0.16, paint.deepAlgae, [1.2, 0.9, 1], 12);
    for (let k = 0; k < 15; k++) {
      const dir = new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
      const side = new Vector3().crossVectors(dir, UP).normalize();
      if (side.lengthSq() < 0.01) side.set(1, 0, 0);
      const reach = r * (0.55 + 0.3 * rand());
      const wave = 0.06 + 0.06 * rand();
      const points = Array.from({ length: 6 }, (_, j) => {
        const t = j / 5;
        return center.clone().addScaledVector(dir, reach * t).addScaledVector(side, Math.sin(t * 5 + k) * wave * r * 2 * t);
      });
      const tube = new TubeGeometry(new CatmullRomCurve3(points), 18, 0.0075 * (1 - 0.3 * rand()), 5, false);
      add(tube, k % 3 ? paint.algae : paint.deepAlgae);
    }
  });
  return mesh();
}

// 05 微型陆地：两块扁平土块，顶面长满青草，边缘露出小石子
function clod(land) {
  const { c, size, seed } = land;
  const rand = random(seed);
  const bumps = Array.from({ length: 6 }, () => [rand() * 6, rand() * 6, rand() * 6, 0.06 + rand() * 0.08]);
  const geometry = new IcosahedronGeometry(1, 3);
  const p = geometry.attributes.position;
  const v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let k = 1;
    for (const [a, b, d, amp] of bumps) k += amp * Math.sin(v.x * 4 + a) * Math.sin(v.y * 4 + b) * Math.sin(v.z * 4 + d);
    if (v.y > 0) v.y *= 0.35;
    else v.y *= 1.25;
    v.multiplyScalar(k);
    p.setXYZ(i, v.x * size[0], v.y * size[1], v.z * size[2]);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function landPlacement(land) {
  return new Matrix4().compose(new Vector3(...land.c), new Quaternion().setFromEuler(new Euler(...land.tilt)), new Vector3(1, 1, 1));
}

// Local top of a clod (before placement), used for grass roots and the dew drop.
export function landTop(land, u, w) {
  const [rx, ry, rz] = land.size;
  return new Vector3(u * rx, ry * 0.3 * Math.sqrt(Math.max(0, 1 - u * u - w * w)) - 0.006, w * rz);
}

export function lands() {
  const { add, ball, mesh } = workshop();
  for (const land of LANDS) {
    const place = landPlacement(land);
    const rand = random(land.seed + 100);
    add(clod(land).applyMatrix4(place), paint.soil);
    for (let k = 0; k < 7; k++) {
      const a = rand() * Math.PI * 2;
      const at = new Vector3(Math.cos(a) * land.size[0] * 0.92, -land.size[1] * (0.1 + 0.5 * rand()), Math.sin(a) * land.size[2] * 0.92).applyMatrix4(place);
      ball(at.toArray(), 0.016 + 0.012 * rand(), paint.rock, [1, 0.8, 1.1], 8);
    }
    for (let k = 0; k < land.blades; k++) {
      const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * 0.82;
      const base = landTop(land, Math.cos(a) * d, Math.sin(a) * d);
      const h = 0.04 + 0.06 * rand();
      const lean = new Vector3((rand() - 0.5) * 0.7, 1, (rand() - 0.5) * 0.7).normalize();
      const tip = base.clone().addScaledVector(lean, h);
      const blade = new ConeGeometry(0.0065, h, 3).translate(0, h / 2, 0)
        .applyQuaternion(new Quaternion().setFromUnitVectors(UP, lean)).translate(base.x, base.y, base.z)
        .applyMatrix4(place);
      add(blade, k % 4 ? paint.grass : paint.youngGrass);
      if (k % 9 === 0) ball(tip.applyMatrix4(place).toArray(), 0.005, paint.youngGrass, [1, 1, 1], 6);
    }
  }
  return mesh();
}

// The dew drop that leaves a grass blade on the first land.
export function dewRest() {
  const land = LANDS[0];
  return landTop(land, 0.25, -0.2).add(new Vector3(0, 0.095, 0)).applyMatrix4(landPlacement(land));
}

export function dew() {
  const { ball, mesh } = workshop();
  ball([0, 0, 0], 0.014, paint.dew, [1, 1.15, 1], 16);
  return mesh();
}

export function dewStem() {
  const land = LANDS[0];
  const { strut, mesh } = workshop();
  const base = landTop(land, 0.25, -0.2).applyMatrix4(landPlacement(land));
  strut(base, dewRest().add(new Vector3(0, -0.012, 0)), 0.006, paint.youngGrass, 5, 0.002);
  return mesh();
}

export function bottlePlacement() {
  return new Matrix4().compose(new Vector3(...BOTTLE.c), new Quaternion().setFromEuler(new Euler(...BOTTLE.turn)), new Vector3(1, 1, 1));
}

// 06 漂流瓶：空心金属盒、四角棱条、中腰合缝带、后端四个微型推进喷口、
// 前端中微子发射头、顶部提手与指示灯；盒内电路板、量子存储核心与电池
export function bottle() {
  const kit = workshop();
  const { box, strut, ball, add } = kit;
  const [sx, sy, sz] = BOTTLE.size, w = BOTTLE.wall;
  const hx = sx / 2, hy = sy / 2, hz = sz / 2;
  box([0, hy - w / 2, 0], [sx, w, sz], paint.steel);
  box([0, -hy + w / 2, 0], [sx, w, sz], paint.steel);
  box([0, 0, hz - w / 2], [sx, sy - 2 * w, w], paint.steel);
  box([0, 0, -hz + w / 2], [sx, sy - 2 * w, w], paint.steel);
  box([hx - w / 2, 0, 0], [w, sy - 2 * w, sz - 2 * w], paint.steel);
  box([-hx + w / 2, 0, 0], [w, sy - 2 * w, sz - 2 * w], paint.steel);
  for (const y of [-hy, hy]) for (const z of [-hz, hz]) {
    strut(new Vector3(-hx, y, z), new Vector3(hx, y, z), 0.012, paint.darkSteel, 8);
  }
  for (const x of [-hx, hx]) for (const y of [-hy, hy]) {
    strut(new Vector3(x, y, -hz), new Vector3(x, y, hz), 0.012, paint.darkSteel, 8);
  }
  for (const x of [-hx, hx]) for (const z of [-hz, hz]) {
    strut(new Vector3(x, -hy, z), new Vector3(x, hy, z), 0.012, paint.darkSteel, 8);
  }
  box([0.04, 0, 0], [0.03, sy + 0.012, sz + 0.012], paint.brass);
  for (const y of [-0.085, 0.085]) for (const z of [-0.1, 0.1]) {
    strut(new Vector3(-hx, y, z), new Vector3(-hx - 0.045, y, z), 0.016, paint.darkSteel, 12, 0.026);
    ball([-hx - 0.047, y, z], 0.012, paint.lens, [0.4, 1, 1], 10);
  }
  strut(new Vector3(hx, 0, 0), new Vector3(hx + 0.07, 0, 0), 0.075, paint.darkSteel, 28, 0.06);
  for (const x of [hx + 0.02, hx + 0.05]) {
    const ring = new TorusGeometry(0.072 - (x - hx) * 0.2, 0.007, 8, 40).rotateY(Math.PI / 2).translate(x, 0, 0);
    add(ring, paint.brass);
  }
  add(new CylinderGeometry(0.05, 0.05, 0.006, 32).rotateZ(Math.PI / 2).translate(hx + 0.072, 0, 0), paint.lens);
  strut(new Vector3(-0.1, hy, 0), new Vector3(-0.1, hy + 0.04, 0), 0.008, paint.darkSteel, 8);
  strut(new Vector3(0.14, hy, 0), new Vector3(0.14, hy + 0.04, 0), 0.008, paint.darkSteel, 8);
  strut(new Vector3(-0.1, hy + 0.04, 0), new Vector3(0.14, hy + 0.04, 0), 0.009, paint.darkSteel, 8);
  for (const [k, x] of [0.17, 0.2, 0.23].entries()) box([x, hy + 0.004, 0.11], [0.018, 0.01, 0.018], k === 0 ? paint.lamp : paint.darkSteel);

  box([0, -0.07, 0], [sx - 2 * w - 0.02, 0.014, sz - 2 * w - 0.03], paint.board);
  box([0.02, -0.04, 0], [0.09, 0.05, 0.09], paint.chip);
  box([0.02, 0.005, 0], [0.06, 0.06, 0.06], paint.core);
  for (const [x, z] of [[-0.12, -0.07], [-0.12, 0.07], [0.14, -0.08], [0.15, 0.07]]) box([x, -0.055, z], [0.05, 0.016, 0.04], paint.chip);
  strut(new Vector3(-0.2, -0.02, -0.06), new Vector3(-0.2, -0.02, 0.06), 0.035, paint.brass, 16);
  strut(new Vector3(0.22, -0.05, 0), new Vector3(hx - w, -0.05, 0), 0.01, paint.brass, 8);

  const geometry = kit.mesh().applyMatrix4(bottlePlacement());
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

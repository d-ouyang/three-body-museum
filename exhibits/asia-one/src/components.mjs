import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, LatheGeometry, Quaternion,
  RingGeometry, SphereGeometry, TorusGeometry, Vector2, Vector3
} from 'three';
import { GROUND, HULL, NORTH, PORT, SOUTH, SUNS, seeded } from './layout.mjs';

const X = new Vector3(1, 0, 0), UP = new Vector3(0, 1, 0);
const SHELL = 0, SOLID = 1, SUN = 2, CITY = 3, NOZZLE = 4, WINDOW = 5;
// [r, g, b, reflectance, emission (CITY: lights-on threshold), kind].
// kind: 0 thin shell, 1 solid, 2 artificial sun, 3 city block whose windows
// light up at night, 4 thruster throat glow, 5 hull window that shows the
// city's daylight from outside. Everything but 0 is solid.
export const paint = {
  hull: [.72, .76, .82, .5, 0, SOLID],
  hullDark: [.54, .58, .66, .45, 0, SOLID],
  window: [.2, .3, .42, .95, 0, WINDOW],
  foundation: [.4, .36, .32, .2, 0, SOLID],
  rib: [.58, .63, .7, .6, 0, SOLID],
  gun: [.26, .3, .36, .55, 0, SOLID],
  dark: [.12, .14, .18, .3, 0, SOLID],
  road: [.22, .23, .25, .12, 0, SOLID],
  pavement: [.48, .49, .5, .1, 0, SOLID],
  grass: [.3, .56, .3, .08, 0, SOLID],
  field: [.52, .62, .34, .08, 0, SOLID],
  water: [.24, .46, .78, .85, .12, SOLID],
  playground: [.26, .48, .9, .1, .05, SOLID],
  tree: [.22, .46, .26, .05, 0, SOLID],
  sun: [.92, .9, .84, .35, 0, SUN],
  gold: [.86, .72, .42, .75, 0, SOLID],
  glass: [.32, .58, .84, .9, .35, SOLID],
  red: [1, .16, .12, .2, 1, SOLID],
  mark: [.36, .62, .78, .1, .22, SOLID],
  beacon: [1, .9, .7, .2, .9, SOLID],
  deck: [.34, .37, .43, .3, 0, SOLID],
  boat: [.86, .88, .92, .55, 0, SOLID],
  engine: [.4, .62, 1, .2, .7, SOLID],
  bell: [.46, .5, .57, .6, 0, SHELL],
  throat: [.4, .6, .9, .2, 0, NOZZLE],
  tank: [.78, .8, .84, .6, 0, SOLID]
};
const building = threshold => [.68, .7, .73, .45, threshold, CITY];
const lamp = threshold => [.4, .4, .42, .1, threshold, CITY];

function flip(geometry) {
  const index = geometry.index.array;
  for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
  const normal = geometry.attributes.normal;
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i));
  return geometry;
}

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
  // Box centred at axial x and radius r, turned to angle a about the x axis;
  // sy runs radially, sz tangentially.
  function plate(x, r, a, sx, sy, sz, mat) {
    add(new BoxGeometry(sx, sy, sz).translate(x, r, 0).rotateX(a), mat);
  }
  function barrel(x0, x1, r0, r1, mat, seg = 24, y = 0, z = 0) {
    add(new CylinderGeometry(r1, r0, x1 - x0, seg).rotateZ(-Math.PI / 2).translate((x0 + x1) / 2, y, z), mat);
  }
  // Closed thick tube (or disk when r0 = 0) about the x axis: outward skin,
  // inward skin and two end rings, so sections show a solid fill.
  function tube(x0, x1, r0, r1, mat, seg = 96, skin = mat) {
    const len = x1 - x0, mid = (x0 + x1) / 2;
    add(new CylinderGeometry(r1, r1, len, seg, 1, true).rotateZ(-Math.PI / 2).translate(mid, 0, 0), skin);
    if (r0 > 0) add(flip(new CylinderGeometry(r0, r0, len, seg, 1, true)).rotateZ(-Math.PI / 2).translate(mid, 0, 0), mat);
    add(new RingGeometry(r0, r1, seg, 1).rotateY(Math.PI / 2).translate(x1, 0, 0), mat);
    add(new RingGeometry(r0, r1, seg, 1).rotateY(-Math.PI / 2).translate(x0, 0, 0), mat);
  }
  function strut(a, b, r, mat, seg = 8) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function hoop(x, r, wire, mat, seg = 96, tubular = 6) {
    add(new TorusGeometry(r, wire, tubular, seg).rotateY(Math.PI / 2).translate(x, 0, 0), mat);
  }
  function ball(c, r, mat, scale = [1, 1, 1], seg = 18) {
    add(new SphereGeometry(1, seg, Math.ceil(seg * 0.6)).scale(r * scale[0], r * scale[1], r * scale[2]).translate(c.x, c.y, c.z), mat);
  }
  // Thin surface of revolution about x from [x, r] pairs.
  function spin(profile, segments, mat) {
    add(new LatheGeometry(profile.map(([x, r]) => new Vector2(r, x)), segments).rotateZ(-Math.PI / 2), mat);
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
  return { add, plate, barrel, tube, strut, hoop, ball, spin, mesh };
}

const at = (x, r, a) => new Vector3(x, r * Math.cos(a), r * Math.sin(a));

// 01 旋转圆筒舱壁：加厚的圆筒外壳、深浅相间的壁板环带、纵向肋条与环箍、三条透光舷窗带、两端加强环
export function hull() {
  const { tube, plate, hoop, mesh } = workshop();
  const { half, inner, outer, ribs, hoops } = HULL;
  const step = 2 * half / 10;
  for (let k = 0; k < 10; k++) tube(-half + k * step, -half + (k + 1) * step, inner, outer, k % 2 ? paint.hullDark : paint.hull);
  for (let k = 0; k < ribs; k++) plate(0, outer + 0.005, (k + 0.5) / ribs * Math.PI * 2, 2 * half - 0.02, 0.01, 0.014, paint.rib);
  const gap = (2 * half - 0.5) / (hoops - 1);
  for (let k = 0; k < hoops; k++) hoop(-half + 0.25 + k * gap, outer + 0.008, 0.007, paint.rib, 128);
  for (let k = 0; k < hoops - 1; k++) {
    for (let w = 0; w < 3; w++) plate(-half + 0.25 + (k + 0.5) * gap, outer + 0.003, w / 3 * Math.PI * 2, gap - 0.07, 0.008, 0.05, paint.window);
  }
  for (const x of [-half + 0.03, half - 0.03]) tube(x - 0.03, x + 0.03, outer - 0.002, outer + 0.016, paint.gun, 128);
  return mesh();
}

// 02 内壁城市：地层、街道网格、银灰色长方体楼群、绿地水塘、蓝色操场与路灯
export function city() {
  const { tube, plate, ball, mesh } = workshop();
  const { surface, base, reach } = GROUND;
  const random = seeded(4501);
  tube(-reach - 0.03, reach + 0.03, surface, base, paint.road, 160, paint.foundation);
  for (let k = 0; k < 24; k++) plate(0, base + 0.002, (k + 0.5) / 24 * Math.PI * 2, 2 * reach, 0.004, 0.006, paint.gun);

  const blocksX = 22, blocksA = 12, lots = 4;
  const bx = 2 * reach / blocksX, ba = Math.PI * 2 / blocksA;
  const road = 0.012, lotX = (bx - road) / lots, lotA = (ba - road / surface) / lots;
  const lift = surface - 0.0006;
  for (let i = 0; i < blocksX; i++) {
    for (let j = 0; j < blocksA; j++) {
      const x0 = -reach + i * bx + road / 2, a0 = j * ba + road / surface / 2;
      const roll = random();
      const kind = roll < 0.66 ? 'town' : roll < 0.8 ? 'park' : roll < 0.86 ? 'pond' : roll < 0.92 ? 'school' : 'field';
      for (let u = 0; u < lots; u++) {
        for (let v = 0; v < lots; v++) {
          const x = x0 + (u + 0.5) * lotX, a = a0 + (v + 0.5) * lotA;
          const sx = lotX * 0.94, sz = lotA * surface * 0.94;
          const inner = u > 0 && u < lots - 1 && v > 0 && v < lots - 1;
          if (kind === 'town' || (kind === 'school' && !inner)) {
            plate(x, lift, a, sx, 0.0012, sz, paint.pavement);
            const tall = random() < 0.06 ? 0.03 : 0.006 + random() * 0.014;
            const fx = sx * (0.62 + random() * 0.26), fz = sz * (0.62 + random() * 0.26);
            plate(x, surface - tall / 2, a, fx, tall, fz, building(0.08 + random() * 0.88));
          } else if (kind === 'school') {
            plate(x, lift, a, sx, 0.0012, sz, paint.playground);
          } else if (kind === 'pond' && inner) {
            plate(x, lift, a, sx * 1.06, 0.0012, sz * 1.06, paint.water);
          } else if (kind === 'field') {
            plate(x, lift, a, sx, 0.0012, sz, (u + v) % 2 ? paint.field : paint.grass);
          } else {
            plate(x, lift, a, sx, 0.0012, sz, paint.grass);
            if (random() < 0.55) ball(at(x, surface - 0.004, a), 0.005, paint.tree, [1, 1, 1], 6);
          }
        }
      }
    }
  }
  for (let j = 0; j < blocksA; j++) {
    plate(0, surface - 0.0008, j * ba, 2 * reach, 0.0016, 0.0026, lamp(0.05));
  }
  for (let i = 0; i <= blocksX; i++) {
    const x = -reach + i * bx;
    for (let k = 0; k < 48; k++) plate(x, surface - 0.0008, (k + 0.5) / 48 * Math.PI * 2, 0.0026, 0.0016, Math.PI * 2 * surface / 48 + 0.001, lamp(0.05));
  }
  return mesh();
}

// 03 人造太阳：中轴线上三颗核聚变太阳与各自的约束环
export function suns() {
  const { ball, hoop, mesh } = workshop();
  for (const x of SUNS.xs) {
    ball(new Vector3(x, 0, 0), SUNS.radius, paint.sun, [1, 1, 1], 36);
    hoop(x, SUNS.collar, 0.0035, paint.gold, 64, 8);
  }
  return mesh();
}

// 04 北端圆盘与轴心电梯：端盖圆盘、汇向圆心的电梯辐条与轿厢、内侧加强环、轴心出入口
export function northCap() {
  const { tube, plate, hoop, barrel, mesh } = workshop();
  const { inner, outer, hub, spokes, span } = NORTH;
  tube(inner, outer, 0, HULL.outer, paint.hull, 128);
  for (const r of [0.13, 0.24, 0.33]) hoop(inner - 0.003, r, 0.004, paint.rib, 96);
  const random = seeded(77);
  for (let k = 0; k < spokes; k++) {
    const a = k / spokes * Math.PI * 2;
    plate(inner - 0.006, (span[0] + span[1]) / 2, a, 0.012, span[1] - span[0], 0.012, paint.gun);
    for (let c = 0; c < 2; c++) {
      const r = span[0] + 0.04 + random() * (span[1] - span[0] - 0.08);
      plate(inner - 0.016, r, a, 0.012, 0.022, 0.02, paint.boat);
      plate(inner - 0.0225, r, a, 0.0015, 0.016, 0.016, paint.glass);
    }
  }
  barrel(inner - 0.09, inner, hub, hub, paint.hullDark, 32);
  hoop(inner - 0.09, hub, 0.006, paint.gold, 32);
  barrel(inner - 0.092, inner - 0.088, 0, hub * 0.8, paint.glass, 32);
  return mesh();
}

// 05 太空港：城市顶部的圆形广场、着陆标线、出口与红圈、停泊锚固的太空艇、边缘信标
export function port() {
  const { tube, hoop, ball, strut, add, mesh } = workshop();
  const { deck, top, radius, redRing } = PORT;
  tube(deck, top, 0, radius, paint.deck, 128);
  for (const r of [0.08, 0.17, 0.26, 0.35]) hoop(top + 0.0006, r, 0.0012, paint.mark, 128, 4);
  for (let k = 0; k < 16; k++) {
    const a = k / 16 * Math.PI * 2;
    strut(at(top + 0.0006, 0.03, a), at(top + 0.0006, radius - 0.02, a), 0.0007, paint.mark, 4);
  }
  hoop(top + 0.001, redRing, 0.0018, paint.red, 48, 6);
  ball(new Vector3(top, 0, 0), 0.007, paint.glass, [0.8, 1, 1], 16);

  const random = seeded(2208);
  for (let k = 0; k < 40; k++) {
    const r = 0.06 + random() * 0.3, a = random() * Math.PI * 2, turn = random() * Math.PI;
    const c = at(top, r, a);
    add(new CylinderGeometry(0.009, 0.009, 0.0016, 12).rotateZ(-Math.PI / 2).translate(c.x + 0.0008, c.y, c.z), paint.dark);
    const body = new SphereGeometry(1, 14, 8).scale(0.006, 0.014, 0.0065).rotateX(turn).translate(c.x + 0.0055, c.y, c.z);
    add(body, paint.boat);
    const nose = new Vector3(0, Math.cos(turn), Math.sin(turn));
    ball(c.clone().addScaledVector(nose, 0.007).setX(c.x + 0.009), 0.003, paint.glass, [1, 1, 1], 8);
    ball(c.clone().addScaledVector(nose, -0.0135).setX(c.x + 0.0055), 0.0026, paint.engine, [1, 1, 1], 8);
  }
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) / 8 * Math.PI * 2;
    strut(at(top, radius - 0.012, a), at(top + 0.03, radius - 0.012, a), 0.0022, paint.gun, 6);
    ball(at(top + 0.032, radius - 0.012, a), 0.004, k % 2 ? paint.red : paint.beacon, [1, 1, 1], 8);
  }
  return mesh();
}

// 06 城市推进器：南端端盖、主喷管与燃烧室、六台辅助喷管、推进剂球罐与桁架
export function thruster() {
  const { tube, hoop, barrel, ball, strut, spin, mesh } = workshop();
  const { inner, outer, throat, exit, bell } = SOUTH;
  tube(outer, inner, 0, HULL.outer, paint.hull, 128);
  for (const r of [0.14, 0.27]) hoop(inner + 0.003, r, 0.004, paint.rib, 96);
  barrel(throat, outer, 0.075, 0.12, paint.gun, 48);
  spin([[exit, bell], [exit + 0.06, bell * 0.8], [exit + 0.14, bell * 0.52], [throat + 0.04, 0.09], [throat, 0.072]], 64, paint.bell);
  barrel(throat - 0.002, throat + 0.004, 0, 0.074, paint.throat, 32);
  hoop(exit, bell, 0.006, paint.gold, 96);
  hoop(throat + 0.02, 0.082, 0.006, paint.gold, 48);
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2;
    const c = at(0, 0.31, a);
    barrel(outer - 0.03, outer, 0.028, 0.04, paint.gun, 20, c.y, c.z);
    barrel(outer - 0.125, outer - 0.03, 0.06, 0.03, paint.bell, 20, c.y, c.z);
    barrel(outer - 0.032, outer - 0.026, 0, 0.03, paint.throat, 16, c.y, c.z);
    const t = at(outer - 0.06, 0.2, a + Math.PI / 6);
    ball(t, 0.05, paint.tank, [1, 1, 1], 20);
    strut(at(outer, 0.31, a), at(exit + 0.1, bell * 0.62, a), 0.005, paint.rib, 6);
  }
  hoop(outer - 0.004, 0.31, 0.008, paint.gun, 96);
  return mesh();
}

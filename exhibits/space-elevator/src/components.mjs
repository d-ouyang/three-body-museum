import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, LatheGeometry, Quaternion,
  RingGeometry, SphereGeometry, TorusGeometry, Vector2, Vector3
} from 'three';
import { CAR, COUNTER, ISLAND, RAIL, TERMINAL } from './layout.mjs';

const UP = new Vector3(0, 1, 0);
export const SHELL = 0, SOLID = 1, RAIL_LAMP = 2, CAR_LAMP = 3, MARK = 4;
// [r, g, b, reflectance, emission, kind]. Thin shells show a lit interior
// through the section; solids show a hatched cut face. Car lamps store their
// slot (0 green, 1 yellow, 2 red) in the reflectance channel.
export const paint = {
  steel: [.56, .6, .66, .45, 0, SOLID],
  hullSteel: [.5, .55, .62, .4, 0, SHELL],
  concrete: [.74, .73, .7, .2, 0, SHELL],
  slab: [.62, .6, .56, .15, 0, SOLID],
  tower: [.42, .47, .55, .35, 0, SOLID],
  lit: [1, .82, .5, .1, .85, SOLID],
  sea: [.06, .2, .34, .7, .25, SHELL],
  rail: [.72, .74, .78, .85, 0, SOLID],
  railLamp: [.5, 1, .82, 0, 0, RAIL_LAMP],
  mark: [.92, .96, 1, 0, 1, MARK],
  pearl: [.9, .91, .93, .55, 0, SHELL],
  glass: [.22, .44, .66, .95, .3, SHELL],
  pane: [.1, .17, .26, .95, .12, SHELL],
  deck: [.66, .62, .55, .2, 0, SOLID],
  bed: [.85, .78, .66, .1, .1, SOLID],
  seat: [.4, .5, .62, .2, 0, SOLID],
  bogie: [.3, .34, .4, .55, 0, SOLID],
  dark: [.1, .12, .15, .3, 0, SOLID],
  green: [.3, 1, .5, 0, 0, CAR_LAMP],
  yellow: [1, .78, .25, 1, 0, CAR_LAMP],
  red: [1, .26, .2, 2, 0, CAR_LAMP],
  frame: [.7, .6, .42, .6, 0, SOLID],
  rail2: [.66, .58, .44, .7, 0, SOLID],
  ivory: [.9, .88, .82, .4, 0, SHELL],
  gold: [.88, .72, .42, .8, 0, SOLID],
  window: [1, .86, .6, .1, .9, SOLID]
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
  function strut(a, b, r, mat, seg = 8) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r, r, d.length(), seg, 1, false)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  // Horizontal torus (in the x–z plane) centred on (x, y, z).
  function hoop(x, y, z, r, wire, mat, seg = 96, tube = 10) {
    add(new TorusGeometry(r, wire, tube, seg).rotateX(Math.PI / 2).translate(x, y, z), mat);
  }
  function ball(x, y, z, r, mat, seg = 16, theta = Math.PI) {
    add(new SphereGeometry(r, seg, Math.ceil(seg * 0.6), 0, Math.PI * 2, 0, theta).translate(x, y, z), mat);
  }
  // Solid of revolution about the vertical axis through (x, 0, z) from
  // [radius, y] pairs listed bottom to top, so that normals face outward.
  function spin(profile, segments, mat, { x = 0, z = 0, faceted = false, phi = 0 } = {}) {
    let geometry = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), segments, phi);
    if (faceted) {
      geometry = geometry.toNonIndexed();
      geometry.computeVertexNormals();
    }
    add(geometry.translate(x, 0, z), mat);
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
  return { add, box, strut, hoop, ball, spin, mesh };
}

// Deterministic scatter so the city looks the same on every build.
function random(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// 01 海上基点：浮岛圆盘、海面环、环岛钢铁楼群、核动力舱与中空的金字塔形基座
export function island() {
  const { add, box, spin, ball, hoop, strut, mesh } = workshop();
  const { deck, keel, radius, sea, seaOuter, city, pyramid: P, floors } = ISLAND;
  spin([[0, keel], [radius - 0.12, keel], [radius, keel + 0.06], [radius, deck], [0, deck]], 96, paint.steel);
  add(new RingGeometry(radius + 0.005, seaOuter, 96, 1).rotateX(-Math.PI / 2).translate(0, sea, 0), paint.sea);
  hoop(0, deck + 0.004, 0, radius - 0.01, 0.006, paint.gold, 96, 6);

  const rand = random(20714);
  for (let k = 0; k < 46; k++) {
    const a = k / 46 * Math.PI * 2 + rand() * 0.05;
    const r = city[0] + rand() * (city[1] - city[0]);
    const h = 0.025 + rand() * rand() * 0.13;
    const w = 0.025 + rand() * 0.025;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    box(x, deck + h / 2, z, w, h, w * (0.8 + rand() * 0.6), paint.tower);
    if (h > 0.06) box(x, deck + h * 0.62, z, w + 0.002, 0.006, w * 0.6, paint.lit);
  }
  for (const a of [0.25, 1.82, 3.4, 4.97]) {
    const x = Math.cos(a) * 0.5, z = Math.sin(a) * 0.5;
    ball(x, deck, z, 0.05, paint.concrete, 20, Math.PI / 2);
  }

  // Pyramid: four faceted faces (a lathe on four segments turned 45°).
  const h2r = half => half * Math.SQRT2;
  spin([[h2r(P.base), P.low], [h2r(P.top), P.high]], 4, paint.concrete, { faceted: true, phi: Math.PI / 4 });
  const halfAt = y => P.base + (P.top - P.base) * (y - P.low) / (P.high - P.low);
  for (const y of floors) {
    const s = (halfAt(y) - 0.012) * 2;
    box(0, y, 0, s, 0.012, s, paint.slab);
    for (const side of [-1, 1]) {
      box(side * (halfAt(y + 0.035) - 0.002), y + 0.035, 0, 0.006, 0.012, s * 0.7, paint.lit);
    }
  }
  spin([[0.032, P.low], [0.032, P.high]], 24, paint.hullSteel);
  box(0, P.high + 0.008, 0, P.top * 2 + 0.02, 0.016, P.top * 2 + 0.02, paint.slab);
  hoop(0, P.high + 0.024, 0, 0.03, 0.01, paint.gold, 32, 8);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    strut(new Vector3(sx * P.top, P.high + 0.016, sz * P.top), new Vector3(sx * 0.012, P.high + 0.07, sz * 0.012), 0.004, paint.frame);
  }
  return mesh();
}

// 02 导轨：从基座直通配重站的扁平长带，两面成列的信号灯，两处示意截断记号
export function rail() {
  const { box, add, mesh } = workshop();
  box(0, (RAIL.low + RAIL.high) / 2, 0, RAIL.half * 2, RAIL.high - RAIL.low, RAIL.width, paint.rail);
  // Lamps sit on both broad faces near the -x edge, clear of the car's bogies.
  for (const y of RAIL.lamps) {
    for (const side of [-1, 1]) {
      box(-0.003, y, side * (RAIL.width / 2 + 0.008), 0.014, 0.032, 0.016, paint.railLamp);
      box(-0.003, y - 0.024, side * (RAIL.width / 2 + 0.005), 0.016, 0.008, 0.01, paint.dark);
    }
  }
  // Break marks are half hoops on the -x side so the car on +x passes clear.
  for (const y of RAIL.breaks) {
    for (const dy of [-0.022, 0.022]) {
      add(new TorusGeometry(0.06, 0.0035, 6, 32, Math.PI).rotateX(Math.PI / 2).rotateY(-Math.PI / 2)
        .rotateZ(0.32).translate(0, y + dy, 0), paint.mark);
    }
  }
  return mesh();
}

// 03 运载舱：四层胶囊舱、舷窗带、顶部玻璃穹顶、舱内楼板与陈设、夹轮行走机构、三盏指示灯
export function car() {
  const { box, spin, ball, add, mesh } = workshop();
  const { x, rest: y, radius: r, height: h } = CAR;
  const lo = y - h / 2, hi = y + h / 2;
  spin([
    [0.03, lo], [0.06, lo + 0.008], [r * 0.92, lo + 0.03], [r, lo + 0.06],
    [r, hi - 0.06], [r * 0.9, hi - 0.03], [0.07, hi - 0.01], [0.046, hi]
  ], 48, paint.pearl, { x });
  ball(x, hi - 0.004, 0, 0.048, paint.glass, 24, Math.PI / 2);

  const level = (h - 0.08) / CAR.floors;
  for (let k = 0; k < CAR.floors; k++) {
    const base = lo + 0.04 + k * level;
    add(new CylinderGeometry(r - 0.006, r - 0.006, 0.007, 40).translate(x, base, 0), paint.deck);
    spin([[r + 0.002, base + level * 0.48], [r + 0.002, base + level * 0.72]], 48, paint.pane, { x });
    if (k === CAR.floors - 1) {
      box(x - 0.02, base + 0.016, -0.03, 0.09, 0.02, 0.045, paint.bed);
      box(x + 0.05, base + 0.03, -0.02, 0.03, 0.05, 0.04, paint.glass);
    } else {
      for (const dz of [-0.05, 0, 0.05]) {
        box(x + 0.025, base + 0.014, dz, 0.026, 0.02, 0.03, paint.seat);
        box(x + 0.04, base + 0.03, dz, 0.006, 0.03, 0.03, paint.seat);
      }
    }
  }
  add(new CylinderGeometry(0.006, 0.006, h - 0.07, 8).translate(x - 0.05, y, 0), paint.bogie);

  // Clamp-wheel bogies wrap the rail on the car's -x flank.
  const inner = x - r;
  for (const by of [lo + 0.05, hi - 0.05]) {
    box((RAIL.half + inner + 0.01) / 2 + 0.002, by, 0, inner + 0.01 - RAIL.half, 0.05, 0.11, paint.bogie);
    box(-RAIL.half - 0.012, by, 0, 0.012, 0.05, 0.11, paint.bogie);
    for (const sz of [-1, 1]) box((inner - RAIL.half - 0.02) / 2, by, sz * 0.051, inner + RAIL.half + 0.02, 0.05, 0.008, paint.bogie);
    for (const dy of [-0.018, 0.018]) {
      add(new CylinderGeometry(0.012, 0.012, 0.06, 16).rotateX(Math.PI / 2).translate(RAIL.half + 0.012, by + dy, 0), paint.dark);
    }
  }

  // Signal lamps on the flank facing the default viewer, red on top.
  const a = 0.62, lx = x + Math.cos(a) * (r + 0.006), lz = Math.sin(a) * (r + 0.006);
  box(lx - Math.cos(a) * 0.004, hi - 0.115, lz - Math.sin(a) * 0.004, 0.022, 0.112, 0.022, paint.dark);
  [paint.green, paint.yellow, paint.red].forEach((look, k) => {
    ball(lx + Math.cos(a) * 0.008, hi - 0.15 + k * 0.035, lz + Math.sin(a) * 0.008, 0.0145, look, 14);
  });
  return mesh();
}

// 04 同步轨道终端站：中心大厅与栏杆、八道由内向外扩建的同心环、五根辐条、进站框架
export function terminal() {
  const { spin, hoop, strut, mesh } = workshop();
  const T = TERMINAL, y = T.y;
  spin([[0.1, T.hubLow], [T.hub, T.hubLow + 0.04], [T.hub, T.hubHigh - 0.035], [0.11, T.hubHigh], [0.03, T.hubHigh + 0.012]], 64, paint.hullSteel);
  for (const [r, dy] of [[0.13, -0.06], [0.16, 0], [0.13, 0.06]]) hoop(0, y + dy, 0, r, 0.003, paint.gold, 48, 5);
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2, r = 0.165;
    strut(new Vector3(Math.cos(a) * r, y - 0.07, Math.sin(a) * r), new Vector3(Math.cos(a + 1.3) * r, y + 0.07, Math.sin(a + 1.3) * r), 0.003, paint.gold, 5);
  }
  hoop(0, y - 0.03, 0, 0.03, 0.012, paint.bogie, 24, 8);

  // Eras as strata: inner rings in cold military grey, outer ones warmer and
  // brighter, their interiors lit more like a town street.
  T.rings.forEach(({ r, tube }, k) => {
    const t = k / (T.rings.length - 1);
    const look = [.5 + .4 * t, .55 + .32 * t, .62 + .16 * t, .4 + .15 * t, .08 + .5 * t, SHELL];
    hoop(0, y, 0, r, tube, look, 128, 12);
  });
  const outer = T.rings.at(-1).r;
  for (let k = 0; k < T.spokes; k++) {
    const a = k / T.spokes * Math.PI * 2 + Math.PI / 2;
    const c = Math.cos(a), s = Math.sin(a);
    strut(new Vector3(c * (T.hub - 0.01), y, s * (T.hub - 0.01)), new Vector3(c * outer, y, s * outer), 0.021, paint.hullSteel, 14);
  }

  // Docking frame: a square truss the car rises through before entering the hall.
  const { half: f, low, high } = T.frame;
  const corners = [[f, f], [f, -f], [-f, -f], [-f, f]];
  for (const [cx, cz] of corners) {
    strut(new Vector3(cx, low, cz), new Vector3(cx, high, cz), 0.006, paint.frame, 6);
    strut(new Vector3(cx, high, cz), new Vector3(cx * 0.4, T.hubLow + 0.02, cz * 0.4), 0.005, paint.frame, 6);
  }
  const levels = 4;
  for (let j = 0; j <= levels; j++) {
    const ly = low + (high - low) * j / levels;
    for (let k = 0; k < 4; k++) {
      const [ax, az] = corners[k], [bx, bz] = corners[(k + 1) % 4];
      strut(new Vector3(ax, ly, az), new Vector3(bx, ly, bz), 0.004, paint.frame, 5);
      if (j < levels) {
        const ny = low + (high - low) * (j + 1) / levels;
        strut(new Vector3(ax, ly, az), new Vector3(bx, ny, bz), 0.0028, paint.frame, 4);
      }
    }
  }
  return mesh();
}

// 05 配重站（黄河站）：车轮形环舱、舷窗、轮毂与辐条、顶部电磁发射导轨
export function counterweight() {
  const { spin, hoop, strut, box, ball, mesh } = workshop();
  const C = COUNTER, y = C.y;
  hoop(0, y, 0, C.wheel, C.tube, paint.ivory, 128, 16);
  hoop(0, y - C.tube * 0.55, 0, C.wheel, 0.004, paint.gold, 128, 5);
  for (let k = 0; k < 40; k++) {
    const a = k / 40 * Math.PI * 2;
    const r = C.wheel + C.tube * 0.97;
    box(Math.cos(a) * r, y, Math.sin(a) * r, 0.012, 0.014, 0.012, paint.window);
  }
  spin([[0.04, y - 0.075], [C.hub, y - 0.05], [C.hub, y + 0.05], [0.05, y + 0.075]], 48, paint.ivory);
  for (let k = 0; k < C.spokes; k++) {
    const a = k / C.spokes * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    strut(new Vector3(c * (C.hub - 0.005), y, s * (C.hub - 0.005)), new Vector3(c * (C.wheel - C.tube * 0.9), y, s * (C.wheel - C.tube * 0.9)), 0.013, paint.ivory, 10);
  }
  strut(new Vector3(0, y + 0.07, 0), new Vector3(0, C.launcher, 0), 0.011, paint.steel, 12);
  for (let yy = y + 0.11; yy < C.launcher - 0.02; yy += 0.036) hoop(0, yy, 0, 0.022, 0.006, paint.gold, 24, 6);
  ball(0, C.launcher, 0, 0.016, paint.steel, 14, Math.PI / 2);
  return mesh();
}

import {
  BoxGeometry, BufferGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry,
  Matrix4, Quaternion, Shape, SphereGeometry, TorusGeometry, Vector2, Vector3
} from 'three';
import { CABINET, CLAMP, DAIS, DESK, HEAD, HOLO, HOOD, LOCK } from './layout.mjs';

const UP = new Vector3(0, 1, 0);
const SHELL = 0, SOLID = 1, EMITTER = 2, BUTTON = 3;
// [r, g, b, reflectance, emission, kind]; kind: 0 thin shell, 1 solid,
// 2 scan emitter, 3 confirm button (2 and 3 are solid too).
export const paint = {
  steel: [.72, .76, .8, .7, 0, SOLID],
  hood: [.8, .83, .86, .75, 0, SHELL],
  lining: [.24, .27, .32, .3, 0, SOLID],
  graphite: [.2, .22, .26, .45, 0, SOLID],
  dark: [.09, .1, .13, .3, 0, SOLID],
  ivory: [.88, .87, .83, .35, 0, SOLID],
  pad: [.78, .8, .82, .2, 0, SOLID],
  leather: [.14, .2, .27, .35, 0, SOLID],
  gold: [.9, .72, .4, .85, 0, SOLID],
  crimson: [.62, .08, .09, .45, 0, SOLID],
  velvet: [.03, .03, .04, .05, 0, SOLID],
  letter: [1, .82, .42, .6, .55, SOLID],
  screen: [.35, .85, 1, .1, .85, SOLID],
  amber: [1, .7, .32, .1, .9, SOLID],
  led: [.4, 1, .6, .1, 1, SOLID],
  lens: [.5, .9, 1, .4, .8, SOLID],
  emitter: [.5, .8, .92, .6, 0, EMITTER],
  button: [.9, .2, .16, .5, 0, BUTTON]
};

export function workshop() {
  const pos = [], norm = [], alloy = [], finish = [], index = [];
  let placement = null;
  function add(geometry, material) {
    if (placement) geometry.applyMatrix4(placement);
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
  // Later geometry is placed by this matrix (null = model space).
  function place(matrix) {
    placement = matrix;
  }
  function box(x, y, z, sx, sy, sz, mat) {
    add(new BoxGeometry(sx, sy, sz).translate(x, y, z), mat);
  }
  // Rounded slab: w × h profile in x–y, extruded d along z, centred, then
  // tilted by `tilt` about x (positive tips +z downward).
  function slab(c, w, h, d, mat, { round = 0.03, tilt = 0 } = {}) {
    const bevel = Math.min(0.012, d / 4), hw = w / 2 - bevel, hh = h / 2 - bevel;
    const r = Math.min(round, hw * 0.9, hh * 0.9);
    const s = new Shape();
    s.moveTo(-hw + r, -hh);
    s.lineTo(hw - r, -hh); s.quadraticCurveTo(hw, -hh, hw, -hh + r);
    s.lineTo(hw, hh - r); s.quadraticCurveTo(hw, hh, hw - r, hh);
    s.lineTo(-hw + r, hh); s.quadraticCurveTo(-hw, hh, -hw, hh - r);
    s.lineTo(-hw, -hh + r); s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    const depth = Math.max(0.001, d - 2 * bevel);
    const g = new ExtrudeGeometry(s, {
      depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4
    }).translate(0, 0, -depth / 2);
    add(g.rotateX(tilt).translate(c.x, c.y, c.z), mat);
  }
  // Upright cylinder (along y) from y0 to y1.
  function post(x, z, y0, y1, r0, r1, mat, seg = 24) {
    add(new CylinderGeometry(r1, r0, y1 - y0, seg).translate(x, (y0 + y1) / 2, z), mat);
  }
  function strut(a, b, r, mat, seg = 10) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function hoop(center, normal, r, wire, mat, seg = 64, tube = 10, arc = Math.PI * 2) {
    const geometry = new TorusGeometry(r, wire, tube, seg, arc)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
  }
  function ball(c, r, mat, scale = [1, 1, 1], seg = 20) {
    add(new SphereGeometry(1, seg, Math.ceil(seg * 0.6)).scale(r * scale[0], r * scale[1], r * scale[2]).translate(c.x, c.y, c.z), mat);
  }
  // Solid of revolution about the vertical axis through (x, z) from [r, y] pairs.
  function spin(profile, mat, { x = 0, z = 0, segments = 48, phi = [0, Math.PI * 2] } = {}) {
    const points = profile.map(([r, y]) => new Vector2(r, y));
    add(new LatheGeometry(points, segments, phi[0], phi[1]).translate(x, 0, z), mat);
  }
  function mesh() {
    const data = new BufferGeometry();
    for (const [key, values] of Object.entries({ position: pos, normal: norm, alloy, finish })) {
      data.setAttribute(key, new Float32BufferAttribute(values, 3));
    }
    data.setIndex(index);
    data.computeBoundingSphere();
    data.computeBoundingBox();
    return data;
  }
  return { add, place, box, slab, post, strut, hoop, ball, spin, mesh };
}

const V = (x, y, z) => new Vector3(x, y, z);
// Closed lathe profile for a ring band of radial thickness t and height h.
const band = (r, y, t, h) => [[r, y - h / 2], [r + t, y - h / 2], [r + t, y + h / 2], [r, y + h / 2], [r, y - h / 2]];

// 01 扫描罩：开口朝向面部的金属罩、主扫描环、罩面三道扫描带、C 形立柱与悬臂
export function hood() {
  const { box, spin, hoop, post, strut, mesh } = workshop();
  const { r, rim, join, top, open, column } = HOOD;
  const cx = HEAD.x, cz = HEAD.z;
  const front = [open, Math.PI * 2 - 2 * open];
  // Lower band (open toward the face) and full dome cap; lathe profiles climb,
  // so outer faces are front faces.
  spin([[r * 0.96, rim], [r, rim + 0.04], [r, join]], paint.hood, { x: cx, z: cz, segments: 64, phi: front });
  const cap = Array.from({ length: 9 }, (_, k) => {
    const t = k / 8 * Math.PI / 2;
    return [Math.max(0.0005, r * Math.cos(t)), join + (top - join) * Math.sin(t)];
  });
  spin(cap, paint.hood, { x: cx, z: cz, segments: 64 });
  // Scan bands on the open band and a lip around the opening.
  for (const y of [1.1, 1.18, 1.26]) spin(band(r + 0.002, y, 0.012, 0.02), paint.emitter, { x: cx, z: cz, segments: 64, phi: front });
  spin(band(r + 0.002, rim + 0.012, 0.014, 0.024), paint.steel, { x: cx, z: cz, segments: 64, phi: front });
  // Main scan ring around the junction, held by four lugs.
  hoop(V(cx, HOOD.ringY, cz), UP, HOOD.ring, 0.022, paint.emitter, 96, 12);
  hoop(V(cx, HOOD.ringY, cz), UP, HOOD.ring + 0.03, 0.008, paint.gold, 96, 6);
  for (let k = 0; k < 4; k++) {
    const a = (k + 0.5) / 4 * Math.PI * 2;
    const dir = V(Math.sin(a), 0, Math.cos(a));
    strut(V(cx, HOOD.ringY, cz).addScaledVector(dir, r - 0.01), V(cx, HOOD.ringY, cz).addScaledVector(dir, HOOD.ring - 0.015), 0.012, paint.steel, 8);
  }
  // Crown neck, cantilever arm and C column standing on the dais behind the chair.
  post(cx, cz, top - 0.03, 1.7, 0.05, 0.04, paint.steel, 24);
  hoop(V(cx, top + 0.02, cz), UP, 0.06, 0.012, paint.gold, 32, 6);
  box(cx, 1.71, (cz + column.z) / 2, 0.12, 0.08, cz - column.z + 0.12, paint.graphite);
  box(cx, (DAIS.h + column.top) / 2, column.z, 0.14, column.top - DAIS.h, 0.12, paint.graphite);
  box(cx, 1.0, column.z + 0.062, 0.06, 1.2, 0.006, paint.steel);
  for (const y of [0.5, 0.62, 0.74]) box(cx, y, column.z + 0.064, 0.05, 0.012, 0.006, paint.led);
  box(cx, DAIS.h + 0.03, column.z, 0.32, 0.06, 0.24, paint.graphite);
  return [{ geometry: mesh() }];
}

// 02 头部定位装置：两只太阳穴托垫（可伸缩）、额带与罩内固定套筒
export function clamp() {
  const parts = [];
  const sleeves = workshop();
  for (const s of [-1, 1]) {
    sleeves.box(HEAD.x + s * 0.225, HEAD.y, HEAD.z, 0.09, 0.05, 0.05, paint.graphite);
    sleeves.box(HEAD.x + s * 0.25, HEAD.y + 0.06, HEAD.z, 0.03, 0.12, 0.04, paint.graphite);
  }
  sleeves.hoop(V(HEAD.x, HEAD.y + 0.12, HEAD.z), UP, 0.245, 0.012, paint.steel, 48, 6);
  parts.push({ geometry: sleeves.mesh() });
  // Pads are built at the shut position; pose() slides them outward when open.
  for (const s of [-1, 1]) {
    const pad = workshop();
    const x = HEAD.x + s * CLAMP.shut;
    pad.ball(V(x, HEAD.y, HEAD.z), 1, paint.pad, [0.028, 0.065, 0.06], 20);
    pad.ball(V(x + s * 0.024, HEAD.y, HEAD.z), 1, paint.graphite, [0.014, 0.05, 0.046], 14);
    pad.strut(V(x + s * 0.03, HEAD.y, HEAD.z), V(x + s * 0.1, HEAD.y, HEAD.z), 0.014, paint.steel, 10);
    parts.push({ geometry: pad.mesh(), role: s < 0 ? 'padR' : 'padL', side: s });
  }
  const strap = workshop();
  strap.hoop(V(HEAD.x, HEAD.y + 0.07, HEAD.z), V(0, -1, 0), CLAMP.band, 0.014, paint.pad, 48, 8, Math.PI);
  strap.ball(V(HEAD.x, HEAD.y + 0.07, HEAD.z + CLAMP.band + 0.008), 1, paint.lens, [0.022, 0.012, 0.01], 12);
  // The torus arc sweeps from +x toward its local +y, which the -y normal turns to +z (the face).
  parts.push({ geometry: strap.mesh(), role: 'band' });
  return parts;
}

// 03 受术座椅：圆形基座、立柱、坐垫、后倾靠背与头枕、扶手、腿托
export function chair() {
  const { post, slab, box, hoop, mesh } = workshop();
  post(0, 0, 0, DAIS.h, DAIS.r, DAIS.r, paint.graphite, 72);
  post(0, 0, DAIS.h, DAIS.h + 0.012, DAIS.r - 0.05, DAIS.r - 0.05, paint.steel, 72);
  hoop(V(0, DAIS.h - 0.01, 0), UP, DAIS.r + 0.004, 0.008, paint.screen, 96, 6);
  post(0, -0.04, DAIS.h, 0.4, 0.1, 0.07, paint.steel, 24);
  box(0, 0.4, -0.02, 0.36, 0.03, 0.34, paint.graphite);
  slab(V(0, 0.46, 0.02), 0.48, 0.1, 0.46, paint.leather, { round: 0.04 });
  // Backrest leans back by 0.3 rad from vertical.
  slab(V(0, 0.8, -0.27), 0.46, 0.64, 0.1, paint.leather, { round: 0.06, tilt: -0.3 });
  slab(V(0, 0.79, -0.32), 0.36, 0.56, 0.03, paint.graphite, { round: 0.04, tilt: -0.3 });
  slab(V(0, 1.18, -0.42), 0.26, 0.16, 0.08, paint.leather, { round: 0.05, tilt: -0.3 });
  slab(V(0, 0.33, 0.38), 0.42, 0.07, 0.34, paint.leather, { round: 0.03, tilt: 0.62 });
  for (const s of [-1, 1]) {
    slab(V(s * 0.275, 0.62, 0.02), 0.07, 0.05, 0.4, paint.leather, { round: 0.02 });
    box(s * 0.275, 0.55, -0.06, 0.04, 0.1, 0.05, paint.steel);
    box(s * 0.275, 0.55, 0.12, 0.04, 0.1, 0.05, paint.steel);
    box(s * 0.275, 0.648, 0.2, 0.05, 0.008, 0.05, paint.ivory);
  }
  return [{ geometry: mesh() }];
}

// 04 命题平台：立柱与回转臂、倾斜台面、翻开的红色信念簿（黑天鹅绒衬面、金字）、右下角红色按钮
export function desk() {
  const kit = workshop();
  const { post, strut, box, mesh, place } = kit;
  const [px, pz] = DESK.post;
  post(px, pz, DAIS.h, DESK.y - 0.06, 0.028, 0.024, paint.steel, 16);
  post(px, pz, DAIS.h, DAIS.h + 0.02, 0.07, 0.07, paint.graphite, 24);
  strut(V(px, DESK.y - 0.06, pz), V(DESK.x + 0.12, DESK.y - 0.045, DESK.z + 0.02), 0.018, paint.steel, 10);
  // Everything below is modelled on the tilted desk top (local y up, -z toward the sitter).
  place(new Matrix4().makeRotationX(DESK.tilt).setPosition(DESK.x, DESK.y, DESK.z));
  box(0, 0, 0, 0.52, 0.024, 0.32, paint.graphite);
  box(0, 0.013, 0, 0.5, 0.004, 0.3, paint.ivory);
  // Open belief book: two crimson boards, velvet pages, gold lines of text.
  for (const s of [-1, 1]) {
    box(s * 0.09, 0.021, 0.02, 0.175, 0.012, 0.23, paint.crimson);
    box(s * 0.09, 0.029, 0.02, 0.158, 0.004, 0.212, paint.velvet);
    for (let k = 0; k < 7; k++) box(s * 0.09, 0.032, 0.095 - k * 0.026, 0.12 - (k % 3) * 0.018, 0.002, 0.008, paint.letter);
  }
  box(0, 0.023, 0.02, 0.014, 0.016, 0.23, paint.crimson);
  // Red button at the sitter's lower right (-x, toward -z).
  post(-0.2, -0.115, 0.012, 0.022, 0.034, 0.034, paint.graphite, 24);
  post(-0.2, -0.115, 0.022, 0.04, 0.025, 0.022, paint.button, 24);
  box(0.2, 0.017, -0.12, 0.06, 0.008, 0.035, paint.dark);
  for (let k = 0; k < 3; k++) box(0.18 + k * 0.02, 0.022, -0.12, 0.011, 0.003, 0.012, paint.led);
  place(null);
  return [{ geometry: mesh() }];
}

// Deterministic pseudo-random numbers so the cloud is identical on every load.
function mulberry(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// Normalised brain volume: two hemispheres split by a fissure, flattened
// below, with a cerebellum at the back and a short stem.
function inBrain(x, y, z) {
  const cortex = x * x + y * y * 1.05 + z * z < 1 && Math.abs(x) > 0.07 && y > -0.62 + 0.25 * z * z;
  const cerebellum = (x / 0.62) ** 2 + ((y + 0.6) / 0.28) ** 2 + ((z + 0.62) / 0.32) ** 2 < 1;
  const stem = x * x + (z + 0.25) ** 2 < 0.018 && y < -0.5 && y > -1.05;
  return cortex || cerebellum || stem;
}

export function brainCloud(count = 2600) {
  const rand = mulberry(20);
  const [rx, ry, rz] = HOLO.size;
  const points = [], lock = [], seed = [];
  while (points.length < count * 3) {
    const x = rand() * 2 - 1, y = rand() * 2.1 - 1.08, z = rand() * 2 - 1;
    if (!inBrain(x, y, z)) continue;
    // Denser toward the cortex surface, thinning into the white matter.
    const depth = Math.sqrt(x * x + y * y + z * z);
    if (rand() > 0.25 + 0.75 * depth ** 3) continue;
    points.push(HOLO.x + x * rx, HOLO.y + y * ry, HOLO.z + z * rz);
    const d = Math.hypot(x - LOCK.at[0], y - LOCK.at[1], z - LOCK.at[2]) / LOCK.radius;
    lock.push(Math.max(0, Math.min(1, (1 - d) * 2.2)));
    seed.push(rand());
  }
  // Synapses: link each neuron to its nearest neighbours within reach.
  const n = points.length / 3, lines = [], lineLock = [], lineSeed = [];
  const reach = 0.06 * 0.06;
  for (let i = 0; i < n; i++) {
    let best = [], dist = [];
    for (let j = i + 1; j < n; j++) {
      const dx = points[j * 3] - points[i * 3], dy = points[j * 3 + 1] - points[i * 3 + 1], dz = points[j * 3 + 2] - points[i * 3 + 2];
      const d = dx * dx + dy * dy + dz * dz;
      if (d > reach) continue;
      if (best.length < 2) { best.push(j); dist.push(d); }
      else {
        const worst = dist[0] > dist[1] ? 0 : 1;
        if (d < dist[worst]) { best[worst] = j; dist[worst] = d; }
      }
    }
    for (const j of best) {
      lines.push(points[i * 3], points[i * 3 + 1], points[i * 3 + 2], points[j * 3], points[j * 3 + 1], points[j * 3 + 2]);
      const l = Math.min(lock[i], lock[j]);
      lineLock.push(l, l);
      lineSeed.push(seed[i], seed[i]);
    }
  }
  const make = (position, locks, seeds) => {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(position, 3));
    g.setAttribute('lock', new Float32BufferAttribute(locks, 1));
    g.setAttribute('seed', new Float32BufferAttribute(seeds, 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  };
  return { points: make(points, lock, seed), lines: make(lines, lineLock, lineSeed) };
}

// 05 全息脑云：投影基座、投影光锥、半透明脑形外廓、神经元点云与突触连线
export function holo() {
  const { spin, post, hoop, mesh } = workshop();
  const { x, z, pedestal: top } = HOLO;
  spin([[0.0005, 0], [0.2, 0], [0.2, 0.05], [0.14, 0.09], [0.095, 0.14], [0.085, top - 0.1], [0.15, top - 0.04], [0.16, top], [0.0005, top]], paint.graphite, { x, z, segments: 48 });
  post(x, z, top, top + 0.012, 0.12, 0.12, paint.lens, 40);
  hoop(V(x, top + 0.006, z), UP, 0.14, 0.008, paint.gold, 48, 6);
  hoop(V(x, 0.3, z), UP, 0.093, 0.01, paint.screen, 32, 6);
  const [rx, ry, rz] = HOLO.size;
  const hulls = [-1, 1].map(s => new SphereGeometry(1, 36, 22).scale(rx * 0.56, ry * 1.0, rz * 1.0).translate(HOLO.x + s * rx * 0.46, HOLO.y, HOLO.z));
  const cone = new CylinderGeometry(0.2, 0.11, HOLO.y - HOLO.size[1] * 0.6 - top, 40, 1, true)
    .translate(x, (top + HOLO.y - HOLO.size[1] * 0.6) / 2, z);
  const { points, lines } = brainCloud();
  return [
    { geometry: mesh() },
    ...hulls.map(geometry => ({ geometry, look: 'hull' })),
    { geometry: cone, look: 'beam' },
    { geometry: points, look: 'points' },
    { geometry: lines, look: 'lines' }
  ];
}

// 06 控制机柜：机架、斜面操作台、命题显示屏、指示灯、散热栅与地面线槽
export function cabinet() {
  const { box, slab, post, mesh, place } = workshop();
  const { x, z, width: w } = CABINET;
  // Rack: hollow cabinet (walls + front plate) around a stack of compute blades.
  const t = 0.024, back = z - 0.21, front = z + 0.09;
  box(x, 0.72, back + t / 2, w, 1.44, t, paint.graphite);
  for (const s of [-1, 1]) box(x + s * (w / 2 - t / 2), 0.72, z - 0.06, t, 1.44, 0.3, paint.graphite);
  box(x, 1.44 - t / 2, z - 0.06, w, t, 0.3, paint.graphite);
  box(x, 0.04, z - 0.06, w, 0.08, 0.3, paint.graphite);
  box(x, 0.72, front - 0.006, w - 2 * t, 1.44 - 0.1, 0.012, paint.graphite);
  box(x, 1.45, z - 0.06, w + 0.02, 0.02, 0.32, paint.steel);
  for (let k = 0; k < 9; k++) {
    const y = 0.16 + k * 0.13;
    box(x - 0.02, y, z - 0.07, w - 2 * t - 0.06, 0.09, 0.2, paint.lining);
    box(x - 0.02, y, z + 0.032, w - 2 * t - 0.06, 0.09, 0.006, paint.dark);
    for (let j = 0; j < 6; j++) box(x - 0.16 + j * 0.05, y + 0.02, z + 0.036, 0.022, 0.01, 0.004, j % 4 ? paint.led : paint.amber);
  }
  post(x + w / 2 - t - 0.035, z - 0.12, 0.08, 1.42, 0.022, 0.022, paint.crimson, 12);
  post(x + w / 2 - t - 0.035, z - 0.06, 0.08, 1.42, 0.016, 0.016, paint.screen, 12);
  box(x, 0.012, z, w + 0.04, 0.024, 0.48, paint.dark);
  // Upper rack face: two status screens, LED columns and vents.
  box(x, 1.22, z + 0.092, w - 0.08, 0.2, 0.006, paint.dark);
  box(x - 0.08, 1.22, z + 0.096, 0.2, 0.15, 0.004, paint.screen);
  for (let k = 0; k < 5; k++) box(x + 0.12, 1.28 - k * 0.03, z + 0.096, 0.08 - (k % 2) * 0.03, 0.012, 0.004, paint.amber);
  for (let k = 0; k < 10; k++) {
    box(x - 0.17 + k * 0.038, 1.05, z + 0.093, 0.016, 0.016, 0.006, k % 3 ? paint.led : paint.amber);
  }
  for (let k = 0; k < 7; k++) box(x, 0.98 - k * 0.03, z + 0.092, w - 0.12, 0.01, 0.006, paint.dark);
  // Sloped operator console in front of the rack.
  box(x, 0.33, z + 0.17, w, 0.66, 0.18, paint.steel);
  place(new Matrix4().makeRotationX(0.5).setPosition(x, 0.69, z + 0.17));
  box(0, 0, 0, w, 0.03, 0.24, paint.graphite);
  box(-0.06, 0.017, -0.02, 0.26, 0.004, 0.14, paint.screen);
  for (let k = 0; k < 4; k++) box(-0.06, 0.02, 0.03 - k * 0.025, 0.2 - k * 0.03, 0.002, 0.008, paint.ivory);
  for (let k = 0; k < 3; k++) box(0.15, 0.02, 0.06 - k * 0.04, 0.05, 0.006, 0.025, k ? paint.led : paint.amber);
  place(null);
  for (let k = 0; k < 6; k++) box(x, 0.12 + k * 0.05, z + 0.262, w - 0.1, 0.012, 0.006, paint.dark);
  slab(V(x + w / 2 + 0.06, 0.03, z + 0.05), 0.14, 0.04, 0.12, paint.graphite, { round: 0.01 });
  return [{ geometry: mesh() }];
}

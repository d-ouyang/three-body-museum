import {
  BoxGeometry, BufferGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute,
  LatheGeometry, Quaternion, RingGeometry, Shape, SphereGeometry, TorusGeometry, Vector2, Vector3
} from 'three';
import { CORE, DRIVE, FIN, FWD, PEARL, RING, bandRadius } from './layout.mjs';

const X = new Vector3(1, 0, 0), UP = new Vector3(0, 1, 0);

// [r, g, b, reflectance, emission, channel]; channels are decoded in optics.mjs.
export const paint = {
  hull:    [.70, .78, .86, .50, 0, 1],
  mirror:  [.66, .74, .83, .95, 0, 0],
  steel:   [.46, .53, .61, .72, 0, 0],
  pale:    [.76, .82, .88, .55, 0, 0],
  dark:    [.055, .07, .09, .30, 0, 0],
  gun:     [.16, .19, .24, .50, 0, 9],
  red:     [.82, .16, .18, .30, 0, 6],
  gold:    [.80, .71, .52, .86, 0, 0],
  ceramic: [.90, .92, .95, .42, 0, 4],
  emitter: [.45, .85, 1, .22, .18, 2],
  rail:    [.72, .86, 1, .92, .35, 8],
  glass:   [.14, .38, .60, .78, .16, 5],
  thruster:[.28, .50, .90, .20, 0, 3],
  core:    [.58, .88, 1, .20, .90, 7],
  lamp:    [1, .95, .85, .10, .90, 0],
  console: [.25, .60, .80, .20, .70, 0],
  probe:   [.68, .76, .84, .82, 0, 0]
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
    const geometry = new CylinderGeometry(r, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  // Frustum along the ship axis from x0 (radius r0) to x1 (radius r1).
  function tube(x0, x1, r0, r1, mat, seg = 48, open = false, y = 0, z = 0) {
    const geometry = new CylinderGeometry(r1, r0, Math.abs(x1 - x0), seg, 1, open);
    geometry.rotateZ(x1 > x0 ? -Math.PI / 2 : Math.PI / 2).translate((x0 + x1) / 2, y, z);
    add(geometry, mat);
  }
  // Surface of revolution about the ship axis; profile is [[x, r], ...] with
  // increasing x so the normals wind outward.
  function lathe(profile, mat, seg = 64, { faceted = false, lift = 0 } = {}) {
    const points = profile.map(([x, r]) => new Vector2(r + lift, x));
    let geometry = new LatheGeometry(points, seg).rotateZ(-Math.PI / 2);
    if (faceted) {
      geometry = geometry.toNonIndexed();
      geometry.computeVertexNormals();
    }
    add(geometry, mat);
  }
  function ring(center, normal, r, wire, mat, seg = 64, tubular = 8) {
    const geometry = new TorusGeometry(r, wire, tubular, seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
  }
  // Flat annulus across the ship axis; the front face looks along +x, or -x when aft.
  function disc(x, inner, outer, mat, seg = 64, aft = false) {
    add(new RingGeometry(inner, outer, seg).rotateY(aft ? -Math.PI / 2 : Math.PI / 2).translate(x, 0, 0), mat);
  }
  // Box standing on a cylinder wall of radius r around the ship axis, pointing inwards.
  function block(x, r, angle, length, height, width, mat) {
    add(new BoxGeometry(length, height, width).translate(x, r - height / 2, 0).rotateX(angle), mat);
  }
  // Box centred at axial x and radius rMid, radial length `radial`, tangential `width`.
  function radialBox(x, rMid, angle, length, radial, width, mat) {
    add(new BoxGeometry(length, radial, width).translate(x, rMid, 0).rotateX(angle), mat);
  }
  function ball(c, r, mat, sx = 1, sy = 1, sz = 1, seg = 24) {
    add(new SphereGeometry(r, seg, Math.ceil(seg * 0.7)).scale(sx, sy, sz).translate(c.x, c.y, c.z), mat);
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
  return { add, box, strut, tube, lathe, ring, disc, block, radialBox, ball, mesh };
}

// Point on a circle of radius r around the ship axis; angle 0 is dorsal (+y).
export function around(x, r, angle) {
  return new Vector3(x, r * Math.cos(angle), r * Math.sin(angle));
}

// Radius of the tapered forward barrel at axial position x.
export function lanceRadius(x) {
  const p = FWD.profile;
  if (x <= p[0][0]) return p[0][1];
  for (let k = 0; k < p.length - 1; k++) {
    const [xa, ra] = p[k], [xb, rb] = p[k + 1];
    if (x >= xa && x <= xb) return ra + (rb - ra) * (x - xa) / (xb - xa);
  }
  return p[p.length - 1][1];
}

// Radius of the rear drive pod at axial position x.
export function podRadius(x) {
  const p = DRIVE.profile;
  if (x <= p[0][0]) return p[0][1];
  for (let k = 0; k < p.length - 1; k++) {
    const [xa, ra] = p[k], [xb, rb] = p[k + 1];
    if (x >= xa && x <= xb) return ra + (rb - ra) * (x - xa) / (xb - xa);
  }
  return p[p.length - 1][1];
}

// Radial position of the three forward rails at axial position x.
export function railRadius(x) {
  const { railRoot, railTip } = FWD;
  const s = Math.min(1, Math.max(0, (x - railRoot.x) / (railTip.x - railRoot.x)));
  return railRoot.r + (railTip.r - railRoot.r) * s;
}

// 01 中央环阵：256 段超椭圆主环、内缘 24 组能量节点、外缘 48 块面板、
// 六根辐条与双张力索。整体随径向楔形剖切一同掀开。
export function ringArray() {
  const { add, radialBox, block, ring: hoop, strut, ball, mesh } = workshop();
  const b = RING.width / 2, a = RING.outer - RING.mid, p = RING.round;
  const section = Array.from({ length: 81 }, (_, k) => {
    const t = k / 80 * Math.PI * 2 - Math.PI / 2;
    const c = Math.cos(t), s = Math.sin(t);
    return new Vector2(RING.mid + a * Math.sign(c) * Math.pow(Math.abs(c), p), b * Math.sign(s) * Math.pow(Math.abs(s), p));
  });
  add(new LatheGeometry(section, RING.segments).rotateZ(-Math.PI / 2), paint.hull);

  hoop(new Vector3(0, 0, 0), X, RING.inner, 0.0085, paint.mirror, 192, 8);
  hoop(new Vector3(0, 0, 0), X, RING.outer, 0.006, paint.pale, 192, 6);
  for (const x of [-0.042, 0.042]) {
    hoop(new Vector3(x, 0, 0), X, bandRadius(x), 0.0045, paint.steel, 192, 6);
  }

  for (let k = 0; k < RING.panels; k++) {
    const angle = k / RING.panels * Math.PI * 2;
    const mat = k % 12 === 0 ? paint.red : k % 4 === 0 ? paint.pale : paint.steel;
    radialBox(0, RING.outer - 0.002, angle, 0.072, 0.008, 0.013, mat);
  }
  for (let k = 0; k < RING.emitters; k++) {
    const angle = (k + 0.5) / RING.emitters * Math.PI * 2;
    block(0, RING.inner, angle, 0.082, 0.007, 0.058, paint.dark);
    block(0, RING.inner + 0.001, angle, 0.062, 0.014, 0.036, paint.emitter);
    for (const x of [-0.046, 0.046]) {
      radialBox(x, RING.inner + 0.006, angle, 0.012, 0.018, 0.048, paint.pale);
    }
  }

  const inner = RING.collar.outer, outer = RING.inner;
  for (const angle of RING.spokes) {
    radialBox(0, (inner + outer) / 2, angle, 0.046, outer - inner - 0.006, 0.03, paint.steel);
    for (const x of [-0.028, 0.028]) {
      strut(around(x, inner + 0.012, angle), around(x, outer - 0.012, angle), 0.0042, paint.gold, 10);
    }
    radialBox(0, inner + 0.02, angle, 0.074, 0.034, 0.046, paint.mirror);
    radialBox(0, outer - 0.02, angle, 0.082, 0.026, 0.042, paint.mirror);
    ball(around(0, inner + 0.02, angle), 0.019, paint.steel, 1, 1, 1, 12);
    ball(around(0, outer - 0.02, angle), 0.017, paint.steel, 1, 1, 1, 12);
  }
  for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    radialBox(0, RING.outer + 0.003, angle, 0.086, 0.011, 0.022, paint.red);
  }
  return mesh();
}

// 02 球形核心舱外壳：镜面球壳、赤道与纬向肋环、舷窗、顶部观测罩与前后承力颈。
export function coreShell() {
  const { add, tube, ring: hoop, ball, strut, mesh } = workshop();
  const x0 = CORE.x, r = CORE.r;
  add(new SphereGeometry(r, 64, 48).translate(x0, 0, 0), paint.hull);
  hoop(new Vector3(x0, 0, 0), X, r + 0.004, 0.01, paint.mirror, 96, 8);
  for (const dx of [-0.082, 0.082]) {
    const rr = Math.sqrt(r * r - dx * dx) + 0.002;
    hoop(new Vector3(x0 + dx, 0, 0), X, rr, 0.005, paint.steel, 96, 6);
  }
  for (let k = 0; k < 10; k++) {
    const angle = (k + 0.5) / 10 * Math.PI * 2;
    const dx = 0.045;
    const rr = Math.sqrt(r * r - dx * dx);
    ball(around(x0 + dx, rr - 0.002, angle), 0.019, paint.glass, 1, 1, 1, 14);
    const rim = around(x0 + dx, rr - 0.001, angle);
    hoop(rim, new Vector3(0, Math.cos(angle), Math.sin(angle)), 0.023, 0.004, paint.pale, 18, 5);
  }
  // Dorsal observation dome and short mast.
  const dome = 0.198;
  ball(new Vector3(x0 + 0.025, dome, 0), 0.045, paint.glass, 1.0, 0.62, 1.0, 24);
  hoop(new Vector3(x0 + 0.025, dome + 0.002, 0), new Vector3(0.25, 1, 0), 0.048, 0.006, paint.pale, 32, 6);
  strut(new Vector3(x0 - 0.07, dome - 0.01, 0), new Vector3(x0 - 0.085, dome + 0.09, 0), 0.006, paint.steel, 8);
  ball(new Vector3(x0 - 0.086, dome + 0.094, 0), 0.012, paint.red, 1, 1, 1, 10);

  // Fore and aft load-bearing necks.
  tube(x0 + 0.165, x0 + 0.238, 0.092, 0.068, paint.mirror, 40);
  tube(x0 - 0.245, x0 - 0.165, 0.062, 0.09, paint.mirror, 40);
  hoop(new Vector3(x0 + 0.204, 0, 0), X, 0.081, 0.007, paint.red, 48, 6);
  hoop(new Vector3(x0 + 0.228, 0, 0), X, 0.071, 0.006, paint.gold, 48, 6);
  hoop(new Vector3(x0 - 0.205, 0, 0), X, 0.079, 0.006, paint.gold, 48, 6);
  hoop(new Vector3(x0 - 0.238, 0, 0), X, 0.064, 0.006, paint.steel, 48, 6);
  return mesh();
}

// 02 球形核心舱内部：中央聚变火炬、控制环、指挥台、座椅与冷光屏。
export function coreInner() {
  const { box, tube, ring: hoop, ball, radialBox, mesh } = workshop();
  const x0 = CORE.x;
  ball(new Vector3(x0, 0, 0), 0.062, paint.core, 1, 1, 1, 28);
  hoop(new Vector3(x0, 0, 0), X, 0.108, 0.018, paint.steel, 56, 8);
  hoop(new Vector3(x0 + 0.01, 0, 0), X, 0.138, 0.01, paint.pale, 56, 6);
  hoop(new Vector3(x0 - 0.02, 0, 0), X, 0.085, 0.008, paint.core, 48, 6);
  for (let k = 0; k < 4; k++) {
    const angle = k / 4 * Math.PI * 2 + 0.5;
    radialBox(x0, 0.142, angle, 0.028, 0.065, 0.022, paint.dark);
    radialBox(x0, 0.118, angle, 0.05, 0.018, 0.02, paint.console);
  }
  // Forward command deck, two seats and a bank of cold screens.
  box(x0 + 0.035, -0.088, 0, 0.21, 0.016, 0.105, paint.dark);
  for (const z of [-0.04, 0.04]) {
    box(x0 + 0.085, -0.062, z, 0.052, 0.034, 0.04, paint.pale);
    box(x0 + 0.055, -0.04, z, 0.012, 0.055, 0.036, paint.pale);
    box(x0 + 0.088, -0.048, z, 0.046, 0.008, 0.03, paint.console);
  }
  box(x0 + 0.12, -0.05, 0, 0.028, 0.06, 0.1, paint.dark);
  for (const z of [-0.032, 0, 0.032]) {
    box(x0 + 0.104, -0.026, z, 0.004, 0.03, 0.024, paint.console);
  }
  tube(x0 + 0.02, x0 + 0.07, 0.016, 0.016, paint.thruster, 16);
  return mesh();
}

// 03 前矛外壳：白陶瓷分段主梁、红色识别带、检修口与承力箍。
export function lanceShell() {
  const { tube, ring: hoop, radialBox, box, mesh } = workshop();
  const p = FWD.profile;
  for (let k = 0; k < p.length - 1; k++) {
    tube(p[k][0], p[k + 1][0], p[k][1], p[k + 1][1], paint.hull, 64);
  }
  tube(1.33, 1.4, 0.034, 0.016, paint.dark, 32);
  ring1(hoop, 1.4, 0.018, 0.008, paint.red);
  for (const [x, r, w, m] of [
    [0.30, 0.152, 0.010, paint.mirror],
    [0.74, 0.148, 0.007, paint.pale],
    [1.02, 0.106, 0.006, paint.steel],
    [1.24, 0.061, 0.006, paint.pale]
  ]) ring1(hoop, x, r, w, m);
  ring1(hoop, FWD.band[0] + 0.028, lanceRadius(FWD.band[0] + 0.028) + 0.003, 0.011, paint.red, 64, 8);
  ring1(hoop, FWD.band2[0] + 0.02, lanceRadius(FWD.band2[0] + 0.02) + 0.003, 0.008, paint.red, 64, 8);
  // Raised hatches and recessed vents along the barrel.
  for (const angle of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) {
    for (const [x, len] of [[0.46, 0.12], [0.68, 0.09]]) {
      radialBox(x, lanceRadius(x) + 0.003, angle, len, 0.012, 0.055, paint.pale);
      radialBox(x, lanceRadius(x) + 0.01, angle, len - 0.03, 0.006, 0.032, angle === 0 ? paint.dark : paint.steel);
    }
    radialBox(0.9, lanceRadius(0.9) + 0.003, angle, 0.12, 0.011, 0.045, paint.pale);
  }
  for (const angle of [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75]) {
    radialBox(1.12, lanceRadius(1.12) + 0.002, angle, 0.08, 0.009, 0.04, paint.steel);
  }
  return mesh();
}

function ring1(hoop, x, r, wire, mat, seg = 64, tubular = 8) {
  hoop(new Vector3(x, 0, 0), X, r, wire, mat, seg, tubular);
}

// 03 前矛内部：三条带能导轨、背部探针、导轨支架与矛尖发射核。
export function lanceInner() {
  const { tube, strut, ball, ring: hoop, radialBox, mesh } = workshop();
  tube(0.42, 1.22, 0.036, 0.024, paint.dark, 20);
  tube(0.44, 1.2, 0.022, 0.016, paint.rail, 16);
  for (const angle of FWD.rails) {
    const root = around(FWD.railRoot.x, FWD.railRoot.r, angle);
    const mid = around(1.42, railRadius(1.42), angle);
    const tip = around(FWD.tip, FWD.railTip.r, angle);
    strut(root, mid, 0.0165, paint.rail, 10);
    strut(mid, tip, 0.0085, paint.mirror, 8);
    ball(tip, 0.011, paint.rail, 1, 1, 1, 10);
    // Rail cradles linking the rail to the barrel and its protective sleeve.
    for (const x of [0.94, 1.10, 1.26]) {
      radialBox(x, (lanceRadius(x) + railRadius(x)) / 2, angle, 0.05, railRadius(x) - lanceRadius(x) + 0.025, 0.026, paint.steel);
      radialBox(x, railRadius(x), angle, 0.058, 0.036, 0.03, x === 1.26 ? paint.gold : paint.gun);
    }
    radialBox(1.02, 0.098, angle, 0.16, 0.036, 0.034, paint.gun);
  }
  for (const angle of FWD.probes) {
    strut(around(0.95, 0.12, angle), around(1.92, 0.055, angle), 0.007, paint.probe, 8);
    ball(around(1.92, 0.055, angle), 0.016, paint.pale, 1, 1, 1, 12);
    for (const x of [1.18, 1.5]) {
      radialBox(x, lanceRadius(x) + 0.015, angle, 0.03, 0.03, 0.018, paint.steel);
    }
  }
  // Emitter nucleus at the tip, revealed when the barrel is cut open.
  ball(new Vector3(1.42, 0, 0), 0.024, paint.core, 1, 1, 1, 16);
  hoop(new Vector3(1.36, 0, 0), X, 0.034, 0.006, paint.gold, 32, 6);
  return mesh();
}

// 04 球形贮舱群：六只镜面球罐、红色识别环、短接管与中央脊管。
export function pearls() {
  const { tube, ring: hoop, strut, ball, radialBox, mesh } = workshop();
  const s = PEARL.spine;
  tube(s.x0, s.x1, s.r * 0.82, s.r, paint.steel, 28);
  for (const x of [-0.2, -0.32, -0.44, -0.56, -0.62]) {
    ring1(hoop, x, s.r + 0.008, 0.007, x === -0.44 ? paint.gold : paint.mirror, 40, 6);
  }
  for (const sphere of PEARL.spheres) {
    const c = new Vector3(sphere.x, sphere.y, sphere.z);
    ball(c, sphere.r, paint.mirror, 1, 1, 1, 36);
    hoop(c, X, sphere.r + 0.004, 0.0075, paint.red, 56, 6);
    hoop(new Vector3(sphere.x, 0, 0), X, sphere.r * 0.74, 0.004, paint.steel, 40, 5);
    hoop(new Vector3(sphere.x, 0, 0), X, sphere.r * 0.42, 0.0035, paint.pale, 36, 5);
    // Docking neck into the spine, plus a small outer inspection port.
    const radial = new Vector3(0, sphere.y, sphere.z);
    const dir = radial.clone().normalize();
    const inner = dir.clone().multiplyScalar(sphere.r * 0.45).add(c);
    const axis = new Vector3(sphere.x, 0, 0).addScaledVector(dir, 0.03);
    strut(axis, inner, 0.03, paint.steel, 12);
    hoop(axis, dir, 0.038, 0.007, paint.gold, 28, 6);
    const port = dir.clone().multiplyScalar(sphere.r - 0.002).add(c);
    ball(port, 0.017, paint.glass, 1, 1, 1, 14);
    hoop(port, dir, 0.021, 0.004, paint.pale, 20, 5);
  }
  // Structural spine collars between the tank pairs.
  for (const x of [-0.36, -0.52]) {
    radialBox(x, 0.015, 0, 0.05, 0.3, 0.03, paint.dark);
  }
  return mesh();
}

// 05 聚合推进舱外壳：16 边切面纺锤、背部白陶瓷装甲罩、红色识别环与喷口座。
export function driveShell() {
  const { add, lathe, tube, ring: hoop, radialBox, ball, mesh } = workshop();
  const p = DRIVE.profile;
  lathe(p, paint.hull, 16, { faceted: true });
  // Faceted dorsal shield cap built from a sphere sector and flattened.
  let cap = new SphereGeometry(0.3, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5).toNonIndexed();
  cap.scale(0.96, 0.66, 0.98).translate(-1.01, 0.055, 0);
  cap.computeVertexNormals();
  add(cap, paint.ceramic);
  // A thin rim where the cap meets the hull.
  hoop(new Vector3(-1.01, 0.025, 0), X, 0.255, 0.007, paint.pale, 64, 6);

  for (const x of DRIVE.bands) {
    ring1(hoop, x, podRadius(x) + 0.004, 0.009, paint.red, 64, 8);
  }
  ring1(hoop, DRIVE.x0 - 0.006, 0.132, 0.008, paint.steel, 48, 6);
  ring1(hoop, DRIVE.x1 + 0.006, 0.158, 0.012, paint.mirror, 48, 8);
  for (let k = 0; k < 8; k++) {
    const angle = k / 8 * Math.PI * 2 + Math.PI / 8;
    const x = -0.72;
    radialBox(x, podRadius(x) - 0.006, angle, 0.11, 0.022, 0.056, paint.pale);
    radialBox(x - 0.06, podRadius(x - 0.06) - 0.004, angle, 0.055, 0.012, 0.03, paint.dark);
  }
  // Dorsal vents and sensor blisters on the flanks.
  for (const [y, z] of [[0.235, 0.06], [0.235, -0.06], [0.15, 0.185], [0.15, -0.185]]) {
    ball(new Vector3(-0.86, y, z), 0.018, paint.glass, 1, 1, 1, 12);
  }
  tube(DRIVE.x1 + 0.005, DRIVE.exit, 0.118, 0.11, paint.gun, 32, true);
  return mesh();
}

// 05 推进舱内部：四台主推进器、两台游标推进器、燃料球罐与聚变环。
export function driveInner() {
  const { tube, ring: hoop, strut, ball, disc, mesh } = workshop();
  for (const { a, r } of DRIVE.nozzles) {
    const y = r * Math.cos(a), z = r * Math.sin(a);
    tube(DRIVE.exit, DRIVE.x1 + 0.02, 0.108, 0.074, paint.gun, 32, true, y, z);
    tube(DRIVE.exit - 0.012, DRIVE.x1 + 0.06, 0.088, 0.058, paint.thruster, 28, true, y, z);
    for (const [x, rr, w] of [[DRIVE.exit + 0.006, 0.106, 0.01], [-1.37, 0.096, 0.008], [-1.31, 0.08, 0.007]]) {
      hoop(new Vector3(x, y, z), X, rr, w, x === DRIVE.exit + 0.006 ? paint.mirror : paint.steel, 32, 6);
    }
    ball(new Vector3(DRIVE.x1 + 0.06, y * 0.62, z * 0.62), 0.028, paint.thruster, 1, 1, 1, 14);
  }
  for (const a of DRIVE.verniers) {
    const y = 0.212 * Math.cos(a), z = 0.212 * Math.sin(a);
    tube(-1.41, -1.30, 0.06, 0.044, paint.gun, 24, true, y, z);
    tube(-1.418, -1.32, 0.05, 0.036, paint.thruster, 20, true, y, z);
    hoop(new Vector3(-1.406, y, z), X, 0.06, 0.007, paint.mirror, 24, 6);
  }
  // Inner fusion ring and fuel spheres.
  hoop(new Vector3(-0.94, 0, 0), X, 0.115, 0.024, paint.core, 56, 10);
  hoop(new Vector3(-0.94, 0, 0), X, 0.158, 0.011, paint.steel, 56, 6);
  for (const y of [-0.115, 0.115]) {
    ball(new Vector3(-0.82, y, 0), 0.06, paint.mirror, 1, 1, 1, 24);
    hoop(new Vector3(-0.82, y, 0), X, 0.063, 0.005, paint.red, 32, 5);
  }
  tube(-0.7, -1.29, 0.03, 0.024, paint.thruster, 18);
  for (const x of [-0.76, -1.08, -1.26]) {
    disc(x, 0.1, Math.max(0.12, podRadius(x) - 0.03), paint.dark, 32, x < -1 ? true : false);
  }
  for (const { a } of DRIVE.nozzles) {
    const y = 0.13 * Math.cos(a), z = 0.13 * Math.sin(a);
    strut(new Vector3(-1.0, y * 0.5, z * 0.5), new Vector3(-1.3, y, z), 0.012, paint.steel, 8);
  }
  return mesh();
}

// 06 散热稳定翼：四片后掠翼板、包边、内部肋条与根部铰链。
export function fins() {
  const { add, strut, radialBox, mesh } = workshop();
  const { root, tip, thick, angles } = FIN;
  const shape = new Shape([
    new Vector2(root.fore, root.r), new Vector2(tip.fore, tip.r),
    new Vector2(tip.aft, tip.r), new Vector2(root.aft, root.r)
  ]);
  for (const angle of angles) {
    const geometry = new ExtrudeGeometry(shape, {
      depth: thick, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2
    }).translate(0, 0, -thick / 2).rotateX(angle);
    add(geometry, paint.ceramic);
    // Leading and trailing edge rails, plus two chord ribs.
    strut(around(root.fore, root.r, angle), around(tip.fore, tip.r, angle), 0.008, paint.mirror, 8);
    strut(around(root.aft, root.r, angle), around(tip.aft, tip.r, angle), 0.006, paint.steel, 8);
    strut(around(tip.fore, tip.r, angle), around(tip.aft, tip.r, angle), 0.009, paint.red, 10);
    for (const t of [0.38, 0.68]) {
      const r = root.r + (tip.r - root.r) * t;
      const fore = root.fore + (tip.fore - root.fore) * t;
      const aft = root.aft + (tip.aft - root.aft) * t;
      strut(around(fore, r, angle), around(aft, r, angle), 0.0045, paint.steel, 8);
    }
    radialBox(-0.27, 0.192, angle, 0.1, 0.03, 0.044, paint.steel);
    radialBox(-0.27, 0.2, angle, 0.042, 0.046, 0.054, paint.gold);
  }
  return mesh();
}

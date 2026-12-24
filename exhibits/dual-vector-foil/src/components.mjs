import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, CylinderGeometry, EdgesGeometry, Float32BufferAttribute,
  IcosahedronGeometry, LatheGeometry, Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3
} from 'three';
import { BOAT, FIELD, FOIL, PLANE, TENTACLE } from './layout.mjs';

const UP = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const SHELL = 0, SOLID = 1, GLASS = 2, LIGHT = 3, FABRIC = 4, FIELD_CORE = 5;
// [r, g, b, reflectance, emission, role]. Roles drive metal, glass, interior
// fabric, emissive equipment and field plasma independently in optics.mjs.
export const paint = {
  hull: [.68, .76, .86, .82, 0, SHELL],
  stripe: [.95, .48, .14, .62, .12, SOLID],
  glass: [.055, .20, .29, .95, .12, GLASS],
  gun: [.15, .19, .24, .72, 0, SOLID],
  dark: [.035, .05, .075, .25, 0, FABRIC],
  ivory: [.74, .78, .75, .4, 0, SOLID],
  seat: [.15, .23, .28, .08, 0, FABRIC],
  screen: [.18, .75, .93, .2, 1.1, LIGHT],
  lattice: [.45, .78, 1, .8, .65, LIGHT],
  node: [.8, .95, 1, .6, .9, LIGHT],
  band: [.55, .7, 1, .7, .45, LIGHT],
  tentacle: [.26, .15, .52, .35, .22, FIELD_CORE],
  finger: [.48, .31, .78, .4, .32, FIELD_CORE],
  knuckle: [.72, .58, .96, .45, .55, FIELD_CORE]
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
  // Cylinder along the x axis from x0 to x1. Curved silhouettes never use the
  // old 12/20-sided defaults: close solo views retain a continuous highlight.
  function barrel(x0, x1, r0, r1, mat, seg = 64, y = 0, z = 0) {
    add(new CylinderGeometry(r1, r0, x1 - x0, seg, 2).rotateZ(-Math.PI / 2).translate((x0 + x1) / 2, y, z), mat);
  }
  function strut(a, b, r, mat, seg = 20) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r, r, d.length(), seg, 1)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function hoop(center, normal, r, wire, mat, seg = 96, tube = 10) {
    const geometry = new TorusGeometry(r, wire, tube, seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(Z, normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
  }
  function ball(c, r, mat, scale = [1, 1, 1], seg = 32) {
    add(new SphereGeometry(1, seg, Math.ceil(seg * 0.65)).scale(r * scale[0], r * scale[1], r * scale[2]).translate(c.x, c.y, c.z), mat);
  }
  // Solid of revolution about a line parallel to x at height y, from [x, r]
  // pairs listed aft to fore so LatheGeometry winds outward.
  function spin(profile, segments, mat, { faceted = false, y = 0, z = 0, lift = 0 } = {}) {
    const points = profile.map(([x, r]) => new Vector2(r + lift, x));
    let geometry = new LatheGeometry(points, segments).rotateZ(-Math.PI / 2);
    if (faceted) {
      geometry = geometry.toNonIndexed();
      geometry.computeVertexNormals();
    }
    add(geometry.translate(0, y, z), mat);
  }
  // Tube along a curve whose radius tapers from r0 to r1; closed with caps.
  function tube(curve, r0, r1, mat, steps = 80, radial = 24) {
    const frames = curve.computeFrenetFrames(steps, false);
    const position = [], normal = [], order = [];
    const p = new Vector3(), d = new Vector3();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      curve.getPointAt(t, p);
      const r = r0 + (r1 - r0) * t;
      for (let j = 0; j <= radial; j++) {
        const a = j / radial * Math.PI * 2;
        d.copy(frames.normals[i]).multiplyScalar(-Math.cos(a)).addScaledVector(frames.binormals[i], Math.sin(a)).normalize();
        position.push(p.x + d.x * r, p.y + d.y * r, p.z + d.z * r);
        normal.push(d.x, d.y, d.z);
      }
    }
    for (let i = 0; i < steps; i++) {
      for (let j = 0; j < radial; j++) {
        const a = i * (radial + 1) + j, b = a + radial + 1;
        order.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(normal, 3));
    geometry.setIndex(order);
    add(geometry, mat);
    ball(curve.getPointAt(0), r0, mat, [1, 1, 1], 24);
    ball(curve.getPointAt(1), r1, mat, [1, 1, 1], 24);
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
  return { add, box, barrel, strut, hoop, ball, spin, tube, mesh };
}

export const foilCenter = () => new Vector3(...FOIL.center);

export function foilTurn() {
  const n = new Vector3(...FOIL.normal).normalize();
  return new Quaternion().setFromUnitVectors(Z, n).multiply(new Quaternion().setFromAxisAngle(Z, FOIL.twist));
}

// 01 二向箔：长宽比严格保持 8.5 : 5.2，剖视时始终完整。
export function foil() {
  const geometry = new BoxGeometry(FOIL.width, FOIL.height, FOIL.thick, 1, 1, 1);
  return geometry.applyQuaternion(foilTurn()).translate(...FOIL.center);
}

// 02 封装力场：晶格、节点、约束环与内外两层干涉膜。
export function fieldCage() {
  const { strut, ball, hoop, mesh } = workshop();
  const c = foilCenter(), [rx, ry, rz] = FIELD.radii;
  const ico = new IcosahedronGeometry(1, 1);
  const edges = new EdgesGeometry(ico, 1).attributes.position;
  const place = (x, y, z) => new Vector3(x * rx, y * ry, z * rz).add(c);
  for (let i = 0; i < edges.count; i += 2) {
    strut(place(edges.getX(i), edges.getY(i), edges.getZ(i)), place(edges.getX(i + 1), edges.getY(i + 1), edges.getZ(i + 1)), 0.0022, paint.lattice, 10);
  }
  const seen = new Set();
  const corners = ico.attributes.position;
  for (let i = 0; i < corners.count; i++) {
    const key = [corners.getX(i), corners.getY(i), corners.getZ(i)].map(v => v.toFixed(3)).join();
    if (seen.has(key)) continue;
    seen.add(key);
    ball(place(corners.getX(i), corners.getY(i), corners.getZ(i)), 0.0065, paint.node, [1, 1, 1], 16);
  }
  ico.dispose();
  hoop(c, new Vector3(0.18, 1, 0.12), rx * 1.17, 0.0035, paint.band, 128);
  hoop(c, new Vector3(1, -0.25, 0.5), ry * 1.25, 0.0032, paint.band, 112);
  for (const s of [-1, 1]) {
    const tip = c.clone().add(new Vector3(s * rx * 1.04, 0, 0));
    ball(tip, 0.014, paint.node, [1.6, 1, 1], 24);
    strut(tip, tip.clone().add(new Vector3(s * 0.06, 0, 0)), 0.005, paint.lattice, 16);
  }
  return mesh();
}

export function fieldShell(layer = 1) {
  const [rx, ry, rz] = FIELD.radii;
  const scale = layer === 0 ? 0.955 : 1.005;
  return new SphereGeometry(1, 96, 64).scale(rx * scale, ry * scale, rz * scale).translate(...FOIL.center);
}

export function fingerPath(k) {
  const c = foilCenter(), [rx, ry, rz] = FIELD.radii;
  const base = new Vector3(...TENTACLE.path.at(-1));
  const w = c.clone().sub(base).normalize();
  const side = new Vector3(0, 0, 1).cross(w).normalize();
  const spread = (k - 1) * 0.95;
  const u = side.clone().multiplyScalar(Math.cos(spread)).addScaledVector(Z, Math.sin(spread)).normalize();
  const points = [base.clone()];
  for (let j = 0; j < 6; j++) {
    const a = 0.55 + j * 0.3;
    const d = w.clone().multiplyScalar(-Math.cos(a)).addScaledVector(u, Math.sin(a));
    points.push(new Vector3(d.x * rx * 1.13, d.y * ry * 1.13, d.z * rz * 1.13).add(c));
  }
  return points;
}

// 03 触角：连续细分管状曲面、环节与三根托指；model 再覆一层流动薄膜。
export function tentacle() {
  const { tube, hoop, ball, mesh } = workshop();
  const main = new CatmullRomCurve3(TENTACLE.path.map(p => new Vector3(...p)));
  tube(main, TENTACLE.root, TENTACLE.tip + 0.006, paint.tentacle, 112, 28);
  const p = new Vector3(), t = new Vector3();
  for (let k = 1; k <= 9; k++) {
    const s = k / 10.2;
    main.getPointAt(s, p);
    main.getTangentAt(s, t);
    const r = TENTACLE.root + (TENTACLE.tip + 0.006 - TENTACLE.root) * s;
    hoop(p, t, r + 0.002, 0.0026, paint.knuckle, 56, 8);
  }
  const base = main.getPointAt(1);
  ball(base, 0.026, paint.knuckle, [1, 1, 1], 28);
  for (let k = 0; k < 3; k++) {
    const finger = new CatmullRomCurve3(fingerPath(k));
    tube(finger, TENTACLE.tip, 0.005, paint.finger, 64, 20);
    ball(finger.getPointAt(1), 0.01, paint.knuckle, [1, 1, 1], 20);
  }
  return mesh();
}

// 04 监视太空艇。收益最高的真实几何集中在剖视可见的驾驶舱、舱门、
// 座椅与操纵台，以及整体轮廓最醒目的平滑艇壳和三组推进喷口。
export function boat() {
  const { box, barrel, strut, ball, spin, hoop, add, mesh } = workshop();
  const y = BOAT.axis;
  spin([...BOAT.profile].reverse(), 96, paint.hull, { y });
  spin([[0.3, 0.12], [0.22, 0.12]].reverse(), 96, paint.stripe, { y, lift: 0.0022 });
  // Raised circumferential frames and longitudinal panel rails.
  for (const x of [0.08, 0.43]) hoop(new Vector3(x, y, 0), new Vector3(1, 0, 0), 0.121, 0.0011, paint.gun, 96, 6);
  for (const s of [-1, 1]) {
    strut(new Vector3(0.07, y + 0.083, s * 0.083), new Vector3(0.53, y + 0.076, s * 0.083), 0.0014, paint.gun, 10);
  }

  // Canopy glass with a real perimeter frame and centre bow.
  ball(new Vector3(0.5, y + 0.085, 0), 1, paint.glass, [0.17, 0.073, 0.082], 64);
  hoop(new Vector3(0.48, y + 0.083, 0), new Vector3(1, 0, 0), 0.071, 0.0024, paint.gun, 80, 8);
  for (const s of [-1, 1]) {
    strut(new Vector3(0.32, y + 0.036, s * 0.065), new Vector3(0.65, y + 0.037, s * 0.052), 0.0022, paint.ivory, 12);
  }
  strut(new Vector3(0.5, y + 0.15, 0), new Vector3(0.63, y + 0.09, 0), 0.0018, paint.gun, 10);

  // Main engine: nested bell, luminous throat, rim and twelve turbine vanes.
  spin([[-0.165, 0.054], [-0.145, 0.071], [-0.105, 0.084], [-0.075, 0.064]], 80, paint.gun, { y });
  barrel(-0.168, -0.161, 0.049, 0.049, paint.screen, 64, y);
  hoop(new Vector3(-0.166, y, 0), new Vector3(1, 0, 0), 0.055, 0.003, paint.stripe, 96, 8);
  for (let k = 0; k < 12; k++) {
    const a = k / 12 * Math.PI * 2;
    strut(new Vector3(-0.17, y + Math.cos(a) * 0.012, Math.sin(a) * 0.012),
      new Vector3(-0.17, y + Math.cos(a + 0.16) * 0.045, Math.sin(a + 0.16) * 0.045), 0.0015, paint.ivory, 8);
  }

  for (const s of [-1, 1]) {
    const z = s * BOAT.pods;
    barrel(-0.04, 0.3, 0.042, 0.042, paint.ivory, 64, y - 0.01, z);
    barrel(0.3, 0.36, 0.042, 0.012, paint.ivory, 64, y - 0.01, z);
    barrel(-0.07, -0.04, 0.03, 0.04, paint.gun, 64, y - 0.01, z);
    spin([[-0.112, 0.024], [-0.09, 0.034], [-0.058, 0.041]], 64, paint.gun, { y: y - 0.01, z });
    // The luminous throat and rim complete each outboard nozzle.
    barrel(-0.114, -0.109, 0.021, 0.021, paint.screen, 48, y - 0.01, z);
    hoop(new Vector3(-0.112, y - 0.01, z), new Vector3(1, 0, 0), 0.025, 0.002, paint.stripe, 64, 8);
    for (const x of [0.03, 0.12, 0.23]) hoop(new Vector3(x, y - 0.01, z), new Vector3(1, 0, 0), 0.043, 0.0016, x === 0.12 ? paint.stripe : paint.gun, 64, 6);
    box(0.13, y - 0.01, s * 0.135, 0.16, 0.014, 0.05, paint.gun);

    // Elliptical hatch frame, hinges and recessed handle on both sides.
    add(new TorusGeometry(0.039, 0.0024, 8, 72).scale(1.25, 0.82, 1).translate(0.245, y + 0.002, s * 0.119), paint.gun);
    for (const dx of [-0.023, 0.023]) box(0.245 + dx, y + 0.034, s * 0.121, 0.012, 0.009, 0.004, paint.ivory);
    box(0.257, y - 0.002, s * 0.123, 0.018, 0.003, 0.004, paint.stripe);
  }

  // Flight deck: ribs, two conduits and a rear avionics rack.
  box(0.32, y - 0.071, 0, 0.54, 0.009, 0.176, paint.gun);
  for (const x of [0.16, 0.26, 0.36, 0.46, 0.56]) box(x, y - 0.064, 0, 0.006, 0.005, 0.17, paint.ivory);
  for (const s of [-1, 1]) strut(new Vector3(0.12, y - 0.042, s * 0.078), new Vector3(0.55, y - 0.042, s * 0.078), 0.0022, s < 0 ? paint.stripe : paint.screen, 12);

  // Two fully modelled seats: pedestal, cushion, reclined back, headrest,
  // arm rests and paired harness straps. They remain readable at the z=0 cut.
  for (const z of [-0.045, 0.045]) {
    strut(new Vector3(0.41, y - 0.065, z), new Vector3(0.41, y - 0.043, z), 0.008, paint.gun, 24);
    box(0.425, y - 0.043, z, 0.066, 0.017, 0.052, paint.seat);
    add(new BoxGeometry(0.018, 0.069, 0.054).rotateZ(-0.13).translate(0.391, y - 0.006, z), paint.seat);
    box(0.385, y + 0.034, z, 0.022, 0.02, 0.041, paint.dark);
    for (const side of [-1, 1]) {
      box(0.42, y - 0.022, z + side * 0.032, 0.055, 0.008, 0.008, paint.gun);
      strut(new Vector3(0.385, y + 0.022, z + side * 0.015), new Vector3(0.427, y - 0.035, z + side * 0.009), 0.0015, paint.stripe, 8);
    }
  }

  // Angled console, three live displays, key rows and two control sticks.
  add(new BoxGeometry(0.06, 0.055, 0.13).rotateZ(-0.18).translate(0.555, y - 0.027, 0), paint.dark);
  for (const z of [-0.04, 0, 0.04]) box(0.527, y - 0.002, z, 0.006, 0.024, 0.032, paint.screen);
  for (const z of [-0.045, 0.045]) {
    strut(new Vector3(0.49, y - 0.055, z), new Vector3(0.49, y - 0.016, z), 0.003, paint.gun, 12);
    strut(new Vector3(0.49, y - 0.016, z - 0.012), new Vector3(0.49, y - 0.016, z + 0.012), 0.0024, paint.ivory, 12);
  }
  for (let k = 0; k < 6; k++) ball(new Vector3(0.515, y - 0.032, -0.05 + k * 0.02), 0.0025, k % 3 === 0 ? paint.stripe : paint.screen, [1, 1, 1], 12);
  box(0.15, y - 0.03, 0, 0.12, 0.07, 0.13, paint.dark);
  for (const x of [0.11, 0.15, 0.19]) box(x, y - 0.03, 0.066, 0.02, 0.05, 0.004, paint.screen);

  // Dorsal antenna and a two-finger inspection manipulator.
  const mast = new Vector3(0.2, y + BOAT.radius - 0.01, 0), top = new Vector3(0.2, BOAT.top - 0.02, 0);
  strut(mast, top, 0.005, paint.gun, 24);
  const dish = Array.from({ length: 12 }, (_, k) => {
    const r = 0.045 * k / 11;
    return new Vector2(r, r * r * 6);
  });
  add(new LatheGeometry(dish, 64).translate(0.2, BOAT.top - 0.03, 0), paint.ivory);
  ball(top, 0.007, paint.stripe, [1, 1, 1], 20);
  const shoulder = new Vector3(0.5, y + 0.07, 0.07);
  const elbow = new Vector3(0.64, y + 0.16, 0.13), wrist = new Vector3(0.8, y + 0.12, 0.16);
  ball(shoulder, 0.015, paint.gun, [1, 1, 1], 24);
  strut(shoulder, elbow, 0.008, paint.ivory, 24);
  ball(elbow, 0.012, paint.gun, [1, 1, 1], 24);
  strut(elbow, wrist, 0.007, paint.ivory, 24);
  for (const s of [-1, 1]) strut(wrist, wrist.clone().add(new Vector3(0.04, s * 0.02, 0.008)), 0.004, paint.gun, 16);
  return mesh().scale(BOAT.scale, BOAT.scale, BOAT.scale);
}

// 05 二维跌落面：边缘渐隐的薄圆盘，盘面绘出二维画面。
export function plane() {
  return new CylinderGeometry(PLANE.radius, PLANE.radius, PLANE.thick, 192, 1).translate(0, -PLANE.thick / 2, 0);
}

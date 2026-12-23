import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, CylinderGeometry, EdgesGeometry, Float32BufferAttribute,
  IcosahedronGeometry, LatheGeometry, Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3
} from 'three';
import { BOAT, FIELD, FOIL, PLANE, TENTACLE } from './layout.mjs';

const UP = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const SHELL = 0, SOLID = 1;
// [r, g, b, reflectance, emission, kind]; kind 0 thin shell, 1 solid.
export const paint = {
  hull: [.82, .85, .9, .45, 0, SHELL],
  stripe: [.95, .62, .26, .5, .35, SOLID],
  glass: [.22, .46, .7, .95, .3, SHELL],
  gun: [.25, .29, .35, .55, 0, SOLID],
  dark: [.1, .12, .16, .3, 0, SOLID],
  ivory: [.88, .88, .84, .4, 0, SOLID],
  screen: [.4, .9, 1, .1, .9, SOLID],
  lattice: [.45, .78, 1, .8, .5, SOLID],
  node: [.8, .95, 1, .6, .85, SOLID],
  band: [.55, .7, 1, .7, .4, SOLID],
  tentacle: [.46, .3, .82, .35, .35, SOLID],
  finger: [.7, .52, 1, .4, .55, SOLID],
  knuckle: [.86, .72, 1, .4, .8, SOLID]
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
  function hoop(center, normal, r, wire, mat, seg = 48, tube = 6) {
    const geometry = new TorusGeometry(r, wire, tube, seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(Z, normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
  }
  function ball(c, r, mat, scale = [1, 1, 1], seg = 16) {
    add(new SphereGeometry(1, seg, Math.ceil(seg * 0.6)).scale(r * scale[0], r * scale[1], r * scale[2]).translate(c.x, c.y, c.z), mat);
  }
  // Solid of revolution about a line parallel to x at height y, from [x, r]
  // pairs listed aft to fore so LatheGeometry winds outward.
  function spin(profile, segments, mat, { faceted = false, y = 0, lift = 0 } = {}) {
    const points = profile.map(([x, r]) => new Vector2(r + lift, x));
    let geometry = new LatheGeometry(points, segments).rotateZ(-Math.PI / 2);
    if (faceted) {
      geometry = geometry.toNonIndexed();
      geometry.computeVertexNormals();
    }
    add(geometry.translate(0, y, 0), mat);
  }
  // Tube along a curve whose radius tapers from r0 to r1; closed with caps.
  function tube(curve, r0, r1, mat, steps = 48, radial = 12) {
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
    ball(curve.getPointAt(0), r0, mat, [1, 1, 1], 12);
    ball(curve.getPointAt(1), r1, mat, [1, 1, 1], 12);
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

// Orientation of the foil card: its face normal and an in-plane twist.
export function foilTurn() {
  const n = new Vector3(...FOIL.normal).normalize();
  return new Quaternion().setFromUnitVectors(Z, n).multiply(new Quaternion().setFromAxisAngle(Z, FOIL.twist));
}

// 01 二向箔：长宽比 8.5 : 5.2 的薄片，悬浮在封装力场中心
export function foil() {
  const geometry = new BoxGeometry(FOIL.width, FOIL.height, FOIL.thick, 1, 1, 1);
  return geometry.applyQuaternion(foilTurn()).translate(...FOIL.center);
}

// 02 封装力场：椭球晶格外壳、晶格节点、两道约束环与两端的场源结
export function fieldCage() {
  const { strut, ball, hoop, mesh } = workshop();
  const c = foilCenter(), [rx, ry, rz] = FIELD.radii;
  const ico = new IcosahedronGeometry(1, 1);
  const edges = new EdgesGeometry(ico, 1).attributes.position;
  const place = (x, y, z) => new Vector3(x * rx, y * ry, z * rz).add(c);
  for (let i = 0; i < edges.count; i += 2) {
    strut(place(edges.getX(i), edges.getY(i), edges.getZ(i)), place(edges.getX(i + 1), edges.getY(i + 1), edges.getZ(i + 1)), 0.0028, paint.lattice, 5);
  }
  const seen = new Set();
  const corners = ico.attributes.position;
  for (let i = 0; i < corners.count; i++) {
    const key = [corners.getX(i), corners.getY(i), corners.getZ(i)].map(v => v.toFixed(3)).join();
    if (seen.has(key)) continue;
    seen.add(key);
    ball(place(corners.getX(i), corners.getY(i), corners.getZ(i)), 0.0075, paint.node, [1, 1, 1], 8);
  }
  ico.dispose();
  hoop(c, new Vector3(0.18, 1, 0.12), rx * 1.17, 0.0045, paint.band, 72);
  hoop(c, new Vector3(1, -0.25, 0.5), ry * 1.25, 0.004, paint.band, 64);
  for (const s of [-1, 1]) {
    const tip = c.clone().add(new Vector3(s * rx * 1.04, 0, 0));
    ball(tip, 0.016, paint.node, [1.6, 1, 1], 12);
    strut(tip, tip.clone().add(new Vector3(s * 0.06, 0, 0)), 0.006, paint.lattice, 6);
  }
  return mesh();
}

// Smooth ellipsoid membrane of the field, rendered as a translucent glow.
export function fieldShell() {
  const [rx, ry, rz] = FIELD.radii;
  return new SphereGeometry(1, 48, 32).scale(rx * 0.985, ry * 0.985, rz * 0.985).translate(...FOIL.center);
}

// Points along one finger that cups the field from below and curls up its side.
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

// 03 歌者的力场触角：从左上方伸来的渐细触须、环节、三根托住封装体的细指
export function tentacle() {
  const { tube, hoop, ball, mesh } = workshop();
  const main = new CatmullRomCurve3(TENTACLE.path.map(p => new Vector3(...p)));
  tube(main, TENTACLE.root, TENTACLE.tip + 0.006, paint.tentacle, 64, 14);
  const p = new Vector3(), t = new Vector3();
  for (let k = 1; k <= 6; k++) {
    const s = k / 7.2;
    main.getPointAt(s, p);
    main.getTangentAt(s, t);
    const r = TENTACLE.root + (TENTACLE.tip + 0.006 - TENTACLE.root) * s;
    hoop(p, t, r + 0.003, 0.004, paint.knuckle, 28, 5);
  }
  const base = main.getPointAt(1);
  ball(base, 0.028, paint.knuckle, [1, 1, 1], 14);
  for (let k = 0; k < 3; k++) {
    const finger = new CatmullRomCurve3(fingerPath(k));
    tube(finger, TENTACLE.tip, 0.006, paint.finger, 36, 10);
    ball(finger.getPointAt(1), 0.012, paint.knuckle, [1, 1, 1], 8);
  }
  return mesh();
}

// 04 监视太空艇：12 棱面艇身、座舱罩、双发动机舱、主推进喷口、侧置机械臂、天线与舱内两座
export function boat() {
  const { box, barrel, strut, ball, spin, hoop, add, mesh } = workshop();
  const y = BOAT.axis;
  spin([...BOAT.profile].reverse(), 12, paint.hull, { faceted: true, y });
  spin([[0.3, 0.12], [0.22, 0.12]].reverse(), 12, paint.stripe, { faceted: true, y, lift: 0.003 });
  ball(new Vector3(0.5, y + 0.085, 0), 1, paint.glass, [0.15, 0.065, 0.075], 20);
  barrel(BOAT.tail, -0.045, 0.085, 0.055, paint.gun, 20, y);
  barrel(BOAT.tail - 0.004, BOAT.tail + 0.004, 0.075, 0.075, paint.screen, 20, y);
  for (const s of [-1, 1]) {
    const z = s * BOAT.pods;
    barrel(-0.04, 0.3, 0.042, 0.042, paint.ivory, 16, y - 0.01, z);
    barrel(0.3, 0.36, 0.042, 0.012, paint.ivory, 16, y - 0.01, z);
    barrel(-0.07, -0.04, 0.03, 0.04, paint.gun, 16, y - 0.01, z);
    hoop(new Vector3(0.12, y - 0.01, z), new Vector3(1, 0, 0), 0.043, 0.005, paint.stripe, 20, 4);
    box(0.13, y - 0.01, s * 0.135, 0.16, 0.014, 0.05, paint.gun);
  }
  // deck, two seats facing forward, console, rear rack
  box(0.3, y - 0.07, 0, 0.5, 0.008, 0.17, paint.gun);
  for (const z of [-0.045, 0.045]) {
    box(0.42, y - 0.048, z, 0.05, 0.035, 0.045, paint.ivory);
    box(0.392, y - 0.01, z, 0.01, 0.07, 0.045, paint.ivory);
  }
  box(0.55, y - 0.04, 0, 0.04, 0.05, 0.1, paint.dark);
  for (const z of [-0.03, 0, 0.03]) box(0.535, y - 0.012, z, 0.006, 0.02, 0.024, paint.screen);
  box(0.15, y - 0.03, 0, 0.12, 0.07, 0.13, paint.dark);
  for (const x of [0.11, 0.15, 0.19]) box(x, y - 0.03, 0.066, 0.02, 0.05, 0.004, paint.screen);
  // dorsal antenna
  const mast = new Vector3(0.2, y + BOAT.radius - 0.01, 0), top = new Vector3(0.2, BOAT.top - 0.02, 0);
  strut(mast, top, 0.006, paint.gun, 8);
  const dish = Array.from({ length: 6 }, (_, k) => {
    const r = 0.045 * k / 5;
    return new Vector2(r, r * r * 6);
  });
  add(new LatheGeometry(dish, 20).translate(0.2, BOAT.top - 0.03, 0), paint.ivory);
  ball(top, 0.008, paint.stripe, [1, 1, 1], 8);
  // side manipulator arm with a two-finger claw
  const shoulder = new Vector3(0.5, y + 0.07, 0.07);
  const elbow = new Vector3(0.64, y + 0.16, 0.13), wrist = new Vector3(0.8, y + 0.12, 0.16);
  ball(shoulder, 0.016, paint.gun, [1, 1, 1], 10);
  strut(shoulder, elbow, 0.009, paint.ivory, 8);
  ball(elbow, 0.013, paint.gun, [1, 1, 1], 10);
  strut(elbow, wrist, 0.008, paint.ivory, 8);
  for (const s of [-1, 1]) strut(wrist, wrist.clone().add(new Vector3(0.04, s * 0.02, 0.008)), 0.005, paint.gun, 6);
  return mesh().scale(BOAT.scale, BOAT.scale, BOAT.scale);
}

// 05 二维跌落面：边缘渐隐的薄圆盘，盘面绘出二维画面
export function plane() {
  return new CylinderGeometry(PLANE.radius, PLANE.radius, PLANE.thick, 160, 1).translate(0, -PLANE.thick / 2, 0);
}

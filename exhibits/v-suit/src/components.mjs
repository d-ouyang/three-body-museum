import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute,
  LatheGeometry, Quaternion, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3
} from 'three';
import {
  ARM, CHEST, DEPTH, FLOOR, HAND, HEAD, HELMET, LEG, PACK, PANTS, PLINTH, SUIT, TORSO, TOWER, WAVE, radiusAt, v3
} from './layout.mjs';

const UP = new Vector3(0, 1, 0);
export const SOLID = 1, VISOR = 2, SENSOR = 3, COOL = 4, LED = 5, CABLE = 6;
// [r, g, b, reflectance, emission, kind]
export const paint = {
  fabric: [.2, .22, .26, .25, 0, SOLID],
  panel: [.8, .83, .87, .5, 0, SOLID],
  trim: [.6, .64, .7, .7, 0, SOLID],
  ember: [.95, .45, .2, .35, .25, SOLID],
  rubber: [.09, .1, .12, .2, 0, SOLID],
  shell: [.9, .91, .93, .75, 0, SOLID],
  visor: [.05, .07, .1, .95, 0, VISOR],
  sensor: [.16, .3, .34, .45, 0, SENSOR],
  cool: [.34, .48, .58, .55, 0, COOL],
  cable: [.08, .09, .11, .3, 0, CABLE],
  led: [.25, .85, 1, .1, 0, LED],
  ivory: [.78, .74, .68, .15, 0, SOLID],
  plinth: [.11, .12, .15, .45, 0, SOLID],
  case: [.17, .18, .22, .55, 0, SOLID],
  vent: [.05, .06, .08, .2, 0, SOLID]
};

// Arrival order of a sensor dot in the "enter game" wave, 0 at the heart.
export const sensorOrder = p => Math.min(1, p.distanceTo(CHEST) / WAVE);

export function workshop() {
  const pos = [], norm = [], alloy = [], finish = [], order = [], index = [];
  // seq: constant, or (x, y, z, u) => value where u runs along tube length.
  function add(geometry, mat, seq = 0) {
    const { position, normal, uv } = geometry.attributes;
    const offset = pos.length / 3;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      pos.push(x, y, z);
      norm.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      alloy.push(mat[0], mat[1], mat[2]);
      finish.push(mat[3], mat[4], mat[5]);
      order.push(typeof seq === 'function' ? seq(x, y, z, uv ? uv.getX(i) : 0) : seq);
    }
    const indices = geometry.index;
    const count = indices ? indices.count : position.count;
    for (let i = 0; i < count; i++) index.push(offset + (indices ? indices.getX(i) : i));
    geometry.dispose();
  }
  const align = (geometry, a, b) => {
    const d = new Vector3().subVectors(b, a);
    return geometry.applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.normalize())).translate(a.x, a.y, a.z);
  };
  function box(x, y, z, sx, sy, sz, mat, seq) {
    add(new BoxGeometry(sx, sy, sz).translate(x, y, z), mat, seq);
  }
  function ball(c, r, mat, scale = [1, 1, 1], seg = 16, seq) {
    add(new SphereGeometry(1, seg, Math.ceil(seg * 0.6)).scale(r * scale[0], r * scale[1], r * scale[2]).translate(c.x, c.y, c.z), mat, seq);
  }
  // Solid cylinder from a (radius r0) to b (radius r1).
  function rod(a, b, r0, r1, mat, seg = 16) {
    add(align(new CylinderGeometry(r1, r0, a.distanceTo(b), seg).translate(0, a.distanceTo(b) / 2, 0), a, b), mat);
  }
  // Revolve [r, y] points about y. Profiles that climb face outward.
  function lathe(points, mat, { seg = 48, depth = 1, phi = [0, Math.PI * 2], at } = {}) {
    const geometry = new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), seg, phi[0], phi[1]).scale(1, 1, depth);
    add(at ? at(geometry) : geometry, mat);
  }
  // Closed thick shell from a climbing outer profile; zero-length segments
  // keep the rim corners sharp so the cut face reads as solid material.
  function shell(outer, t, mat, options) {
    const inner = outer.map(([r, y]) => [Math.max(r - t, 0.003), y]).reverse();
    const last = outer[outer.length - 1], first = inner[inner.length - 1];
    lathe([...outer, last, ...inner, first, outer[0]], mat, options);
  }
  // Thick-walled tapered sleeve from a (radius r0) to b (radius r1).
  function tube(a, b, r0, r1, t, mat, seg = 24) {
    const L = a.distanceTo(b);
    const loop = [[r0, 0], [r1, L], [r1, L], [r1 - t, L], [r1 - t, L], [r0 - t, 0], [r0 - t, 0], [r0, 0]];
    const geometry = new LatheGeometry(loop.map(([r, y]) => new Vector2(r, y)), seg);
    add(align(geometry, a, b), mat);
  }
  function pipe(points, r, mat, { radial = 8, segments = 64, seq = (x, y, z, u) => u, closed = false } = {}) {
    add(new TubeGeometry(new CatmullRomCurve3(points, closed), segments, r, radial, closed), mat, seq);
  }
  function hoop(center, r, wire, mat, { depth = 1, seg = 48, tube: radial = 8 } = {}) {
    add(new TorusGeometry(r, wire, radial, seg).rotateX(Math.PI / 2).scale(1, 1, depth).translate(center.x, center.y, center.z), mat);
  }
  function mesh() {
    const data = new BufferGeometry();
    for (const [key, values] of Object.entries({ position: pos, normal: norm, alloy, finish })) {
      data.setAttribute(key, new Float32BufferAttribute(values, 3));
    }
    data.setAttribute('order', new Float32BufferAttribute(order, 1));
    data.setIndex(index);
    data.computeBoundingSphere();
    return data;
  }
  return { add, box, ball, rod, lathe, shell, tube, pipe, hoop, mesh, align };
}

// Point on the suit torso surface at azimuth a (0 = front) and height y.
export function torsoPoint(a, y, lift = 0) {
  const r = radiusAt(TORSO, y) + lift;
  return new Vector3(r * Math.sin(a), y, r * Math.cos(a) * DEPTH);
}
function torsoNormal(a) {
  return new Vector3(Math.sin(a), 0, Math.cos(a) / DEPTH).normalize();
}
// Frame around a limb axis for placing dots and seams.
function limbFrame(a, b) {
  const dir = new Vector3().subVectors(b, a).normalize();
  const u = new Vector3(1, 0, 0).addScaledVector(dir, -dir.x).normalize();
  const w = new Vector3().crossVectors(dir, u);
  return { dir, u, w };
}
function dot(kit, p, r = 0.0105) {
  kit.ball(p, r, paint.sensor, [1, 1, 1], 8, sensorOrder(p));
}
function ringDots(kit, a, b, r0, r1, rows, count, skew = 0) {
  const { u, w } = limbFrame(a, b);
  for (let i = 0; i < rows; i++) {
    const t = (i + 0.5) / rows;
    const c = a.clone().lerp(b, t), r = r0 + (r1 - r0) * t + 0.002;
    for (let k = 0; k < count; k++) {
      const ang = (k + (i % 2) * 0.5) / count * Math.PI * 2 + skew;
      dot(kit, c.clone().addScaledVector(u, Math.cos(ang) * r).addScaledVector(w, Math.sin(ang) * r));
    }
  }
}

// 01 全视角显示头盔：椭球头壳、环绕约两百度的全视角面罩（外侧烟色玻璃、内侧显示层）、
// 面罩金属边框与两端指示灯、头顶脊梁、后脑处理模块与线缆接口、颈部密封环
export function helmet() {
  const kit = workshop();
  const { a, b, c, inner, rim, visor, wrap } = HELMET;
  const outer = [], innerLoop = [];
  for (let k = 0; k <= 24; k++) {
    const t = rim * (1 - k / 24);
    outer.push([Math.sin(t), Math.cos(t)]);
  }
  for (let k = 0; k <= 24; k++) {
    const t = rim * k / 24;
    innerLoop.push([Math.sin(t) * inner, Math.cos(t) * inner]);
  }
  const loop = [...outer, outer[outer.length - 1], ...innerLoop, innerLoop[innerLoop.length - 1], outer[0]];
  kit.lathe(loop, paint.shell, {
    seg: 64, at: g => g.scale(a, b, c).translate(HEAD.x, HEAD.y, HEAD.z)
  });

  const band = (ra, rb, rc, mat) => kit.add(new SphereGeometry(1, 72, 18, Math.PI / 2 - wrap, wrap * 2, visor[0], visor[1] - visor[0])
    .scale(ra, rb, rc).translate(HEAD.x, HEAD.y, HEAD.z), mat);
  band(a + 0.012, b + 0.006, c + 0.022, paint.visor);
  band(a * 0.86, b * 0.86, c * 0.86, paint.visor);

  const on = (phi, theta, lift = 0) => new Vector3(
    -(a + 0.012 + lift) * Math.cos(phi) * Math.sin(theta),
    (b + 0.006 + lift) * Math.cos(theta),
    (c + 0.022 + lift) * Math.sin(phi) * Math.sin(theta)
  ).add(HEAD);
  for (const theta of visor) {
    const edge = Array.from({ length: 33 }, (_, k) => on(Math.PI / 2 - wrap + k / 32 * wrap * 2, theta, 0.002));
    kit.pipe(edge, 0.0065, paint.trim, { seq: 0 });
  }
  for (const s of [-1, 1]) {
    const phi = Math.PI / 2 + s * wrap;
    kit.pipe(Array.from({ length: 7 }, (_, k) => on(phi, visor[0] + (visor[1] - visor[0]) * k / 6, 0.002)), 0.0075, paint.trim, { seq: 0, segments: 12 });
    kit.ball(on(phi, (visor[0] + visor[1]) / 2, 0.006), 0.011, paint.led, [1, 1, 1], 10);
  }

  const meridian = (lift, from, to) => Array.from({ length: 24 }, (_, k) => {
    const t = from + k / 23 * (to - from);
    return new Vector3(0, HEAD.y + (b + lift) * Math.cos(t), HEAD.z + (c + lift) * Math.sin(t));
  });
  kit.pipe(meridian(0.008, 0.88, -1.87), 0.016, paint.panel, { seq: 0, segments: 48 });
  kit.pipe(meridian(0.022, 0.78, -1.7), 0.005, paint.ember, { seq: 0, segments: 48 });

  const back = HEAD.z - c - 0.005;
  kit.box(0, HEAD.y + 0.01, back, 0.11, 0.09, 0.045, paint.case);
  kit.box(0, HEAD.y + 0.035, back - 0.024, 0.07, 0.008, 0.004, paint.led);
  kit.rod(new Vector3(0, HEAD.y - 0.02, back - 0.02), new Vector3(0, HEAD.y - 0.02, back - 0.045), 0.014, 0.014, paint.trim, 12);
  kit.hoop(new Vector3(HEAD.x, HEAD.y + b * Math.cos(rim) + 0.004, HEAD.z), a * Math.sin(rim) - 0.004, 0.012, paint.rubber, { depth: c / a, seg: 48 });
  return kit.mesh();
}

// 02 感应服躯干：厚壳上衣与两袖、胸甲与背脊护板、肩垫肘垫、腰带与领口、
// 前后各两组温控液冷管路、全身躯干与袖管上的触感感应点阵
export function torso() {
  const kit = workshop();
  kit.shell(TORSO, SUIT, paint.fabric, { seg: 64, depth: DEPTH });
  const plate = (phi, y0, y1, mat, lift = 0.012) => {
    const pts = [];
    for (let y = y0; y <= y1 + 1e-6; y += (y1 - y0) / 6) pts.push([radiusAt(TORSO, y) + lift, y]);
    kit.shell(pts, 0.012, mat, { seg: 24, depth: DEPTH, phi });
  };
  plate([-0.55, 1.1], 0.22, 0.45, paint.panel);
  plate([Math.PI - 0.32, 0.64], 0.05, 0.5, paint.panel);
  kit.hoop(new Vector3(0, -0.15, 0), 0.212, 0.016, paint.rubber, { depth: DEPTH, seg: 64 });
  kit.hoop(new Vector3(0, 0.6, 0), 0.074, 0.012, paint.rubber, { depth: 0.9, seg: 32 });
  kit.box(0, -0.15, 0.142, 0.06, 0.036, 0.012, paint.trim);
  // three-sun emblem on the chest plate
  for (let k = 0; k < 3; k++) {
    const ang = k / 3 * Math.PI * 2 + Math.PI / 2;
    const p = torsoPoint(0.04 * Math.cos(ang) / 0.22, 0.37 + 0.03 * Math.sin(ang), 0.026);
    kit.ball(p, 0.009, paint.ember, [1, 1, 0.6], 10);
  }

  for (let row = 0; row < 9; row++) {
    const y = -0.1 + row * 0.065;
    for (let col = 0; col < 18; col++) {
      const ang = (col + (row % 2) * 0.5) / 18 * Math.PI * 2 - Math.PI;
      const front = Math.abs(ang) < 0.62 && y > 0.19;
      const back = Math.abs(Math.abs(ang) - Math.PI) < 0.42 && y > 0.02;
      const pipes = [0.78, 1.32, 2.0, 2.45].some(t => Math.abs(Math.abs(ang) - t) < 0.08);
      if (front || back || pipes) continue;
      dot(kit, torsoPoint(ang, y, 0.002).addScaledVector(torsoNormal(ang), 0.002));
    }
  }

  // liquid-cooling loops: up one azimuth, over, and back down another
  for (const s of [-1, 1]) {
    for (const [a0, a1] of [[0.78, 1.32], [2.0, 2.45]]) {
      const path = [];
      for (let k = 0; k <= 8; k++) path.push(torsoPoint(s * a0, -0.1 + k * 0.06, 0.009));
      for (let k = 1; k < 4; k++) path.push(torsoPoint(s * (a0 + (a1 - a0) * k / 4), 0.4 + 0.03 * Math.sin(k / 4 * Math.PI), 0.009));
      for (let k = 8; k >= 0; k--) path.push(torsoPoint(s * a1, -0.1 + k * 0.06, 0.009));
      kit.pipe(path, 0.0075, paint.cool, { segments: 96 });
    }
  }

  for (const s of [-1, 1]) {
    const sh = v3(ARM.shoulder, s), el = v3(ARM.elbow, s), wr = v3(ARM.wrist, s);
    const [r0, r1, r2] = ARM.radii;
    kit.tube(sh, el, r0, r1, ARM.thick, paint.fabric);
    kit.tube(el, wr, r1, r2, ARM.thick, paint.fabric);
    kit.ball(new Vector3(s * 0.228, 0.465, 0), 0.078, paint.panel, [1, 0.8, 0.9], 20);
    kit.ball(el.clone().add(new Vector3(s * 0.005, 0, -0.03)), 0.05, paint.panel, [0.9, 1.1, 0.8], 14);
    kit.hoop(wr.clone().lerp(el, 0.06), r2 + 0.002, 0.008, paint.rubber, { seg: 24 });
    ringDots(kit, sh.clone().lerp(el, 0.18), el.clone().lerp(sh, 0.12), r0, r1, 3, 7);
    ringDots(kit, el.clone().lerp(wr, 0.14), wr.clone().lerp(el, 0.12), r1, r2, 3, 7);
  }
  return kit.mesh();
}

// 03 压缩机温控背包：圆角机箱、背面排风格栅与风扇罩、侧面散热槽与状态灯、
// 通往躯干两侧的冷媒软管、两条肩带
export function pack() {
  const kit = workshop();
  const { w, y, z } = PACK;
  const h = y[1] - y[0], d = z[1] - z[0], r = 0.04;
  const shape = new Shape();
  const x0 = -w / 2, x1 = w / 2;
  shape.moveTo(x0 + r, y[0]);
  shape.lineTo(x1 - r, y[0]); shape.quadraticCurveTo(x1, y[0], x1, y[0] + r);
  shape.lineTo(x1, y[1] - r); shape.quadraticCurveTo(x1, y[1], x1 - r, y[1]);
  shape.lineTo(x0 + r, y[1]); shape.quadraticCurveTo(x0, y[1], x0, y[1] - r);
  shape.lineTo(x0, y[0] + r); shape.quadraticCurveTo(x0, y[0], x0 + r, y[0]);
  kit.add(new ExtrudeGeometry(shape, {
    depth: d - 0.02, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3, curveSegments: 6
  }).translate(0, 0, z[0] + 0.01), paint.case);

  const f = PACK.fan;
  kit.lathe([[0.001, 0], [0.074, 0], [0.074, 0.004]], paint.vent, {
    seg: 40, at: g => g.rotateX(Math.PI / 2).translate(f.x, f.y, z[0] - 0.001)
  });
  kit.add(new TorusGeometry(0.078, 0.008, 8, 48).translate(f.x, f.y, z[0] - 0.012), paint.trim);
  for (let k = -3; k <= 3; k++) {
    const yy = f.y + k * 0.02, half = Math.sqrt(Math.max(0, 0.078 ** 2 - (k * 0.02) ** 2));
    kit.box(f.x, yy, z[0] - 0.022, half * 2, 0.004, 0.004, paint.trim);
  }
  kit.box(f.x, f.y, z[0] - 0.022, 0.004, 0.156, 0.004, paint.trim);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) kit.box(s * (w / 2 + 0.008), y[0] + 0.08 + k * 0.035, (z[0] + z[1]) / 2, 0.006, 0.012, d * 0.6, paint.vent);
    kit.box(s * (w / 2 - 0.05), y[1] - 0.035, z[0] - 0.003, 0.05, 0.012, 0.004, paint.led);
  }
  kit.box(0, y[0] + 0.03, z[0] - 0.003, 0.12, 0.022, 0.006, paint.ember);

  for (const s of [-1, 1]) {
    kit.pipe([
      new Vector3(s * (w / 2 - 0.02), y[0] + 0.05, z[0] + 0.07),
      new Vector3(s * 0.19, y[0] + 0.02, -0.17),
      new Vector3(s * 0.235, 0.08, -0.08),
      torsoPoint(s * 1.65, 0.04, 0.012)
    ], 0.013, paint.cool, { segments: 40 });
    kit.pipe([
      new Vector3(s * 0.085, y[1] - 0.01, -0.2),
      new Vector3(s * 0.09, 0.53, -0.1),
      new Vector3(s * 0.095, 0.552, 0.0),
      new Vector3(s * 0.1, 0.52, 0.1),
      new Vector3(s * 0.11, 0.44, 0.155)
    ], 0.011, paint.rubber, { seq: 0, segments: 32, radial: 6 });
  }
  return kit.mesh();
}

// Rotating fan behind the grille; an effect mesh driven by effects.mjs.
export function fanBlades() {
  const kit = workshop();
  for (let k = 0; k < 7; k++) {
    const ang = k / 7 * Math.PI * 2;
    kit.add(new BoxGeometry(0.03, 0.062, 0.003).translate(0, 0.036, 0).rotateY(0.5).rotateZ(ang), paint.trim);
  }
  kit.add(new CylinderGeometry(0.018, 0.018, 0.012, 20).rotateX(Math.PI / 2), paint.case);
  return kit.mesh();
}

// 04 感应手套：腕口、掌部、四指与拇指、指节护板、手背与指尖的触感感应点
export function gloves() {
  const kit = workshop();
  for (const s of [-1, 1]) {
    const wr = v3(ARM.wrist, s), palm = v3(HAND.palm, s);
    const cuff = [[0.044, -0.14], [0.05, -0.065], [0.05, -0.065], [0.04, -0.065], [0.04, -0.065], [0.034, -0.14], [0.034, -0.14], [0.044, -0.14]];
    kit.lathe(cuff, paint.rubber, { seg: 28, at: g => g.scale(0.8, 1, 1).translate(wr.x + s * 0.003, 0, palm.z - 0.004) });
    kit.ball(palm, 1, paint.fabric, HAND.size, 20);
    kit.ball(new Vector3(palm.x + s * 0.027, palm.y - 0.036, palm.z), 1, paint.panel, [0.008, 0.014, 0.042], 14);
    for (let k = 0; k < 4; k++) {
      const z = palm.z - 0.033 + k * 0.022, len = [0.072, 0.082, 0.078, 0.062][k];
      const root = new Vector3(palm.x + s * 0.004, palm.y - 0.048, z);
      const tip = new Vector3(palm.x - s * 0.006, palm.y - 0.048 - len, z + 0.004);
      kit.rod(root, tip, 0.0125, 0.011, paint.fabric, 10);
      kit.ball(tip, 0.011, paint.fabric, [1, 1, 1], 10);
      dot(kit, tip.clone().add(new Vector3(s * 0.008, -0.004, 0)), 0.006);
    }
    const thumbRoot = new Vector3(palm.x - s * 0.004, palm.y + 0.02, palm.z + 0.045);
    const thumbTip = new Vector3(palm.x - s * 0.012, palm.y - 0.04, palm.z + 0.075);
    kit.rod(thumbRoot, thumbTip, 0.014, 0.012, paint.fabric, 10);
    kit.ball(thumbTip, 0.012, paint.fabric, [1, 1, 1], 10);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 2; j++) {
        dot(kit, new Vector3(palm.x + s * 0.03, palm.y + 0.03 - i * 0.028, palm.z - 0.018 + j * 0.036), 0.008);
      }
    }
  }
  return kit.mesh();
}

// 05 感应护腿与靴：裤腰、大腿与小腿厚壳、护膝、外侧液冷管、靴筒与靴底、腿部感应点阵
export function legs() {
  const kit = workshop();
  kit.shell(PANTS, 0.018, paint.fabric, { seg: 64, depth: DEPTH });
  for (const s of [-1, 1]) {
    const hip = v3(LEG.hip, s), knee = v3(LEG.knee, s), ankle = v3(LEG.ankle, s);
    const [r0, r1, r2] = LEG.radii;
    kit.tube(hip, knee, r0, r1, LEG.thick, paint.fabric);
    kit.tube(knee, ankle, r1, r2, LEG.thick, paint.fabric);
    kit.ball(knee.clone().add(new Vector3(0, 0, 0.055)), 1, paint.panel, [0.058, 0.075, 0.035], 18);
    kit.ball(knee, r1 + 0.004, paint.fabric, [1, 1, 1], 18);
    ringDots(kit, hip.clone().lerp(knee, 0.2), knee.clone().lerp(hip, 0.18), r0, r1, 3, 9, 0.2);
    ringDots(kit, knee.clone().lerp(ankle, 0.2), ankle.clone().lerp(knee, 0.28), r1, r2, 3, 8, 0.2);
    const seam = [];
    for (let k = 0; k <= 10; k++) {
      const t = k / 10;
      const [a, b, ra, rb] = t < 0.5 ? [hip, knee, r0, r1] : [knee, ankle, r1, r2];
      const local = t < 0.5 ? t * 2 : (t - 0.5) * 2;
      const c = a.clone().lerp(b, local);
      seam.push(c.add(new Vector3(s * (ra + (rb - ra) * local + 0.006), 0, 0)));
    }
    kit.pipe([new Vector3(s * 0.205, -0.2, 0), ...seam.slice(1)], 0.0075, paint.cool, { segments: 64 });

    const boot = new Vector3(s * 0.11, FLOOR, 0);
    kit.tube(boot.clone().setY(-0.99), boot.clone().setY(-0.84), 0.072, 0.07, 0.014, paint.rubber);
    kit.hoop(boot.clone().setY(-0.845), 0.071, 0.007, paint.trim, { seg: 28 });
    kit.ball(new Vector3(s * 0.11, -1.025, 0.05), 1, paint.rubber, [0.064, 0.05, 0.135], 20);
    kit.box(s * 0.11, FLOOR + 0.012, 0.05, 0.13, 0.024, 0.28, paint.vent);
    kit.box(s * 0.11, -0.975, 0.16, 0.08, 0.008, 0.03, paint.ember);
  }
  return kit.mesh();
}

// 06 人台与主机：无头象牙色展示人台与头盔托架、背后支撑杆、圆角展台与灯带、电脑主机与两根连接线缆
export function stand() {
  const kit = workshop();
  kit.rod(new Vector3(0, 0.56, 0), new Vector3(0, 0.7, 0), 0.045, 0.042, paint.ivory, 20);
  kit.rod(new Vector3(0, 0.7, 0), new Vector3(0, 0.79, 0), 0.012, 0.012, paint.trim, 12);
  kit.lathe([[0.001, 0.79], [0.05, 0.79], [0.058, 0.8], [0.05, 0.81], [0.001, 0.81]], paint.trim, { seg: 32 });
  kit.lathe([
    [0.001, -0.24], [0.16, -0.24], [0.175, -0.05], [0.172, 0.08], [0.182, 0.22], [0.195, 0.36],
    [0.19, 0.43], [0.16, 0.49], [0.1, 0.54], [0.045, 0.57], [0.001, 0.575]
  ], paint.ivory, { seg: 48, depth: 0.62 });
  for (const s of [-1, 1]) {
    const sh = new Vector3(s * 0.205, 0.46, 0), el = v3(ARM.elbow, s), wr = v3(ARM.wrist, s);
    kit.rod(sh, el, 0.042, 0.036, paint.ivory);
    kit.ball(el, 0.036, paint.ivory, [1, 1, 1], 12);
    kit.rod(el, wr, 0.036, 0.03, paint.ivory);
    kit.ball(v3(HAND.palm, s), 1, paint.ivory, [0.022, 0.05, 0.038], 12);
    const hip = new Vector3(s * 0.1, -0.22, 0), knee = v3(LEG.knee, s), ankle = new Vector3(s * 0.11, -0.97, 0);
    kit.rod(hip, knee, 0.064, 0.05, paint.ivory);
    kit.ball(knee, 0.05, paint.ivory, [1, 1, 1], 12);
    kit.rod(knee, ankle, 0.05, 0.036, paint.ivory);
    kit.ball(new Vector3(s * 0.11, -1.03, 0.05), 1, paint.ivory, [0.04, 0.032, 0.1], 12);
  }
  kit.rod(new Vector3(0, FLOOR, -0.26), new Vector3(0, -0.18, -0.26), 0.014, 0.014, paint.trim, 12);
  kit.rod(new Vector3(0, -0.18, -0.26), new Vector3(0, -0.18, -0.08), 0.014, 0.014, paint.trim, 12);
  kit.lathe([[0.001, FLOOR], [0.06, FLOOR], [0.05, FLOOR + 0.015], [0.001, FLOOR + 0.015]].map(([r, y]) => [r, y]), paint.trim, {
    seg: 24, at: g => g.translate(0, 0, -0.26)
  });

  const [x0, x1] = PLINTH.x, [z0, z1] = PLINTH.z, r = 0.12;
  const shape = new Shape();
  shape.moveTo(x0 + r, -z1);
  shape.lineTo(x1 - r, -z1); shape.quadraticCurveTo(x1, -z1, x1, -z1 + r);
  shape.lineTo(x1, -z0 - r); shape.quadraticCurveTo(x1, -z0, x1 - r, -z0);
  shape.lineTo(x0 + r, -z0); shape.quadraticCurveTo(x0, -z0, x0, -z0 - r);
  shape.lineTo(x0, -z1 + r); shape.quadraticCurveTo(x0, -z1, x0 + r, -z1);
  kit.add(new ExtrudeGeometry(shape, { depth: PLINTH.h, bevelEnabled: false, curveSegments: 8 })
    .rotateX(-Math.PI / 2).translate(0, FLOOR - PLINTH.h, 0), paint.plinth);
  kit.box((x0 + x1) / 2, FLOOR - 0.03, z1 + 0.003, x1 - x0 - 2 * r, 0.008, 0.006, paint.led);

  const { x, z, size: [sx, sy, sz] } = TOWER;
  const top = FLOOR + sy, front = z + sz / 2;
  kit.box(x, FLOOR + sy / 2, z, sx, sy, sz, paint.case);
  kit.box(x, FLOOR + sy / 2, front + 0.004, sx * 0.86, sy * 0.92, 0.008, paint.plinth);
  for (let k = 0; k < 9; k++) kit.box(x, FLOOR + 0.06 + k * 0.03, front + 0.01, sx * 0.62, 0.008, 0.006, paint.vent);
  kit.box(x - sx * 0.36, FLOOR + sy * 0.55, front + 0.01, 0.008, sy * 0.7, 0.006, paint.led);
  kit.rod(new Vector3(x, top - 0.06, front + 0.004), new Vector3(x, top - 0.06, front + 0.016), 0.014, 0.014, paint.ember, 16);
  kit.box(x, top - 0.12, front + 0.01, sx * 0.62, 0.02, 0.006, paint.trim);

  const cable = (points) => kit.pipe(points, 0.012, paint.cable, { segments: 80, radial: 8 });
  cable([
    new Vector3(x - 0.03, top - 0.01, z - 0.06), new Vector3(x - 0.04, top + 0.2, z - 0.1),
    new Vector3(0.36, 0.0, -0.46), new Vector3(0.14, 0.08, -0.38), new Vector3(0.03, 0.12, -0.3)
  ]);
  cable([
    new Vector3(x + 0.04, top - 0.01, z - 0.02), new Vector3(x + 0.05, top + 0.3, z - 0.12),
    new Vector3(0.42, 0.45, -0.46), new Vector3(0.16, 0.7, -0.32), new Vector3(0.01, 0.755, HEAD.z - HELMET.c - 0.045)
  ]);
  return kit.mesh();
}

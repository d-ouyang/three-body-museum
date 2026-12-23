import {
  BoxGeometry, BufferGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute,
  LatheGeometry, Quaternion, Shape, SphereGeometry, TetrahedronGeometry, TorusGeometry, Vector2, Vector3
} from 'three';
import { ARCH, CIRCUIT, FILM, SHIPS, SOLIDS, SOPHON } from './layout.mjs';

const UP = new Vector3(0, 1, 0);
// Surface kinds read by optics.mjs. All of them are closed solids except
// OPEN, a one-sided mirror strip whose back face is also mirror.
export const KIND = { SOLID: 1, MIRROR: 2, FILM: 3, TRACE: 4, FIN: 5, CORE: 6, OPEN: 7, LAMP: 8 };
// [r, g, b, reflectance, emission, kind]
export const paint = {
  mirror: [.94, .96, 1, 1, 0, KIND.MIRROR],
  film: [.9, .94, 1, 1, 0, KIND.FILM],
  violetMirror: [.62, .58, .95, 1, 0, KIND.MIRROR],
  ink: [.16, .14, .3, 1, 0, KIND.MIRROR],
  strip: [.96, .94, .9, 1, 0, KIND.OPEN],
  folds: [.42, .82, 1, .5, .2, KIND.TRACE],
  mantle: [.66, .5, 1, .4, .3, KIND.SOLID],
  core: [1, .9, .7, 0, 1, KIND.CORE],
  copper: [.92, .7, .38, .7, 0, KIND.TRACE],
  chip: [.11, .13, .19, .4, 0, KIND.SOLID],
  gold: [.9, .74, .42, .8, 0, KIND.SOLID],
  hull: [.6, .65, .72, .5, 0, KIND.SOLID],
  dark: [.18, .2, .26, .35, 0, KIND.SOLID],
  lamp: [.45, .9, 1, 0, .9, KIND.LAMP],
  magnet: [.2, .25, .34, .45, 0, KIND.SOLID],
  pipe: [.72, .76, .82, .6, 0, KIND.SOLID],
  station: [.56, .52, .48, .4, 0, KIND.SOLID],
  fin: [.3, .26, .26, .3, 0, KIND.FIN]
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
  // Box lying on the film from radius r0 to r1 along the ray at angle a.
  function radial(a, r0, r1, w, h, y, mat) {
    add(new BoxGeometry(r1 - r0, h, w).translate((r0 + r1) / 2, y, 0).rotateY(-a), mat);
  }
  function strut(a, b, r, mat, seg = 8) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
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
  return { add, box, radial, strut, mesh };
}

const faceted = geometry => {
  const flat = geometry.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
};

// Unit sphere whose radius ripples, read as layers of folded membrane.
function crumpled(radius, depth, lobes, seed) {
  const geometry = new SphereGeometry(1, 72, 48);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = new Vector3().fromBufferAttribute(p, i);
    const a = Math.atan2(v.z, v.x);
    const k = 1 + depth * (Math.sin(lobes * a + 3.1 * v.y + seed) * Math.cos((lobes - 2) * v.y + seed * 0.7)
      + 0.5 * Math.sin((lobes + 3) * v.y - 2 * a));
    p.setXYZ(i, v.x * radius * k, v.y * radius * k, v.z * radius * k);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// 01 智子：全反射镜面球，内部为两层折叠电路膜（推演）与发光核心
export function sophon() {
  const { add, mesh } = workshop();
  add(new SphereGeometry(SOPHON.radius, 96, 64), paint.mirror);
  add(crumpled(SOPHON.folds, 0.06, 9, 0.4), paint.folds);
  add(crumpled(SOPHON.mantle, 0.08, 7, 1.9), paint.mantle);
  add(new SphereGeometry(SOPHON.core, 32, 20), paint.core);
  return [{ geometry: mesh() }];
}

// 02 二维质子平面：从球体赤道展开的零厚度镜膜（展台上给出一点厚度以便剖视），内缘接缝环
export function film() {
  const { add, mesh } = workshop();
  const { inner, outer, thick } = FILM, h = thick / 2;
  const loop = [[inner, -h], [outer, -h], [outer, h], [inner, h], [inner, -h]].map(([r, y]) => new Vector2(r, y));
  add(new LatheGeometry(loop, 192), paint.film);
  add(new TorusGeometry(inner + 0.004, 0.009, 8, 96).rotateX(Math.PI / 2), paint.mirror);
  return [{ geometry: mesh(), unfold: true }];
}

// 03 微观集成电路：四道环形总线、辐射状走线、焊盘与芯片块
export function circuit() {
  const { add, box, radial, mesh } = workshop();
  const { rings, buses, inner, outer } = CIRCUIT;
  const top = FILM.thick / 2, y = top + 0.005;
  for (const r of rings) add(new TorusGeometry(r, 0.008, 4, 192).rotateX(Math.PI / 2).scale(1, 0.7, 1).translate(0, y, 0), paint.copper);
  for (let k = 0; k < buses; k++) {
    const a = (k + 0.5) / buses * Math.PI * 2;
    if (k % 2 === 0) radial(a, inner, rings[0], 0.012, 0.01, y, paint.copper);
    for (let i = 0; i < rings.length - 1; i++) {
      if ((k * 7 + i * 3) % 5 === 0) continue;
      const shift = (i % 2 ? 0.5 : -0.5) / buses * Math.PI * 2 * ((k % 3) / 2);
      const b = a + shift;
      radial(b, rings[i], rings[i + 1], 0.012, 0.01, y, paint.copper);
      const pad = (r, size) => box(r * Math.cos(b), y + 0.001, r * Math.sin(b), size, 0.012, size, paint.copper);
      pad(rings[i], 0.026);
      pad(rings[i + 1], 0.026);
      if ((k + i) % 4 === 1) {
        const r = (rings[i] + rings[i + 1]) / 2, c = 0.07 + 0.02 * (i % 2);
        add(new BoxGeometry(c, 0.016, c).rotateY(-b).translate(r * Math.cos(b), y + 0.004, r * Math.sin(b)), paint.chip);
        for (const s of [-1, 1]) {
          const t = b + s * (c * 0.62) / r;
          radial(t, r - c * 0.45, r + c * 0.45, 0.006, 0.008, y + 0.002, paint.gold);
        }
      }
    }
    if (k % 3 !== 1) {
      radial(a, rings[3], outer, 0.01, 0.01, y, paint.copper);
      box(outer * Math.cos(a), y + 0.001, outer * Math.sin(a), 0.03, 0.012, 0.03, paint.copper);
    }
  }
  return [{ geometry: mesh(), unfold: true }];
}

// 04 蚀刻飞船：扁平棱面船体、两侧吊舱、背脊与朝下的蚀刻发射环（外形为推演）
export function ships() {
  const { add, mesh } = workshop();
  for (const [x, y, z, heading] of SHIPS) {
    const at = (g, look) => add(g.rotateY(heading).translate(x, y, z), look);
    at(faceted(new SphereGeometry(1, 8, 6).scale(0.09, 0.022, 0.042)), paint.hull);
    at(new BoxGeometry(0.08, 0.014, 0.012).translate(-0.01, 0.022, 0), paint.dark);
    for (const s of [-1, 1]) {
      at(new CylinderGeometry(0.013, 0.015, 0.09, 10).rotateZ(Math.PI / 2).translate(-0.015, -0.004, s * 0.05), paint.hull);
      at(new CylinderGeometry(0.009, 0.009, 0.006, 10).rotateZ(Math.PI / 2).translate(-0.062, -0.004, s * 0.05), paint.lamp);
    }
    at(new TorusGeometry(0.017, 0.005, 6, 20).rotateX(Math.PI / 2).translate(0.01, -0.024, 0), paint.gold);
    at(new CylinderGeometry(0.012, 0.012, 0.006, 16).translate(0.01, -0.025, 0), paint.lamp);
    at(new SphereGeometry(0.008, 10, 8).translate(0.088, 0.002, 0), paint.lamp);
  }
  return [{ geometry: mesh() }];
}

function mobius(size) {
  const geometry = new BufferGeometry();
  const pos = [], index = [], U = 120, V = 6, w = 0.32;
  for (let i = 0; i <= U; i++) {
    const u = i / U * Math.PI * 2;
    for (let j = 0; j <= V; j++) {
      const v = (j / V * 2 - 1) * w;
      const r = 1 + v * Math.cos(u / 2);
      pos.push(size * r * Math.cos(u), size * v * Math.sin(u / 2), size * r * Math.sin(u));
    }
  }
  for (let i = 0; i < U; i++) {
    for (let j = 0; j < V; j++) {
      const a = i * (V + 1) + j, b = a + V + 1;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const solidShapes = {
  ball: s => [[new SphereGeometry(s, 48, 32), paint.mirror]],
  tetra: s => [[new TetrahedronGeometry(s * 1.15), paint.mirror]],
  cube: s => [[new BoxGeometry(s, s, s), paint.mirror]],
  cone: s => [[new ConeGeometry(s * 0.72, s * 1.6, 40), paint.mirror]],
  torus: s => [[new TorusGeometry(s * 0.78, s * 0.26, 24, 64), paint.mirror]],
  cross: s => [
    [new BoxGeometry(s * 1.7, s * 0.42, s * 0.42), paint.mirror],
    [new BoxGeometry(s * 0.42, s * 1.7, s * 0.42), paint.mirror],
    [new BoxGeometry(s * 0.42, s * 0.42, s * 1.7), paint.mirror]
  ],
  mobius: s => [[mobius(s), paint.strip]],
  eye: s => [
    [new SphereGeometry(1, 64, 40).scale(s * 1.3, s * 0.55, s * 0.42), paint.mirror],
    [new CylinderGeometry(s * 0.34, s * 0.34, 0.012, 40).rotateX(Math.PI / 2).translate(0, 0, s * 0.39), paint.violetMirror],
    [new CylinderGeometry(s * 0.15, s * 0.15, 0.012, 32).rotateX(Math.PI / 2).translate(0, 0, s * 0.4), paint.ink]
  ]
};
const SPIN = {
  ball: [0, 1, 0], tetra: [0.4, 1, 0.2], cube: [1, 0.6, 0.3], cone: [0.3, 0.2, 1],
  torus: [1, 0.3, 0.5], cross: [0.2, 1, 0.7], mobius: [0.5, 1, -0.4], eye: null
};

// 05 三维展开的镜面几何体：球、四面体、立方体、“眼睛”、立体十字、莫比乌斯扭环、锥体、环
export function solids() {
  return SOLIDS.map(([kind, degrees, radius, height, size]) => {
    const { add, mesh } = workshop();
    for (const [geometry, look] of solidShapes[kind](size)) add(geometry, look);
    const a = degrees * Math.PI / 180;
    const spin = SPIN[kind];
    return {
      geometry: mesh(), kind,
      at: new Vector3(radius * Math.cos(a), height, radius * Math.sin(a)),
      spin: spin && new Vector3(...spin).normalize(),
      reach: size * 0.95
    };
  });
}

export function archPoint(a, r = ARCH.radius) {
  return new Vector3(r * Math.cos(a), ARCH.y + r * Math.sin(a), ARCH.z);
}

// 06 环形粒子加速器的一段：束流管、内外桁架轨、分段磁体与金色箍带、两端立方体聚变站与长翅散热片
export function arch() {
  const { add, strut, mesh } = workshop();
  const { radius: R, tube, from, to, magnets, y, z } = ARCH;
  const span = to - from;
  const hoop = (r, t, mat, dz = 0) => add(new TorusGeometry(r, t, 10, 160, span).rotateZ(from).translate(0, y, z + dz), mat);
  hoop(R, tube, paint.pipe);
  for (const dz of [-0.055, 0.055]) {
    hoop(R - 0.09, 0.009, paint.magnet, dz);
    hoop(R + 0.09, 0.009, paint.magnet, dz);
  }
  const step = span / (magnets - 1);
  for (let k = 0; k < magnets; k++) {
    const a = from + k * step;
    add(new BoxGeometry(0.2, 0.075, 0.13).translate(R, 0, 0).rotateZ(a).translate(0, y, z), paint.magnet);
    add(new BoxGeometry(0.21, 0.014, 0.14).translate(R, 0, 0).rotateZ(a).translate(0, y, z), paint.gold);
    if (k < magnets - 1) {
      for (const dz of [-0.055, 0.055]) {
        const p = archPoint(a + step * 0.2, R - 0.09).setZ(z + dz), q = archPoint(a + step * 0.8, R + 0.09).setZ(z + dz);
        strut(p, q, 0.006, paint.magnet, 6);
      }
    }
  }
  const wing = new Shape([new Vector2(0, -0.09), new Vector2(0.5, -0.05), new Vector2(0.54, 0.05), new Vector2(0.06, 0.1)]);
  for (const [a, dir, angles] of [[from, -1, [10, -38]], [to, 1, [170, 218]]]) {
    const tangent = new Vector3(-Math.sin(a), Math.cos(a), 0).multiplyScalar(dir);
    const c = archPoint(a).addScaledVector(tangent, 0.13);
    add(new BoxGeometry(0.2, 0.2, 0.2).translate(c.x, c.y, c.z), paint.station);
    add(new BoxGeometry(0.21, 0.03, 0.21).translate(c.x, c.y + 0.05, c.z), paint.gold);
    for (const d of angles) {
      const t = d * Math.PI / 180;
      add(new ExtrudeGeometry(wing, { depth: 0.014, bevelEnabled: false }).translate(0, 0, -0.007)
        .rotateZ(t).translate(c.x + 0.095 * Math.cos(t), c.y + 0.095 * Math.sin(t), c.z), paint.fin);
      for (const s of [-1, 1]) {
        const rib = new BoxGeometry(0.44, 0.008, 0.006).translate(0.25, s * 0.035, 0.01).rotateZ(t);
        add(rib.translate(c.x + 0.095 * Math.cos(t), c.y + 0.095 * Math.sin(t), c.z), paint.dark);
      }
    }
  }
  return [{ geometry: mesh() }];
}

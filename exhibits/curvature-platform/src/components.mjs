import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, LatheGeometry,
  Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3
} from 'three';
import { COIL, CORE, GLASS, HAIR, HEMI, LAB, STAGE, TABLE, stageTop } from './layout.mjs';

const UP = new Vector3(0, 1, 0);
const SHELL = 0, SOLID = 1, PIPE = 2;
// [r, g, b, reflectance, emission, kind]; kind: 0 thin shell, 1 solid, 2 hot pipe.
export const paint = {
  steel: [.74, .78, .82, .72, 0, SOLID],
  shell: [.62, .66, .7, .55, 0, SHELL],
  lining: [.22, .24, .28, .28, 0, SOLID],
  graphite: [.16, .17, .2, .4, 0, SOLID],
  dark: [.08, .09, .11, .25, 0, SOLID],
  black: [.16, .16, .18, .62, 0, SOLID],
  ivory: [.86, .85, .8, .32, 0, SOLID],
  silver: [.88, .9, .93, .9, .08, SOLID],
  copper: [.78, .48, .28, .7, 0, SOLID],
  gold: [.88, .7, .38, .82, 0, SOLID],
  crimson: [.72, .08, .08, .4, .35, SOLID],
  hair: [.72, .58, .4, .35, .12, SOLID],
  crate: [.28, .32, .3, .3, 0, SOLID],
  screen: [.4, .88, 1, .15, .9, SOLID],
  led: [.35, 1, .62, .1, 1, SOLID],
  floor: [.14, .16, .2, .25, 0, SOLID],
  pipe: [.55, .38, .32, .45, 0, PIPE],
  coil: [.82, .84, .86, .88, 0, SOLID]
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
  function hemi(c, r, mat, upper, segs = 48) {
    const thetaStart = upper ? 0 : Math.PI / 2;
    add(new SphereGeometry(r, segs, Math.ceil(segs * 0.5), 0, Math.PI * 2, thetaStart, Math.PI / 2)
      .translate(c.x, c.y, c.z), mat);
  }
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
  return { add, box, post, strut, hoop, ball, hemi, spin, mesh };
}

const V = (x, y, z) => new Vector3(x, y, z);
const band = (r, y, t, h) => [[r, y - h / 2], [r + t, y - h / 2], [r + t, y + h / 2], [r, y + h / 2], [r, y - h / 2]];

// 01 能量汇聚半球：密封下半球、内腔、指向球心的触角管道与红炽管道
export function hemisphere() {
  const kit = workshop();
  const { hemi, spin, post, strut, hoop, ball, mesh } = kit;
  hemi(V(CORE.x, CORE.y, CORE.z), HEMI.r, paint.shell, false, 56);
  hemi(V(CORE.x, CORE.y, CORE.z), HEMI.r - 0.028, paint.lining, false, 40);
  spin(band(HEMI.r - 0.01, CORE.y - 0.01, 0.028, 0.03), paint.steel, { segments: 56 });
  post(CORE.x, CORE.z, 0.08, CORE.y - HEMI.r + 0.02, 0.16, 0.2, paint.graphite, 28);
  post(CORE.x, CORE.z, 0.05, 0.1, 0.28, 0.26, paint.dark, 32);
  hoop(V(CORE.x, 0.09, CORE.z), UP, 0.27, 0.012, paint.gold, 48, 6);
  // Inner focusing well, visible once the section plane cuts the hemisphere.
  ball(V(CORE.x, CORE.y - 0.12, CORE.z), 0.08, paint.copper, [1, 0.75, 1], 18);
  hoop(V(CORE.x, CORE.y - 0.08, CORE.z), UP, 0.18, 0.014, paint.gold, 36, 8);
  hoop(V(CORE.x, CORE.y - 0.18, CORE.z), UP, 0.13, 0.012, paint.steel, 32, 6);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    strut(
      V(CORE.x + Math.cos(a) * 0.08, CORE.y - 0.1, CORE.z + Math.sin(a) * 0.08),
      V(CORE.x + Math.cos(a) * 0.26, CORE.y - 0.22, CORE.z + Math.sin(a) * 0.26),
      0.01, paint.copper, 8
    );
  }
  const n = 18;
  for (let i = 0; i < n; i++) {
    const phi = (i / n) * Math.PI * 2 + 0.11;
    const elev = 0.28 + (i % 3) * 0.22;
    const dir = V(Math.cos(phi) * Math.sin(elev + 0.7), -Math.cos(elev + 0.35), Math.sin(phi) * Math.sin(elev + 0.7)).normalize();
    const inner = V(CORE.x, CORE.y, CORE.z).addScaledVector(dir, HEMI.r - 0.01);
    const len = 0.14 + (i % 4) * 0.035;
    const outer = inner.clone().addScaledVector(dir, len);
    const hot = i % 3 === 0;
    strut(inner, outer, 0.012 + (i % 3) * 0.005, hot ? paint.pipe : paint.steel, 10);
    ball(outer, 0.018 + (i % 2) * 0.004, hot ? paint.pipe : paint.graphite, [1, 1, 1], 10);
  }
  return [{ geometry: mesh() }];
}

// 02 黑色金属平台：切开球体的圆台、加强环与支柱
export function table() {
  const { post, hoop, mesh } = workshop();
  const y = TABLE.y;
  post(0, 0, y - TABLE.t / 2, y + TABLE.t / 2, TABLE.r, TABLE.r, paint.black, 64);
  post(0, 0, y + TABLE.t / 2, y + TABLE.t / 2 + 0.006, TABLE.r - 0.04, TABLE.r - 0.04, paint.graphite, 64);
  hoop(V(0, y + TABLE.t / 2, 0), UP, TABLE.r - 0.01, 0.014, paint.steel, 72, 8);
  hoop(V(0, y - TABLE.t / 2, 0), UP, TABLE.r - 0.01, 0.012, paint.steel, 72, 6);
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + 0.4;
    post(Math.cos(a) * 0.38, Math.sin(a) * 0.38, LAB.h, y - TABLE.t / 2, 0.028, 0.024, paint.graphite, 12);
  }
  return [{ geometry: mesh() }];
}

// 03 透明真空罩：与下半球对合的玻璃半球与金属箍
export function dome() {
  const kit = workshop();
  kit.hemi(V(CORE.x, CORE.y, CORE.z), GLASS.r, paint.steel, true, 56);
  const glass = kit.mesh();
  const rim = workshop();
  rim.spin(band(GLASS.r - 0.006, CORE.y + 0.012, 0.02, 0.028), paint.steel, { segments: 56 });
  rim.hoop(V(CORE.x, CORE.y + 0.02, CORE.z), UP, GLASS.r + 0.004, 0.008, paint.gold, 64, 6);
  rim.box(CORE.x, CORE.y + 0.03, CORE.z - GLASS.r + 0.02, 0.05, 0.02, 0.04, paint.graphite);
  return [{ geometry: glass, look: 'glass' }, { geometry: rim.mesh() }];
}

// 04 样本台与头发：银色小平台、中央红线与可平移的头发样本
export function sample() {
  const kit = workshop();
  const top = stageTop();
  kit.box(0, TABLE.y + TABLE.t / 2 + STAGE.h / 2, 0, STAGE.w, STAGE.h, STAGE.d, paint.silver);
  kit.box(0, top + 0.002, 0, 0.008, 0.004, STAGE.d * 0.9, paint.crimson);
  const stage = kit.mesh();
  const strand = workshop();
  strand.box(HAIR.rest, top + HAIR.thick * 0.55, 0, HAIR.len, HAIR.thick, HAIR.thick * 0.7, paint.hair);
  return [{ geometry: stage }, { geometry: strand.mesh(), role: 'hair' }];
}

// 05 环日加速器线圈：光洁厚金属环的一段截取，粒子从环中穿过
export function coil() {
  const { hoop, strut, post, box, mesh } = workshop();
  const c = V(COIL.x, COIL.y, COIL.z);
  const face = V(-0.55, 0.08, 0.83).normalize();
  hoop(c, face, COIL.r, COIL.tube, paint.coil, 96, 14, COIL.arc);
  hoop(c, face, COIL.r, COIL.tube * 0.38, paint.steel, 96, 8, COIL.arc);
  const axis = face.clone();
  const bitangent = new Vector3().crossVectors(UP, axis).normalize();
  const tangent = new Vector3().crossVectors(axis, bitangent).normalize();
  for (const a of [0.18, COIL.arc - 0.18]) {
    const p = c.clone().addScaledVector(bitangent, Math.cos(a) * COIL.r).addScaledVector(tangent, Math.sin(a) * COIL.r);
    box(p.x, p.y, p.z, COIL.tube * 1.6, COIL.tube * 1.6, COIL.tube * 1.4, paint.graphite);
  }
  post(c.x, c.z, LAB.h, c.y - COIL.r + 0.02, 0.045, 0.038, paint.graphite, 14);
  strut(V(c.x, LAB.h + 0.02, c.z), V(c.x, c.y - COIL.r + 0.04, c.z), 0.028, paint.steel, 10);
  box(c.x, LAB.h + 0.03, c.z, 0.26, 0.06, 0.18, paint.dark);
  return [{ geometry: mesh() }];
}

// 06 实验舱与控制窗口：屏蔽大厅地面、墙边堆放的仪器、空中控制窗口
export function chamber() {
  const { post, box, hoop, mesh } = workshop();
  post(0, 0, 0, LAB.h, LAB.r, LAB.r, paint.floor, 64);
  hoop(V(0, LAB.h, 0), UP, LAB.r - 0.02, 0.012, paint.steel, 72, 6);
  // Equipment hastily pushed to the walls, as in the novel.
  const crates = [
    [-0.82, 0.16, -0.55, 0.22, 0.22, 0.18],
    [-0.86, 0.34, -0.5, 0.16, 0.14, 0.16],
    [0.8, 0.14, -0.62, 0.26, 0.18, 0.2],
    [0.78, 0.28, -0.58, 0.18, 0.12, 0.14],
    [-0.7, 0.13, 0.62, 0.2, 0.16, 0.18],
    [0.72, 0.12, 0.58, 0.18, 0.14, 0.16]
  ];
  for (const [x, y, z, sx, sy, sz] of crates) box(x, y, z, sx, sy, sz, paint.crate);
  box(-0.82, 0.28, -0.55, 0.08, 0.01, 0.08, paint.led);
  // Floating control window Bi Yunfeng opened in the air.
  box(-0.7, 0.92, 0.18, 0.28, 0.18, 0.012, paint.screen);
  box(-0.7, 0.92, 0.178, 0.3, 0.2, 0.008, paint.graphite);
  box(-0.78, 0.95, 0.188, 0.08, 0.012, 0.004, paint.ivory);
  box(-0.64, 0.88, 0.188, 0.1, 0.01, 0.004, paint.led);
  return [{ geometry: mesh() }];
}

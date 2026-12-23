import {
  BoxGeometry, BufferGeometry, ConeGeometry, CylinderGeometry, EdgesGeometry, Euler, Float32BufferAttribute,
  IcosahedronGeometry, OctahedronGeometry, Quaternion, SphereGeometry, TorusGeometry, Vector3
} from 'three';
import { BOAT, DEBRIS, ECHOES, ECOSPHERE, RING, WINDOWS } from './layout.mjs';

const UP = new Vector3(0, 1, 0), X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1);
export const SHELL = 0, SOLID = 1, HOOP = 2, GLOW = 3, ECHO = 4, GLASS = 5;
// [r, g, b, reflectance, emission, kind]
export const paint = {
  bronze: [.46, .32, .2, .55, 0, HOOP],
  echo: [1, .86, .62, .3, 0, ECHO],
  ivory: [.88, .88, .84, .4, 0, SOLID],
  hull: [.8, .83, .88, .45, 0, SHELL],
  gun: [.27, .3, .35, .5, 0, SOLID],
  dark: [.07, .09, .13, .3, 0, SOLID],
  glass: [.6, .85, 1, .9, 0, GLASS],
  fusion: [.45, .7, 1, 0, 1, GLOW],
  cyan: [.45, .95, 1, 0, 1, GLOW],
  amber: [1, .78, .4, 0, 1, GLOW],
  frame: [.3, .75, .95, 0, .7, SOLID],
  fish: [1, .52, .2, .3, .35, SOLID],
  weed: [.25, .75, .4, .2, .3, SOLID],
  sand: [.72, .64, .48, .2, 0, SOLID],
  relic: [.42, .38, .34, .45, 0, SOLID],
  relicDark: [.3, .27, .25, .4, 0, SOLID],
  relicPale: [.56, .52, .46, .4, 0, SOLID]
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
  function box(c, size, mat, rotation) {
    const g = new BoxGeometry(...size);
    if (rotation) g.applyQuaternion(rotation);
    add(g.translate(c.x, c.y, c.z), mat);
  }
  function strut(a, b, r, mat, seg = 8) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function hoop(c, normal, r, wire, mat, seg = 48, tube = 8) {
    const geometry = new TorusGeometry(r, wire, tube, seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(Z, normal.clone().normalize()));
    add(geometry.translate(c.x, c.y, c.z), mat);
  }
  function ball(c, r, mat, scale = [1, 1, 1], seg = 18) {
    add(new SphereGeometry(1, seg, Math.ceil(seg * 0.6)).scale(r * scale[0], r * scale[1], r * scale[2]).translate(c.x, c.y, c.z), mat);
  }
  function faceted(geometry, c, mat, rotation) {
    const g = geometry.toNonIndexed();
    g.computeVertexNormals();
    if (rotation) g.applyQuaternion(rotation);
    add(g.translate(c.x, c.y, c.z), mat);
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
  return { add, box, strut, hoop, ball, faceted, mesh, get empty() { return pos.length === 0; } };
}

const turn = (x, y, z) => new Quaternion().setFromEuler(new Euler(x, y, z));
const at = ({ x, y, z }) => new Vector3(x, y, z);

// 01 魔戒环箍：粗环体，暗铜色表面的电路状擦痕由着色器绘出
export function ring() {
  const { add, mesh } = workshop();
  add(new TorusGeometry(RING.radius, RING.tube, 56, 220), paint.bronze);
  return { solid: mesh() };
}

// 02 四维叠影：环箍前后沿轴向排列、逐层变细的相邻截面
export function echoes() {
  const { add, mesh } = workshop();
  for (const [z, tube] of ECHOES) {
    for (const s of [1, -1]) add(new TorusGeometry(RING.radius, tube, 20, 160).translate(0, 0, s * z), paint.echo);
  }
  return { glass: mesh() };
}

// 03 探险太空艇：纺锤形艇身、座舱罩、尾部聚变火球与约束环、两侧推进舱与天线
export function boat() {
  const solid = workshop(), glass = workshop();
  const c = at(BOAT);
  solid.ball(c, 1, paint.ivory, [0.13, 0.042, 0.055], 28);
  solid.ball(c.clone().add(new Vector3(-0.01, -0.012, 0)), 1, paint.gun, [0.1, 0.034, 0.058], 20);
  glass.ball(c.clone().add(new Vector3(0.062, 0.022, 0)), 1, paint.glass, [0.052, 0.03, 0.038], 20);
  for (const s of [-1, 1]) {
    const pod = c.clone().add(new Vector3(-0.05, -0.012, s * 0.072));
    solid.strut(c.clone().add(new Vector3(-0.04, -0.01, s * 0.04)), pod, 0.006, paint.gun, 6);
    solid.ball(pod, 1, paint.ivory, [0.048, 0.016, 0.016], 12);
  }
  const tail = c.clone().add(new Vector3(-0.19, 0, 0));
  solid.strut(c.clone().add(new Vector3(-0.12, 0, 0)), tail.clone().add(new Vector3(0.03, 0, 0)), 0.012, paint.gun, 10);
  solid.ball(tail, 0.026, paint.fusion, [1, 1, 1], 16);
  solid.hoop(tail, X, 0.042, 0.005, paint.gun, 32, 5);
  solid.hoop(tail, UP, 0.042, 0.004, paint.gun, 32, 5);
  solid.strut(c.clone().add(new Vector3(0.01, 0.035, 0)), c.clone().add(new Vector3(-0.02, 0.085, 0)), 0.003, paint.gun, 5);
  solid.ball(c.clone().add(new Vector3(-0.02, 0.087, 0)), 0.006, paint.amber, [1, 1, 1], 8);
  return { solid: solid.mesh(), glass: glass.mesh() };
}

// Dot rows for one window: each row lists how many dots it carries.
function dotWindow(kit, { x, y, z, pitch }, rows, dotPaint) {
  const cols = Math.max(...rows), gap = pitch * 1.7;
  const w = cols * pitch + pitch * 2.4, h = rows.length * gap + pitch * 2.2;
  const left = x - w / 2, top = y + h / 2;
  kit.box(new Vector3(x, y, z), [w, h, 0.004], paint.dark);
  for (const [cx, cy, sx, sy] of [[x, top, w, 0.004], [x, top - h, w, 0.004], [left, y, 0.004, h], [left + w, y, 0.004, h]]) {
    kit.box(new Vector3(cx, cy, z), [sx + 0.004, sy + 0.004, 0.008], paint.frame);
  }
  rows.forEach((count, row) => {
    const ry = top - pitch * 1.1 - gap * (row + 0.5);
    for (let k = 0; k < count; k++) {
      kit.box(new Vector3(left + pitch * 1.2 + pitch * (k + 0.5), ry, z + 0.003), [pitch * 0.58, pitch * 0.58, 0.004], dotPaint);
    }
  });
}

// 04 质数点阵窗：问候（2–13）与“魔戒”接续的应答（17–37）两幅点阵
export function windows() {
  const kit = workshop();
  dotWindow(kit, WINDOWS.hello, [2, 3, 5, 7, 11, 13], paint.cyan);
  dotWindow(kit, WINDOWS.reply, [17, 19, 23, 29, 31, 37], paint.amber);
  return { solid: kit.mesh() };
}

// 05 生态球：比拳头稍大的玻璃球，球内一条小鱼、几片海藻与底砂
export function ecosphere() {
  const solid = workshop(), glass = workshop();
  const c = at(ECOSPHERE), r = ECOSPHERE.radius;
  glass.ball(c, r, paint.glass, [1, 1, 1], 32);
  solid.ball(c.clone().add(new Vector3(0, -r * 0.78, 0)), 1, paint.sand, [r * 0.6, r * 0.16, r * 0.6], 16);
  const fish = c.clone().add(new Vector3(r * 0.1, r * 0.12, 0));
  solid.ball(fish, 1, paint.fish, [r * 0.34, r * 0.17, r * 0.11], 14);
  solid.faceted(new ConeGeometry(r * 0.14, r * 0.22, 4).rotateZ(-Math.PI / 2), fish.clone().add(new Vector3(-r * 0.42, 0, 0)), paint.fish);
  for (const [dx, dz, hgt, lean] of [[-0.35, 0.2, 0.75, 0.2], [-0.15, -0.3, 0.6, -0.15], [0.32, 0.1, 0.68, 0.25]]) {
    const base = c.clone().add(new Vector3(dx * r, -r * 0.72, dz * r));
    const mid = base.clone().add(new Vector3(lean * r * 0.3, hgt * r * 0.55, 0));
    const tip = base.clone().add(new Vector3(-lean * r * 0.2, hgt * r, 0));
    solid.strut(base, mid, r * 0.045, paint.weed, 5);
    solid.strut(mid, tip, r * 0.035, paint.weed, 5);
  }
  return { solid: solid.mesh(), glass: glass.mesh() };
}

// 06 碎块深处的残骸：金字塔形、十字形、多面体框架与不规则组合体，外加几粒远处的点状物
export function debris() {
  const kit = workshop();
  const { pyramid, cross, frame, cluster } = DEBRIS;
  kit.faceted(new ConeGeometry(pyramid.size * 0.72, pyramid.size, 4), at(pyramid), paint.relic, turn(0.5, 0.4, -0.35));
  const q = turn(0.3, -0.6, 0.45), s = cross.size;
  kit.box(at(cross), [s * 0.22, s, s * 0.22], paint.relicPale, q);
  kit.box(at(cross).add(new Vector3(0, s * 0.18, 0).applyQuaternion(q)), [s * 0.7, s * 0.22, s * 0.22], paint.relicPale, q);

  const ico = new IcosahedronGeometry(frame.size, 0);
  const edges = new EdgesGeometry(ico).attributes.position;
  const fq = turn(0.4, 0.3, 0.2), fc = at(frame);
  for (let i = 0; i < edges.count; i += 2) {
    const a = new Vector3().fromBufferAttribute(edges, i).applyQuaternion(fq).add(fc);
    const b = new Vector3().fromBufferAttribute(edges, i + 1).applyQuaternion(fq).add(fc);
    kit.strut(a, b, 0.008, paint.relicPale, 5);
    kit.ball(a, 0.013, paint.relicDark, [1, 1, 1], 8);
  }
  ico.dispose();

  const cq = turn(-0.4, 0.7, 0.3), cc = at(cluster), k = cluster.size;
  kit.box(cc, [k * 0.9, k * 0.5, k * 0.5], paint.relicDark, cq);
  kit.faceted(new OctahedronGeometry(k * 0.42), cc.clone().add(new Vector3(k * 0.62, k * 0.1, 0).applyQuaternion(cq)), paint.relic, cq);
  kit.strut(cc.clone().add(new Vector3(-k * 0.4, 0, 0).applyQuaternion(cq)), cc.clone().add(new Vector3(-k * 1.1, k * 0.35, 0).applyQuaternion(cq)), k * 0.09, paint.relicPale, 8);
  kit.ball(cc.clone().add(new Vector3(-k * 1.15, k * 0.38, 0).applyQuaternion(cq)), k * 0.16, paint.relic);

  for (const [x, y, z] of [[1.25, 1.05, -0.6], [-1.2, -1.05, -0.5], [1.85, -0.15, -0.6], [-1.85, 0.12, -0.55], [0.0, 1.45, -0.7]]) {
    kit.faceted(new OctahedronGeometry(0.03), new Vector3(x, y, z), paint.relicPale);
  }
  return { solid: kit.mesh() };
}

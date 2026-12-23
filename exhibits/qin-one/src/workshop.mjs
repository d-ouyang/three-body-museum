import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, LatheGeometry, Quaternion,
  SphereGeometry, TorusGeometry, Vector2, Vector3
} from 'three';

export const SHELL = 0, SOLID = 1, FLAG = 2, GLOW = 3;
// [r, g, b, reflectance, emission, kind]；kind：0 薄壳，1 实体，2 旗面（实体，颜色由着色器按运算状态改写），3 自发光。
export const paint = {
  earth: [.6, .47, .32, .05, 0, SOLID],
  loam: [.5, .38, .26, .05, 0, SOLID],
  pad: [.68, .55, .38, .06, 0, SOLID],
  padCpu: [.62, .44, .3, .06, 0, SOLID],
  padMem: [.64, .55, .4, .06, 0, SOLID],
  padDisk: [.7, .62, .46, .06, 0, SOLID],
  road: [.78, .7, .55, .08, 0, SOLID],
  curb: [.46, .4, .34, .1, 0, SOLID],
  trace: [.42, .32, .22, .05, 0, SOLID],
  stone: [.74, .68, .58, .12, 0, SOLID],
  stoneDark: [.56, .5, .43, .1, 0, SOLID],
  wall: [.6, .52, .42, .08, 0, SOLID],
  bronze: [.52, .4, .22, .7, 0, SOLID],
  verdigris: [.34, .5, .44, .4, 0, SOLID],
  lacquer: [.12, .1, .1, .3, 0, SOLID],
  red: [.62, .16, .12, .2, 0, SOLID],
  paper: [.93, .9, .8, .05, .1, SOLID],
  desk: [.42, .3, .2, .15, 0, SOLID],
  dark: [.08, .07, .07, .1, 0, SOLID],
  skin: [.78, .62, .48, .1, 0, SOLID],
  robe: [.2, .26, .38, .15, 0, SOLID],
  coat: [.32, .22, .16, .15, 0, SOLID],
  white: [.86, .85, .8, .15, 0, SOLID],
  armor: [.3, .25, .21, .35, 0, SOLID],
  helm: [.22, .19, .17, .4, 0, SOLID],
  pole: [.36, .28, .18, .1, 0, SOLID],
  flag: [.66, .2, .13, .1, 0, FLAG],
  horse: [.36, .26, .18, .2, 0, SOLID],
  ember: [1, .62, .3, 0, 1, GLOW]
};

export function workshop() {
  const pos = [], norm = [], alloy = [], finish = [], index = [];
  function add(geometry, mat, inside = false) {
    const { position, normal } = geometry.attributes;
    const offset = pos.length / 3;
    const flip = inside ? -1 : 1;
    for (let i = 0; i < position.count; i++) {
      pos.push(position.getX(i), position.getY(i), position.getZ(i));
      norm.push(normal.getX(i) * flip, normal.getY(i) * flip, normal.getZ(i) * flip);
      alloy.push(mat[0], mat[1], mat[2]);
      finish.push(mat[3], mat[4], mat[5]);
    }
    const indices = geometry.index;
    const count = indices ? indices.count : position.count;
    for (let i = 0; i < count; i += 3) {
      const a = indices ? indices.getX(i) : i, b = indices ? indices.getX(i + 1) : i + 1, c = indices ? indices.getX(i + 2) : i + 2;
      if (inside) index.push(offset + a, offset + c, offset + b);
      else index.push(offset + a, offset + b, offset + c);
    }
    geometry.dispose();
  }
  // 以 [x0, x1] × [y0, y1] × [z0, z1] 给出的长方体；inside 为真时法线朝内（空腔）。
  function block(x0, x1, y0, y1, z0, z1, mat, inside = false) {
    add(new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), mat, inside);
  }
  function box(x, y, z, sx, sy, sz, mat) {
    add(new BoxGeometry(sx, sy, sz).translate(x, y, z), mat);
  }
  function column(x, y0, y1, z, r0, r1, mat, seg = 12) {
    add(new CylinderGeometry(r1, r0, y1 - y0, seg).translate(x, (y0 + y1) / 2, z), mat);
  }
  function strut(a, b, r, mat, seg = 6) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.clone().normalize()));
    add(geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), mat);
  }
  function hoop(center, normal, r, wire, mat, seg = 40) {
    const geometry = new TorusGeometry(r, wire, 5, seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
  }
  function ball(x, y, z, r, mat, seg = 12) {
    add(new SphereGeometry(r, seg, Math.ceil(seg * 0.7)).translate(x, y, z), mat);
  }
  // 绕竖直轴回转的实体，profile 为 [半径, 高] 自下而上；faceted 时用平直着色。
  function spin(profile, segments, mat, { x = 0, z = 0, turn = 0, faceted = false } = {}) {
    let geometry = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), segments, turn);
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
    data.computeBoundingBox();
    data.computeBoundingSphere();
    return data;
  }
  return { add, block, box, column, strut, hoop, ball, spin, mesh };
}

// 实例化人群用的单体：底面在 y = 0，面朝 +z。旗面顶点标记为 FLAG。
export function soldier() {
  const kit = workshop();
  kit.box(0, 0.009, 0, 0.0095, 0.018, 0.007, paint.armor);
  kit.box(0, 0.021, 0, 0.0065, 0.0065, 0.0065, paint.helm);
  kit.box(0.0062, 0.017, 0, 0.0012, 0.034, 0.0012, paint.pole);
  // 旗面向后仰，俯瞰时正对观众。
  kit.add(new BoxGeometry(0.0155, 0.0125, 0.0014).rotateX(-0.75).translate(0.012, 0.029, -0.0045), paint.flag);
  return kit.mesh();
}

export function scribe() {
  const kit = workshop();
  kit.box(0, 0.007, -0.002, 0.0095, 0.014, 0.008, paint.white);
  kit.box(0, 0.017, -0.002, 0.0062, 0.0062, 0.0062, paint.skin);
  kit.box(0, 0.0135, 0.0085, 0.013, 0.0016, 0.0085, paint.flag);
  return kit.mesh();
}

export function rider() {
  const kit = workshop();
  kit.box(0, 0.006, 0, 0.007, 0.006, 0.006, paint.dark);
  kit.box(0, 0.012, 0, 0.0085, 0.008, 0.024, paint.horse);
  kit.box(0, 0.017, 0.013, 0.006, 0.008, 0.007, paint.horse);
  kit.box(0, 0.021, -0.002, 0.007, 0.011, 0.006, paint.armor);
  kit.box(0.004, 0.03, -0.006, 0.001, 0.02, 0.001, paint.pole);
  kit.box(0.004, 0.036, -0.0115, 0.0012, 0.007, 0.011, paint.flag);
  return kit.mesh();
}

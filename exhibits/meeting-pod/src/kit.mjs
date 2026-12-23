import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Quaternion, SphereGeometry,
  TorusGeometry, Vector3
} from 'three';

const UP = new Vector3(0, 1, 0);
export const SHELL = 0, SOLID = 1, MIRROR = 2, SUIT = 3, CABIN = 4, GREEN = 5, AMBER = 6, RED = 7;
// [r, g, b, reflectance, emission, kind]
export const paint = {
  hull: [.72, .76, .8, .62, 0, SOLID],
  hullIn: [.62, .68, .74, .4, 0, SHELL],
  steel: [.5, .56, .64, .78, 0, SOLID],
  gun: [.18, .22, .28, .5, 0, SOLID],
  dark: [.08, .1, .14, .3, 0, SOLID],
  seat: [.28, .32, .38, .25, 0, SOLID],
  stand: [.22, .26, .32, .45, 0, SOLID],
  trim: [.82, .86, .9, .55, .04, SOLID],
  mirror: [.78, .84, .9, .95, .08, MIRROR],
  suit: [.94, .95, .96, .28, .04, SUIT],
  cabin: [.55, .78, .95, .2, .7, CABIN],
  green: [.25, .95, .42, .2, .85, GREEN],
  amber: [1, .72, .18, .2, .85, AMBER],
  red: [.95, .22, .2, .2, .7, RED]
};

export function workshop() {
  const pos = [], norm = [], alloy = [], finish = [], index = [];
  function add(geometry, material) {
    if (!geometry.attributes.normal) geometry.computeVertexNormals();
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
  function ball(c, r, mat, scale = [1, 1, 1], seg = 20) {
    add(new SphereGeometry(1, seg, Math.ceil(seg * 0.6)).scale(r * scale[0], r * scale[1], r * scale[2]).translate(c.x, c.y, c.z), mat);
  }
  function hoop(center, normal, r, wire, mat, seg = 48, tube = 8) {
    const geometry = new TorusGeometry(r, wire, tube, seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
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
  return { add, box, post, strut, ball, hoop, mesh };
}

// Hemisphere whose open face lies in the yz plane. `front` is the +x half
// (toward the sophon); `rear` is the −x half.
export function hemisphere(radius, side, segs = 40) {
  const phiStart = side === 'front' ? Math.PI / 2 : -Math.PI / 2;
  return new SphereGeometry(radius, segs, Math.ceil(segs * 0.55), phiStart, Math.PI);
}

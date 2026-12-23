import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Quaternion, SphereGeometry,
  TorusGeometry, Vector3
} from 'three';

const UP = new Vector3(0, 1, 0);
const AX = new Vector3(1, 0, 0);
export const SHELL = 0, SOLID = 1, LAMP = 2, GRASS = 3;
// [r, g, b, reflectance, emission, kind]
export const paint = {
  concrete: [.62, .66, .7, .35, 0, SOLID],
  shell: [.58, .63, .68, .32, 0, SHELL],
  steel: [.48, .54, .6, .7, 0, SOLID],
  gun: [.22, .26, .32, .5, 0, SOLID],
  dark: [.08, .1, .14, .28, 0, SOLID],
  leaf: [.72, .74, .7, .4, 0, SOLID],
  leafShell: [.7, .73, .68, .35, 0, SHELL],
  trim: [.38, .44, .5, .55, 0, SOLID],
  lamp: [1, .78, .42, .15, .08, LAMP],
  screen: [.12, .28, .42, .7, .12, LAMP],
  grass: [.22, .42, .28, .12, 0, GRASS],
  bark: [.28, .22, .16, .2, 0, SOLID],
  crown: [.18, .38, .22, .15, 0, GRASS],
  car: [.55, .62, .72, .65, .04, SOLID],
  glassWhite: [.78, .88, .94, .7, 0, SHELL],
  dome: [.42, .62, .82, .45, .08, SHELL],
  plaza: [.34, .38, .36, .25, 0, SOLID]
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
    const geometry = new CylinderGeometry(r, r, Math.max(d.length(), 1e-4), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function beam(a, b, w, h, mat) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new BoxGeometry(Math.max(d.length(), 1e-4), h, w)
      .applyQuaternion(new Quaternion().setFromUnitVectors(AX, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function ball(c, r, mat, scale = [1, 1, 1], seg = 18) {
    add(new SphereGeometry(1, seg, Math.ceil(seg * 0.6)).scale(r * scale[0], r * scale[1], r * scale[2]).translate(c.x, c.y, c.z), mat);
  }
  function hoop(center, normal, r, wire, mat, seg = 40, tube = 8) {
    const geometry = new TorusGeometry(r, wire, tube, seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
  }
  function disc(x, y, z, r, h, mat, seg = 32) {
    add(new CylinderGeometry(r, r, h, seg).translate(x, y, z), mat);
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
  return { add, box, post, strut, beam, ball, hoop, disc, mesh };
}

export const v = (x, y, z) => new Vector3(x, y, z);

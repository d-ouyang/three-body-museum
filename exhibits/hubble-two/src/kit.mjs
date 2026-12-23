import {
  BoxGeometry, BufferGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute,
  LatheGeometry, Path, Quaternion, Shape, SphereGeometry, TorusGeometry, Vector2, Vector3
} from 'three';

const X = new Vector3(1, 0, 0), UP = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
export const SHELL = 0, SOLID = 1, SCREEN = 3;
// [r, g, b, reflectance, emission, kind]; kind: 0 thin shell, 1 solid, 3 observation screen.
export const paint = {
  silver: [.78, .81, .86, .72, 0, SOLID],
  hull: [.82, .85, .9, .55, 0, SOLID],
  pale: [.7, .74, .8, .4, 0, SOLID],
  gold: [.86, .74, .42, .8, 0, SOLID],
  dark: [.12, .13, .16, .28, 0, SOLID],
  gun: [.28, .31, .36, .5, 0, SOLID],
  mirror: [.96, .97, 1, .98, .28, SOLID],
  mirrorBack: [.18, .2, .24, .35, 0, SOLID],
  cell: [.12, .22, .48, .7, .08, SOLID],
  bus: [.78, .62, .28, .55, 0, SOLID],
  baffle: [.08, .08, .1, .15, 0, SOLID],
  glass: [.35, .55, .78, .9, .18, SHELL],
  glow: [.55, .82, 1, .2, .7, SOLID],
  screen: [.04, .05, .08, .1, 0, SCREEN]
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
  function barrel(x0, x1, r0, r1, mat, seg = 32, y = 0, z = 0) {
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
  function ball(c, r, mat, seg = 16) {
    add(new SphereGeometry(r, seg, Math.ceil(seg * 0.65)).translate(c.x, c.y, c.z), mat);
  }
  function hex(x, y, z, r, h, mat) {
    add(new CylinderGeometry(r, r, h, 6).rotateZ(-Math.PI / 2).translate(x, y, z), mat);
  }
  // Thick annular tube along x: solid walls so a cut shows a hatched section.
  function tube(x0, x1, rIn, rOut, mat, segs = 48) {
    const shape = new Shape();
    shape.absarc(0, 0, rOut, 0, Math.PI * 2, false);
    const hole = new Path();
    hole.absarc(0, 0, rIn, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const geometry = new ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false, curveSegments: segs });
    geometry.rotateY(Math.PI / 2).translate(x0, 0, 0);
    geometry.computeVertexNormals();
    add(geometry, mat);
  }
  function disk(x, r, thick, mat, segs = 40) {
    add(new CylinderGeometry(r, r, thick, segs).rotateZ(-Math.PI / 2).translate(x, 0, 0), mat);
  }
  function spin(profile, segments, mat) {
    const points = profile.map(([x, r]) => new Vector2(r, x));
    add(new LatheGeometry(points, segments).rotateZ(-Math.PI / 2), mat);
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
  return { add, box, barrel, strut, hoop, ball, hex, tube, disk, spin, mesh };
}

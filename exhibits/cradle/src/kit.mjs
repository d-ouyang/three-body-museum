import {
  BoxGeometry, BufferGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry,
  Quaternion, Shape, SphereGeometry, TorusGeometry, Vector2, Vector3
} from 'three';

const UP = new Vector3(0, 1, 0);
export const SHELL = 0, SOLID = 1, LAMP = 2, SCREEN = 3, SUN = 4;
// [r, g, b, reflectance, emission, kind]; kind: 0 thin shell, 1 solid,
// 2 status lamp, 3 screen face, 4 sun core. Kinds 2–4 are solid too.
export const paint = {
  black: [.14, .15, .17, .72, 0, SOLID],
  case: [.16, .17, .2, .78, 0, SOLID],
  strap: [.12, .12, .14, .25, 0, SOLID],
  steel: [.55, .6, .66, .75, 0, SOLID],
  gun: [.22, .25, .3, .5, 0, SOLID],
  dark: [.08, .09, .12, .35, 0, SOLID],
  ivory: [.86, .82, .76, .3, 0, SOLID],
  skin: [.72, .64, .58, .2, 0, SOLID],
  plinth: [.16, .15, .14, .25, 0, SOLID],
  gold: [.92, .74, .38, .7, .15, SOLID],
  film: [.72, .82, .9, .85, .08, SOLID],
  core: [.18, .16, .14, .4, 0, SOLID],
  screen: [.06, .14, .12, .2, .15, SCREEN],
  face: [.08, .12, .1, .45, .08, SOLID],
  lamp: [.25, .95, .55, .15, 1, LAMP],
  sun: [1, .78, .35, .3, .55, SUN],
  glass: [.18, .28, .32, .9, .12, SHELL],
  board: [.12, .38, .28, .2, .15, SOLID],
  copper: [.72, .42, .22, .6, 0, SOLID]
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
  function slab(c, w, h, d, mat, { round = 0.03, tilt = 0 } = {}) {
    const bevel = Math.min(0.01, d / 4), hw = w / 2 - bevel, hh = h / 2 - bevel;
    const r = Math.min(round, hw * 0.9, hh * 0.9);
    const s = new Shape();
    s.moveTo(-hw + r, -hh);
    s.lineTo(hw - r, -hh); s.quadraticCurveTo(hw, -hh, hw, -hh + r);
    s.lineTo(hw, hh - r); s.quadraticCurveTo(hw, hh, hw - r, hh);
    s.lineTo(-hw + r, hh); s.quadraticCurveTo(-hw, hh, -hw, hh - r);
    s.lineTo(-hw, -hh + r); s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    const depth = Math.max(0.001, d - 2 * bevel);
    const g = new ExtrudeGeometry(s, {
      depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4
    }).translate(0, 0, -depth / 2);
    add(g.rotateX(tilt).translate(c.x, c.y, c.z), mat);
  }
  function post(x, z, y0, y1, r0, r1, mat, seg = 24) {
    add(new CylinderGeometry(r1, r0, y1 - y0, seg).translate(x, (y0 + y1) / 2, z), mat);
  }
  function barrel(x0, x1, r0, r1, mat, seg = 24, y = 0, z = 0) {
    add(new CylinderGeometry(r1, r0, x1 - x0, seg).rotateZ(-Math.PI / 2).translate((x0 + x1) / 2, y, z), mat);
  }
  function strut(a, b, r, mat, seg = 10) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function hoop(center, normal, r, wire, mat, seg = 64, tube = 10) {
    const geometry = new TorusGeometry(r, wire, tube, seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
  }
  function ball(c, r, mat, scale = [1, 1, 1], seg = 20) {
    add(new SphereGeometry(1, seg, Math.ceil(seg * 0.6)).scale(r * scale[0], r * scale[1], r * scale[2]).translate(c.x, c.y, c.z), mat);
  }
  function spin(profile, mat, { x = 0, z = 0, segments = 48 } = {}) {
    const points = profile.map(([r, y]) => new Vector2(Math.max(0.001, r), y));
    add(new LatheGeometry(points, segments).translate(x, 0, z), mat);
  }
  // Parabolic dish opening toward +x, centred at c.
  function dish(c, radius, mat, segments = 28) {
    const profile = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10, r = radius * t;
      profile.push([r, 0.08 * t * t]);
    }
    profile.push([radius * 1.02, 0.09], [0.02, 0.02]);
    const geometry = new LatheGeometry(profile.map(([r, y]) => new Vector2(Math.max(0.001, r), y)), segments)
      .rotateZ(-Math.PI / 2)
      .translate(c.x, c.y, c.z);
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
  return { add, box, slab, post, barrel, strut, hoop, ball, spin, dish, mesh };
}

export const V = (x, y, z) => new Vector3(x, y, z);

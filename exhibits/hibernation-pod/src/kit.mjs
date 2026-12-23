import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Quaternion, SphereGeometry,
  TorusGeometry, TubeGeometry, Vector3
} from 'three';

const UP = new Vector3(0, 1, 0);
export const SHELL = 0, SOLID = 1, FLUID = 2, SKIN = 3, LAMP = 4, COIL = 5;
// [r, g, b, reflectance, emission, kind]; kind: 0 thin shell (back faces are
// lit as inner walls), 1 solid (back faces show as hatched section), 2 body
// fluid that turns from blood to antifreeze, 3 sleeper, 4 status lamp,
// 5 cooling coil that frosts over. Kinds 2–5 are solid too.
export const paint = {
  white: [.9, .92, .94, .5, 0, SOLID],
  shellWhite: [.88, .91, .94, .5, 0, SHELL],
  pearl: [.78, .84, .9, .6, 0, SOLID],
  steel: [.56, .62, .7, .75, 0, SOLID],
  steelShell: [.56, .62, .7, .7, 0, SHELL],
  gun: [.24, .28, .34, .55, 0, SOLID],
  dark: [.09, .11, .15, .35, 0, SOLID],
  rubber: [.16, .18, .22, .15, 0, SOLID],
  mattress: [.62, .7, .78, .15, 0, SOLID],
  pillow: [.74, .8, .86, .15, 0, SOLID],
  screen: [.05, .09, .14, .9, .1, SOLID],
  fluid: [.7, .12, .14, .5, .2, FLUID],
  skin: [.8, .72, .66, .25, 0, SKIN],
  lamp: [1, .62, .3, .2, .9, LAMP],
  coil: [.62, .68, .74, .7, 0, COIL]
};

export function workshop() {
  const pos = [], norm = [], alloy = [], finish = [], flow = [], index = [];
  // flowScale > 0 copies uv.x × flowScale into the flow attribute (tubes).
  function add(geometry, material, flowScale = 0) {
    if (!geometry.attributes.normal) geometry.computeVertexNormals();
    const { position, normal, uv } = geometry.attributes;
    const offset = pos.length / 3;
    for (let i = 0; i < position.count; i++) {
      pos.push(position.getX(i), position.getY(i), position.getZ(i));
      norm.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      alloy.push(material[0], material[1], material[2]);
      finish.push(material[3], material[4], material[5]);
      flow.push(flowScale && uv ? uv.getX(i) * flowScale : 0);
    }
    const indices = geometry.index;
    const count = indices ? indices.count : position.count;
    for (let i = 0; i < count; i++) index.push(offset + (indices ? indices.getX(i) : i));
    geometry.dispose();
  }
  function box(x, y, z, sx, sy, sz, mat) {
    add(new BoxGeometry(sx, sy, sz).translate(x, y, z), mat);
  }
  // Upright cylinder from y0 to y1.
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
  function tube(curve, r, mat, seg = 64, flowing = false) {
    add(new TubeGeometry(curve, seg, r, 10, false), mat, flowing ? curve.getLength() : 0);
  }
  function mesh() {
    const data = new BufferGeometry();
    for (const [key, values] of Object.entries({ position: pos, normal: norm, alloy, finish })) {
      data.setAttribute(key, new Float32BufferAttribute(values, 3));
    }
    data.setAttribute('flow', new Float32BufferAttribute(flow, 1));
    data.setIndex(index);
    data.computeBoundingSphere();
    return data;
  }
  return { add, box, post, strut, ball, hoop, tube, mesh };
}

// Superellipse outline point: |x/a|^n + |z/b|^n = 1.
function outline(t, a, b, n) {
  const c = Math.cos(t), s = Math.sin(t);
  return [a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), b * Math.sign(s) * Math.pow(Math.abs(s), 2 / n)];
}

// Surface swept through superellipse rings [[a, b, y], ...] centred on
// (cx, cz). Rings share vertices, so the profile shades smoothly. Listing the
// profile like a LatheGeometry profile (climbing the outside, descending the
// inside) makes the normals face out of the solid.
export function loft(rings, { n = 4, segments = 96, cx = 0, cz = 0 } = {}) {
  const pos = [], index = [];
  for (const [a, b, y] of rings) {
    for (let k = 0; k <= segments; k++) {
      const [x, z] = outline(k / segments * Math.PI * 2, a, b, n);
      pos.push(cx + x, y, cz + z);
    }
  }
  const row = segments + 1;
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < segments; k++) {
      const p = i * row + k, q = p + row;
      index.push(p, q, p + 1, p + 1, q, q + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

// Closed solid whose profile is creased at every listed ring.
export function block(rings, options) {
  return rings.slice(0, -1).map((ring, i) => loft([ring, rings[i + 1]], options));
}

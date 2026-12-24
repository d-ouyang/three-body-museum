import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Quaternion, SphereGeometry,
  TorusGeometry, TubeGeometry, Vector3
} from 'three';

const UP = new Vector3(0, 1, 0);
export const SHELL = 0, SOLID = 1, FLUID = 2, SKIN = 3, LAMP = 4, COIL = 5;
export const COMPOSITE = 6, DISPLAY = 7, WEBBING = 8;
// [r, g, b, reflectance, emission, role]. Separate alloy, ceramic, composite,
// display, fluid, skin and luminous roles keep reflection/emission independent.
export const paint = {
  white: [.82, .88, .93, .68, 0, SOLID],
  shellWhite: [.78, .85, .91, .48, 0, SHELL],
  pearl: [.68, .77, .86, .72, 0, SOLID],
  steel: [.48, .57, .67, .88, 0, SOLID],
  steelShell: [.48, .57, .67, .82, 0, SHELL],
  gun: [.16, .21, .28, .64, 0, SOLID],
  dark: [.055, .075, .105, .4, 0, SOLID],
  rubber: [.09, .12, .16, .1, 0, COMPOSITE],
  mattress: [.42, .54, .65, .12, 0, COMPOSITE],
  pillow: [.64, .73, .82, .14, 0, COMPOSITE],
  webbing: [.055, .11, .16, .18, 0, WEBBING],
  screen: [.025, .065, .105, .72, .16, DISPLAY],
  fluid: [.7, .12, .14, .5, .2, FLUID],
  skin: [.8, .72, .66, .25, 0, SKIN],
  lamp: [1, .62, .3, .2, .9, LAMP],
  coil: [.55, .65, .75, .82, 0, COIL]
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
  function post(x, z, y0, y1, r0, r1, mat, seg = 64) {
    add(new CylinderGeometry(r1, r0, y1 - y0, Math.max(64, seg)).translate(x, (y0 + y1) / 2, z), mat);
  }
  function strut(a, b, r, mat, seg = 64) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r, r, d.length(), Math.max(64, seg))
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function ball(c, r, mat, scale = [1, 1, 1], seg = 64) {
    const width = Math.max(64, seg);
    add(new SphereGeometry(1, width, Math.max(40, Math.ceil(width * 0.625))).scale(r * scale[0], r * scale[1], r * scale[2]).translate(c.x, c.y, c.z), mat);
  }
  function hoop(center, normal, r, wire, mat, seg = 128, tube = 16) {
    const geometry = new TorusGeometry(r, wire, Math.max(16, tube), Math.max(128, seg))
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
  }
  function tube(curve, r, mat, seg = 96, flowing = false) {
    add(new TubeGeometry(curve, Math.max(64, seg), r, 24, false), mat, flowing ? curve.getLength() : 0);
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
export function loft(rings, { n = 4, segments = 160, cx = 0, cz = 0 } = {}) {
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

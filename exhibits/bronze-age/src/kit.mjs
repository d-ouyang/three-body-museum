import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, LatheGeometry, Quaternion,
  SphereGeometry, TorusGeometry, Vector2, Vector3
} from 'three';

const UP = new Vector3(0, 1, 0);
export const SHELL = 0, SOLID = 1, LIGHT = 2, THRUSTER = 3, GLASS = 4;

// [r, g, b, reflectance, emission, kind]. For LIGHT the emission slot holds
// the switch-on order (0 first, 1 last) used by the 「归航」 deck lights.
export const paint = {
  bronze: [.7, .48, .28, .55, 0, SOLID],
  darkBronze: [.42, .28, .17, .5, 0, SOLID],
  armor: [.6, .4, .23, .6, 0, SOLID],
  verdigris: [.32, .58, .52, .35, 0, SOLID],
  brass: [.86, .66, .36, .75, 0, SOLID],
  gun: [.2, .2, .22, .45, 0, SOLID],
  dark: [.08, .08, .1, .3, 0, SOLID],
  deck: [.44, .4, .36, .25, 0, SOLID],
  wall: [.56, .5, .44, .2, 0, SOLID],
  tank: [.25, .55, .85, .5, .55, SOLID],
  leaf: [.36, .66, .3, .15, .3, SOLID],
  trunk: [.4, .28, .18, .1, 0, SOLID],
  water: [.3, .6, .9, .7, .35, SOLID],
  pod: [.32, .7, .78, .4, .25, SOLID],
  screen: [.95, .7, .4, .1, .9, SOLID],
  plasma: [1, .62, .32, .2, 1, SOLID],
  bomb: [.6, .58, .52, .55, 0, SOLID],
  shell: [.7, .48, .28, .5, 0, SHELL],
  glass: [.22, .34, .38, .9, 0, GLASS],
  thruster: [1, .72, .45, .2, 0, THRUSTER],
  light: level => [.3, .3, .32, .8, level, LIGHT]
};

// Point on a hexagon (or n-gon) of circumradius r: vertex k at angle k·2π/n + phase.
export function corner(k, r, sides = 6, phase = 0, cy = 0, cz = 0) {
  const a = k / sides * Math.PI * 2 + phase;
  return [cy + r * Math.sin(a), cz + r * Math.cos(a)];
}

export function workshop() {
  const pos = [], norm = [], alloy = [], finish = [], index = [];
  const push = (v, n, m) => {
    pos.push(v.x, v.y, v.z);
    norm.push(n.x, n.y, n.z);
    alloy.push(m[0], m[1], m[2]);
    finish.push(m[3], m[4], m[5]);
  };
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
  const ab = new Vector3(), ac = new Vector3(), n = new Vector3();
  // Flat triangle wound so its normal agrees with `hint`.
  function tri(a, b, c, hint, mat) {
    n.crossVectors(ab.subVectors(b, a), ac.subVectors(c, a));
    if (n.lengthSq() < 1e-14) return;
    if (n.dot(hint) < 0) { [b, c] = [c, b]; n.negate(); }
    n.normalize();
    const offset = pos.length / 3;
    push(a, n, mat); push(b, n, mat); push(c, n, mat);
    index.push(offset, offset + 1, offset + 2);
  }
  function quad(a, b, c, d, hint, mat) {
    tri(a, b, c, hint, mat);
    tri(a, c, d, hint, mat);
  }
  // Faceted surface of revolution about the x axis through (cy, cz); profile
  // [[x, r], ...] listed aft -> fore; facing +1 outward, -1 inward.
  function facets(profile, mat, { sides = 6, phase = 0, cy = 0, cz = 0, facing = 1 } = {}) {
    const hint = new Vector3();
    for (let i = 0; i < profile.length - 1; i++) {
      const [x0, r0] = profile[i], [x1, r1] = profile[i + 1];
      for (let k = 0; k < sides; k++) {
        const p = [[x0, r0, k], [x0, r0, k + 1], [x1, r1, k + 1], [x1, r1, k]].map(([x, r, j]) => {
          const [y, z] = corner(j, r, sides, phase, cy, cz);
          return new Vector3(x, y, z);
        });
        const [my, mz] = corner(k + 0.5, 1, sides, phase);
        hint.set(-(r1 - r0), (x1 - x0) * my, (x1 - x0) * mz).multiplyScalar(facing);
        if (hint.lengthSq() < 1e-12) continue;
        quad(...p, hint, mat);
      }
    }
  }
  // Flat n-gon ring (or disc when inner = 0) at x, facing ±x.
  function cap(x, outer, inner, dir, mat, { sides = 6, phase = 0, cy = 0, cz = 0 } = {}) {
    const hint = new Vector3(dir, 0, 0);
    const at = (j, r) => { const [y, z] = corner(j, r, sides, phase, cy, cz); return new Vector3(x, y, z); };
    for (let k = 0; k < sides; k++) {
      if (inner <= 0) tri(new Vector3(x, cy, cz), at(k, outer), at(k + 1, outer), hint, mat);
      else quad(at(k, outer), at(k + 1, outer), at(k + 1, inner), at(k, inner), hint, mat);
    }
  }
  // Closed solid tube with hexagonal faces: outer profile, inner profile
  // `thick` in from the faces, and ring caps at both ends.
  function tube(profile, thick, mat, options = {}) {
    const { sides = 6 } = options;
    const inset = thick / Math.cos(Math.PI / sides);
    const inner = profile.map(([x, r]) => [x, Math.max(0, r - inset)]);
    facets(profile, mat, options);
    facets(inner, mat, { ...options, facing: -1 });
    const [xa, ra] = profile[0], [xf, rf] = profile[profile.length - 1];
    cap(xa, ra, inner[0][1], -1, mat, options);
    cap(xf, rf, inner[inner.length - 1][1], 1, mat, options);
  }
  // Closed prism: faceted sides plus disc caps.
  function prism(profile, mat, options = {}) {
    facets(profile, mat, options);
    cap(profile[0][0], profile[0][1], 0, -1, mat, options);
    const [xf, rf] = profile[profile.length - 1];
    cap(xf, rf, 0, 1, mat, options);
  }
  function box(x, y, z, sx, sy, sz, mat, turn = 0) {
    add(new BoxGeometry(sx, sy, sz).rotateX(turn).translate(x, y, z), mat);
  }
  // Cylinder along the x axis from x0 to x1.
  function barrel(x0, x1, r0, r1, mat, seg = 20, y = 0, z = 0) {
    add(new CylinderGeometry(r1, r0, x1 - x0, seg).rotateZ(-Math.PI / 2).translate((x0 + x1) / 2, y, z), mat);
  }
  function strut(a, b, r, mat, seg = 8) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function hoop(center, normal, r, wire, mat, seg = 48, tubular = 8) {
    const geometry = new TorusGeometry(r, wire, tubular, seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal.clone().normalize()));
    add(geometry.translate(center.x, center.y, center.z), mat);
  }
  function ball(c, r, mat, scale = [1, 1, 1], seg = 18) {
    add(new SphereGeometry(1, seg, Math.ceil(seg * 0.6)).scale(r * scale[0], r * scale[1], r * scale[2]).translate(c.x, c.y, c.z), mat);
  }
  // Open bowl (thin shell) about +y from [radius, height] pairs.
  function bowl(points, mat, seg = 32, place = g => g) {
    add(place(new LatheGeometry(points.map(([r, h]) => new Vector2(r, h)), seg)), mat);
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
  return { add, tri, quad, facets, cap, tube, prism, box, barrel, strut, hoop, ball, bowl, mesh };
}

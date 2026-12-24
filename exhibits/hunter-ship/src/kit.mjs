import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Quaternion,
  SphereGeometry, TorusGeometry, Vector3
} from 'three';
import { FACES, INNER_SCALE, tetraVertices } from './layout.mjs';

const UP = new Vector3(0, 1, 0);
export const SHELL = 0, SOLID = 1, LIGHT = 2, THRUSTER = 3, GLASS = 4, CURVE = 5, SCREEN = 6;

// [r, g, b, reflectance, emission, kind]
export const paint = {
  hull: [.72, .75, .78, .72, 0, SHELL],
  hullB: [.78, .8, .82, .68, 0, SHELL],
  hullC: [.62, .68, .74, .76, 0, SHELL],
  hullD: [.66, .7, .66, .62, 0, SHELL],
  armor: [.25, .29, .33, .62, 0, SOLID],
  edge: [.72, .77, .81, .86, 0, SOLID],
  plate: [.5, .56, .61, .68, 0, SOLID],
  inner: [.18, .23, .29, .34, 0, SHELL],
  deck: [.28, .3, .33, .25, 0, SOLID],
  seat: [.18, .2, .22, .3, 0, SOLID],
  mattress: [.34, .42, .46, .24, 0, SOLID],
  gun: [.16, .18, .2, .45, 0, SOLID],
  dark: [.07, .08, .1, .28, 0, SOLID],
  pod: [.55, .72, .78, .42, .18, SOLID],
  podGlass: [.35, .72, .82, .92, .22, GLASS],
  cryo: [.28, .7, .82, .55, .35, SOLID],
  core: [.48, .7, .86, .62, 0, CURVE],
  emitter: [.55, .82, 1, .5, 0, CURVE],
  fusion: [.5, .54, .58, .55, 0, SOLID],
  nozzle: [.3, .32, .36, .5, 0, SOLID],
  heat: [.86, .5, .32, .45, .18, SOLID],
  dock: [.58, .62, .66, .55, 0, SOLID],
  lock: [.72, .76, .8, .7, 0, SOLID],
  sensor: [.38, .42, .48, .5, 0, SOLID],
  dish: [.7, .74, .78, .65, 0, SOLID],
  screen: [.32, .78, 1, .38, .9, SCREEN],
  light: level => [.55, .72, .9, .8, level, LIGHT],
  thruster: [.45, .7, 1, .2, 0, THRUSTER],
  glass: [.22, .4, .55, .92, .18, GLASS]
};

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
  function tri(a, b, c, hint, mat) {
    n.crossVectors(ab.subVectors(b, a), ac.subVectors(c, a));
    if (n.lengthSq() < 1e-14) return;
    if (n.dot(hint) < 0) { const t = b; b = c; c = t; n.negate(); }
    n.normalize();
    const offset = pos.length / 3;
    push(a, n, mat); push(b, n, mat); push(c, n, mat);
    index.push(offset, offset + 1, offset + 2);
  }
  function quad(a, b, c, d, hint, mat) {
    tri(a, b, c, hint, mat);
    tri(a, c, d, hint, mat);
  }
  function box(x, y, z, sx, sy, sz, mat) {
    add(new BoxGeometry(sx, sy, sz).translate(x, y, z), mat);
  }
  function orientedBox(center, size, normal, mat, twist = 0) {
    const c = center instanceof Vector3 ? center : new Vector3(...center);
    const nrm = (normal instanceof Vector3 ? normal : new Vector3(...normal)).clone().normalize();
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), nrm);
    if (twist) q.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), twist));
    add(new BoxGeometry(...size).applyQuaternion(q).translate(c.x, c.y, c.z), mat);
  }
  function barrel(x0, x1, r0, r1, mat, seg = 18, y = 0, z = 0, axis = 'y') {
    const geometry = new CylinderGeometry(r1, r0, Math.abs(x1 - x0), seg);
    if (axis === 'y') geometry.translate(0, (x0 + x1) / 2, 0);
    else if (axis === 'x') geometry.rotateZ(-Math.PI / 2).translate((x0 + x1) / 2, y, z);
    else geometry.rotateX(Math.PI / 2).translate(y, z, (x0 + x1) / 2);
    if (axis === 'y') geometry.translate(y, 0, z);
    add(geometry, mat);
  }
  function strut(a, b, r, mat, seg = 8) {
    const pa = a instanceof Vector3 ? a : new Vector3(...a);
    const pb = b instanceof Vector3 ? b : new Vector3(...b);
    const d = new Vector3().subVectors(pb, pa);
    const geometry = new CylinderGeometry(r, r, Math.max(d.length(), 1e-4), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((pa.x + pb.x) / 2, (pa.y + pb.y) / 2, (pa.z + pb.z) / 2);
    add(geometry, mat);
  }
  function hoop(center, normal, r, wire, mat, seg = 40, tubular = 8) {
    const c = center instanceof Vector3 ? center : new Vector3(...center);
    const nrm = normal instanceof Vector3 ? normal : new Vector3(...normal);
    const geometry = new TorusGeometry(r, wire, tubular, seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), nrm.clone().normalize()));
    add(geometry.translate(c.x, c.y, c.z), mat);
  }
  function ball(c, r, mat, scale = [1, 1, 1], seg = 16) {
    const p = c instanceof Vector3 ? c : new Vector3(...c);
    add(new SphereGeometry(1, seg, Math.ceil(seg * 0.6)).scale(r * scale[0], r * scale[1], r * scale[2]).translate(p.x, p.y, p.z), mat);
  }
  function disc(center, normal, r, mat, seg = 28) {
    const c = center instanceof Vector3 ? center : new Vector3(...center);
    const nrm = (normal instanceof Vector3 ? normal : new Vector3(...normal)).clone().normalize();
    const geometry = new CylinderGeometry(r, r, 0.012, seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, nrm));
    add(geometry.translate(c.x, c.y, c.z), mat);
  }

  const outer = tetraVertices(1).map(v => new Vector3(...v));
  const inner = tetraVertices(INNER_SCALE).map(v => new Vector3(...v));
  function hintOut(a, b, c) {
    const mid = a.clone().add(b).add(c).multiplyScalar(1 / 3);
    return mid;
  }
  // One thick triangular plate. Its local coordinates stay in assembled ship
  // space so the z section plane and raycast rejection remain identical after
  // the plate is rotated around a hinge by model.pose().
  function tetraPanel(face, outerMat, innerMat, edgeMat) {
    const [ia, ib, ic] = FACES[face];
    const a = outer[ia], b = outer[ib], c = outer[ic];
    tri(a, b, c, hintOut(a, b, c), outerMat);
    const ai = inner[ia], bi = inner[ib], ci = inner[ic];
    tri(ai, ci, bi, hintOut(ai, bi, ci).negate(), innerMat);
    for (const [o0, o1, i0, i1] of [[a, b, ai, bi], [b, c, bi, ci], [c, a, ci, ai]]) {
      const mid = o0.clone().add(o1).multiplyScalar(0.5);
      quad(o0, o1, i1, i0, mid, edgeMat);
    }
  }
  // Closed tetrahedral shell, retained for the assembled bounds mesh.
  function tetraShell(outerMat, innerMat, edgeMat) {
    const faces = Array.isArray(outerMat[0]) ? outerMat : FACES.map(() => outerMat);
    FACES.forEach((_, f) => tetraPanel(f, faces[f], innerMat, edgeMat));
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
  return { add, tri, quad, box, orientedBox, barrel, strut, hoop, ball, disc, tetraPanel, tetraShell, mesh, outer, inner };
}

// Merge already-painted workshop meshes without losing their material roles.
export function mergePainted(geometries) {
  const data = new BufferGeometry(), arrays = { position: [], normal: [], alloy: [], finish: [] }, indices = [];
  let offset = 0;
  for (const geometry of geometries) {
    for (const key of Object.keys(arrays)) arrays[key].push(...geometry.attributes[key].array);
    for (let i = 0; i < geometry.index.count; i++) indices.push(offset + geometry.index.getX(i));
    offset += geometry.attributes.position.count;
    geometry.dispose();
  }
  for (const [key, values] of Object.entries(arrays)) data.setAttribute(key, new Float32BufferAttribute(values, 3));
  data.setIndex(indices);
  data.computeBoundingSphere();
  return data;
}

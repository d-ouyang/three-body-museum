import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, SphereGeometry, TorusGeometry, Vector3
} from 'three';
import { BAR, BOAT, CHIP, STAND, TOOLS, TUB, WATER } from './layout.mjs';

const SHELL = 0, SOLID = 1, WATER_KIND = 2, TENSION = 3;
export const paint = {
  enamel: [.9, .93, .95, .62, 0, SOLID],
  enamelIn: [.72, .84, .9, .35, 0, SOLID],
  rim: [.96, .97, .98, .75, 0, SOLID],
  wood: [.42, .28, .17, .28, 0, SOLID],
  water: [.12, .52, .68, .9, .18, WATER_KIND],
  paper: [.96, .95, .9, .16, 0, SHELL],
  paperIn: [.88, .86, .8, .12, 0, SHELL],
  crease: [.74, .72, .66, .1, 0, SHELL],
  soap: [.97, .97, .94, .5, .1, SOLID],
  soapWet: [.9, .94, .92, .58, .12, SOLID],
  stamp: [.78, .84, .9, .28, 0, SOLID],
  dish: [.68, .73, .76, .42, 0, SOLID],
  arrow: [.28, .86, 1, .15, .85, TENSION],
  ring: [.4, .9, 1, .12, .9, TENSION],
  blade: [.78, .82, .86, .92, 0, SOLID],
  handle: [.2, .18, .16, .22, 0, SOLID],
  wrap: [.7, .82, .9, .32, .08, SHELL],
  foam: [.95, .97, 1, .2, .2, SOLID]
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
  function ball(c, r, mat, scale = [1, 1, 1], seg = 16) {
    add(new SphereGeometry(1, seg, Math.ceil(seg * 0.6)).scale(r * scale[0], r * scale[1], r * scale[2]).translate(c.x, c.y, c.z), mat);
  }
  function hoop(center, r, wire, mat, axis = 'y') {
    const g = new TorusGeometry(r, wire, 8, 32);
    if (axis === 'y') g.rotateX(Math.PI / 2);
    else if (axis === 'x') g.rotateY(Math.PI / 2);
    add(g.translate(center.x, center.y, center.z), mat);
  }
  function poly(points, faces, mat) {
    const data = [];
    for (const face of faces) {
      const [a, b, c] = face;
      data.push(...points[a], ...points[b], ...points[c]);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(data, 3));
    g.computeVertexNormals();
    add(g, mat);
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
  return { add, box, ball, hoop, poly, mesh };
}

const V = (x, y, z) => [x, y, z];

export function tub() {
  const k = workshop();
  const { x0, x1, z0, z1, floor, rim, thick } = TUB;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const sx = x1 - x0, sz = z1 - z0;
  const wallH = rim - floor;
  k.box(cx, (STAND.y0 + STAND.y1) / 2, cz, sx + STAND.pad * 2, STAND.y1 - STAND.y0, sz + STAND.pad * 2, paint.wood);
  k.box(cx, floor + thick / 2, cz, sx, thick, sz, paint.enamel);
  k.box(cx, floor + wallH / 2, z0 + thick / 2, sx, wallH, thick, paint.enamel);
  k.box(cx, floor + wallH / 2, z1 - thick / 2, sx, wallH, thick, paint.enamel);
  k.box(x0 + thick / 2, floor + wallH / 2, cz, thick, wallH, sz - thick * 2, paint.enamel);
  k.box(x1 - thick / 2, floor + wallH / 2, cz, thick, wallH, sz - thick * 2, paint.enamel);
  const ix0 = x0 + thick, ix1 = x1 - thick, iz0 = z0 + thick, iz1 = z1 - thick;
  const waterBottom = WATER - 0.07;
  k.box((ix0 + ix1) / 2, floor + thick + 0.004, (iz0 + iz1) / 2, ix1 - ix0 - 0.01, 0.008, iz1 - iz0 - 0.01, paint.enamelIn);
  k.box((ix0 + ix1) / 2, (waterBottom + WATER) / 2, (iz0 + iz1) / 2, ix1 - ix0, WATER - waterBottom, iz1 - iz0, paint.water);
  k.box(cx, rim + 0.012, z0 + thick / 2, sx + 0.03, 0.024, thick + 0.02, paint.rim);
  k.box(cx, rim + 0.012, z1 - thick / 2, sx + 0.03, 0.024, thick + 0.02, paint.rim);
  k.box(x0 + thick / 2, rim + 0.012, cz, thick + 0.02, 0.024, sz, paint.rim);
  k.box(x1 - thick / 2, rim + 0.012, cz, thick + 0.02, 0.024, sz, paint.rim);
  k.box(TOOLS.x, 0.01, TOOLS.z, 0.42, 0.03, 0.36, paint.wood);
  k.box(BAR.x, 0.01, BAR.z, 0.52, 0.03, 0.38, paint.wood);
  return k.mesh();
}

export function boat() {
  const k = workshop();
  const { x, y, len, beam, hull, cabin } = BOAT;
  const hw = len / 2, hb = beam / 2;
  const bow = V(x + hw, y + hull * 0.42, 0);
  const sternL = V(x - hw, y + hull * 0.62, -hb * 0.78);
  const sternR = V(x - hw, y + hull * 0.62, hb * 0.78);
  const keelB = V(x + hw * 0.7, y - 0.01, 0);
  const keelS = V(x - hw * 0.72, y - 0.01, 0);
  const midL = V(x - 0.02, y + hull, -hb);
  const midR = V(x - 0.02, y + hull, hb);
  const pts = [bow, sternL, sternR, keelB, keelS, midL, midR];
  k.poly(pts, [[0, 5, 3], [5, 1, 4], [5, 4, 3], [0, 3, 6], [6, 3, 4], [6, 4, 2], [1, 2, 4], [0, 6, 5]], paint.paper);
  k.poly([
    V(x + 0.1, y + hull + cabin, 0),
    V(x - 0.12, y + hull + cabin * 0.9, 0),
    V(x + 0.04, y + hull, -hb * 0.58),
    V(x + 0.04, y + hull, hb * 0.58),
    V(x - 0.16, y + hull, -hb * 0.42),
    V(x - 0.16, y + hull, hb * 0.42)
  ], [[0, 2, 1], [0, 1, 3], [1, 4, 5], [1, 2, 4], [1, 5, 3], [0, 3, 2]], paint.paperIn);
  k.box(x - 0.02, y + hull + 0.006, 0, len * 0.7, 0.01, 0.014, paint.crease);
  k.add(new CylinderGeometry(0.02, 0.02, 0.024, 12).rotateX(Math.PI / 2).translate(x + CHIP.dx, y + hull * 0.5, 0), paint.crease);
  return k.mesh();
}

export function chip() {
  const k = workshop();
  const x = BOAT.x + CHIP.dx;
  k.box(x, CHIP.y, 0, CHIP.sx, CHIP.sy, CHIP.sz, paint.soapWet);
  k.box(x, CHIP.y + CHIP.sy * 0.32, 0, CHIP.sx * 0.72, 0.014, CHIP.sz * 0.72, paint.soap);
  return k.mesh();
}

export function bar() {
  const k = workshop();
  const { x, y, z, sx, sy, sz } = BAR;
  k.box(x, y, z, sx, sy, sz, paint.soap);
  k.ball(new Vector3(x, y + sy / 2 + 0.006, z), 0.075, paint.stamp, [1.4, 0.16, 0.9], 14);
  k.box(x, 0.04, z, sx + 0.1, 0.028, sz + 0.08, paint.dish);
  k.hoop(new Vector3(x, 0.056, z), Math.max(sx, sz) * 0.4, 0.012, paint.rim, 'y');
  return k.mesh();
}

export function tension() {
  const k = workshop();
  const y = WATER + 0.012;
  for (let i = 0; i < 6; i++) {
    const x = -1.02 + i * 0.38;
    for (const z of [-0.42, 0.42]) {
      const dir = x < BOAT.x ? 1 : -1;
      k.add(new CylinderGeometry(0.016, 0.016, 0.12, 8).rotateZ(dir > 0 ? -Math.PI / 2 : Math.PI / 2).translate(x, y, z), paint.arrow);
      k.add(new CylinderGeometry(0.001, 0.038, 0.055, 8).rotateZ(dir > 0 ? -Math.PI / 2 : Math.PI / 2).translate(x + dir * 0.08, y, z), paint.arrow);
    }
  }
  k.hoop(new Vector3(BOAT.x + BOAT.len * 0.38, y, 0), 0.16, 0.012, paint.ring, 'y');
  k.hoop(new Vector3(BOAT.x + CHIP.dx, y, 0), 0.16, 0.012, paint.ring, 'y');
  return k.mesh();
}

export function tools() {
  const k = workshop();
  const { x, y, z } = TOOLS;
  k.box(x, y + 0.02, z + 0.06, 0.28, 0.016, 0.12, paint.wrap);
  k.box(x + 0.05, y + 0.04, z + 0.08, 0.2, 0.012, 0.08, paint.wrap);
  k.box(x - 0.02, y + 0.024, z - 0.1, 0.24, 0.01, 0.036, paint.blade);
  k.box(x - 0.16, y + 0.028, z - 0.1, 0.09, 0.022, 0.04, paint.handle);
  k.box(x + 0.14, y + 0.03, z - 0.02, 0.07, 0.05, 0.05, paint.soap);
  return k.mesh();
}

export const builders = [tub, boat, chip, bar, tension, tools];

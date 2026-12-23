import {
  BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry,
  Matrix4, SphereGeometry, TorusGeometry, Vector3
} from 'three';

// Paint a BufferGeometry with per-vertex alloy RGB and finish (spec, emissive, kind)
function paint(geo, rgb, finish = [0.4, 0, 1]) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const n = g.attributes.position.count;
  const alloy = new Float32Array(n * 3);
  const fin = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    alloy[i * 3] = rgb[0];
    alloy[i * 3 + 1] = rgb[1];
    alloy[i * 3 + 2] = rgb[2];
    fin[i * 3] = finish[0];
    fin[i * 3 + 1] = finish[1];
    fin[i * 3 + 2] = finish[2];
  }
  g.setAttribute('alloy', new BufferAttribute(alloy, 3));
  g.setAttribute('finish', new BufferAttribute(fin, 3));
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

function merge(list) {
  let total = 0;
  for (const g of list) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3);
  const norm = new Float32Array(total * 3);
  const alloy = new Float32Array(total * 3);
  const fin = new Float32Array(total * 3);
  let off = 0;
  for (const g of list) {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, off * 3);
    norm.set(g.attributes.normal.array, off * 3);
    alloy.set(g.attributes.alloy.array, off * 3);
    fin.set(g.attributes.finish.array, off * 3);
    off += c;
    g.dispose();
  }
  const out = new BufferGeometry();
  out.setAttribute('position', new BufferAttribute(pos, 3));
  out.setAttribute('normal', new BufferAttribute(norm, 3));
  out.setAttribute('alloy', new BufferAttribute(alloy, 3));
  out.setAttribute('finish', new BufferAttribute(fin, 3));
  return out;
}

function box(w, h, d, x, y, z, rgb, finish) {
  const g = new BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return paint(g, rgb, finish);
}

function cyl(rt, rb, h, seg, x, y, z, rgb, finish, rx = 0, ry = 0, rz = 0) {
  const g = new CylinderGeometry(rt, rb, h, seg);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return paint(g, rgb, finish);
}

function torus(r, tube, radSeg, tubSeg, x, y, z, rgb, finish, rx = 0, ry = 0) {
  const g = new TorusGeometry(r, tube, radSeg, tubSeg);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return paint(g, rgb, finish);
}

// Palette
const CHROME = [0.80, 0.81, 0.83];
const CHROME_DARK = [0.56, 0.58, 0.61];
const LEATHER = [0.11, 0.11, 0.12];
const BLACK_METAL = [0.16, 0.17, 0.19];
const BRASS = [0.76, 0.60, 0.28];
const RED_DOT = [0.84, 0.16, 0.14];
const GLASS = [0.22, 0.34, 0.44];
const CLOTH = [0.14, 0.13, 0.13];
const FILM_BASE = [0.15, 0.11, 0.09];
const FILM_EDGE = [0.26, 0.18, 0.13];
const AMBER_CAP = [0.82, 0.62, 0.22];
const TANK_BLACK = [0.14, 0.14, 0.16];
const REEL_WHITE = [0.78, 0.77, 0.74];

// Shared film strip curve: emerges from canister at x=0.64, z=-0.06 and sweeps right
export function filmPoint(t) {
  const x = 0.74 + t * 0.78;
  const z = 0.02 + Math.sin(t * Math.PI * 1.15) * 0.18 - t * 0.04;
  return new Vector3(x, -0.07, z);
}

// 01: Leica M2 Camera Body
export function cameraBody() {
  const parts = [];
  const cx = -0.25;
  // Main black vulcanite leatherette wrap (middle) + rounded ends
  parts.push(box(0.84, 0.37, 0.32, cx, -0.055, 0, LEATHER, [0.14, 0, 1]));
  parts.push(cyl(0.16, 0.16, 0.37, 24, cx - 0.42, -0.055, 0, LEATHER, [0.14, 0, 1]));
  parts.push(cyl(0.16, 0.16, 0.37, 24, cx + 0.42, -0.055, 0, LEATHER, [0.14, 0, 1]));

  // Silver chrome top plate + rounded ends
  parts.push(box(0.84, 0.18, 0.33, cx, 0.22, 0, CHROME, [0.85, 0, 1]));
  parts.push(cyl(0.165, 0.165, 0.18, 24, cx - 0.42, 0.22, 0, CHROME, [0.85, 0, 1]));
  parts.push(cyl(0.165, 0.165, 0.18, 24, cx + 0.42, 0.22, 0, CHROME, [0.85, 0, 1]));

  // Silver chrome bottom baseplate + rounded ends
  parts.push(box(0.84, 0.07, 0.33, cx, -0.275, 0, CHROME, [0.82, 0, 1]));
  parts.push(cyl(0.165, 0.165, 0.07, 24, cx - 0.42, -0.275, 0, CHROME, [0.82, 0, 1]));
  parts.push(cyl(0.165, 0.165, 0.07, 24, cx + 0.42, -0.275, 0, CHROME, [0.82, 0, 1]));

  // Iconic 3 front rangefinder/viewfinder windows on top plate
  // Viewfinder (right-ish from front)
  parts.push(box(0.16, 0.10, 0.025, cx + 0.20, 0.22, 0.165, CHROME_DARK, [0.6, 0, 1]));
  parts.push(box(0.13, 0.075, 0.02, cx + 0.20, 0.22, 0.172, GLASS, [0.9, 0.06, 2]));
  // Brightline illumination window (center)
  parts.push(box(0.18, 0.09, 0.025, cx - 0.04, 0.22, 0.165, CHROME_DARK, [0.6, 0, 1]));
  parts.push(box(0.15, 0.065, 0.02, cx - 0.04, 0.22, 0.172, [0.68, 0.72, 0.74], [0.7, 0.08, 2]));
  // Rangefinder patch window (left)
  parts.push(box(0.08, 0.08, 0.025, cx - 0.27, 0.22, 0.165, CHROME_DARK, [0.6, 0, 1]));
  parts.push(box(0.058, 0.058, 0.02, cx - 0.27, 0.22, 0.172, GLASS, [0.9, 0.06, 2]));

  // Rear viewfinder eyepiece
  parts.push(cyl(0.048, 0.048, 0.03, 18, cx + 0.20, 0.22, -0.17, BLACK_METAL, [0.35, 0, 1], Math.PI / 2));

  // Front red Leica badge + self-timer lever
  parts.push(cyl(0.032, 0.032, 0.015, 18, cx + 0.34, 0.07, 0.165, RED_DOT, [0.55, 0.12, 1], Math.PI / 2));
  parts.push(box(0.024, 0.11, 0.022, cx - 0.34, 0.02, 0.17, CHROME, [0.85, 0, 1]));
  parts.push(cyl(0.022, 0.022, 0.028, 14, cx - 0.34, -0.04, 0.17, CHROME, [0.85, 0, 1], Math.PI / 2));

  // Top plate controls: rewind knob (left), cold shoe (center), shutter speed dial, shutter release & advance lever (right)
  parts.push(cyl(0.075, 0.08, 0.085, 20, cx - 0.40, 0.35, 0, CHROME, [0.85, 0, 1]));
  parts.push(box(0.14, 0.028, 0.13, cx - 0.04, 0.324, 0, CHROME_DARK, [0.75, 0, 1]));
  parts.push(cyl(0.072, 0.075, 0.055, 20, cx + 0.16, 0.338, 0.01, CHROME, [0.85, 0, 1]));
  parts.push(cyl(0.036, 0.04, 0.06, 16, cx + 0.37, 0.34, 0.01, CHROME, [0.9, 0, 1]));
  // Film advance lever
  parts.push(box(0.16, 0.024, 0.042, cx + 0.45, 0.325, -0.06, CHROME, [0.85, 0, 1]));
  parts.push(cyl(0.025, 0.025, 0.032, 12, cx + 0.53, 0.325, -0.07, BLACK_METAL, [0.3, 0, 1]));

  // Strap lugs
  parts.push(torus(0.032, 0.009, 10, 16, cx - 0.59, 0.09, 0, CHROME, [0.8, 0, 1], 0, Math.PI / 2));
  parts.push(torus(0.032, 0.009, 10, 16, cx + 0.59, 0.09, 0, CHROME, [0.8, 0, 1], 0, Math.PI / 2));

  // Front M-mount bayonet flange
  parts.push(torus(0.175, 0.024, 14, 28, cx, -0.03, 0.17, CHROME, [0.9, 0, 1]));

  return merge(parts);
}

// 02: 50mm Rangefinder Prime Lens
export function rangefinderLens() {
  const parts = [];
  const cx = -0.25, cy = -0.03;
  // Bayonet mount collar
  parts.push(cyl(0.185, 0.19, 0.07, 28, cx, cy, 0.21, CHROME, [0.88, 0, 1], Math.PI / 2));
  // Focus barrel (black anodized with knurled grip)
  parts.push(cyl(0.175, 0.182, 0.14, 28, cx, cy, 0.31, BLACK_METAL, [0.35, 0, 1], Math.PI / 2));
  // Focus tab
  parts.push(box(0.06, 0.035, 0.045, cx - 0.15, cy - 0.13, 0.31, BLACK_METAL, [0.35, 0, 1]));
  // Silver aperture ring
  parts.push(cyl(0.168, 0.172, 0.08, 28, cx, cy, 0.42, CHROME, [0.86, 0, 1], Math.PI / 2));
  // Front filter bezel & hood rim
  parts.push(cyl(0.164, 0.168, 0.11, 28, cx, cy, 0.515, BLACK_METAL, [0.42, 0, 1], Math.PI / 2));
  parts.push(torus(0.156, 0.012, 12, 28, cx, cy, 0.57, CHROME_DARK, [0.75, 0, 1]));

  // Multi-coated front optical element + inner doublet (visible in cutaway)
  const frontGlass = new SphereGeometry(0.145, 24, 16);
  frontGlass.scale(1, 1, 0.22);
  frontGlass.translate(cx, cy, 0.52);
  parts.push(paint(frontGlass, GLASS, [0.95, 0.08, 2]));

  const innerGlass = new SphereGeometry(0.12, 20, 14);
  innerGlass.scale(1, 1, 0.25);
  innerGlass.translate(cx, cy, 0.35);
  parts.push(paint(innerGlass, [0.28, 0.44, 0.54], [0.9, 0.06, 2]));

  return merge(parts);
}

// 03: Mechanical Focal-Plane Shutter & Film Wind Mechanism
export function shutterMechanism() {
  const parts = [];
  const cx = -0.25;
  // Film gate frame
  parts.push(box(0.46, 0.04, 0.06, cx, 0.14, 0.0, CHROME_DARK, [0.7, 0, 1]));
  parts.push(box(0.46, 0.04, 0.06, cx, -0.18, 0.0, CHROME_DARK, [0.7, 0, 1]));
  parts.push(box(0.05, 0.36, 0.06, cx - 0.22, -0.02, 0.0, CHROME_DARK, [0.7, 0, 1]));
  parts.push(box(0.05, 0.36, 0.06, cx + 0.22, -0.02, 0.0, CHROME_DARK, [0.7, 0, 1]));

  // Cloth shutter curtains (left and right of gate)
  parts.push(box(0.16, 0.28, 0.025, cx - 0.11, -0.02, 0.01, CLOTH, [0.1, 0, 1]));
  parts.push(box(0.16, 0.28, 0.025, cx + 0.11, -0.02, -0.01, CLOTH, [0.1, 0, 1]));
  // Metal curtain edge bars
  parts.push(box(0.016, 0.29, 0.032, cx - 0.03, -0.02, 0.01, CHROME, [0.85, 0, 1]));
  parts.push(box(0.016, 0.29, 0.032, cx + 0.03, -0.02, -0.01, CHROME, [0.85, 0, 1]));

  // Brass gear train & escapement wheels (top-right inside body)
  parts.push(cyl(0.065, 0.065, 0.03, 18, cx + 0.14, 0.19, 0.02, BRASS, [0.82, 0, 1]));
  parts.push(cyl(0.048, 0.048, 0.03, 16, cx + 0.25, 0.17, -0.02, BRASS, [0.82, 0, 1]));
  parts.push(cyl(0.055, 0.055, 0.028, 16, cx + 0.03, 0.20, -0.02, BRASS, [0.82, 0, 1]));

  // Take-up spool (right) and supply spool fork (left)
  parts.push(cyl(0.072, 0.072, 0.34, 18, cx + 0.38, -0.04, 0, BLACK_METAL, [0.4, 0, 1]));
  parts.push(cyl(0.088, 0.088, 0.025, 18, cx + 0.38, 0.12, 0, CHROME, [0.8, 0, 1]));
  parts.push(cyl(0.088, 0.088, 0.025, 18, cx + 0.38, -0.20, 0, CHROME, [0.8, 0, 1]));

  // Sprocket roller
  parts.push(cyl(0.042, 0.042, 0.30, 14, cx + 0.26, -0.04, -0.03, CHROME, [0.8, 0, 1]));
  // Rewind fork shaft (left)
  parts.push(cyl(0.03, 0.03, 0.32, 12, cx - 0.40, 0.0, 0, CHROME, [0.85, 0, 1]));

  return merge(parts);
}

// 04: 35mm B&W Film Canister & Curving Film Strip
export function filmStrip() {
  const parts = [];
  const canX = 0.64, canZ = -0.06;
  // 35mm metal film canister
  parts.push(cyl(0.135, 0.135, 0.44, 24, canX, -0.09, canZ, BLACK_METAL, [0.45, 0, 1]));
  parts.push(cyl(0.142, 0.142, 0.035, 24, canX, 0.13, canZ, AMBER_CAP, [0.75, 0, 1]));
  parts.push(cyl(0.142, 0.142, 0.035, 24, canX, -0.30, canZ, AMBER_CAP, [0.75, 0, 1]));
  // Protruding spool core
  parts.push(cyl(0.048, 0.048, 0.08, 16, canX, 0.185, canZ, BLACK_METAL, [0.35, 0, 1]));
  // Velvet light-trap lip
  parts.push(box(0.05, 0.42, 0.055, canX + 0.13, -0.09, canZ + 0.05, BLACK_METAL, [0.2, 0, 1]));

  // Curving 35mm film strip built from 24 segments along filmPoint(t)
  const segs = 24;
  const h = 0.34;
  const thick = 0.014;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const p0 = filmPoint(t0);
    const p1 = filmPoint(t1);
    const mid = p0.clone().add(p1).multiplyScalar(0.5);
    const dx = p1.x - p0.x, dz = p1.z - p0.z;
    const len = Math.hypot(dx, dz) + 0.004;
    const yaw = -Math.atan2(dz, dx);

    const seg = new BoxGeometry(len, h, thick);
    seg.rotateY(yaw);
    seg.translate(mid.x, mid.y, mid.z);
    parts.push(paint(seg, FILM_BASE, [0.55, 0, 1]));

    // Sprocket perforation border strips (top & bottom)
    if (i % 2 === 0) {
      for (const sy of [h * 0.41, -h * 0.41]) {
        const perf = new BoxGeometry(len * 0.55, 0.032, thick + 0.004);
        perf.rotateY(yaw);
        perf.translate(mid.x, mid.y + sy, mid.z);
        parts.push(paint(perf, FILM_EDGE, [0.3, 0, 1]));
      }
    }
  }

  return merge(parts);
}

// 05: Darkroom Developing Tank (with internal spiral reel) & Optical Loupe
export function darkroomGear() {
  const parts = [];
  const tx = -1.26, tz = -0.08;
  // Developing tank outer body (hollow-feel solid for cutaway)
  parts.push(cyl(0.22, 0.215, 0.48, 28, tx, -0.07, tz, TANK_BLACK, [0.32, 0, 1]));
  // Ridged light-tight funnel lid
  parts.push(cyl(0.235, 0.235, 0.07, 28, tx, 0.19, tz, TANK_BLACK, [0.38, 0, 1]));
  parts.push(cyl(0.11, 0.18, 0.06, 24, tx, 0.25, tz, CHROME_DARK, [0.55, 0, 1]));
  parts.push(cyl(0.065, 0.065, 0.05, 18, tx, 0.295, tz, RED_DOT, [0.5, 0.08, 1]));

  // Internal spiral film reel (visible in 4D cutaway!)
  parts.push(cyl(0.045, 0.045, 0.42, 16, tx, -0.06, tz, REEL_WHITE, [0.4, 0, 1]));
  for (const ry of [-0.21, 0.09]) {
    parts.push(torus(0.16, 0.012, 10, 24, tx, ry, tz, REEL_WHITE, [0.4, 0, 1], Math.PI / 2));
    parts.push(torus(0.105, 0.01, 10, 20, tx, ry, tz, REEL_WHITE, [0.4, 0, 1], Math.PI / 2));
  }

  // Optical magnifying loupe resting beside the tank
  const lx = -1.08, lz = 0.22;
  parts.push(cyl(0.085, 0.115, 0.14, 22, lx, -0.24, lz, BLACK_METAL, [0.36, 0, 1]));
  parts.push(cyl(0.09, 0.09, 0.03, 22, lx, -0.155, lz, CHROME, [0.85, 0, 1]));
  const lens = new SphereGeometry(0.078, 18, 12);
  lens.scale(1, 0.28, 1);
  lens.translate(lx, -0.135, lz);
  parts.push(paint(lens, GLASS, [0.95, 0.1, 2]));

  return merge(parts);
}

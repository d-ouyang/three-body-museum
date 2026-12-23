// Fan reconstruction of the Hunter: the novel only says the ship is a
// tetrahedron “like a small pyramid”. Model units fix proportions only.

export const EDGE = 1.78;
export const HEIGHT = EDGE * Math.sqrt(6) / 3;
export const INRADIUS = HEIGHT / 4;
export const THICK = 0.048;
export const INNER_SCALE = (INRADIUS - THICK) / INRADIUS;

export const APEX = [0, 0.75 * HEIGHT, 0];
export const BASE_Y = -0.25 * HEIGHT;
export const BASE_R = EDGE / Math.sqrt(3);

// Regular tetrahedron, centroid at the origin, apex up. Base vertex 0 faces +z.
export function tetraVertices(scale = 1) {
  const r = BASE_R * scale;
  return [
    [0, APEX[1] * scale, 0],
    [0, BASE_Y * scale, r],
    [r * Math.sqrt(3) / 2, BASE_Y * scale, -r / 2],
    [-r * Math.sqrt(3) / 2, BASE_Y * scale, -r / 2]
  ];
}

// Faces wound so a right-hand normal points outward from the centroid.
export const FACES = [
  [0, 1, 2],
  [0, 2, 3],
  [0, 3, 1],
  [1, 3, 2]
];

export const DOCK_FACE = 2; // A–B2–B0, toward −x / +z
export const VIEW_FACE = 0; // A–B0–B1, toward +x / +z
export const BACK_FACE = 1;

export const POD = { radius: 0.11, length: 0.42, y: -0.02 };
export const CORE = { radius: 0.13, y: 0.22 };
export const NOZZLE = { length: 0.22, radius: 0.055 };
export const DOCK = { outer: 0.24, inner: 0.15, depth: 0.08 };

export function bary(verts, face, u, v) {
  const [ia, ib, ic] = FACES[face];
  const a = verts[ia], b = verts[ib], c = verts[ic], w = 1 - u - v;
  return [
    a[0] * w + b[0] * u + c[0] * v,
    a[1] * w + b[1] * u + c[1] * v,
    a[2] * w + b[2] * u + c[2] * v
  ];
}

export function faceNormal(verts, face) {
  const [ia, ib, ic] = FACES[face];
  const a = verts[ia], b = verts[ib], c = verts[ic];
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const mx = (a[0] + b[0] + c[0]) / 3, my = (a[1] + b[1] + c[1]) / 3, mz = (a[2] + b[2] + c[2]) / 3;
  if (nx * mx + ny * my + nz * mz < 0) { nx = -nx; ny = -ny; nz = -nz; }
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

export function faceCenter(verts, face) {
  return bary(verts, face, 1 / 3, 1 / 3);
}

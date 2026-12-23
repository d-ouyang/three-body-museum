// Fan reconstruction: the novel describes the tree city's structure but never
// gives construction drawings, so model units only fix proportions.
// The trunk rises along +y; the plaza sits below; the viewer stands on +z.

export const TRUNK = {
  base: -1.18,
  top: 1.82,
  r0: 0.23,
  r1: 0.16,
  wall: 0.042,
  hall: 0.34
};

export const PLAZA = { radius: 1.68, top: -1.18, bottom: -1.38 };
export const DOME = { y: 1.88, radius: 1.62, thickness: 0.1 };

// Cantilevered branches: one end rooted in the trunk, the other hanging free.
// angle 0 faces +x; π/2 faces +z (toward the default camera).
export const BRANCHES = [
  { y: 0.18, angle: 0.55, length: 0.98, width: 0.078 },
  { y: 0.18, angle: 0.55 + Math.PI, length: 0.7, width: 0.062 },
  { y: 0.46, angle: Math.PI / 2, length: 0.92, width: 0.074 },
  { y: 0.46, angle: Math.PI / 2 + Math.PI * 0.92, length: 0.66, width: 0.058 },
  { y: 0.82, angle: 2.15, length: 1.04, width: 0.072 },
  { y: 0.82, angle: 2.15 + Math.PI * 0.88, length: 0.64, width: 0.056 },
  { y: 1.16, angle: 3.55, length: 0.84, width: 0.066 },
  { y: 1.16, angle: 3.55 + Math.PI * 1.05, length: 0.7, width: 0.054 },
  { y: 1.46, angle: 5.05, length: 0.62, width: 0.052 },
  { y: 1.46, angle: 5.05 + Math.PI * 0.9, length: 0.54, width: 0.048 }
];

// Leaves hang from a point along each branch. glass: 1 means the transparent
// show-home described in a later advertisement, treated here as reconstruction.
export const LEAVES = [
  { branch: 0, along: 0.42, drop: 0.3, size: [0.3, 0.2, 0.18], glass: 0 },
  { branch: 0, along: 0.78, drop: 0.26, size: [0.24, 0.17, 0.16], glass: 0 },
  { branch: 1, along: 0.55, drop: 0.28, size: [0.26, 0.18, 0.16], glass: 0 },
  { branch: 2, along: 0.62, drop: 0.32, size: [0.32, 0.22, 0.2], glass: 0 },
  { branch: 2, along: 0.88, drop: 0.24, size: [0.22, 0.16, 0.15], glass: 1 },
  { branch: 3, along: 0.58, drop: 0.27, size: [0.25, 0.18, 0.16], glass: 0 },
  { branch: 4, along: 0.38, drop: 0.24, size: [0.24, 0.16, 0.15], glass: 0 },
  { branch: 4, along: 0.72, drop: 0.3, size: [0.28, 0.2, 0.18], glass: 0 },
  { branch: 5, along: 0.64, drop: 0.26, size: [0.26, 0.18, 0.16], glass: 0 },
  { branch: 6, along: 0.5, drop: 0.24, size: [0.24, 0.17, 0.15], glass: 0 },
  { branch: 6, along: 0.82, drop: 0.22, size: [0.2, 0.15, 0.14], glass: 0 },
  { branch: 7, along: 0.6, drop: 0.25, size: [0.22, 0.16, 0.15], glass: 0 },
  { branch: 8, along: 0.7, drop: 0.2, size: [0.2, 0.15, 0.13], glass: 0 },
  { branch: 9, along: 0.66, drop: 0.2, size: [0.18, 0.14, 0.13], glass: 0 }
];

export const CARS = [
  { x: 0.72, y: 0.62, z: 0.38, yaw: 0.4 },
  { x: -0.58, y: 0.96, z: -0.42, yaw: -0.7 },
  { x: 0.28, y: 1.28, z: -0.68, yaw: 1.1 },
  { x: -0.86, y: 0.34, z: 0.22, yaw: 2.2 }
];

export const BIKES = [
  { x: 0.48, y: 0.08, z: 0.78 },
  { x: -0.42, y: 1.02, z: 0.52 }
];

export const BILLBOARD = { x: 0.98, z: -0.58, y: -0.72, w: 0.58, h: 0.4 };

export const FRONT_LEAF = 3;

export function trunkRadius(y) {
  const t = (y - TRUNK.base) / (TRUNK.top - TRUNK.base);
  return TRUNK.r0 + (TRUNK.r1 - TRUNK.r0) * Math.min(1, Math.max(0, t));
}

export function branchPoint(branch, along) {
  const { y, angle, length } = BRANCHES[branch];
  const inner = trunkRadius(y) + 0.02;
  const r = inner + length * along;
  return [Math.cos(angle) * r, y, Math.sin(angle) * r];
}

export function leafCenter(leaf) {
  const [x, y, z] = branchPoint(LEAF_BRANCH(leaf), leaf.along);
  return [x, y - leaf.drop - leaf.size[1] / 2, z];
}

function LEAF_BRANCH(leaf) {
  return leaf.branch;
}

// Section plane sweeps from in front of the plaza (z = 1.72) to behind it
// and passes the trunk centre exactly at 50 %.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 1.72 - slice * 3.44;
}

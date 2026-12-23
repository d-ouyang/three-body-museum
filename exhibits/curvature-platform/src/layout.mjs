// Fan reconstruction: the novel describes a tokamak-like machine with a sealed
// lower hemisphere, a black metal table, a glass dome and a cigarette-box stage.
// Model units fix proportions and map to no metric figure. The machine faces
// +z; +y is up.

export const CORE = { x: 0, y: 0.78, z: 0 };
export const HEMI = { r: 0.36 };
export const TABLE = { r: 0.52, y: 0.78, t: 0.07 };
export const GLASS = { r: 0.362 };
export const STAGE = { w: 0.18, d: 0.18, h: 0.03 };
export const HAIR = { rest: -0.034, travel: 0.068, len: 0.042, thick: 0.007 };
export const COIL = { x: 0.62, y: 0.78, z: -0.72, r: 0.52, tube: 0.09, arc: 5.15 };
export const LAB = { r: 1.08, h: 0.05 };

// Section plane sweeps from in front of the dome (z = 0.52) to behind it and
// passes the stage centre exactly at 50 %.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 0.52 - slice * 1.04;
}

export function stageTop() {
  return TABLE.y + TABLE.t / 2 + STAGE.h;
}

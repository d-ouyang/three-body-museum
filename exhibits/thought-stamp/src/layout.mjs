// Fan reconstruction: the novel only says the volunteer sits under the
// scanner, a positioning device closes on the head, and a small platform in
// front holds the belief book and a red button. Model units fix proportions
// and map to no metric figure. The chair faces +z; +y is up.

// Where the volunteer's head rests (the chair is shown empty).
export const HEAD = { x: 0, y: 1.2, z: -0.29 };

// Scanner hood: a metal cowl around the head, open toward the face.
export const HOOD = {
  r: 0.27, rim: 1.02, join: 1.32, top: 1.52,
  open: 0.82,                          // half-angle of the face opening, radians
  ring: 0.33, ringY: 1.34,             // scan ring
  column: { z: -0.66, top: 1.74 }
};

// Positioning pads close from `open` to `shut` (distance of pad centre from x = 0).
export const CLAMP = { shut: 0.112, open: 0.17, band: 0.125 };

export const DAIS = { r: 0.72, h: 0.08 };

// Proposition platform in front of the seat, tilted toward the sitter.
export const DESK = { x: 0, y: 0.8, z: 0.26, tilt: -0.14, post: [0.36, 0.38] };

// Holographic brain cloud above a projector pedestal, to the sitter's left (+x).
export const HOLO = { x: 1.06, y: 1.08, z: -0.3, size: [0.22, 0.18, 0.28], pedestal: 0.62 };
// Locked region in normalised brain coordinates (left frontal, upper).
export const LOCK = { at: [0.5, 0.4, 0.5], radius: 0.46 };
export function lockCentre() {
  const [rx, ry, rz] = HOLO.size;
  return [HOLO.x + LOCK.at[0] * rx, HOLO.y + LOCK.at[1] * ry, HOLO.z + LOCK.at[2] * rz];
}

// Control cabinet to the sitter's right (-x).
export const CABINET = { x: -1.02, z: -0.36, width: 0.5 };

// Section plane sweeps from in front of the platform (z = 0.72) to behind the
// column and passes the head centre exactly at 50 %.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 0.72 - slice * 2.02;
}

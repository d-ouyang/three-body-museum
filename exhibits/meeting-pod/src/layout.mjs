// Fan reconstruction: the novel places the meeting at the Earth–Sun Lagrange
// point and describes a spherical boat facing a sophon sphere, but gives no
// boat size. Model units only fix proportions.
// The boat sits near the origin; the sophon is on +x; the transparent
// hemisphere faces +x; +y is up; the viewer stands on +z.

export const SHIP = { y: 0.1, outer: 0.58, inner: 0.525 };
export const SOPHON = { x: 1.28, y: 0.12, r: 0.46 };
export const STAND = { x0: -0.82, x1: 1.62, top: -0.48, bottom: -0.62 };
export const LIGHTS = { x: 0.64, y: 0.22, z: -0.04 };
export const SEAT = { x: 0.02, y: -0.22, z: -0.06 };

// Section plane sweeps from in front of the scene (z = 0.62) to behind it
// (z = −0.66) and passes the centre line at 50 %.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 0.62 - slice * 1.28;
}

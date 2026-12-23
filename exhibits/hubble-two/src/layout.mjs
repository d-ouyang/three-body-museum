// Hubble II looks along +x (the optical axis); +y is up. Model units only
// fix proportions. The novel gives a diameter of about 21 m and a length of
// over 100 m; the exhibit compresses that ratio so the tube stays readable.

export const SHADE = {
  aft: 0.7, fore: 1.2,
  rOut: 0.252, rIn: 0.226
};
export const TUBE = {
  aft: -0.56, fore: 0.84,
  rOut: 0.216, rIn: 0.188
};
export const MIRROR = {
  x: -0.4, r: 0.168, thick: 0.03,
  secondaryX: 0.64, secondaryR: 0.036, hex: 0.03
};
export const BAY = {
  aft: -1.06, fore: -0.54, r: 0.2
};
export const PANEL = {
  x: -0.1, chord: 0.3, thick: 0.014,
  inner: 0.24, outer: 0.9
};
export const SCREEN = {
  cx: 0.5, cy: -0.58, cz: -0.06,
  w: 0.7, h: 0.42, t: 0.03
};
export const CUT = { front: 0.42, back: -0.42 };
export const BEAM = { length: 0.42 };
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : CUT.front - slice * (CUT.front - CUT.back);
}

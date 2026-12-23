import { Vector3 } from 'three';

// Model space: y up, the mannequin faces +z, one unit is roughly 0.9 m.
// Everything here is fan extrapolation; the novel gives no dimensions.
export const FLOOR = -1.08;

// Display helmet: ellipsoid radii, inner shell ratio, rim polar angle and
// the wrap-around visor band (polar range and half-width in azimuth).
export const HEAD = new Vector3(0, 0.775, 0.01);
export const HELMET = { a: 0.15, b: 0.165, c: 0.172, inner: 0.88, rim: 2.2, visor: [1.02, 2.02], wrap: 1.8 };

// Suit torso: [radius, y] outer profile, revolved about y and squashed in z.
export const DEPTH = 0.64;
export const TORSO = [
  [0.205, -0.17], [0.215, -0.05], [0.205, 0.08], [0.215, 0.22], [0.228, 0.36],
  [0.222, 0.44], [0.19, 0.5], [0.13, 0.555], [0.075, 0.585], [0.072, 0.61]
];
export const SUIT = 0.022;

export const ARM = {
  shoulder: [0.235, 0.47, 0], elbow: [0.29, 0.16, 0.02], wrist: [0.322, -0.09, 0.05],
  radii: [0.062, 0.054, 0.046], thick: 0.014
};
export const HAND = { palm: [0.327, -0.19, 0.055], size: [0.032, 0.062, 0.05], tip: -0.322 };

export const PANTS = [[0.19, -0.34], [0.2, -0.24], [0.19, -0.16]];
export const LEG = {
  hip: [0.1, -0.26, 0], knee: [0.11, -0.6, 0.015], ankle: [0.11, -0.92, 0],
  radii: [0.092, 0.07, 0.055], thick: 0.016
};

export const PACK = { w: 0.26, y: [0.13, 0.47], z: [-0.31, -0.16], fan: new Vector3(0, 0.32, -0.31) };
export const TOWER = { x: 0.58, z: -0.38, size: [0.2, 0.52, 0.3] };
export const PLINTH = { x: [-0.6, 0.85], z: [-0.6, 0.42], h: 0.08 };

// The sensor wave starts over the heart and spreads to the limbs.
export const CHEST = new Vector3(0, 0.32, 0.15);
export const WAVE = 1.6;

export const v3 = ([x, y, z], s = 1) => new Vector3(x * s, y, z);

export function radiusAt(profile, y) {
  if (y <= profile[0][1]) return profile[0][0];
  for (let i = 1; i < profile.length; i++) {
    const [r1, y1] = profile[i], [r0, y0] = profile[i - 1];
    if (y <= y1) return r0 + (r1 - r0) * (y - y0) / (y1 - y0);
  }
  return profile[profile.length - 1][0];
}

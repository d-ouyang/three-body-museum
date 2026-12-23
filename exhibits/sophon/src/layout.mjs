// Display-scale reconstruction: the novel gives the sophon no size we can
// draw (the unfolded membrane spans a synchronous orbit), so model units only
// fix proportions on the exhibit table. +y is up, +z faces the visitor.

export const SOPHON = { radius: 0.3, folds: 0.25, mantle: 0.16, core: 0.075 };

// The proton plane is shown as an annulus unfolding from the sphere's equator.
export const FILM = { inner: 0.305, outer: 1.3, thick: 0.008, folded: 0.2, twist: 1.4 };

// Etched circuit layer lying on the film.
export const CIRCUIT = { inner: 0.38, outer: 1.24, rings: [0.48, 0.68, 0.9, 1.12], buses: 24, lift: 0.004 };

// Etching ships, clustered over the right-rear quadrant of the film:
// [x, y, z, heading about y].
export const SHIPS = [
  [0.8, 0.17, -0.36, 0.42],
  [1.02, 0.22, -0.06, 0.08],
  [0.56, 0.24, -0.66, 0.85]
];

// Mirror geometry from the failed three-dimensional unfolding:
// [kind, angle (deg), radius, height, size].
export const SOLIDS = [
  ['ball', 165, 1.05, 0.52, 0.12],
  ['tetra', 200, 1.0, 0.82, 0.17],
  ['cube', 232, 0.95, 0.56, 0.16],
  ['eye', 266, 0.84, 0.96, 0.2],
  ['cross', 298, 0.96, 0.62, 0.17],
  ['mobius', 328, 1.05, 0.9, 0.15],
  ['cone', 358, 1.12, 0.56, 0.13],
  ['torus', 128, 1.1, 0.74, 0.13]
];

// A segment of the orbital ring accelerator, standing behind as an arch in
// the x–y plane. Angles are measured from +x, counter-clockwise.
export const ARCH = {
  y: 0.05, z: -1.25, radius: 1.2, tube: 0.03,
  from: -15 * Math.PI / 180, to: 195 * Math.PI / 180, magnets: 21
};

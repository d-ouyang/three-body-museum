// Fan reconstruction of the dual-vector foil scene. Model units fix only
// proportions; the foil card keeps the novel's 8.5 : 5.2 aspect ratio, every
// other size is a staging choice. +y is up, the 2D plane is the y = 0 surface.

// 01 The foil card, floating above the plane inside its encapsulating field.
export const FOIL = {
  center: [-0.74, 0.98, 0],
  width: 0.34, height: 0.34 * 5.2 / 8.5, thick: 0.006,
  normal: [0.05, 0.42, 0.9], twist: 0.32
};

// 02 Encapsulating field: an ellipsoid cage around the foil.
export const FIELD = { radii: [0.29, 0.24, 0.25] };

// 03 The singer's force-field tentacle reaches in from the upper left.
export const TENTACLE = {
  path: [[-1.58, 1.7, -0.4], [-1.36, 1.5, -0.3], [-1.46, 1.2, -0.14], [-1.3, 0.88, -0.03], [-1.03, 0.72, 0.01]],
  root: 0.036, tip: 0.017
};

// 04 The patrol boat sinking into the plane; flies along +x. It is drafted in
// these units, then scaled about the origin by `scale`.
export const BOAT = {
  axis: 0.135, radius: 0.12, nose: 0.78, tail: -0.1,
  profile: [[0.74, 0], [0.68, 0.06], [0.58, 0.1], [0.46, 0.12], [0.1, 0.12], [0.0, 0.108], [-0.05, 0.09]],
  pods: 0.17, top: 0.37, scale: 1.3,
  // Depth (model units) the boat has sunk below the plane: at rest it just
  // melts at the keel.
  rest: 0.05, deep: 0.27
};
// The boat as placed in the scene.
export const HULL = Object.fromEntries(['axis', 'radius', 'nose', 'tail', 'pods', 'top'].map(k => [k, BOAT[k] * BOAT.scale]));

// 05 The plane: a disc that fades out toward its rim, painted on its top face.
export const PLANE = { radius: 1.45, fade: [1.06, 1.4], thick: 0.03, splash: [0.45, 0] };

// Horizontal extent the boat's 2D spill reaches for a given sink depth.
export function spillRadius(sink) {
  return 0.3 + sink * 2.8;
}

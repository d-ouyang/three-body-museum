// Model units fix proportions only. The novel estimates the ring's 3D
// diameter at 80–100 km and the hoop at about 20 km, so the tube radius is
// set near 0.28 of the ring radius. The boat, the prime-number windows and
// the ecosphere are drawn hugely enlarged so they stay visible.
// The ring lies in the x–y plane with its axis along z; +y is up.

export const RING = { radius: 1, tube: 0.28 };

// Neighbouring 3D sections of the four-dimensional hoop, stacked along the
// axis like slices along the hidden fourth direction: [z, tube radius].
export const ECHOES = [[0.5, 0.19], [0.71, 0.12], [0.87, 0.055]];

export const BOAT = { x: 0.02, y: -0.16, z: -0.08 };
export const WINDOWS = {
  hello: { x: -0.24, y: 0.28, z: -0.02, pitch: 0.016 },
  reply: { x: 0.12, y: 0.38, z: -0.07, pitch: 0.0115 }
};
export const ECOSPHERE = { x: -0.42, y: -0.02, z: 0.26, radius: 0.08 };

export const DEBRIS = {
  pyramid: { x: 1.6, y: 0.62, z: -0.35, size: 0.24 },
  cross: { x: -1.6, y: -0.58, z: -0.25, size: 0.26 },
  frame: { x: -1.5, y: 0.76, z: -0.45, size: 0.17 },
  cluster: { x: 1.52, y: -0.74, z: 0.1, size: 0.16 }
};

// Section plane sweeps from in front of the stack (z = 1) to behind it and
// halves the hoop exactly at 50 %.
export const CUT = { front: 1, depth: 2 };

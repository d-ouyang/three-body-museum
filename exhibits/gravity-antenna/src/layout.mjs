// Museum proportions, not a metric survey. The novel gives the North China
// antenna as a horizontal cylinder about 1500 m long and a little over 50 m
// across; a true length-to-diameter ratio near 30 would collapse to a line in
// the observatory, so the model keeps a readable elongated cylinder and the
// dossier says the proportion is compressed.
// The antenna lies along +x, +y is up, and the section plane sweeps in z.

export const ANTENNA = {
  half: 1.55,
  radius: 0.2,
  y: 0.46,
  gap: 0.06
};

export const STRING = { radius: 0.02, half: 1.46 };

export const SUPPORT = { rings: 9, inner: 0.15, outer: 0.188 };

export const BASE = {
  xs: [-0.95, 0.95],
  width: 0.42,
  depth: 0.62,
  height: 0.16
};

export const GROUND = { y: 0.02, radius: 1.72 };

// Underground hall sits under the grass, opening toward +z so the whole view
// shows a shaft mouth beside the antenna.
export const HALL = {
  x0: -0.55, x1: 0.55,
  y0: -0.62, y1: -0.06,
  z0: -0.28, z1: 0.42
};

export const CONTROL = {
  x: 1.22, y: 0.12, z: 0.38,
  size: [0.28, 0.2, 0.22]
};

export function antennaBottom() {
  return ANTENNA.y - ANTENNA.radius;
}

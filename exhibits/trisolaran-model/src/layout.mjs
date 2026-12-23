// Fan reconstruction. The novel only says the three silver balls are a little
// smaller than bowling balls and tumble above a metal base, so model units fix
// proportions only and map to no metric figure. +y is up; the instrument is
// turned about the y axis and the section plane sweeps along z.

export const BALL = { radius: 0.1 };

// Turned steel pedestal, [radius, y] from the foot upward.
export const BASE = {
  outer: [[0.62, 0], [0.62, 0.05], [0.55, 0.075], [0.5, 0.4], [0.54, 0.425], [0.54, 0.48]],
  wall: 0.03, floor: 0.035, top: 0.48, radius: 0.62
};

// Levitation coil deck that caps the pedestal.
export const DECK = { y: 0.48, yoke: 0.035, radius: 0.52, coil: 0.065, coilHeight: 0.06, ring: 0.25 };
export const COILS = [[0, 0], ...Array.from({ length: 6 }, (_, k) => {
  const a = k / 6 * Math.PI * 2 + Math.PI / 6;
  return [Math.cos(a) * DECK.ring, Math.sin(a) * DECK.ring];
})];

// Tracking frame: three posts and a crown ring around the flight volume.
export const FRAME = {
  radius: 0.6, foot: 0.05, top: 1.8, post: 0.014,
  angles: [-90, 30, 150].map(d => d * Math.PI / 180)
};

// Centre of the flight volume and the resting configuration of the balls:
// index 0 and 1 are the ordinary balls, index 2 is the bomb.
export const FLIGHT = { center: [0, 1.15, 0] };
export const REST = [[-0.28, -0.15, 0], [0.28, -0.15, 0], [0, 0.2, 0]];
export const restPosition = i => [
  FLIGHT.center[0] + REST[i][0], FLIGHT.center[1] + REST[i][1], FLIGHT.center[2] + REST[i][2]
];

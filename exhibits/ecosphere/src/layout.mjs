// Model units: the glass sphere has radius 1. The novel gives the sphere a
// diameter of about half a metre; every other proportion here is fan
// reconstruction and maps to no metric figure. +y is "up" toward the little
// sun, although inside the sphere everything floats in zero gravity.

export const SHELL = { radius: 1, thickness: 0.035, flange: 0.009 };

// Little sun hung from the top pole: outer cap, stem, reflector and bulb.
export const SUN = { bulb: [0, 0.8, 0], radius: 0.085, cap: 0.17, top: 1.1 };

// Clear water balls. Three hold small fish, two hold green algae.
export const FISH_BALLS = [
  { c: [-0.42, 0.18, 0.12], r: 0.27 },
  { c: [-0.1, -0.36, 0.15], r: 0.2 },
  { c: [0.36, 0.3, -0.34], r: 0.17 }
];
export const ALGAE_BALLS = [
  { c: [0.42, -0.05, 0.1], r: 0.23 },
  { c: [-0.25, -0.2, -0.45], r: 0.2 }
];

// Two floating patches of land with grass. size = [rx, ry, rz] of the clod,
// tilt = [x, y, z] Euler angles.
export const LANDS = [
  { c: [0.06, 0.12, -0.12], size: [0.24, 0.09, 0.18], tilt: [0.12, 0.4, -0.1], blades: 96, seed: 3 },
  { c: [-0.45, -0.46, 0.1], size: [0.18, 0.075, 0.14], tilt: [-0.2, -0.6, 0.28], blades: 64, seed: 11 }
];

// Fish: [ball index, offset from the ball centre, swim radius, colour].
export const FISH = [
  { ball: 0, at: [0.1, 0.05, 0.02], speed: 0.9, color: 'orange' },
  { ball: 0, at: [-0.08, -0.07, 0.06], speed: -0.7, color: 'gold' },
  { ball: 1, at: [0.06, 0.04, -0.03], speed: 1.1, color: 'silver' },
  { ball: 2, at: [-0.05, 0, 0.04], speed: -1, color: 'orange' }
];
// The leaping fish swims a loop in ball 0, jumps to ball 1, loops there and
// jumps back. Each loop starts and ends at its ball's gate point.
export const LEAP = { from: 0, to: 1, period: 11, loop: 0.11 };

// Drift bottle: a metal box floating beside the sphere, turned so a 50 % cut
// (z = 0) runs through its middle.
export const BOTTLE = { c: [1.6, -0.55, 0], size: [0.56, 0.3, 0.34], wall: 0.026, turn: [0.18, -0.5, -0.32] };

// Exploded view: the two glass hemispheres part vertically and leave the
// floating contents between them.
export const OPEN = { upper: 0.64, lower: 0.8 };

// Diorama of the deterrence control centre. The novel gives no dimensions for
// the hall, so model units only fix proportions; the switch and its cradle are
// enlarged far beyond true scale so they stay readable inside the hall.
// y is up; the straight wall with the steel door faces +z, the arc wall bulges
// toward -z. The section plane is perpendicular to x.

// Semicircular hall: arc wall inner radius R, thickness T, height H.
export const HALL = { R: 1, T: 0.07, H: 0.42, floor: 0.03, base: 0.34, front: 0.08 };
export const OUTER = HALL.R + HALL.T;

// Door opening in the straight wall and the steel door that fills it. The
// door is noticeably thicker than the wall around it.
export const DOOR = { half: 0.15, height: 0.32, z0: -0.035, z1: 0.115 };

// Where Luo Ji sat: the middle of the hall, facing the arc wall.
export const SEAT = { x: 0, z: -0.42 };

// Switch cradle (fan reconstruction) and the switch lying in it along z,
// pommel toward the arc wall.
export const PEDESTAL = { top: 0.2, radius: 0.066, foot: 0.1 };
export const SWITCH = { y: 0.246, z0: SEAT.z - 0.13, z1: SEAT.z + 0.13, radius: 0.024 };
// The lid hinges along its lower left edge and swings open toward -x.
export const COVER = { hingeX: -0.052, hingeY: 0.218, hingeZ: SEAT.z - 0.152, length: 0.3, half: 0.052, rise: 0.074, open: 1.75 };

// Floating green holographic buttons 1–5, to the left of the cradle.
export const HOLO = { x: -0.4, y: 0.27, z: -0.26, digit: 0.085, pad: 0.13 };

// Warning beacons on top of the arc wall (fan reconstruction).
export const BEACONS = [40, 90, 140].map(d => d * Math.PI / 180);

// Countdown overlay on the arc wall: angular half-span and height band.
export const SCREEN = { span: 0.95, y0: 0.07, y1: 0.39 };

export const CLOCK = { start: 16 * 3600 + 17 * 60 + 34, end: 16 * 3600 + 27 * 60 + 58, warning: 600 };

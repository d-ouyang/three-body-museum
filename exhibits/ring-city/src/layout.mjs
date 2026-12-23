// Model units only fix proportions. The novel gives spoke length (8 km) and
// ring-tunnel length (30+ km) but not the city diameter; the wheel is sized
// for viewing, and the three accelerator coils stand in for 3200 rings.
export const CITY = {
  R: 1.18,
  tube: 0.3,
  wall: 0.036,
  spokes: 8,
  windows: 36
};
export const HUB = { r: 0.2, half: 0.13, dock: 0.07 };
export const COIL = {
  r: 0.22,
  tube: 0.055,
  gap: 0.42,
  origin: [-2.12, 0.48, -0.08]
};
export const SCULPT = { angle: 0.62, radius: CITY.R + 0.08, z: -0.06 };
export const ARMORY = { angle: 3.55, radius: CITY.R + 0.1, z: -0.06 };
export const CUT_REACH = 0.5;

export function polar(angle, radius, z = 0) {
  return [Math.cos(angle) * radius, Math.sin(angle) * radius, z];
}

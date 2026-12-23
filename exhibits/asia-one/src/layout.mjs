// 1 model unit = 10 km. Canon: the cylinder is 45 km long and 8 km across, and
// three artificial suns hang on the axis about 10 km apart. Wall thickness and
// everything outside the cylinder are fan reconstruction and exaggerated.
// The long axis is x; north (+x) carries the spaceport, south (−x) the thrusters.

export const HULL = { half: 2.25, inner: 0.378, outer: 0.405, ribs: 24, hoops: 9 };
export const GROUND = { surface: 0.362, base: 0.375, reach: 2.22 };
export const SUNS = { xs: [-1, 0, 1], radius: 0.06, collar: 0.082 };
export const NORTH = { inner: 2.25, outer: 2.29, hub: 0.04, spokes: 12, span: [0.045, 0.358] };
export const PORT = { deck: 2.29, top: 2.298, radius: 0.395, redRing: 0.012 };
export const SOUTH = { inner: -2.25, outer: -2.29, throat: -2.36, exit: -2.62, bell: 0.2, plume: 0.34 };

// Interior lighting covers fragments inside the inner wall, end walls included.
export const INSIDE = { radius: 0.3735, half: 2.251 };

// Section plane sweeps from in front of the cylinder to behind it and passes
// the axis at 50 %.
export const CUT_REACH = 0.45;

// Deterministic generator so every probe builds the same city.
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

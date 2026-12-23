// World units are roughly 50 m. The canal water surface is y = 0, +y is up, the
// bow points to +x and +z faces the viewer (starboard). The novel gives no
// dimensions for the ship, the cut or the pillars; every number here is fan
// extrapolation.

export const BLOCK = { xMin: -2.3, xMax: 2.1, zMin: -1.15, zMax: 1.15, bottom: -0.55 };

// Cross-section of the Gaillard Cut: flat bed, underwater slope, a berm for the
// pillars, then two benched slopes up to the block edge.
export const CANAL = { bed: -0.27, bedHalf: 0.58, water: 0.74, bermFrom: 0.76, bermTo: 0.92, berm: 0.04 };

const smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const ramp = (d, a, b, h0, h1) => h0 + (h1 - h0) * smooth((d - a) / (b - a));

export function heightAt(x, z) {
  const d = Math.abs(z);
  const { bed, bedHalf, bermFrom, bermTo, berm } = CANAL;
  if (d <= bedHalf) return bed + 0.006 * Math.sin(x * 5.3 + z * 7.1);
  if (d <= bermFrom) return ramp(d, bedHalf, bermFrom, bed, berm);
  if (d <= bermTo) return berm;
  const wave = 0.018 * Math.sin(x * 2.3 + (z > 0 ? 0.4 : 2.1)) * smooth((d - bermTo) / 0.1);
  // The near bank is kept low so the hull stays in view; the far bank rises in benches.
  if (z > 0) return ramp(d, bermTo, 1.0, berm, 0.1) + wave * 0.6;
  if (d <= 1.0) return ramp(d, bermTo, 1.0, berm, 0.2) + wave;
  if (d <= 1.07) return 0.2 + wave;
  return ramp(d, 1.07, 1.15, 0.2, 0.34) + wave;
}

// Hull: a superellipse section |z / a|^p + |(deck - y) / depth|^p = 1 between
// the keel and the deck, with a(x) and p(x) tapering towards bow and stern.
export const HULL = { stern: -1.72, bow: 1.75, half: 0.3, keel: -0.2, deck: 0.2 };
export const SEGMENTS = { stern: [-1.72, -1.38], mid: [-1.38, -0.3], bow: [-0.3, 1.75] };

export function deckAt(x) {
  return HULL.deck + 0.08 * smooth((x - 0.95) / 0.8) + 0.03 * smooth((-1.45 - x) / 0.27);
}

function bowness(x) { return Math.min(1, Math.max(0, (x - 0.7) / (HULL.bow - 0.7))); }
function sternness(x) { return Math.min(1, Math.max(0, (-1.3 - x) / (-1.3 - HULL.stern))); }

export function beamAt(x) {
  if (x > HULL.bow || x < HULL.stern) return 0;
  const b = bowness(x), s = sternness(x);
  let a = HULL.half;
  if (b > 0) a *= Math.pow(Math.max(0, 1 - Math.pow(b, 1.8)), 0.6);
  if (s > 0) a *= 1 - 0.28 * Math.pow(s, 1.6);
  return a;
}

export function fullnessAt(x) {
  return 4 - 2.2 * smooth(bowness(x)) - 1.2 * smooth(sternness(x));
}

// The keel rises under the stern counter to leave room for the propeller.
export function keelAt(x) {
  return HULL.keel + 0.14 * smooth(sternness(x));
}

export function depthAt(x) {
  return deckAt(x) - keelAt(x);
}

// Half-width of the hull at height y (0 outside the hull).
export function hullHalfWidth(x, y) {
  const deck = deckAt(x), depth = depthAt(x), a = beamAt(x), p = fullnessAt(x);
  if (y > deck || y < keelAt(x) || a <= 0) return 0;
  const t = (deck - y) / depth;
  return a * Math.pow(Math.max(0, 1 - Math.pow(t, p)), 1 / p);
}

// Lowest point of the hull at (x, z), or Infinity where the hull is absent.
export function hullBottom(x, z) {
  const a = beamAt(x);
  if (a <= 0 || Math.abs(z) >= a) return Infinity;
  const p = fullnessAt(x);
  return deckAt(x) - depthAt(x) * Math.pow(1 - Math.pow(Math.abs(z) / a, p), 1 / p);
}

export const SUPER = { x0: -0.9, x1: -0.42, half: 0.24, tier: 0.064, tiers: 5, mast: 0.72 };
export const COMPUTER = { x0: -0.84, x1: -0.38, half: 0.22, y0: -0.1, y1: 0.16 };
export const ENGINE = { x0: -1.36, x1: -0.92, floor: -0.14 };
export const FUNNEL = { x: -1.12, top: 0.66, rx: 0.075, rz: 0.06 };

// Nano-filament array strung between one pillar on each bank, just astern of
// the ship: the exhibit freezes the moment the ship has passed through it.
export const PILLAR = { x: -2.05, z: 0.84, top: 0.84, radius: 0.026 };
export const FILAMENT = { from: 0.06, step: 0.05, count: 15 };
export const filamentHeights = Array.from({ length: FILAMENT.count }, (_, k) => FILAMENT.from + k * FILAMENT.step);

// Band k lies between filament k-1 and filament k; band 0 is below the lowest
// filament and never moves.
export const BANDS = filamentHeights.length + 1;
export function bandRange(k) {
  return [k === 0 ? -9 : filamentHeights[k - 1], k === BANDS - 1 ? 9 : filamentHeights[k]];
}
export function bandOf(y) {
  let k = 0;
  while (k < filamentHeights.length && y > filamentHeights[k]) k++;
  return k;
}

export const SLIDE = 0.3;
export function shiftOf(k) {
  return SLIDE * Math.pow(k / (BANDS - 1), 1.25);
}

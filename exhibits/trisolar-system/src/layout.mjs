import { Vector3 } from 'three';

// Fan reconstruction of a planet-centred orrery: the novel gives no instrument,
// so model units only fix proportions. +y is up; the planet sits at the origin.

export const PLANET = { radius: 0.19, atmosphere: 0.215 };
export const SUN = { core: 0.068, envelope: 0.19 };

// Plinth: a drum whose top face carries the dial; the column rises from it.
export const PLINTH = { top: -0.86, bottom: -1.12, radius: 0.8, foot: 0.86, dial: [0.62, 0.77] };
export const COLUMN = { radius: 0.03, top: -0.26, hubs: [-0.62, -0.5, -0.38] };

// Rest = a stable era: sun A is near, B and C are far away and show only their
// cores (flying stars). Hues and sizes of the three suns are fan choices.
export const SUNS = [
  { rest: new Vector3(0.7, 0.16, 0.36), hue: [1, 0.86, 0.56], far: false, twist: 0.38 },
  { rest: new Vector3(-0.95, 0.4, -0.5), hue: [1, 0.6, 0.3], far: true, twist: -0.52 },
  { rest: new Vector3(-0.55, -0.1, 0.95), hue: [0.74, 0.86, 1], far: true, twist: 0.62 }
];

// Three suns aloft: they wheel round an invisible point in the planet's sky.
export const ALOFT = { point: new Vector3(0.55, 0.45, 0.32), radius: 0.27, spin: 0.32, phase: 0.5 };

// Fleet heading needle laid on the dial, pointing out over the rim.
export const FLEET = { heading: Math.atan2(0.55, 0.62), reach: 0.98, lift: -0.46, rows: 4, gap: 0.085 };

const UP = new Vector3(0, 1, 0);
const axis = ALOFT.point.clone().normalize();
const u = new Vector3().crossVectors(UP, axis).normalize();
const w = new Vector3().crossVectors(axis, u).normalize();

export const ease = t => t * t * (3 - 2 * t);

// Sun centres for a given effect level (0 stable era, 1 three suns aloft).
export function sunCenters(effect = 0, time = 0, steady = false, out = SUNS.map(() => new Vector3())) {
  const k = ease(Math.min(1, Math.max(0, effect)));
  const turn = ALOFT.phase + (steady ? 0 : time * ALOFT.spin);
  SUNS.forEach((sun, i) => {
    out[i].copy(sun.rest);
    if (k > 0) out[i].lerp(aloftCenter(i, turn), k);
  });
  return out;
}

export function aloftCenter(i, turn) {
  const a = turn + i * Math.PI * 2 / 3;
  return ALOFT.point.clone().addScaledVector(u, Math.cos(a) * ALOFT.radius).addScaledVector(w, Math.sin(a) * ALOFT.radius);
}

// Envelope visibility: far suns look like flying stars until they come close.
export function envelopeLevel(i, effect = 0) {
  const k = ease(Math.min(1, Math.max(0, effect)));
  return SUNS[i].far ? 0.1 + 0.9 * k : 1;
}

// Guide hoops: each passes through its sun's rest position, tilted about it.
export function hoops() {
  return SUNS.map(({ rest, twist }) => {
    const radius = rest.length();
    const tangent = new Vector3().crossVectors(UP, rest).normalize().applyAxisAngle(rest.clone().normalize(), twist);
    const normal = new Vector3().crossVectors(rest, tangent).normalize();
    if (normal.y < 0) normal.negate();
    const low = new Vector3(0, -1, 0).addScaledVector(normal, normal.y).normalize().multiplyScalar(radius);
    return { radius, normal, low };
  });
}

export const HUB = i => new Vector3(0, COLUMN.hubs[i], 0);

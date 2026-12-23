import {
  AddEquation, BufferGeometry, CustomBlending, CylinderGeometry, DoubleSide, Float32BufferAttribute,
  LineSegments, Mesh, OneFactor, ShaderMaterial, ZeroFactor
} from 'three';
import { ENGINE } from './layout.mjs';

// Glow adds light without raising canvas alpha, so the CSS sky behind the
// transparent canvas is brightened instead of being covered.
const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};
const unpickable = () => {};

const PLUME = 0.85;
const plumeVertex = /* glsl */`
  varying vec3 lp, vn;
  void main() {
    lp = position;
    vn = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;
// Fusion exhaust: an additive cone fading along its length, hot white at the throat.
const plumeFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, clock, steady, cutZ, zoff;
  void main() {
    if (lp.z + zoff < cutZ - 1e-4) discard;
    float t = clamp(-lp.x / ${PLUME.toFixed(2)}, 0., 1.);
    float facing = abs(normalize(vn).z);
    float flicker = steady > .5 ? 1. : .88 + .12 * sin(clock * 31. + t * 24.);
    vec3 c = mix(vec3(1., .93, .8), vec3(1., .5, .2), smoothstep(0., .6, t)) * pow(1. - t, 1.7) * (.35 + .65 * facing) * strength * flicker;
    gl_FragColor = vec4(c * .55, 1.);
  }`;

// Interstellar dust streaking past the hull. The ship backs toward Earth
// stern first, so the dust runs from stern to bow; `travel` integrates speed.
const STREAKS = 150, SPAN = 6.4;
const dustVertex = /* glsl */`
  attribute vec3 seed;
  uniform float travel, length;
  varying float fade, tail;
  void main() {
    float x = mod(seed.x + travel, ${SPAN.toFixed(1)}) - ${(SPAN / 2).toFixed(1)};
    tail = seed.z;
    vec3 q = vec3(x - seed.z * length * (.6 + .8 * seed.y), position.y, position.z);
    fade = 1. - smoothstep(.55, 1., abs(x) / ${(SPAN / 2).toFixed(1)});
    gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.);
  }`;
const dustFragment = /* glsl */`
  uniform float strength;
  varying float fade, tail;
  void main() {
    gl_FragColor = vec4(vec3(.7, .8, 1.) * strength * fade * (1. - tail) * .55, 1.);
  }`;

function dust() {
  const position = [], seed = [];
  let s = 7;
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < STREAKS; i++) {
    const a = random() * Math.PI * 2, r = 0.85 + random() * 1.1, x = random() * SPAN, k = random();
    for (const end of [0, 1]) {
      position.push(0, Math.sin(a) * r, Math.cos(a) * r);
      seed.push(x, k, end);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('seed', new Float32BufferAttribute(seed, 3));
  geometry.boundingSphere = null;
  const lines = new LineSegments(geometry, new ShaderMaterial({
    uniforms: { travel: { value: 0 }, length: { value: 0.1 }, strength: { value: 0 } },
    vertexShader: dustVertex, fragmentShader: dustFragment, toneMapped: false, ...glow
  }));
  lines.frustumCulled = false;
  return lines;
}

// 「归航」: the interstellar engine fires at full power to brake (the stern
// faces Earth), the dust slows from a rush to a drift, and the deck lights
// come on level by level. With reduced motion everything is shown at rest.
export function homecomingEffects(probe) {
  const enginePart = probe.parts[4];
  const cutZ = probe.section ?? { value: -9 };
  const plumes = ENGINE.nozzles.map(([y, z, r]) => {
    const mesh = new Mesh(
      new CylinderGeometry(r * 2.0, r * 1.0, PLUME, 32, 1, true).translate(0, PLUME / 2, 0).rotateZ(Math.PI / 2),
      new ShaderMaterial({
        // zoff turns the cone's local z into the engine group's z for the section test.
        uniforms: { strength: { value: 0 }, clock: { value: 0 }, steady: { value: 0 }, cutZ, zoff: { value: z } },
        vertexShader: plumeVertex, fragmentShader: plumeFragment, toneMapped: false, side: DoubleSide, ...glow
      })
    );
    mesh.position.set(ENGINE.exit - 0.004, y, z);
    mesh.raycast = unpickable;
    mesh.renderOrder = 2;
    mesh.userData.effect = true;
    enginePart.add(mesh);
    return mesh;
  });
  const field = dust();
  field.raycast = unpickable;
  field.renderOrder = 1;
  field.userData.effect = true;
  probe.root.add(field);

  let onset = null, last = 0, travel = 0;
  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const effect = v.effect ?? 0;
    if (effect < 0.002) onset = null;
    else if (onset === null) { onset = time; travel = 0; }
    const since = onset === null ? 0 : time - onset;
    const progress = steady ? effect : Math.min(effect, since / 3.6);
    if (probe.lights) probe.lights.value = progress;
    if (probe.burn) probe.burn.value = effect;

    const showPlume = effect > 0.01 && (solo < 0 || solo === 4);
    for (const plume of plumes) {
      plume.visible = showPlume;
      const u = plume.material.uniforms;
      u.strength.value = effect;
      u.clock.value = steady ? 0 : time;
      u.steady.value = steady ? 1 : 0;
    }

    field.visible = effect > 0.01 && solo < 0;
    const speed = 0.35 + 2.6 * Math.exp(-since * 0.7);
    if (!steady && onset !== null) travel = (travel + speed * Math.max(0, Math.min(0.1, time - last))) % SPAN;
    last = time;
    const u = field.material.uniforms;
    u.strength.value = effect;
    u.travel.value = steady ? 0 : travel;
    u.length.value = steady ? 0.12 : 0.05 + 0.12 * speed;
    return !steady && effect > 0.01 && since < 4;
  }
  update({ effect: 0 });
  return update;
}

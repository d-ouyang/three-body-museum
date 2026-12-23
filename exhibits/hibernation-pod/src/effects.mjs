import {
  AddEquation, CustomBlending, DoubleSide, Mesh, OneFactor, PlaneGeometry, ShaderMaterial, ZeroFactor
} from 'three';
import { fanBlades, domeRings, screenMatrix } from './components.mjs';
import { loft } from './kit.mjs';
import { CANOPY, COOLER, SCREEN, TUB } from './layout.mjs';

// Cooling takes several seconds; warming back up is quicker.
const COOL_SECONDS = 6.5, WARM_SECONDS = 3.5;
export const WARM = 36.5, COLD = -50;
export const temperatureFor = cold => WARM + (COLD - WARM) * cold * cold * (3 - 2 * cold);

// Glow adds light without raising canvas alpha.
const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};
const unpickable = () => {};

const vertex = /* glsl */`
  varying vec3 lp, vn;
  varying vec2 vUv;
  void main() {
    lp = position;
    vn = normalMatrix * normal;
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

// Fog: pools on the mattress first, then rises to fill the canopy. Opacity
// follows |n·v| so the volume reads thickest through its middle.
const fogFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float amount, clock, cutZ;
  float hash(vec3 v) {
    v = fract(v * vec3(.1031, .1030, .0973));
    v += dot(v, v.yxz + 33.33);
    return fract((v.x + v.y) * v.z);
  }
  float noise(vec3 v) {
    vec3 i = floor(v), f = fract(v);
    f = f * f * (3. - 2. * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    vec3 q = lp * vec3(3.2, 6., 4.5) + vec3(clock * .12, clock * .03, -clock * .07);
    float d = noise(q) * .6 + noise(q * 2.3 + 4.) * .3 + noise(q * 5.1) * .1;
    float level = mix(-.17, .36, amount);
    float body = smoothstep(level + .04, level - .12, lp.y);
    float facing = abs(normalize(vn).z);
    float a = amount * body * (.25 + .6 * smoothstep(.25, .85, d)) * (.4 + .6 * facing);
    gl_FragColor = vec4(vec3(.82, .92, .98), a * .8);
  }`;

// Monitor: seven-segment temperature readout, a thermometer bar and an ECG
// trace whose beats thin out and flatten as the sleeper cools.
const readoutFragment = /* glsl */`
  varying vec2 vUv;
  uniform float temp, cold, clock;
  float bit(float mask, float i) { return mod(floor(mask / exp2(i)), 2.); }
  float box(vec2 p, vec2 c, vec2 h) {
    vec2 d = abs(p - c) - h;
    return 1. - smoothstep(0., .04, max(d.x, d.y));
  }
  // Cell space 0–1; segments a b c d e f g = bits 0–6.
  float digit(vec2 p, float mask) {
    p.x -= (p.y - .5) * .12;
    float s = 0.;
    s += bit(mask, 0.) * box(p, vec2(.5, .95), vec2(.3, .05));
    s += bit(mask, 1.) * box(p, vec2(.85, .73), vec2(.05, .2));
    s += bit(mask, 2.) * box(p, vec2(.85, .27), vec2(.05, .2));
    s += bit(mask, 3.) * box(p, vec2(.5, .05), vec2(.3, .05));
    s += bit(mask, 4.) * box(p, vec2(.15, .27), vec2(.05, .2));
    s += bit(mask, 5.) * box(p, vec2(.15, .73), vec2(.05, .2));
    s += bit(mask, 6.) * box(p, vec2(.5, .5), vec2(.3, .05));
    return min(s, 1.);
  }
  float maskOf(float d) {
    if (d < .5) return 63.; if (d < 1.5) return 6.; if (d < 2.5) return 91.; if (d < 3.5) return 79.;
    if (d < 4.5) return 102.; if (d < 5.5) return 109.; if (d < 6.5) return 125.; if (d < 7.5) return 7.;
    if (d < 8.5) return 127.; return 111.;
  }
  float spike(float t) {
    return exp(-pow((t - .5) * 38., 2.)) - .28 * exp(-pow((t - .56) * 30., 2.)) + .16 * exp(-pow((t - .3) * 14., 2.));
  }
  void main() {
    vec2 uv = vUv;
    vec3 hue = mix(vec3(1., .66, .3), vec3(.45, .9, 1.), smoothstep(0., .6, cold));
    float lit = 0.;
    float grid = step(.96, fract(uv.x * 16.)) + step(.94, fract(uv.y * 8.));
    vec3 c = vec3(.03, .07, .1) * min(grid, 1.);

    float v = floor(abs(temp) * 10. + .5);
    float tens = floor(v / 100.), ones = mod(floor(v / 10.), 10.), tenth = mod(v, 10.);
    vec2 area = (uv - vec2(.05, .46)) / vec2(.1, .44);
    float cell = floor(area.x), local = fract(area.x);
    vec2 cp = vec2(local * 1.25 - .1, area.y);
    if (area.y > 0. && area.y < 1. && area.x > 0.) {
      if (cell < .5) lit += temp < -.05 ? digit(cp, 64.) : 0.;
      else if (cell < 1.5) lit += tens > .5 ? digit(cp, maskOf(tens)) : 0.;
      else if (cell < 2.5) lit += digit(cp, maskOf(ones));
      else if (cell < 3.5) lit += box(vec2(local, area.y), vec2(.25, .05), vec2(.08, .05));
      else if (cell < 4.5) lit += digit(cp, maskOf(tenth));
      else if (cell < 5.5) lit += box(vec2(local, area.y), vec2(.35, .86), vec2(.13, .1)) - box(vec2(local, area.y), vec2(.35, .86), vec2(.05, .04));
      else if (cell < 6.5) lit += digit(cp, 57.);
    }
    c += hue * lit * 1.4;

    float fill = clamp((temp + 60.) / 100., 0., 1.);
    float tube = box(uv, vec2(.92, .52), vec2(.025, .4));
    float level = box(uv, vec2(.92, .12 + fill * .4), vec2(.016, fill * .4));
    c += hue * (tube * .12 + level * .9);
    for (float k = 0.; k < 5.; k++) c += vec3(.25) * box(uv, vec2(.955, .14 + k * .19), vec2(.012, .004));

    float beats = mix(4.2, .7, cold), amp = mix(.15, .03, cold);
    float t = uv.x * beats * .82 + clock * mix(1.1, .25, cold);
    float y = .22 + amp * spike(fract(t));
    float line = exp(-pow((uv.y - y) / .012, 2.)) * step(.04, uv.x) * step(uv.x, .84);
    float head = smoothstep(.0, .6, fract(t / beats * 1.2));
    c += mix(vec3(.4, 1., .55), vec3(.45, .9, 1.), cold) * line * (.5 + .7 * head);
    gl_FragColor = vec4(c, 1.);
  }`;

function shader(fragmentShader, uniforms, options) {
  return new ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader, toneMapped: false, ...options });
}

// "进入冬眠": a lagging `cold` value (0–1) drives the shared optics uniforms
// (fluid, skin, coils, lamps), the canopy frost, the fog inside the pod, the
// monitor readout and the cooler fan. No effect mesh is pickable; fog and
// fan respect the section plane, the monitor sits wholly behind it at 50 %.
export function hibernateEffects(probe) {
  const [, tubPart, , coolerPart, consolePart] = probe.parts;
  const finishes = probe.finishes;
  const cutZ = probe.section ?? { value: 9 };
  const place = (mesh, parent, order) => {
    mesh.raycast = unpickable;
    mesh.renderOrder = order;
    parent.add(mesh);
    return mesh;
  };

  const inner = domeRings(0.03, 12).map(([a, b, y]) => [a, b, y]);
  const fog = place(new Mesh(
    loft([[0, 0, TUB.floor + 0.04], [0.86, 0.23, TUB.floor + 0.04], [0.92, 0.28, 0], ...inner], { n: CANOPY.n, segments: 72 }),
    shader(fogFragment, { amount: { value: 0 }, clock: { value: 0 }, cutZ }, { transparent: true, depthWrite: false, side: DoubleSide })
  ), tubPart, 2);

  const readout = place(new Mesh(
    new PlaneGeometry(SCREEN.size[0] - 0.05, SCREEN.size[1] - 0.08).translate(0, 0.012, 0.0185).applyMatrix4(screenMatrix()),
    shader(readoutFragment, { temp: { value: WARM }, cold: { value: 0 }, clock: { value: 0 } }, { ...glow })
  ), consolePart, 4);

  const fan = place(new Mesh(fanBlades(), finishes.material()), coolerPart, 0);
  fan.position.set(COOLER.x, COOLER.top + 0.016, 0);

  let cold = 0, last = null, angle = 0;
  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const target = v.effect ?? 0;
    const dt = last === null ? 0 : Math.min(0.1, Math.max(0, time - last));
    last = time;
    if (steady) cold = target;
    else if (cold < target) cold = Math.min(target, cold + dt / COOL_SECONDS);
    else cold = Math.max(target, cold - dt / WARM_SECONDS);

    finishes.cold.value = cold;
    finishes.frost.value = cold;
    const clock = steady ? 0 : time;
    fog.visible = cold > 0.005 && (solo < 0 || solo === 1);
    fog.material.uniforms.amount.value = Math.min(1, cold * 1.25);
    fog.material.uniforms.clock.value = clock;
    readout.visible = solo < 0 || solo === 4;
    readout.material.uniforms.temp.value = temperatureFor(cold);
    readout.material.uniforms.cold.value = cold;
    readout.material.uniforms.clock.value = clock;
    if (!steady) angle = (angle + dt * (1.5 + 14 * cold)) % (Math.PI * 2);
    fan.rotation.y = angle;
    // The rotor's object space spins, so it cannot share the section test.
    fan.visible = cutZ.value > COOLER.fan + 0.01;
    return !steady && Math.abs(cold - target) > 1e-4;
  }
  update({ effect: 0 }, { steady: true });
  return update;
}

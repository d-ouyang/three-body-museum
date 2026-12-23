import {
  AddEquation, BackSide, CustomBlending, DoubleSide, Mesh, OneFactor, PlaneGeometry, Quaternion,
  ShaderMaterial, SphereGeometry, Vector3, ZeroFactor
} from 'three';
import { DOME, EYE_NORMAL, LENSES } from './layout.mjs';
import { pulseAt } from './morse.mjs';

// Glow adds light without raising canvas alpha, so the CSS night sky behind the
// transparent canvas is tinted red instead of being covered.
const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};
const unpickable = () => {};

const vertex = /* glsl */`
  varying vec3 lp;
  void main() {
    lp = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

// Microwave sky seen through 3K glasses: an even dark red with no stars,
// slightly brighter toward the horizon, a faint planetarium graticule and a
// barely visible mottle. The whole dome dims and brightens as one.
const domeFragment = /* glsl */`
  varying vec3 lp;
  uniform float strength, pulse;
  float hash(vec3 v) { return fract(sin(dot(v, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  float noise(vec3 v) {
    vec3 i = floor(v), f = fract(v);
    f = f * f * (3. - 2. * f);
    float a = mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y);
    float b = mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y);
    return mix(a, b, f.z);
  }
  void main() {
    vec3 d = normalize(lp);
    float h = clamp(d.y, 0., 1.);
    float az = atan(d.z, d.x) / 6.2832 * 24.;
    float el = asin(h) / 1.5708 * 6.;
    float gx = abs(fract(az) - .5), gy = abs(fract(el) - .5);
    float grid = max(smoothstep(.47, .5, gx) * (1. - h), smoothstep(.46, .5, gy));
    float mottle = noise(d * 7.) * .6 + noise(d * 15.) * .4;
    vec3 c = vec3(.62, .07, .045) * (.42 + .58 * pow(1. - h, 1.4)) * (.86 + .28 * mottle);
    c += vec3(.55, .12, .08) * grid * .22;
    c += vec3(1., .32, .2) * exp(-h * 38.) * .5;
    gl_FragColor = vec4(c * strength * pulse * .9, 1.);
  }`;

const haloFragment = /* glsl */`
  varying vec3 lp;
  uniform float strength, pulse;
  void main() {
    float r = length(lp.xy) / .22;
    float g = exp(-r * r * 3.2) * .9 + exp(-r * r * 18.) * .6;
    gl_FragColor = vec4(vec3(1., .26, .14) * g * strength * pulse, 1.);
  }`;

function shader(fragmentShader, options) {
  return new ShaderMaterial({
    uniforms: { strength: { value: 0 }, pulse: { value: 1 } },
    vertexShader: vertex, fragmentShader, toneMapped: false, ...glow, ...options
  });
}

// 宇宙闪烁: a hemispherical microwave sky over the whole plinth and a red glow
// in front of each 3K lens, both following the Morse pulse. The dome is part of
// the room, so it stays with the root; the halos ride on the lens module and
// disappear once the section plane has cut the lenses away.
export function flickerEffects(probe) {
  const [, lensPart] = probe.parts;
  const cutZ = probe.section ?? { value: 9 };

  const dome = new Mesh(new SphereGeometry(DOME, 96, 36, 0, Math.PI * 2, 0, Math.PI / 2), shader(domeFragment, { side: BackSide }));
  dome.raycast = unpickable;
  dome.renderOrder = 1;
  probe.root.add(dome);

  const facing = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), EYE_NORMAL);
  const halos = LENSES.map(lens => {
    const halo = new Mesh(new PlaneGeometry(0.52, 0.52), shader(haloFragment, { side: DoubleSide }));
    halo.position.copy(lens).addScaledVector(EYE_NORMAL, 0.02);
    halo.quaternion.copy(facing);
    halo.raycast = unpickable;
    halo.renderOrder = 2;
    lensPart.add(halo);
    return halo;
  });

  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const pulse = pulseAt(time, steady);
    const on = v.effect > 0.005;
    dome.visible = on && solo < 0;
    dome.material.uniforms.strength.value = v.effect;
    dome.material.uniforms.pulse.value = pulse;
    for (const halo of halos) {
      halo.visible = on && (solo < 0 || solo === 1) && LENSES[0].z <= cutZ.value;
      halo.material.uniforms.strength.value = v.effect;
      halo.material.uniforms.pulse.value = pulse;
    }
  }
  update({ effect: 0 });
  return update;
}

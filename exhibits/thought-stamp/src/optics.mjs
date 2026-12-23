import {
  AddEquation, CustomBlending, DoubleSide, OneFactor, ShaderMaterial, ZeroFactor
} from 'three';

// Clinical-lab shading for the mental seal. All parts share one section
// plane: fragments with object-space z > cutZ are discarded, and model.pick()
// applies the identical test on the CPU. Back faces of solids only show
// through the cut, so they are painted as hatched section fill; back faces of
// thin shells (the hood) are lit as the hood's inner lining.
const vertex = /* glsl */`
  attribute vec3 alloy;
  attribute vec3 finish;
  varying vec3 p, n, o, tint, surface;
  void main() {
    p = position;
    o = normal;
    n = normalMatrix * normal;
    tint = alloy;
    surface = finish;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const fragment = /* glsl */`
  varying vec3 p, n, o, tint, surface;
  uniform float cutZ, chosen, clock, stamp, steady;
  const vec3 KEY = vec3(-.45, .7, .55);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 lamp(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.75, -.2, .5))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.1, .11, .14) + vec3(1., .97, .92) * key * .9 + vec3(.3, .55, .7) * fill * .4 + vec3(.35, .6, .9) * rim * .2;
  }
  float blade() {
    if (cutZ > 8. || abs(o.z) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .004), cutZ - p.z);
  }
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float kind = surface.z;
    vec3 c;
    if (!gl_FrontFacing && kind > .5) {
      float hatch = step(.5, fract((p.x - p.y) * 40.));
      c = mix(vec3(.36, .3, .32), vec3(.52, .42, .42), hatch * .55);
      if (surface.y > .5) c = mix(c, tint, .55);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = tint * (.3 + .38 * lit) * vec3(.92, .96, 1.);
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * lamp(normal);
      c += vec3(.95, .97, 1.) * surface.x * .55 * spot(r, KEY, 40.);
      c += vec3(.5, .7, .9) * surface.x * .12 * spot(r, vec3(.3, .2, 1.), 4.);
      if (surface.y > .01) c = mix(c, tint * 1.25, surface.y);
      if (kind > 1.5 && kind < 2.5) {
        float wave = steady > .5 ? .7 : .5 + .5 * sin(p.y * 70. - clock * 7.);
        vec3 hot = vec3(.62, .95, 1.) * (1.1 + .8 * wave);
        c = mix(c * .75 + vec3(.03, .06, .08), hot, stamp);
      }
      if (kind > 2.5) {
        vec3 armed = vec3(1., .2, .14) * 1.1;
        vec3 go = vec3(.35, 1., .5) * 1.4;
        c = mix(mix(c, armed, .65), go, stamp);
      }
    }
    c = mix(c, vec3(1., .62, .5), blade() * .8);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.22, .85, 1.) * chosen * (.06 + .55 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

// Glow adds light without raising canvas alpha, so the CSS backdrop behind
// the transparent canvas is brightened instead of being covered.
export const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};

const plainVertex = /* glsl */`
  varying vec3 lp, vn;
  void main() {
    lp = position;
    vn = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

// Faint brain-shaped outline: a fresnel rim, so the cloud reads as one organ.
const hullFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float cutZ, chosen, stamp;
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    float rim = pow(1. - abs(normalize(vn).z), 2.4);
    vec3 c = vec3(.25, .6, 1.) * (.04 + .42 * rim) * (1. - .3 * stamp);
    c += vec3(.22, .85, 1.) * chosen * (.04 + .35 * rim);
    gl_FragColor = vec4(c, 1.);
  }`;

// Projection cone from the pedestal lens, fading upward.
const beamFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float cutZ, base, height, chosen;
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    float t = clamp((lp.y - base) / height, 0., 1.);
    float facing = abs(normalize(vn).z);
    vec3 c = vec3(.3, .7, 1.) * (1. - t) * (.06 + .16 * facing) * (1. + chosen);
    gl_FragColor = vec4(c, 1.);
  }`;

// Neurons and synapses. Idle: cold twinkle with sparse red flashes where
// judgement points are found. Stamp: the locked region turns seal-red and
// pulses while the rest of the cloud dims.
const cloudVertex = /* glsl */`
  attribute float lock, seed;
  uniform float clock, steady, stamp, size, dpr;
  varying vec3 lp;
  varying float vLock, vSeed;
  void main() {
    lp = position;
    vLock = lock;
    vSeed = seed;
    gl_PointSize = size * dpr * (1. + lock * stamp * .8);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const cloudFragment = (points) => /* glsl */`
  uniform float cutZ, clock, steady, stamp, chosen, strength;
  varying vec3 lp;
  varying float vLock, vSeed;
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    ${points ? 'vec2 d = gl_PointCoord - .5; float dot2 = dot(d, d); if (dot2 > .25) discard; float soft = exp(-dot2 * 14.);' : 'float soft = 1.;'}
    float twinkle = steady > .5 ? .8 : .6 + .4 * sin(clock * 1.9 + vSeed * 60.);
    float f = fract(vSeed * 17.3 + clock * .21);
    float flash = steady > .5 ? 0. : step(.92, fract(vSeed * 53.7)) * smoothstep(0., .04, f) * (1. - smoothstep(.04, .3, f));
    vec3 cold = vec3(.5, .8, 1.) * twinkle;
    vec3 c = mix(cold, vec3(1., .3, .22) * 1.4, flash * (1. - stamp));
    float locked = vLock * stamp;
    float pulse = steady > .5 ? 1. : .8 + .2 * sin(clock * 6.5 - vLock * 4.);
    vec3 seal = mix(vec3(1., .16, .08), vec3(1., .62, .3), vLock * vLock * vLock) * 2.2 * pulse;
    c = mix(c * (1. - .6 * stamp), seal, smoothstep(0., .3, locked));
    c *= 1. + chosen * .6;
    gl_FragColor = vec4(c * soft * strength, 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, stamp = { value: 0 }, steady = { value: 0 }, dpr = { value: 1 };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutZ, clock, stamp, steady, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  function hull() {
    return new ShaderMaterial({
      uniforms: { cutZ, stamp, chosen: { value: 0 } },
      vertexShader: plainVertex, fragmentShader: hullFragment, side: DoubleSide, toneMapped: false, ...glow
    });
  }
  function beam(base, height) {
    return new ShaderMaterial({
      uniforms: { cutZ, base: { value: base }, height: { value: height }, chosen: { value: 0 } },
      vertexShader: plainVertex, fragmentShader: beamFragment, side: DoubleSide, toneMapped: false, ...glow
    });
  }
  function cloud(points) {
    return new ShaderMaterial({
      uniforms: {
        cutZ, clock, steady, stamp, dpr, chosen: { value: 0 },
        size: { value: 2.8 }, strength: { value: points ? 0.4 : 0.12 }
      },
      vertexShader: cloudVertex, fragmentShader: cloudFragment(points), toneMapped: false, ...glow
    });
  }
  return { cutZ, clock, stamp, steady, dpr, material, hull, beam, cloud };
}

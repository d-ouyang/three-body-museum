import { DoubleSide, ShaderMaterial } from 'three';

// Clinical orthographic shading for the pod. All parts share one section
// plane: fragments with object-space z > cutZ are discarded, and model.pick()
// applies the identical test on the CPU. Back faces of solids only show
// through the cut, so they are painted as hatched section fill; back faces of
// thin shells are lit as inner walls. `cold` (0–1) is the hibernation state
// driven by effects.mjs: blood in the lines turns to antifreeze, the sleeper
// pales, coils frost and status lamps go from amber to ice blue.
const NOISE = /* glsl */`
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
  float fbm(vec3 v) {
    float s = 0., a = .5;
    for (int k = 0; k < 4; k++) { s += a * noise(v); v = v * 2.03 + 7.1; a *= .5; }
    return s;
  }`;

const vertex = /* glsl */`
  attribute vec3 alloy;
  attribute vec3 finish;
  attribute float flow;
  varying vec3 p, n, o, tint, surface;
  varying float along;
  void main() {
    p = position;
    o = normal;
    n = normalMatrix * normal;
    tint = alloy;
    surface = finish;
    along = flow;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const fragment = /* glsl */`
  varying vec3 p, n, o, tint, surface;
  varying float along;
  uniform float cutZ, chosen, clock, cold, steady;
  const vec3 KEY = vec3(-.45, .7, .55);
  ${NOISE}
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 lab(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.75, -.2, .5))));
    float rim = pow(1. - max(0., normal.z), 3.);
    float sky = .5 + .5 * normal.y;
    return vec3(.12, .14, .17) + vec3(.16, .2, .24) * sky + vec3(1., .98, .95) * key * 1.0 + vec3(.3, .5, .62) * fill * .5 + vec3(.35, .65, .85) * rim * .25;
  }
  float blade() {
    if (cutZ > 8. || abs(o.z) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .004), cutZ - p.z);
  }
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float kind = surface.z;
    vec3 base = tint;
    if (kind > 1.5 && kind < 2.5) base = mix(vec3(.62, .05, .08), vec3(.42, .9, 1.), cold);
    if (kind > 2.5 && kind < 3.5) base = mix(tint, vec3(.72, .82, .94), cold * .85);
    vec3 c;
    if (!gl_FrontFacing && kind > .5) {
      float hatch = step(.5, fract((p.x - p.y) * 40.));
      c = mix(vec3(.3, .38, .46), vec3(.44, .54, .62), hatch * .55);
      if (kind > 1.5 && kind < 3.5) c = mix(c, base, .6);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = base * (.3 + .4 * lit) * vec3(.92, .96, 1.);
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = base * lab(normal);
      c += vec3(.92, .96, 1.) * surface.x * .55 * spot(r, KEY, 40.);
      c += vec3(.5, .7, .85) * surface.x * .1 * spot(r, vec3(.3, .2, 1.), 4.);
      if (surface.y > .01) c = mix(c, base * 1.15, surface.y);
      if (kind > 1.5 && kind < 2.5) {
        float pulse = steady > .5 ? .55 : .5 + .5 * sin(along * 34. - clock * 5.5);
        c += base * (.18 + .4 * pulse) * (.4 + .6 * cold);
      }
      if (kind > 3.5 && kind < 4.5) c = mix(vec3(1., .6, .26), vec3(.45, .9, 1.), cold) * 1.35;
      if (kind > 4.5) {
        float rime = smoothstep(.35, .7, fbm(p * 38.) + cold * .55 - .25) * cold;
        c = mix(c, vec3(.86, .94, 1.) * (.75 + .35 * max(0., normal.y)), rime);
      }
    }
    c = mix(c, vec3(.6, .9, 1.), blade() * .8);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.25, .85, 1.) * chosen * (.06 + .55 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

// Glass: fresnel-weighted transparency. Frost grows from the base of the
// glass upward as `frost` rises and leaves a clear crown to look through.
const glassVertex = /* glsl */`
  varying vec3 p, n;
  void main() {
    p = position;
    n = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const glassFragment = /* glsl */`
  varying vec3 p, n;
  uniform float cutZ, chosen, frost, gain, low, high;
  ${NOISE}
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float facing = abs(normal.z);
    float fres = pow(1. - facing, 3.);
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    float glint = pow(max(0., dot(r, normalize(vec3(-.45, .7, .55)))), 60.);
    vec3 c = vec3(.55, .78, .92) * (.35 + .5 * fres) + vec3(1.) * glint * .9;
    float a = .07 + .5 * fres + glint * .5;

    float h = clamp((p.y - low) / (high - low), 0., 1.);
    float grain = fbm(p * 22.);
    float vein = 1. - abs(noise(p * 46.) * 2. - 1.);
    float reach = frost * gain * .95 - h * 1.2 + (grain - .5) * .55;
    float cover = smoothstep(0., .1, reach);
    float crystal = pow(vein, 8.) * cover;
    vec3 ice = vec3(.8, .89, .96) * (.78 + .3 * grain) + vec3(.9, .97, 1.) * crystal * .35;
    c = mix(c, ice, cover * .85);
    a = mix(a, .36 + .3 * grain + .15 * crystal, cover);

    c += vec3(.25, .85, 1.) * chosen * (.1 + .6 * fres);
    a = max(a, chosen * .25);
    gl_FragColor = vec4(c, clamp(a, 0., .95));
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, cold = { value: 0 }, steady = { value: 0 }, frost = { value: 0 };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutZ, clock, cold, steady, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  function glass({ gain = 1, low = 0, high = 1 } = {}) {
    return new ShaderMaterial({
      uniforms: { cutZ, frost, chosen: { value: 0 }, gain: { value: gain }, low: { value: low }, high: { value: high } },
      vertexShader: glassVertex,
      fragmentShader: glassFragment,
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      toneMapped: false
    });
  }
  return { cutZ, clock, cold, steady, frost, material, glass };
}

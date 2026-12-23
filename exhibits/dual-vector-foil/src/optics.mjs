import {
  AddEquation, CustomBlending, DoubleSide, OneFactor, ShaderMaterial, ZeroFactor
} from 'three';
import { PLANE } from './layout.mjs';

// Every material shares one section plane: fragments with object-space
// z > cutZ are discarded, and model.pick() applies the same test on the CPU.
// The boat material also discards everything below the plane (part-local
// y < 0 once its sink offset is applied), again mirrored by pick().

// Glow adds light without raising canvas alpha, so the CSS sky behind the
// transparent canvas is brightened instead of being covered.
export const additive = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};

const kitVertex = /* glsl */`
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

const common = /* glsl */`
  const vec3 KEY = vec3(-.45, .7, .55);
  vec3 light(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.7, -.3, .5))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.08, .08, .12) + vec3(1., .95, .9) * key * .9 + vec3(.5, .4, .8) * fill * .35 + vec3(.55, .45, 1.) * rim * .2;
  }
  float blade(vec3 p, vec3 o, float cutZ) {
    if (cutZ > 8. || abs(o.z) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .004), cutZ - p.z);
  }
  vec3 hue(float t) { return .55 + .45 * cos(6.2832 * (vec3(0., .33, .67) + t)); }
`;

const kitFragment = /* glsl */`
  varying vec3 p, n, o, tint, surface;
  uniform float cutZ, chosen, sink, melt, clock;
  ${common}
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    float h = p.y - sink;
    if (melt > .5 && h < 0.) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    vec3 c;
    if (!gl_FrontFacing && surface.z > .5) {
      float hatch = step(.5, fract((p.x - p.y) * 60.));
      c = mix(vec3(.3, .34, .48), vec3(.44, .48, .64), hatch * .55);
      c = mix(c, tint, .35);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = tint * (.3 + .4 * lit);
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * light(normal);
      c += vec3(.9, .92, 1.) * surface.x * .55 * pow(max(0., dot(r, normalize(KEY))), 32.);
    }
    if (surface.y > .01) c = mix(c, tint * 1.25, surface.y);
    if (melt > .5) {
      float band = 1. - smoothstep(0., .045, h);
      c = mix(c, hue(p.x * 2.4 + p.z * 3. - clock * .25) * 1.5 + .25, band * .9);
    }
    c = mix(c, vec3(.75, .9, 1.), blade(p, o, cutZ) * .8);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.75, .6, 1.) * chosen * (.06 + .55 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

const plainVertex = /* glsl */`
  varying vec3 p, n, o;
  varying vec2 st;
  void main() {
    p = position;
    o = normal;
    st = uv;
    n = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

// The foil: self-luminous white card, faintly see-through (stars show as
// specks), brighter along its edges; `glow` dims as the field evaporates.
// A card without thickness has no section, so the foil ignores the cut.
const foilFragment = /* glsl */`
  varying vec3 p, n, o;
  varying vec2 st;
  uniform float cutZ, chosen, glow, clock;
  ${common}
  float hash(vec2 v) { v = fract(v * vec2(123.34, 456.21)); v += dot(v, v + 45.32); return fract(v.x * v.y); }
  void main() {
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    vec2 e = min(st, 1. - st);
    float edge = 1. - smoothstep(0., .07, min(e.x, e.y));
    vec2 g = st * vec2(70., 43.);
    float h = hash(floor(g));
    float speck = step(.965, h) * (1. - smoothstep(.04, .2, length(fract(g) - .5)));
    vec3 c = vec3(.86, .9, 1.) * (.8 + .2 * st.y) * glow;
    c = mix(c, vec3(.55, .62, .8), speck * (.25 + .4 * fract(h * 17.)));
    c += vec3(.4, .55, .8) * edge * .5 * glow;
    if (abs(o.z) < .5) c = vec3(.95, .98, 1.) * glow;
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.75, .6, 1.) * chosen * (.1 + .5 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

// The field membrane: an additive Fresnel glow with slow latitude shimmer.
const shellFragment = /* glsl */`
  varying vec3 p, n, o;
  varying vec2 st;
  uniform float cutZ, chosen, strength, clock;
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    float facing = abs(normalize(n).z);
    float shimmer = .65 + .35 * sin(st.y * 40. + st.x * 12. - clock * 1.6);
    float a = strength * (.07 + .75 * pow(1. - facing, 2.2)) * shimmer;
    vec3 c = vec3(.45, .78, 1.) * a + vec3(.75, .6, 1.) * chosen * .25 * (1. - facing);
    gl_FragColor = vec4(c, 1.);
  }`;

// The plane. Its top face carries the painting: a dark 2D space with a faint
// grid, ring-layered 2D planets, Starry-Night swirls and the boat's spill (a
// rainbow splash whose radius follows the sink depth, edged by an outward
// ripple). The rim fades out so the plane reads as unbounded.
const planeFragment = /* glsl */`
  varying vec3 p, n, o;
  varying vec2 st;
  uniform float cutZ, chosen, spill, flow, clock;
  uniform vec2 splash;
  ${common}
  float hash(vec2 v) { v = fract(v * vec2(123.34, 456.21)); v += dot(v, v + 45.32); return fract(v.x * v.y); }
  float noise(vec2 v) {
    vec2 i = floor(v), f = fract(v);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1.)), f.x), f.y);
  }
  float fbm(vec2 v) { return .55 * noise(v) + .3 * noise(v * 2.1 + 3.7) + .15 * noise(v * 4.3 + 9.1); }
  float line(float v, float w) { float d = abs(fract(v) - .5); return 1. - smoothstep(w, w + fwidth(v) * 1.5, .5 - d); }
  vec3 swirl(vec2 q, vec2 c, float R, float turn, vec3 deep, vec3 bright) {
    vec2 d = q - c;
    float r = length(d), t = r / R;
    if (t > 1.) return vec3(0.);
    float a = atan(d.y, d.x) + turn * (1. - t) * 3. - clock * flow * (1. - t);
    float stroke = .5 + .5 * sin(a * 2. + t * 34. + fbm(q * 11.) * 3.);
    float dab = noise(vec2(a * 9., t * 60.));
    vec3 col = mix(deep, bright, smoothstep(.4, .95, stroke) * (.6 + .4 * dab));
    col = mix(col, vec3(1., .9, .55), (1. - smoothstep(0., .2, t)) * .85);
    return col * (1. - smoothstep(.55, 1., t)) * .85;
  }
  vec3 planet(vec2 q, vec2 c, float R) {
    float t = length(q - c) / R;
    if (t > 1.) return vec3(0.);
    float fine = .8 + .2 * sin(t * 90. + fbm(q * 14.) * 4.);
    vec3 col = mix(vec3(.16, .12, .2), vec3(.78, .84, .92), smoothstep(.34, .42, t));
    col = mix(col, vec3(.16, .48, 1.), smoothstep(.74, .8, t));
    return col * fine * (1. - smoothstep(.9, 1., t) * .7) * .85;
  }
  vec3 painting(vec2 q) {
    vec3 col = vec3(.012, .02, .06) + vec3(.03, .04, .12) * fbm(q * 2.5);
    float grid = max(line(q.x / .15, .008), line(q.y / .15, .008));
    col += vec3(.12, .22, .42) * grid * .32;
    col += swirl(q, vec2(-.95, .62), .5, 1.2, vec3(.05, .12, .42), vec3(.35, .62, 1.));
    col += swirl(q, vec2(.92, -.72), .44, -1., vec3(.06, .16, .5), vec3(.5, .75, 1.));
    col += swirl(q, vec2(-.25, -.95), .3, 1.5, vec3(.1, .2, .5), vec3(.95, .85, .4)) * .9;
    vec3 pl = planet(q, vec2(-.72, -.42), .34);
    col = mix(col, pl, step(.001, dot(pl, pl)));
    vec2 d = (q - splash) * vec2(.78, 1.);
    float r = length(d), t = r / spill;
    float ang = atan(d.y, d.x);
    if (t < 1.) {
      float detail = fbm(vec2(ang * 3., r * 9.) + 4.) ;
      float rays = pow(.5 + .5 * sin(ang * 23. + detail * 6.), 3.);
      vec3 ink = hue(t * 2.6 + detail * .8 - clock * flow * .08) * (1.05 + .5 * rays);
      ink = mix(ink, vec3(1., .96, .88), (1. - smoothstep(0., .25, t)) * .55);
      float alpha = (1. - smoothstep(.82, 1., t)) * (.75 + .25 * detail);
      col = mix(col, ink, alpha);
    }
    float wave = exp(-pow((t - 1.04) * 14., 2.)) + .5 * exp(-pow((t - 1.18 - .04 * sin(clock * flow)) * 16., 2.));
    col += vec3(.5, .8, 1.) * wave * .6;
    return col;
  }
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    float r = length(p.xz);
    if (r > ${PLANE.fade[1].toFixed(3)}) discard;
    float fade = 1. - smoothstep(${PLANE.fade[0].toFixed(3)}, ${PLANE.fade[1].toFixed(3)}, r);
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    vec3 c;
    if (!gl_FrontFacing) {
      float hatch = step(.5, fract((p.x - p.y) * 60.));
      c = mix(vec3(.3, .34, .48), vec3(.44, .48, .64), hatch * .55);
    } else if (o.y > .5) {
      c = painting(p.xz);
    } else {
      c = vec3(.06, .08, .16) * light(normal) + vec3(.2, .4, .8) * .25;
    }
    c = mix(c, vec3(.75, .9, 1.), blade(p, o, cutZ) * .8);
    c += vec3(.75, .6, 1.) * chosen * .14;
    gl_FragColor = vec4(c, max(fade, .0));
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 };
  const make = (vertexShader, fragmentShader, uniforms, options = {}) => new ShaderMaterial({
    uniforms: { cutZ, clock, chosen: { value: 0 }, ...uniforms },
    vertexShader, fragmentShader, side: DoubleSide, toneMapped: false, ...options
  });
  return {
    cutZ, clock,
    kit: (melt = false) => make(kitVertex, kitFragment, { sink: { value: 0 }, melt: { value: melt ? 1 : 0 } }),
    foil: () => make(plainVertex, foilFragment, { glow: { value: 1 } }),
    shell: () => make(plainVertex, shellFragment, { strength: { value: 1 } }, additive),
    plane: splash => make(plainVertex, planeFragment, {
      spill: { value: 0.4 }, flow: { value: 0 }, splash: { value: splash }
    }, { transparent: true })
  };
}

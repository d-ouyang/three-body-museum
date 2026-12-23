import { DoubleSide, ShaderMaterial, Vector2 } from 'three';

// Dusk shading for the Gaillard Cut. Every material shares two clipping rules
// that model.pick() repeats on the CPU:
//   - the 4D section: fragments with object-space z > cutZ are discarded;
//   - the Guzheng slices: a slab mesh only keeps fragments with band.x <= y <= band.y.
const vertex = /* glsl */`
  varying vec3 p, n, o;
  #ifdef PARTS
    attribute vec3 alloy;
    attribute vec3 finish;
    varying vec3 tint, surface;
  #endif
  #ifdef WATER
    varying vec3 east, south;
  #endif
  void main() {
    p = position;
    o = normal;
    n = normalMatrix * normal;
    #ifdef PARTS
      tint = alloy;
      surface = finish;
    #endif
    #ifdef WATER
      east = normalMatrix * vec3(1., 0., 0.);
      south = normalMatrix * vec3(0., 0., 1.);
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const shared = /* glsl */`
  varying vec3 p, n, o;
  uniform float cutZ, chosen, clock, steady, slicing;
  uniform vec2 band;
  const vec3 KEY = vec3(-.5, .72, .48);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  float hash(vec2 v) {
    v = fract(v * vec2(123.34, 456.21));
    v += dot(v, v + 45.32);
    return fract(v.x * v.y);
  }
  vec3 dusk(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.65, .12, .55))));
    return vec3(.14, .13, .19) + vec3(.98, .78, .58) * key * .82 + vec3(.32, .42, .7) * fill * .42;
  }
  void clip() {
    if (p.z > cutZ + 1e-4) discard;
    if (p.y < band.x - 1e-4 || p.y > band.y + 1e-4) discard;
  }
  float blade() {
    if (cutZ > 8. || abs(o.z) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .004), cutZ - p.z);
  }
  float seam() {
    if (slicing < .001) return 0.;
    float e = 9.;
    if (band.x > -8.) e = min(e, p.y - band.x);
    if (band.y < 8.) e = min(e, band.y - p.y);
    return slicing * (1. - smoothstep(0., fwidth(p.y) * 1.5 + .0015, e));
  }
  vec3 finishColor(vec3 c, vec3 normal) {
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c = mix(c, vec3(.55, .85, 1.), blade() * .85);
    c = mix(c, vec3(1., .86, .58), seam() * .95);
    return c + vec3(.22, .85, 1.) * chosen * (.06 + .55 * f);
  }
`;

const ground = shared + /* glsl */`
  void main() {
    clip();
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float grain = hash(floor(p.xz * 110.));
    vec3 c;
    if (gl_FrontFacing && o.y > .05) {
      float flatness = smoothstep(.7, .93, o.y);
      vec3 clay = mix(vec3(.46, .27, .16), vec3(.6, .38, .21), grain);
      vec3 green = mix(vec3(.11, .23, .12), vec3(.17, .32, .16), grain);
      c = mix(clay, green, flatness);
      c = mix(c, vec3(.5, .48, .43), flatness * (1. - smoothstep(.004, .02, abs(p.y - .04))));
      c = mix(c, vec3(.12, .16, .15), smoothstep(0., -.05, p.y));
      c *= dusk(normal);
    } else {
      float stripe = .5 + .5 * sin(p.y * 38. + sin(p.x * 2.1 + p.z * 1.7) * 1.6);
      vec3 weathered = mix(vec3(.5, .3, .18), vec3(.62, .4, .23), stripe);
      vec3 shale = mix(vec3(.26, .29, .27), vec3(.35, .38, .33), stripe * .7 + grain * .3);
      vec3 basalt = mix(vec3(.15, .15, .18), vec3(.23, .23, .27), stripe * .6 + grain * .4);
      c = p.y > -.12 ? weathered : p.y > -.36 ? shale : basalt;
      c *= gl_FrontFacing ? dusk(normal) * .95 : vec3(.72, .72, .78);
    }
    gl_FragColor = vec4(finishColor(c, normal), 1.);
  }`;

const water = shared + /* glsl */`
  varying vec3 east, south;
  void main() {
    clip();
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    vec3 c;
    if (o.y > .5) {
      float t = steady > .5 ? 0. : clock;
      vec2 w = p.xz * vec2(9., 15.);
      float dx = .05 * sin(w.x + t * .9) + .03 * sin(w.x * .6 - w.y * .8 + t * 1.3);
      float dz = .05 * sin(w.y * .7 + t * .7) + .02 * sin(w.x * 1.7 + w.y * .4 - t);
      vec3 wave = normalize(normal + east * dx + south * dz);
      vec3 r = reflect(vec3(0., 0., -1.), wave);
      c = vec3(.04, .12, .15) + vec3(.08, .15, .19) * dusk(wave) * .7;
      c += vec3(1., .74, .48) * .55 * spot(r, KEY, 26.);
      c += vec3(.25, .35, .55) * .25 * spot(r, vec3(.3, .5, .8), 6.);
    } else {
      float depth = clamp(-p.y / .27, 0., 1.);
      c = mix(vec3(.08, .25, .29), vec3(.02, .07, .1), depth);
    }
    gl_FragColor = vec4(finishColor(c, normal), 1.);
  }`;

const ghost = shared + /* glsl */`
  void main() {
    clip();
    float depth = clamp(-p.y / .27, 0., 1.);
    vec3 c = mix(vec3(.22, .56, .66), vec3(.06, .2, .3), depth);
    float rim = 1. - smoothstep(0., .006, -p.y);
    gl_FragColor = vec4(c + vec3(.4, .7, .8) * rim * .5, .38 + .22 * depth);
  }`;

const parts = shared + /* glsl */`
  varying vec3 tint, surface;
  void main() {
    clip();
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    vec3 base = tint;
    if (surface.z > 1.5) {
      if (gl_FrontFacing) {
        float aa = fwidth(p.y) + .0008;
        base = mix(vec3(.46, .14, .11), vec3(.84, .84, .8), smoothstep(-.002 - aa, -.002 + aa, p.y));
        base = mix(base, tint, smoothstep(.016 - aa, .016 + aa, p.y));
      } else {
        base = vec3(.34, .35, .37);
      }
    }
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    vec3 c = base * dusk(normal);
    c += vec3(1., .82, .65) * surface.x * .45 * spot(r, KEY, 40.);
    if (surface.y > .01) c = mix(c, base * 1.15, surface.y);
    gl_FragColor = vec4(finishColor(c, normal), 1.);
  }`;

const shaders = { ground, water, ghost, parts };

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, steady = { value: 0 }, slicing = { value: 0 };
  const open = { value: new Vector2(-9, 9) };
  function material(kind, { chosen = { value: 0 }, band = open } = {}) {
    const see = kind === 'ghost';
    return new ShaderMaterial({
      defines: kind === 'parts' ? { PARTS: 1 } : kind === 'water' ? { WATER: 1 } : {},
      uniforms: { cutZ, clock, steady, slicing, chosen, band },
      vertexShader: vertex,
      fragmentShader: shaders[kind],
      side: DoubleSide,
      transparent: see,
      depthWrite: !see,
      toneMapped: false
    });
  }
  return { cutZ, clock, steady, slicing, material };
}

import { DoubleSide, ShaderMaterial, Vector3 } from 'three';
import { MONO, RAMP, RAMP_LENGTH, TUNNEL, lightPoints } from './layout.mjs';

const LIGHTS = lightPoints();

// Faint starlight shading for the Pluto monument. All parts share one section
// plane: fragments with object-space z > cutZ are discarded and model.pick()
// applies the same test on the CPU. Every surface is a closed solid, so back
// faces seen through the cut are painted as hatched section fill.
// `lamp` (the 「十万年灯」 switch) adds warm pools around the torch lamps that
// rake across the carved walls, lights the lamp glass, and sets the nitrogen
// ice of the landing field glinting under the stars.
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
  uniform float cutZ, chosen, clock, lamp, steady;
  uniform vec3 lights[${LIGHTS.length}];
  const vec3 KEY = vec3(-.45, .7, .55);
  float hash(vec2 v) {
    v = fract(v * vec2(123.34, 456.21));
    v += dot(v, v + 45.32);
    return fract(v.x * v.y);
  }
  float vnoise(vec2 x) {
    vec2 i = floor(x), f = fract(x);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
  }
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 starlight(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.7, -.3, .5))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.14, .16, .21) + vec3(.86, .9, 1.) * key * .9 + vec3(.3, .42, .66) * fill * .38 + vec3(.32, .48, .85) * rim * .2;
  }
  // Warm light from the lamps, falling off with distance; underground only
  // (plus the airlock inside the monolith).
  float torch(vec3 q) {
    float s = 0.;
    for (int i = 0; i < ${LIGHTS.length}; i++) {
      vec3 d = q - lights[i];
      s += .006 / (dot(d, d) + .006);
    }
    return s;
  }
  // Inside the hollow spaces only: airlock, ramp tube and tunnel vault, so
  // the outer walls stay in starlight.
  bool sheltered(vec3 q) {
    if (q.x > ${MONO.x[0].toFixed(3)} && q.x < ${MONO.x[1].toFixed(3)} && q.y > -.01 && q.y < ${MONO.cavity.toFixed(3)} && abs(q.z) < ${(MONO.z[1] - 0.01).toFixed(3)}) return true;
    vec2 r = vec2(q.x - ${RAMP.start[0].toFixed(3)}, q.y - ${RAMP.start[1].toFixed(3)});
    float u = (r.x - r.y) * .70711, v = (r.x + r.y) * .70711;
    if (u > -.01 && u < ${(RAMP_LENGTH + 0.05).toFixed(3)} && v > -.005 && v < ${(RAMP.height + 0.005).toFixed(3)} && abs(q.z) < ${(RAMP.inner + 0.005).toFixed(3)}) return true;
    if (q.x < ${(TUNNEL.x[0] - 0.01).toFixed(3)} || q.x > ${(TUNNEL.x[1] + 0.01).toFixed(3)} || q.y < ${(TUNNEL.floor - 0.01).toFixed(3)}) return false;
    float lift = max(0., q.y - ${TUNNEL.spring.toFixed(3)});
    return length(vec2(q.z, lift)) < ${(TUNNEL.inner + 0.008).toFixed(3)};
  }
  // Rows of incised characters on the inner tunnel walls; the script changes
  // along the tunnel (pictographs, cuneiform, seal script, Latin, ...).
  float glyph(vec3 q) {
    if (abs(q.z) > .203 || q.y < -.765 || q.y > -.575) return 0.;
    float era = floor((q.x + .3) * 2.6);
    float size = 95. + 25. * mod(era, 3.);
    vec2 g = vec2(q.x * size, q.y * size * .9);
    vec2 cell = floor(g), f = fract(g);
    if (mod(cell.y, 5.) > 3.5) return 0.;
    vec2 sub = floor(f * 3.);
    float stroke = step(.45, hash(sub + cell * 1.73 + era * 9.1));
    float box = step(.12, f.x) * step(f.x, .88) * step(.12, f.y) * step(f.y, .88);
    return stroke * box * step(.12, hash(cell + era));
  }
  vec3 surfaceColor(vec3 normal, inout float glints) {
    if (o.y < -.5) return vec3(.05, .055, .07);
    if (o.y < .5) {
      float band = fract(p.y * 42. + sin(p.x * 3.1 + p.z * 2.3) * .35);
      return mix(vec3(.16, .17, .21), vec3(.3, .31, .36), step(.55, band)) * (.7 + .3 * hash(floor(p.xz * 40.)));
    }
    vec2 d = vec2(p.x - .12, p.z + .05);
    float c = cos(.18), s = sin(.18);
    d = vec2(c * d.x - s * d.y, s * d.x + c * d.y);
    float field = length(d / vec2(1.62, .7));
    float stroke = step(.62, p.z) * step(p.x, .35) * step(p.z, .84);
    float ice = max(1. - smoothstep(.97, 1.03, field), stroke);
    float grain = hash(floor(p.xz * 90.));
    float relief = vnoise(p.xz * 5.) * .6 + vnoise(p.xz * 17.) * .4;
    vec3 terrain = mix(vec3(.05, .055, .07), vec3(.14, .24, .5), smoothstep(.42, .72, relief)) * (.8 + .2 * grain);
    vec3 snow = vec3(.86, .9, .97) * (.88 + .08 * vnoise(p.xz * 9.) + .04 * grain);
    vec2 cell = floor(p.xz * 150.);
    float h = hash(cell);
    float twinkle = steady > .5 ? .8 : .5 + .5 * sin(clock * (1.5 + 3. * h) + h * 40.);
    glints = ice * step(.988, h) * twinkle;
    return mix(terrain, snow, ice);
  }
  float blade() {
    if (cutZ > 8. || abs(o.z) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .004), cutZ - p.z);
  }
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float kind = surface.z;
    bool under = sheltered(p);
    float warm = under ? torch(p) * lamp : 0.;
    vec3 c;
    if (!gl_FrontFacing) {
      float hatch = step(.5, fract((p.x - p.y) * 40.));
      c = mix(vec3(.28, .33, .4), vec3(.4, .46, .54), hatch * .55);
      c = mix(c, tint, .3);
      c *= 1. + warm * .5;
    } else {
      vec3 base = tint;
      float glints = 0.;
      if (kind > 2.5 && kind < 3.5) base = surfaceColor(normal, glints);
      float marks = kind > 3.5 && kind < 4.5 ? glyph(p) : 0.;
      base *= 1. - .55 * marks;
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      vec3 light = starlight(normal) * (under ? .7 : 1.);
      float underMix = under ? .45 : 0.;
      c = base * light + vec3(.16, .2, .3) * base * underMix;
      c += vec3(.85, .9, 1.) * surface.x * .55 * spot(r, KEY, 40.);
      c += vec3(.4, .55, .8) * surface.x * .1 * spot(r, vec3(.3, .2, 1.), 4.);
      c += vec3(.14, .2, .34) * surface.x * pow(1. - max(0., normal.z), 2.2) * .35;
      c += base * vec3(1., .7, .38) * warm * 1.25 + vec3(.5, .34, .12) * marks * warm * .45;
      if (surface.y > .01) c = mix(c, tint * 1.15, surface.y);
      if (kind > 1.5 && kind < 2.5) {
        float flicker = steady > .5 ? 1. : .94 + .06 * sin(clock * 5.3 + p.x * 31.);
        c = mix(vec3(.16, .14, .11), vec3(1., .78, .45) * 1.6 * flicker, lamp);
      }
      c += vec3(.75, .88, 1.) * glints * (.35 + .9 * lamp);
    }
    c = mix(c, vec3(.62, .86, 1.), blade() * .8);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.4, .8, 1.) * chosen * (.06 + .55 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, lamp = { value: 0 }, steady = { value: 0 };
  const lights = { value: LIGHTS.map(l => new Vector3(...l)) };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutZ, clock, lamp, steady, lights, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { cutZ, clock, lamp, steady, material };
}


import { DoubleSide, ShaderMaterial } from 'three';
import { HEAD, HELMET } from './layout.mjs';

// Studio shading for the V-suit. All parts share one sagittal section plane:
// fragments with model-space -x > cut (the mannequin's right side) are
// discarded, and model.pick() applies the identical test on the CPU. Every body is closed, so back faces only
// show through the cut and are painted as hatched section fill.
//
// live (0–1) is the "enter game" switch. The visor shows a procedural
// Trisolaran sky; sensor dots light in the order stored in `order`, timed by
// `since` (seconds since the switch turned on); coolant tubes and cables
// carry pulses along their length.
const vertex = /* glsl */`
  attribute vec3 alloy;
  attribute vec3 finish;
  attribute float order;
  varying vec3 p, n, o, tint, surface;
  varying float seq;
  void main() {
    p = position;
    o = normal;
    n = normalMatrix * normal;
    tint = alloy;
    surface = finish;
    seq = order;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const f = v => v.toFixed(4);
const fragment = /* glsl */`
  varying vec3 p, n, o, tint, surface;
  varying float seq;
  uniform float cut, chosen, clock, live, steady, since;
  const vec3 HEAD = vec3(${f(HEAD.x)}, ${f(HEAD.y)}, ${f(HEAD.z)});
  const vec3 RADII = vec3(${f(HELMET.a)}, ${f(HELMET.b)}, ${f(HELMET.c)});
  const vec3 KEY = vec3(-.45, .7, .55);
  float hash(vec2 v) {
    v = fract(v * vec2(123.34, 456.21));
    v += dot(v, v + 45.32);
    return fract(v.x * v.y);
  }
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 studio(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.75, -.1, .5))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.09, .085, .1) + vec3(1., .93, .84) * key * .92 + vec3(.35, .5, .7) * fill * .4 + vec3(1., .55, .35) * rim * .2;
  }
  // The Trisolaran world inside the visor: dark wasteland, dawn glow on the
  // horizon, stars and three suns wandering at their chaotic pace.
  vec3 world(vec2 q) {
    float t = steady > .5 ? 9.4 : clock;
    float horizon = -.12 + .035 * sin(q.x * 5. + 1.) + .018 * sin(q.x * 13. + 2.);
    float up = q.y - horizon;
    vec3 c = mix(vec3(.36, .12, .05), vec3(.012, .016, .05), smoothstep(0., .5, up));
    vec2 g = floor(q * vec2(46., 70.));
    float h = hash(g);
    float twinkle = steady > .5 ? 1. : .6 + .4 * sin(t * 3. + h * 40.);
    c += vec3(.8, .85, 1.) * step(.965, h) * smoothstep(.12, .35, up) * twinkle * .7;
    c += vec3(1., .86, .7) * exp(-pow((q.x - .45) / .3, 2.)) * exp(-pow(up / .05, 2.)) * .8;
    float light = 0.;
    for (int i = 0; i < 3; i++) {
      float k = float(i);
      vec2 s = vec2(sin(t * (.23 + .09 * k) + k * 2.1) * 1.25, .04 + .3 * (.5 + .5 * sin(t * (.31 + .11 * k) + k * 1.7)));
      float r = .045 + .022 * k;
      vec3 col = k < .5 ? vec3(1., .96, .82) : k < 1.5 ? vec3(1., .66, .36) : vec3(.78, .88, 1.);
      float d = length((q - s) * vec2(1., 1.15));
      float above = smoothstep(-.01, .015, s.y - horizon + r * .5);
      c += col * (smoothstep(r, r * .7, d) * 1.6 + exp(-d * d / (r * r * 7.)) * .55) * above * smoothstep(-.005, .005, up);
      light += above * (s.y - horizon + .1);
    }
    if (up < 0.) {
      float depth = clamp(-up * 3.5, 0., 1.);
      c = mix(vec3(.2, .09, .04), vec3(.035, .018, .01), depth) * (.6 + .9 * clamp(light, 0., 1.));
      c += vec3(.1, .05, .02) * step(.9, hash(floor(q * vec2(90., 30.))));
    }
    c *= .9 + .1 * sin(q.y * 420.);
    return c;
  }
  float blade() {
    if (cut > 8. || abs(o.x) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.x) * 1.6, .003), cut + p.x);
  }
  void main() {
    if (-p.x > cut + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float kind = surface.z;
    float pace = steady > .5 ? 0. : clock;
    vec3 c;
    if (kind > 1.5 && kind < 2.5) {
      vec3 e = (p - HEAD) / RADII;
      vec2 q = vec2(atan(e.x, e.z), e.y);
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      vec3 glass = tint * studio(normal) + vec3(.9, .95, 1.) * .7 * spot(r, KEY, 40.) + vec3(.35, .5, .8) * .25 * spot(r, vec3(.5, .2, 1.), 3.);
      float inside = gl_FrontFacing ? 0. : 1.;
      vec3 screen = world(q) * (1.25 + inside * .2);
      c = mix(glass, screen + glass * .25 * (1. - inside), live);
      c = mix(c, vec3(.04, .05, .07) + glass * .2, inside * (1. - live));
    } else if (!gl_FrontFacing) {
      float hatch = step(.5, fract((p.z - p.y) * 70.));
      vec3 base = tint * .8 + vec3(.06, .065, .08);
      c = base * (.78 + .32 * hatch);
      if (kind > 2.5) c = mix(c, tint * 1.4, .5);
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * studio(normal);
      c += vec3(.95, .93, .9) * surface.x * .55 * spot(r, KEY, 30.);
      c += vec3(.55, .65, .85) * surface.x * .12 * spot(r, vec3(.3, .2, 1.), 4.);
      if (surface.y > .01) c = mix(c, tint * 1.2, surface.y);
      if (kind > 2.5 && kind < 3.5) {
        float arrive = steady > .5 ? 1. : smoothstep(seq * 2.4, seq * 2.4 + .3, since);
        float pulse = steady > .5 ? .9 : .62 + .38 * sin(seq * 46. - pace * 5.);
        c = mix(c, vec3(.4, .95, 1.) * 1.7 * pulse, live * arrive);
      } else if (kind > 3.5 && kind < 4.5) {
        float flow = steady > .5 ? .75 : .45 + .55 * pow(.5 + .5 * sin(seq * 38. - pace * 6.), 3.);
        c = mix(c, mix(vec3(.25, .7, 1.), vec3(.85, .97, 1.), flow) * (.7 + .8 * flow), live * .9);
      } else if (kind > 4.5 && kind < 5.5) {
        c = mix(tint * .35 + vec3(.25, .12, .03), tint * 1.6, live);
      } else if (kind > 5.5) {
        float pulse = steady > .5 ? 0. : smoothstep(.82, 1., fract(seq * 5. - pace * .9));
        c += (vec3(1., .55, .25) * pulse * 1.3 + vec3(.06, .03, .02)) * live;
      }
    }
    c = mix(c, vec3(1., .72, .45), blade() * .6);
    float rim = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.35, .9, 1.) * chosen * (.06 + .55 * rim);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cut = { value: 9 }, clock = { value: 0 }, live = { value: 0 }, steady = { value: 0 }, since = { value: 99 };
  function material() {
    return new ShaderMaterial({
      uniforms: { cut, clock, live, steady, since, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { cut, clock, live, steady, since, material };
}

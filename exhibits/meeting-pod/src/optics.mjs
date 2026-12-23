import { DoubleSide, ShaderMaterial } from 'three';

// Deep-space shading. Fragments with object-space z > cutZ are discarded;
// pick() repeats the same test. Back faces of solids become hatched caps.
// `link` (0–1) is the call state: cabin lamps brighten, the green porthole
// lamp comes on, and the yellow lamp can flash.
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
  uniform float cutZ, chosen, clock, link, warn, steady;
  const vec3 KEY = vec3(-.35, .62, .7);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 spaceLit(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.7, -.15, .35))));
    float rim = pow(1. - max(0., normal.z), 3.);
    float sky = .5 + .5 * normal.y;
    return vec3(.08, .1, .14) + vec3(.12, .16, .22) * sky + vec3(.95, .92, .84) * key * .95 + vec3(.28, .42, .58) * fill * .4 + vec3(.4, .62, .82) * rim * .28;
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
    vec3 c;
    if (!gl_FrontFacing && kind > .5) {
      float hatch = step(.5, fract((p.x - p.y) * 40.));
      c = mix(vec3(.28, .34, .42), vec3(.42, .5, .58), hatch * .55);
      if (kind > 1.5 && kind < 2.5) c = mix(c, vec3(.7, .78, .86), .45);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = base * (.28 + .38 * lit) * vec3(.9, .94, 1.);
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = base * spaceLit(normal);
      c += vec3(.92, .96, 1.) * surface.x * .5 * spot(r, KEY, 36.);
      c += vec3(.45, .62, .8) * surface.x * .12 * spot(r, vec3(.2, .15, 1.), 5.);
      if (kind > 1.5 && kind < 2.5) {
        float fres = pow(1. - max(0., normal.z), 2.2);
        vec3 env = mix(vec3(.04, .07, .12), vec3(.55, .72, .88), .5 + .5 * r.y);
        env += vec3(.9, .62, .28) * pow(max(0., r.x), 3.) * .35;
        env += vec3(.35, .7, 1.) * pow(max(0., -r.x), 2.) * .2;
        c = mix(env * .55, vec3(.78, .86, .94), .12 + .5 * fres);
        c += vec3(1.) * spot(r, KEY, 110.) * 1.35;
        c += vec3(.55, .78, 1.) * spot(r, vec3(.4, .2, 1.), 10.) * .35;
      }
      if (surface.y > .01 && kind < 3.5) c = mix(c, base * 1.12, surface.y);
      if (kind > 3.5 && kind < 4.5) {
        float pulse = steady > .5 ? .7 : .55 + .45 * sin(clock * 3.1);
        c = mix(vec3(.12, .18, .24), vec3(.62, .86, 1.), .25 + .75 * link) * (0.55 + 0.45 * pulse);
      }
      if (kind > 4.5 && kind < 5.5) c = mix(vec3(.08, .16, .1), vec3(.35, 1., .5), link) * (0.4 + 0.9 * link);
      if (kind > 5.5 && kind < 6.5) {
        float on = warn * link;
        c = mix(vec3(.18, .12, .05), vec3(1., .78, .22), on) * (0.35 + 1.05 * on);
      }
      if (kind > 6.5) c = vec3(.22, .06, .06);
    }
    c = mix(c, vec3(.55, .88, 1.), blade() * .8);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.45, .88, 1.) * chosen * (.06 + .55 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

const glassVertex = /* glsl */`
  varying vec3 p, n;
  void main() {
    p = position;
    n = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const glassFragment = /* glsl */`
  varying vec3 p, n;
  uniform float cutZ, chosen, link;
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float facing = abs(normal.z);
    float fres = pow(1. - facing, 3.);
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    float glint = pow(max(0., dot(r, normalize(vec3(-.35, .62, .7)))), 56.);
    vec3 c = vec3(.62, .82, .95) * (.28 + .5 * fres) + vec3(1.) * glint * .9;
    float a = .06 + .48 * fres + glint * .45;
    c += vec3(.95, .82, .45) * link * .08;
    c += vec3(.4, .86, 1.) * chosen * (.1 + .6 * fres);
    a = max(a, chosen * .25);
    gl_FragColor = vec4(c, clamp(a, 0., .92));
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, link = { value: 0 }, warn = { value: 0 }, steady = { value: 0 };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutZ, clock, link, warn, steady, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  function glass() {
    return new ShaderMaterial({
      uniforms: { cutZ, link, chosen: { value: 0 } },
      vertexShader: glassVertex,
      fragmentShader: glassFragment,
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      toneMapped: false
    });
  }
  return { cutZ, clock, link, warn, steady, material, glass };
}

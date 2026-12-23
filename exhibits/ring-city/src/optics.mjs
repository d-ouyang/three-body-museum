import { DoubleSide, ShaderMaterial } from 'three';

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
  uniform float cutZ, chosen, clock, siege, steady;
  const vec3 KEY = vec3(-.48, .64, .6);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 starlight(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.72, -.32, .42))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.07, .085, .12) + vec3(1., .95, .86) * key * .94 + vec3(.26, .4, .62) * fill * .4 + vec3(.3, .5, .85) * rim * .2;
  }
  float blade() {
    if (cutZ > 8. || abs(o.z) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .0035), cutZ - p.z);
  }
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float kind = surface.z;
    vec3 c;
    if (!gl_FrontFacing && kind > .5) {
      float hatch = step(.5, fract((p.x - p.y) * 42.));
      c = mix(vec3(.3, .4, .5), vec3(.44, .56, .66), hatch * .55);
      c = mix(c, tint, .28);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = tint * (.34 + .42 * lit) * vec3(1., .95, .86);
      if (surface.y > .01) c = mix(c, tint * 1.1, surface.y);
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * starlight(normal);
      c += vec3(.9, .93, 1.) * surface.x * .58 * spot(r, KEY, 36.);
      c += vec3(.5, .62, .8) * surface.x * .12 * spot(r, vec3(.3, .2, 1.), 4.);
      if (kind > 1.5 && kind < 2.5) {
        float pulse = steady > .5 ? .82 : .72 + .28 * sin(clock * 3.4 + p.x * 8. + p.y * 6.);
        c = mix(c, vec3(1., .78, .42) * (0.85 + .35 * pulse), siege);
      } else if (kind > 2.5 && kind < 3.5) {
        c = mix(c * .7, vec3(.55, .78, 1.) * 1.35, siege);
      } else if (kind > 3.5) {
        c = mix(c, tint * 1.15, .35 + .4 * siege);
      } else if (surface.y > .01) {
        c = mix(c, tint * 1.2, surface.y);
      }
    }
    c = mix(c, vec3(.55, .9, 1.), blade() * .85);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.22, .85, 1.) * chosen * (.06 + .55 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, siege = { value: 0 }, steady = { value: 0 };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutZ, clock, siege, steady, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { cutZ, clock, siege, steady, material };
}

import { DoubleSide, ShaderMaterial } from 'three';
import { SAIL } from './layout.mjs';

// Shared orthographic shading. Every part uses one section plane: fragments
// with object-space z > cutZ are discarded and model.pick() applies the same
// test on the CPU. Solid back faces only show through the cut and are painted
// as hatched section fill; thin shells show a lit inner wall. The sail film is
// displaced in the vertex shader by each blast (ripples in x only, so the cut
// test on z is unaffected).
const vertex = /* glsl */`
  attribute vec3 alloy;
  attribute vec3 finish;
  uniform float power, age, steady;
  varying vec3 p, n, o, tint, surface;
  void main() {
    p = position;
    o = normal;
    n = normalMatrix * normal;
    tint = alloy;
    surface = finish;
    vec3 q = position;
    if (finish.z > 1.5 && finish.z < 2.5) {
      float r = length(position.yz) / ${SAIL.radius.toFixed(2)};
      float bulge = (1. - r * r) * exp(-age * 2.4) * (1. - exp(-age * 18.));
      float ripple = sin(r * 26. - age * 15.) * exp(-age * 1.6) * smoothstep(0., .25, r) * smoothstep(1.02, .8, r);
      q.x += power * (.07 * bulge + .022 * ripple);
    }
    gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.);
  }`;

const fragment = /* glsl */`
  varying vec3 p, n, o, tint, surface;
  uniform float cutZ, chosen, clock, power, age, steady;
  const vec3 KEY = vec3(-.45, .62, .64);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 starlight(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.7, -.35, .45))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.07, .085, .12) + vec3(1., .95, .86) * key * .95 + vec3(.26, .4, .62) * fill * .42 + vec3(.3, .5, .85) * rim * .22;
  }
  float blade() {
    if (cutZ > 8. || abs(o.z) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .004), cutZ - p.z);
  }
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float kind = surface.z;
    float flash = power * exp(-age * 3.2) * (1. - exp(-age * 30.));
    vec3 c;
    if (kind > 1.5 && kind < 2.5) {
      // Sail film: a mirror membrane. The concave (aft) side catches each blast.
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      float side = abs(normal.z);
      vec3 sheen = mix(vec3(1., .86, .6), vec3(.72, .82, 1.), .5 + .5 * sin(length(p.yz) * 9. + normal.x * 3.));
      c = tint * starlight(normal) * .8 + sheen * .5 * spot(r, KEY, 18.) + sheen * .14 * pow(1. - side, 2.);
      float rr = length(p.yz) / ${SAIL.radius.toFixed(2)};
      float front = steady > .5 ? .55 : fract(age * .9);
      float wave = exp(-pow((rr - front) / .05, 2.)) * exp(-age * 1.2);
      vec3 blast = vec3(1., .62, .3);
      c += blast * flash * (gl_FrontFacing ? .35 : 1.1) * (.5 + .5 * (1. - rr));
      c += vec3(1., .85, .6) * wave * power * (gl_FrontFacing ? .25 : .55);
    } else if (!gl_FrontFacing && kind > .5) {
      float hatch = step(.5, fract((p.x - p.y) * 90.));
      c = mix(vec3(.3, .38, .48), vec3(.44, .54, .64), hatch * .55);
      c = mix(c, tint, kind > 2.5 ? .6 : .3);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = tint * (.36 + .42 * lit) * vec3(1., .95, .86);
      if (surface.y > .01) c = mix(c, tint * 1.1, surface.y);
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * starlight(normal);
      c += vec3(.9, .93, 1.) * surface.x * .6 * spot(r, KEY, 36.);
      c += vec3(.5, .62, .8) * surface.x * .12 * spot(r, vec3(.3, .2, 1.), 4.);
      if (surface.y > .01) c = mix(c, tint * 1.2, surface.y);
      if (kind > 2.5 && kind < 3.5) {
        float grain = fract(sin(dot(floor(p * 260.), vec3(12.9, 78.2, 37.7))) * 43758.5);
        c *= .92 + .1 * grain;
        float rim = pow(1. - max(0., normal.z), 2.);
        c += vec3(1., .72, .45) * flash * (.25 + .6 * rim);
      }
      if (kind > 3.5) c += tint * .18;
    }
    c = mix(c, vec3(.55, .9, 1.), blade() * .85);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.22, .85, 1.) * chosen * (.06 + .55 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, power = { value: 0 }, age = { value: 9 }, steady = { value: 0 };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutZ, clock, power, age, steady, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { cutZ, clock, power, age, steady, material };
}

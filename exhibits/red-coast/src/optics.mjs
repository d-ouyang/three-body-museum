import { DoubleSide, ShaderMaterial } from 'three';
import { CLAY } from './layout.mjs';

// Night-time orthographic shading for the Red Coast summit. Every material
// shares the same section plane: fragments with object-space z > cutZ are
// discarded, and model.pick() applies the identical test on the CPU.
const vertex = /* glsl */`
  varying vec3 p, n, o;
  #ifdef PARTS
    attribute vec3 alloy;
    attribute vec3 finish;
    varying vec3 tint, surface;
  #endif
  void main() {
    p = position;
    o = normal;
    n = normalMatrix * normal;
    #ifdef PARTS
      tint = alloy;
      surface = finish;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const shared = /* glsl */`
  varying vec3 p, n, o;
  uniform float cutZ, chosen, clock, emission, steady;
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  float hash(vec2 v) {
    v = fract(v * vec2(123.34, 456.21));
    v += dot(v, v + 45.32);
    return fract(v.x * v.y);
  }
  vec3 moon(vec3 normal) {
    float key = max(0., dot(normal, normalize(vec3(-.45, .78, .44))));
    float fill = max(0., dot(normal, normalize(vec3(.6, -.2, .55))));
    return vec3(.09, .11, .17) + vec3(.62, .7, .9) * key + vec3(.16, .12, .1) * fill;
  }
  float blade() {
    if (cutZ > 8. || abs(o.z) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .004), cutZ - p.z);
  }
  vec3 finishColor(vec3 c, vec3 normal) {
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c = mix(c, vec3(.55, .85, 1.), blade() * .85);
    return c + vec3(.22, .85, 1.) * chosen * (.06 + .55 * f);
  }
`;

const ground = shared + /* glsl */`
  const float CLAY = ${CLAY.toFixed(3)};
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float grain = hash(floor(p.xz * 90.));
    vec3 c;
    if (gl_FrontFacing && o.y > .55) {
      vec3 snow = mix(vec3(.5, .56, .66), vec3(.8, .85, .93), .65 + .35 * grain);
      vec3 forest = vec3(.13, .17, .18);
      c = mix(snow, forest, smoothstep(-.06, -.5, p.y) * .72);
      c *= moon(normal) * 1.05;
    } else {
      float band = .5 + .5 * sin(p.y * 46. + sin(p.x * 3.1 + p.z * 2.3) * 2.);
      vec3 clay = mix(vec3(.42, .29, .16), vec3(.56, .41, .23), band);
      vec3 rock = mix(vec3(.2, .21, .24), vec3(.33, .34, .37), band * .7 + grain * .3);
      c = p.y > -CLAY ? clay : rock;
      c = mix(c, vec3(.75, .8, .88), smoothstep(-.012, 0., p.y) * .7);
      c *= gl_FrontFacing ? moon(normal) * .95 : vec3(.72, .74, .8);
    }
    gl_FragColor = vec4(finishColor(c, normal), 1.);
  }`;

const parts = shared + /* glsl */`
  varying vec3 tint, surface;
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    vec3 c = tint * moon(normal);
    c += vec3(.7, .8, 1.) * surface.x * .55 * spot(r, vec3(-.4, .7, .5), 40.);
    if (surface.y > .01) c = mix(c, tint * 1.15, surface.y);
    if (surface.z > .5) {
      float blink = steady > .5 ? 1. : step(.42, fract(clock * 1.7));
      c = tint * (.3 + emission * blink * 1.9) + vec3(1., .75, .7) * emission * blink * .35;
    }
    gl_FragColor = vec4(finishColor(c, normal), 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, emission = { value: 0 }, steady = { value: 0 };
  function material(kind) {
    return new ShaderMaterial({
      defines: kind === 'ground' ? {} : { PARTS: 1 },
      uniforms: { cutZ, clock, emission, steady, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: kind === 'ground' ? ground : parts,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { cutZ, clock, emission, steady, material };
}

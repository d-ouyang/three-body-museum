import { DoubleSide, ShaderMaterial, Vector3 } from 'three';

// Orbital shading: warm sunlight from the upper left, blue earthshine from
// below. All parts share one section plane in their group frame: fragments
// with z > cutZ are discarded and model.pick() applies the same test on the
// CPU. A part body may spin about y (the terminal and counterweight rotate);
// `spin` turns the vertex back into the group frame before the cut test.
// Back faces of solids only show through the cut and are hatched; back faces
// of thin shells are lit as interiors.
const vertex = /* glsl */`
  attribute vec3 alloy;
  attribute vec3 finish;
  uniform float spin;
  varying vec3 p, n, o, tint, surface;
  vec3 turn(vec3 v) {
    float c = cos(spin), s = sin(spin);
    return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z);
  }
  void main() {
    p = turn(position);
    o = turn(normal);
    n = normalMatrix * normal;
    tint = alloy;
    surface = finish;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const fragment = /* glsl */`
  varying vec3 p, n, o, tint, surface;
  uniform float cutZ, chosen, lamp, litY;
  uniform vec3 signal;
  const vec3 SUN = vec3(-.55, .6, .58);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 light(vec3 normal) {
    float key = max(0., dot(normal, normalize(SUN)));
    float earth = max(0., dot(normal, normalize(vec3(.35, -.8, .45))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.07, .085, .12) + vec3(1., .94, .84) * key * .92 + vec3(.25, .48, .85) * earth * .5 + vec3(.3, .55, .9) * rim * .2;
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
    if (kind > 3.5) {
      c = tint * 1.25;
    } else if (kind > 2.5) {
      float level = surface.x < .5 ? signal.x : surface.x < 1.5 ? signal.y : signal.z;
      c = tint * (.16 + .1 * light(normal).r) + tint * level * 1.5;
    } else if (kind > 1.5) {
      float on = lamp * (1. - smoothstep(litY - .02, litY + .02, p.y));
      c = mix(vec3(.12, .2, .19) * light(normal) + vec3(.03, .06, .05), tint * 1.8, on);
    } else if (!gl_FrontFacing && kind > .5) {
      float hatch = step(.5, fract((p.x - p.y) * 40.));
      c = mix(vec3(.3, .38, .48), vec3(.44, .53, .63), hatch * .55);
      if (surface.y > .5) c = mix(c, tint, .55);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(SUN)));
      c = tint * (.3 + .4 * lit) * vec3(1., .95, .86);
      c = mix(c, vec3(1., .82, .56) * .8, surface.y * .7);
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * light(normal);
      c += vec3(.95, .93, .88) * surface.x * .55 * spot(r, SUN, 32.);
      c += vec3(.45, .62, .9) * surface.x * .12 * spot(r, vec3(.2, -.4, 1.), 4.);
      if (surface.y > .01) c = mix(c, tint * 1.2, surface.y);
    }
    c = mix(c, vec3(.6, .95, .85), blade() * .8);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.3, 1., .8) * chosen * (.06 + .5 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, lamp = { value: 0 }, litY = { value: -9 }, signal = { value: new Vector3() };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutZ, lamp, litY, signal, spin: { value: 0 }, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { cutZ, lamp, litY, signal, material };
}

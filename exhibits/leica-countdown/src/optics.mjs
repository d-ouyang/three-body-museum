import { DoubleSide, ShaderMaterial } from 'three';

// Darkroom orthographic shading for the Leica M2 & countdown film.
// Fragments with object-space z > cutZ are discarded; model.pick() uses the
// exact same test on the CPU. Solid backfaces render hatched section fill.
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
  uniform float cutZ, chosen, clock, develop, steady;
  const vec3 KEY = vec3(-.45, .68, .58);
  const vec3 SAFE = vec3(.75, .25, .45);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 darkroomLight(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float safe = max(0., dot(normal, normalize(SAFE)));
    float rim = pow(1. - max(0., normal.z), 2.8);
    vec3 warm = vec3(1., .93, .85) * key * .92;
    vec3 red = vec3(.85, .22, .16) * safe * (.28 + .26 * develop);
    return vec3(.08, .055, .055) + warm + red + vec3(.75, .3, .25) * rim * .2;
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
    if (!gl_FrontFacing && kind > .5) {
      float hatch = step(.5, fract((p.x - p.y) * 34.));
      c = mix(vec3(.28, .22, .22), vec3(.46, .34, .32), hatch * .6);
      if (surface.y > .5) c = mix(c, tint, .5);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = tint * (.32 + .42 * lit) * vec3(1., .9, .84);
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * darkroomLight(normal);
      c += vec3(1., .95, .9) * surface.x * .62 * spot(r, KEY, 38.);
      c += vec3(.95, .35, .26) * surface.x * (.12 + .16 * develop) * spot(r, SAFE, 12.);
      if (surface.y > .01) c = mix(c, tint * 1.25, surface.y);
      // Kind 2: optical glass tint
      if (kind > 1.5 && kind < 2.5) {
        float fres = pow(1. - clamp(abs(normal.z), 0., 1.), 2.2);
        c = mix(c, vec3(.42, .62, .78), .25 + .35 * fres);
      }
    }
    c = mix(c, vec3(1., .46, .36), blade() * .88);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.5);
    c += vec3(1., .42, .32) * chosen * (.07 + .52 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, develop = { value: 0 }, steady = { value: 0 };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutZ, clock, develop, steady, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { cutZ, clock, develop, steady, material };
}

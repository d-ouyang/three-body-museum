import { Color, DoubleSide, ShaderMaterial } from 'three';
import { INSIDE } from './layout.mjs';

// Orthographic shading for Asia One. Part meshes spin about the x axis while
// the section plane stays fixed, so the vertex shader turns positions and
// normals by the same `spin` angle as the mesh to get part-space coordinates;
// model.pick() applies the identical cut on the CPU in part space.
// Back faces of solids only show through the cut and are painted as hatched
// section fill. Fragments inside the cylinder are lit by the nearest of the
// three artificial suns once they are switched on.
const vertex = /* glsl */`
  attribute vec3 alloy;
  attribute vec3 finish;
  uniform float spin;
  varying vec3 p, n, o, tint, surface;
  vec3 turn(vec3 v) {
    float c = cos(spin), s = sin(spin);
    return vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z);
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
  uniform float cutZ, chosen, power, tone, lights, burn;
  uniform vec3 sunColor;
  const vec3 KEY = vec3(-.5, .62, .6);
  float hash(float v) { return fract(sin(v * 78.233) * 43758.5453); }
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 starlight(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.7, -.35, .45))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.08, .095, .13) + vec3(1., .95, .88) * key * .9 + vec3(.26, .4, .62) * fill * .42 + vec3(.3, .5, .85) * rim * .2;
  }
  float blade() {
    if (cutZ > 8. || abs(o.z) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .003), cutZ - p.z);
  }
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    float side = gl_FrontFacing ? 1. : -1.;
    vec3 normal = normalize(n) * side;
    vec3 own = normalize(o) * side;
    float kind = surface.z;
    float sun = power * tone;
    vec3 c;
    if (!gl_FrontFacing && kind > .5) {
      float hatch = step(.5, fract((p.x - p.y) * 110.));
      c = mix(vec3(.3, .4, .5), vec3(.44, .56, .66), hatch * .55);
      c = mix(c, tint, .3);
    } else {
      vec3 lit = starlight(normal);
      bool inside = length(p.yz) < ${INSIDE.radius} && abs(p.x) < ${INSIDE.half};
      if (inside) {
        vec3 toSun = vec3(clamp(floor(p.x + .5), -1., 1.) - p.x, -p.y, -p.z);
        float lam = max(0., dot(own, normalize(toSun)));
        lit = lit * (1. - .62 * power) + sunColor * sun * (.32 + 1.05 * lam);
      }
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * lit;
      c += vec3(.9, .93, 1.) * surface.x * .5 * spot(r, KEY, 36.) * (inside ? 1. - .7 * power : 1.);
      if (kind > 1.5 && kind < 2.5) {
        c = mix(c, sunColor * (1.05 + .75 * tone), power);
      } else if (kind > 2.5 && kind < 3.5) {
        float on = smoothstep(surface.y - .04, surface.y + .04, lights) * power;
        c = mix(c, vec3(1., .8, .5) * (surface.y < .07 ? .7 : 1.15), on * .85);
      } else if (kind > 3.5 && kind < 4.5) {
        c = mix(c * .6, vec3(.55, .78, 1.) * 1.7, burn);
      } else if (kind > 4.5) {
        float speck = step(.55, hash(floor(p.x * 90.) + floor(atan(p.z, p.y) * 60.) * 17.));
        vec3 day = sunColor * tone * .9 + vec3(1., .8, .5) * lights * speck;
        c = mix(c * .55, day, power * .92);
      } else if (surface.y > .01) {
        c = mix(c, tint * 1.2, surface.y);
      }
    }
    c = mix(c, vec3(.55, .9, 1.), blade() * .85);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.22, .85, 1.) * chosen * (.06 + .55 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

// Shared light state: one spin for the rotating cylinder, a fixed zero spin
// for the floating suns, and the day/night uniforms set by model.pose().
export function optics() {
  const shared = {
    power: { value: 0 }, tone: { value: 1 }, lights: { value: 0 }, burn: { value: 0 },
    sunColor: { value: new Color(1, .95, .82) }
  };
  const spin = { value: 0 }, still = { value: 0 };
  function material({ rotating = true } = {}) {
    return new ShaderMaterial({
      uniforms: { ...shared, spin: rotating ? spin : still, cutZ: { value: 9 }, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { ...shared, spin, material };
}

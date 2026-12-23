import { DoubleSide, ShaderMaterial } from 'three';

// Predawn shading for the cradle chain. All parts share one section plane:
// fragments with object-space z > cutZ are discarded, and model.pick()
// applies the identical test on the CPU. Back faces of solids show as
// hatched section fill; thin shells light their inner walls.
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
  uniform float cutZ, chosen, clock, halt, steady;
  const vec3 KEY = vec3(-.42, .7, .58);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 lamp(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.7, -.28, .48))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.08, .09, .12) + vec3(1., .94, .86) * key * .92 + vec3(.28, .38, .55) * fill * .4 + vec3(.45, .28, .22) * rim * .18;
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
      float hatch = step(.5, fract((p.x - p.y) * 38.));
      c = mix(vec3(.28, .26, .24), vec3(.46, .4, .34), hatch * .55);
      if (surface.y > .5) c = mix(c, tint, .55);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = tint * (.32 + .4 * lit) * vec3(1., .96, .9);
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * lamp(normal);
      c += vec3(.95, .96, 1.) * surface.x * .55 * spot(r, KEY, 38.);
      c += vec3(.55, .6, .75) * surface.x * .1 * spot(r, vec3(.3, .2, 1.), 4.);
      if (surface.y > .01) c = mix(c, tint * 1.22, surface.y);
      if (kind > 1.5 && kind < 2.5) {
        float pulse = steady > .5 ? .75 : .55 + .45 * sin(clock * 6.2);
        vec3 live = vec3(.2, .95, .5) * (1.05 + .35 * pulse);
        vec3 dead = vec3(1., .18, .12) * 1.25;
        c = mix(live, dead, halt);
      }
      if (kind > 2.5 && kind < 3.5) {
        float scan = steady > .5 ? .5 : .5 + .5 * sin(p.y * 40. - clock * 3.);
        c = mix(c, vec3(.08, .22, .16) + vec3(.15, .55, .32) * scan * .25, .45);
        c = mix(c, vec3(.28, .05, .04), halt * .55);
      }
      if (kind > 3.5) {
        float glow = steady > .5 ? .85 : .7 + .3 * sin(clock * 1.6);
        c = mix(c, vec3(1., .82, .4) * (1.1 + .25 * glow), .55);
        c = mix(c, vec3(.7, .12, .08), halt * .7);
      }
    }
    c = mix(c, vec3(1., .55, .38), blade() * .82);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.22, .85, 1.) * chosen * (.06 + .55 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, halt = { value: 0 }, steady = { value: 0 };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutZ, clock, halt, steady, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { cutZ, clock, halt, steady, material };
}

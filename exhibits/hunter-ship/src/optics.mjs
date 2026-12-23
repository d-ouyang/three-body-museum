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
  uniform float cutZ, chosen, clock, tomb, steady, lights;
  const vec3 KEY = vec3(-.48, .64, .58);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 starlight(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.7, -.32, .42))));
    float rim = pow(1. - max(0., normal.z), 3.);
    vec3 live = vec3(.07, .085, .12) + vec3(1., .95, .86) * key * .92
      + vec3(.26, .4, .62) * fill * .4 + vec3(.3, .5, .85) * rim * .22;
    vec3 dead = vec3(.03, .035, .05) + vec3(.35, .55, 1.) * key * .28
      + vec3(.85, .28, .22) * fill * .22 + vec3(.2, .25, .45) * rim * .18;
    return mix(live, dead, tomb);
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
    if (!gl_FrontFacing && kind > .5 && kind < 3.5) {
      float hatch = step(.5, fract((p.x - p.y) * 34.));
      c = mix(vec3(.28, .36, .44), vec3(.4, .5, .58), hatch * .55);
      if (surface.y > .5) c = mix(c, tint, .55);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = tint * (.32 + .4 * lit) * vec3(1., .95, .86);
      if (surface.y > .01) c = mix(c, tint * 1.1, surface.y);
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * starlight(normal);
      c += vec3(.9, .93, 1.) * surface.x * .55 * spot(r, KEY, 36.);
      c += vec3(.5, .62, .8) * surface.x * .12 * spot(r, vec3(.3, .2, 1.), 4.);
      if (kind > 3.5 && kind < 4.5) {
        c = mix(c, tint * 1.15, .45);
        c += vec3(.4, .75, 1.) * .18;
      }
      if (surface.y > .01 && kind < 1.5) c = mix(c, tint * 1.18, surface.y);
      if (kind > 1.5 && kind < 2.5) {
        float on = lights * (1. - tomb);
        float pulse = steady > .5 ? .7 : .55 + .45 * sin(clock * 3. + surface.y * 8.);
        c = mix(c * .45, tint * (0.4 + 1.1 * pulse), on);
      }
      if (kind > 2.5 && kind < 3.5) c = mix(c, vec3(.55, .82, 1.) * 1.4, (1. - tomb) * .95);
      if (kind > 4.5) {
        float wave = steady > .5 ? .6 : .5 + .5 * sin(clock * 2.4 + p.y * 10.);
        c = mix(c, tint * (1.05 + .25 * wave), .55 * (1. - tomb * .7));
      }
    }
    c = mix(c, vec3(.22, .28, .42), tomb * .35);
    c.r = mix(c.r, c.r * .72 + c.b * .18, tomb * .45);
    c.b = mix(c.b, c.b * .78 + c.r * .12, tomb * .35);
    c = mix(c, vec3(.55, .9, 1.), blade() * .85);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.22, .85, 1.) * chosen * (.06 + .55 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, tomb = { value: 0 };
  const steady = { value: 0 }, lights = { value: 1 };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutZ, clock, tomb, steady, lights, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { cutZ, clock, tomb, steady, lights, material };
}

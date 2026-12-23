import { DoubleSide, ShaderMaterial } from 'three';

// Underground-city orthographic shading. Fragments with object-space z > cutZ
// are discarded; pick() applies the same test. Back faces of solids show as
// hatched section fill. `wake` lights information surfaces in sequence.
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
  uniform float cutZ, chosen, clock, wake, steady;
  const vec3 KEY = vec3(-.42, .72, .52);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 cityLight(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.7, -.25, .55))));
    float rim = pow(1. - max(0., normal.z), 3.);
    float sky = .5 + .5 * normal.y;
    return vec3(.1, .14, .18) + vec3(.18, .28, .38) * sky + vec3(1., .96, .88) * key * 1.02 + vec3(.35, .55, .72) * fill * .48 + vec3(.45, .7, .9) * rim * .22;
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
      float hatch = step(.5, fract((p.x - p.y) * 38.));
      c = mix(vec3(.28, .36, .42), vec3(.42, .52, .58), hatch * .55);
      if (kind > 1.5) c = mix(c, base, .45);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = base * (.32 + .4 * lit) * vec3(.94, .97, 1.);
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = base * cityLight(normal);
      c += vec3(.92, .96, 1.) * surface.x * .5 * spot(r, KEY, 38.);
      c += vec3(.5, .7, .88) * surface.x * .1 * spot(r, vec3(.3, .2, 1.), 4.);
      if (surface.y > .01) c = mix(c, base * 1.12, surface.y * .35);
      if (kind > 1.5 && kind < 2.5) {
        float order = clamp((p.y + 1.2) / 2.8, 0., 1.);
        float lit = smoothstep(order - .18, order + .08, wake);
        float pulse = steady > .5 ? .72 : .62 + .38 * sin(clock * 2.4 + p.x * 9. + p.z * 7.);
        vec3 glow = mix(vec3(.22, .18, .12), vec3(1., .84, .5), lit) * (0.45 + pulse * lit);
        c = mix(c * .5, glow, .35 + .65 * lit);
      }
      if (kind > 2.5) {
        c *= vec3(.85, 1.05, .88);
        c += vec3(.04, .1, .05) * (.4 + .3 * max(0., normal.y));
      }
    }
    c = mix(c, vec3(.55, .88, 1.), blade() * .82);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.25, .85, 1.) * chosen * (.06 + .55 * f);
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
  uniform float cutZ, chosen, wake;
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float facing = abs(normal.z);
    float fres = pow(1. - facing, 3.);
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    float glint = pow(max(0., dot(r, normalize(vec3(-.42, .72, .52)))), 56.);
    vec3 c = vec3(.55, .78, .92) * (.32 + .5 * fres) + vec3(1.) * glint * .85;
    c += vec3(1., .78, .42) * wake * .18;
    float a = .1 + .48 * fres + glint * .45 + wake * .08;
    c += vec3(.25, .85, 1.) * chosen * (.1 + .6 * fres);
    a = max(a, chosen * .25);
    gl_FragColor = vec4(c, clamp(a, 0., .95));
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, wake = { value: 0 }, steady = { value: 0 };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutZ, clock, wake, steady, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  function glass() {
    return new ShaderMaterial({
      uniforms: { cutZ, wake, chosen: { value: 0 } },
      vertexShader: glassVertex,
      fragmentShader: glassFragment,
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      toneMapped: false
    });
  }
  return { cutZ, clock, wake, steady, material, glass };
}

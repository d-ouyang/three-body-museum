import { DoubleSide, ShaderMaterial } from 'three';

// Deep-space orthographic shading for the Halo. All parts share one section
// plane: fragments with object-space z > cutZ are discarded, and model.pick()
// applies the identical test on the CPU. Back faces of solids only show
// through the cut, so they are painted as hatched section fill; back faces of
// thin shells are lit as cabin interior walls.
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
  uniform float cutZ, chosen, clock, warp, steady;
  const vec3 KEY = vec3(-.5, .62, .6);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 starlight(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.7, -.35, .45))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.075, .09, .125) + vec3(1., .95, .86) * key * .95 + vec3(.26, .4, .62) * fill * .42 + vec3(.3, .5, .85) * rim * .22;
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
      float hatch = step(.5, fract((p.x - p.y) * 36.));
      c = mix(vec3(.3, .4, .5), vec3(.42, .54, .64), hatch * .55);
      if (surface.y > .5) c = mix(c, tint, .55);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = tint * (.34 + .42 * lit) * vec3(1., .95, .86);
      if (surface.y > .01) c = mix(c, tint * 1.1, surface.y);
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * starlight(normal);
      c += vec3(.9, .93, 1.) * surface.x * .6 * spot(r, KEY, 36.);
      c += vec3(.5, .62, .8) * surface.x * .12 * spot(r, vec3(.3, .2, 1.), 4.);
      if (surface.y > .01) c = mix(c, tint * 1.2, surface.y);
      if (kind > 1.5 && kind < 2.5) {
        float a = atan(p.z, p.y);
        float wave = steady > .5 ? .65 : .5 + .5 * sin(a * 6. - clock * 4.5);
        vec3 hot = vec3(.72, .95, 1.) * (1.15 + .75 * wave);
        c = mix(c * .7 + vec3(.04, .1, .14), hot, warp);
      }
      if (kind > 2.5) c = mix(c, vec3(.6, .82, 1.) * 1.45, 1. - warp);
    }
    c = mix(c, vec3(.55, .9, 1.), blade() * .85);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.22, .85, 1.) * chosen * (.06 + .55 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, warp = { value: 0 }, steady = { value: 0 };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutZ, clock, warp, steady, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { cutZ, clock, warp, steady, material };
}

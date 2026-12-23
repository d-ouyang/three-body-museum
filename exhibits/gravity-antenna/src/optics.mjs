import { DoubleSide, ShaderMaterial } from 'three';

// Low sun over the North China plain. Same section contract as the other
// exhibits: fragments with object-space z > cutZ are discarded, and pick()
// repeats that test. Solids show hatched caps; the mirror shell shows a
// brighter interior wall when the cut opens it.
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
  uniform float cutZ, chosen, clock, broadcast, steady;
  const vec3 SUN = vec3(-.42, .38, .72);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 daylight(vec3 normal) {
    float key = max(0., dot(normal, normalize(SUN)));
    float fill = max(0., dot(normal, normalize(vec3(.55, .15, -.4))));
    float sky = max(0., normal.y);
    return vec3(.16, .14, .12) + vec3(1., .78, .48) * key * .92 + vec3(.35, .42, .5) * fill * .28 + vec3(.45, .58, .72) * sky * .22;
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
      float hatch = step(.5, fract((p.x + p.y) * 28.));
      c = mix(vec3(.28, .24, .2), vec3(.42, .36, .28), hatch * .55);
      if (surface.y > .5) c = mix(c, tint, .45);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(SUN)));
      c = tint * (.28 + .4 * lit) * vec3(1., .92, .82);
    } else {
      vec3 view = vec3(0., 0., 1.);
      vec3 r = reflect(-view, normal);
      c = tint * daylight(normal);
      c += vec3(1., .93, .78) * surface.x * .75 * spot(r, SUN, 48.);
      c += vec3(.55, .7, .85) * surface.x * .18 * spot(r, vec3(.2, .6, .5), 6.);
      if (kind > 1.05 && kind < 1.5) {
        float sky = clamp(r.y * .65 + .35, 0., 1.);
        vec3 mirrored = mix(vec3(.42, .5, .32), vec3(.55, .7, .86), sky);
        mirrored = mix(mirrored, vec3(.95, .78, .52), pow(max(0., r.y), 8.) * .15);
        c = mix(c * .35, mirrored, .78);
        c += vec3(1., .9, .72) * spot(r, SUN, 90.) * .55;
      }
      if (surface.y > .01 && kind < 2.5) c = mix(c, tint * 1.15, surface.y * .65);
      if (kind > 1.5 && kind < 2.5) {
        float wave = steady > .5 ? .7 : .5 + .5 * sin(p.x * 18. - clock * 7.);
        vec3 hot = vec3(.55, .92, 1.) * (1.05 + .8 * wave);
        c = mix(c * .75 + tint * .2, hot, broadcast);
      }
      if (kind > 2.8) {
        float grass = .9 + .1 * sin(p.x * 9. + p.z * 7.);
        c *= grass;
      }
    }
    c = mix(c, vec3(.75, .92, 1.), blade() * .8);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.4);
    c += vec3(.45, .88, 1.) * chosen * (.05 + .5 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, broadcast = { value: 0 }, steady = { value: 0 };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutZ, clock, broadcast, steady, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { cutZ, clock, broadcast, steady, material };
}

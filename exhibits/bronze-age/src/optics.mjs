import { DoubleSide, ShaderMaterial } from 'three';

// Warm-lit orthographic shading for Bronze Age. All parts share one section
// plane: fragments with object-space z < cutZ are discarded, and model.pick()
// applies the identical test on the CPU. Back faces of solids only show
// through the cut, so they are painted as hatched section fill; back faces of
// thin shells are lit as interior walls. `lights` (0–1) switches the deck
// windows on in order of their level; `burn` lights the nozzle throats.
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
  uniform float cutZ, chosen, clock, lights, burn, steady;
  const vec3 KEY = vec3(-.55, .66, .52);
  const vec3 WARM = vec3(1., .74, .42);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 ambient(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.45, -.55, .7))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.11, .11, .13) + vec3(1., .93, .82) * key * .9 + vec3(.34, .44, .6) * fill * .55 + vec3(.45, .6, .85) * rim * .2;
  }
  float blade() {
    if (cutZ < -8. || abs(o.z) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .004), p.z - cutZ);
  }
  void main() {
    if (p.z < cutZ - 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float kind = surface.z;
    bool solid = kind > .5 && kind < 3.5;
    vec3 c;
    if (!gl_FrontFacing && solid) {
      float hatch = step(.5, fract((p.x - p.y) * 40.));
      c = mix(vec3(.4, .29, .19), vec3(.6, .45, .29), hatch * .6);
      if (surface.y > .5 && kind < 1.5) c = mix(c, tint, .5);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = tint * (.3 + .4 * lit) * vec3(1., .9, .78) + WARM * lights * .08;
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * ambient(normal);
      c += vec3(1., .9, .75) * surface.x * .55 * spot(r, KEY, 30.);
      c += vec3(.4, .55, .8) * surface.x * .1 * spot(r, vec3(.3, .2, 1.), 4.);
      if (kind < 1.5 && surface.y > .01) c = mix(c, tint * 1.2, surface.y);
      if (kind > .5 && kind < 1.5) {
        // Plate seams on reflective hull metal.
        float g = abs(fract(p.x * 6. + .5) - .5) / max(fwidth(p.x * 6.), 1e-5);
        c *= 1. - .14 * (1. - clamp(g, 0., 1.)) * step(.4, surface.x) * (1. - surface.y);
      }
      if (kind > 1.5 && kind < 2.5) {
        float level = surface.y;
        float wave = steady > .5 ? 1. : .93 + .07 * sin(clock * 3. + p.x * 9.);
        float on = smoothstep(level, level + .1, lights * 1.12);
        vec3 dark = vec3(.06, .07, .09) + vec3(.5, .6, .75) * .35 * spot(r, KEY, 12.);
        c = mix(dark, WARM * 1.35 * wave, on);
      }
      if (kind > 2.5 && kind < 3.5) c = mix(vec3(.12, .09, .07), vec3(1., .8, .55) * 1.6, burn);
      if (kind > 3.5) {
        float rim = pow(1. - abs(normal.z), 2.);
        c = c * .7 + vec3(.5, .7, .8) * rim * .25 + WARM * lights * .35;
      }
    }
    c = mix(c, vec3(1., .8, .5), blade() * .8);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(1., .75, .38) * chosen * (.05 + .5 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cutZ = { value: -9 }, clock = { value: 0 }, lights = { value: 0 }, burn = { value: 0 }, steady = { value: 0 };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutZ, clock, lights, burn, steady, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { cutZ, clock, lights, burn, steady, material };
}

import { DoubleSide, ShaderMaterial } from 'three';

// Night shading for the diorama. All parts share one section plane: fragments
// with model-space z > cutZ are discarded and model.pick() applies the same
// test on the CPU. Back faces of solids only show through the cut, so they are
// painted as hatched section fill; back faces of thin shells (dishes, horns,
// strap) are lit as ordinary inner surfaces. While the universe flickers the
// red sky lights every upward face, and the 3K lenses glow in step.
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
  uniform float cutZ, chosen, clock, effect, pulse, steady;
  const vec3 KEY = vec3(-.45, .7, .55);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  float hash(vec2 v) {
    v = fract(v * vec2(123.34, 456.21));
    v += dot(v, v + 45.32);
    return fract(v.x * v.y);
  }
  vec3 night(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.7, -.2, .5))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.07, .08, .11) + vec3(.84, .88, 1.) * key * .88 + vec3(.3, .36, .52) * fill * .36 + vec3(.36, .5, .82) * rim * .18;
  }
  float blade() {
    if (cutZ > 8. || abs(o.z) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .004), cutZ - p.z);
  }
  // Satellite terminal: a flat green trace that turns red and grows irregular
  // spikes while the background radiation flickers.
  vec3 terminal() {
    float cy = tint.x, span = tint.y;
    vec3 c = vec3(.015, .03, .035);
    if (o.z < .5) return vec3(.05, .055, .06);
    float grid = step(.92, fract(p.x * 220.)) + step(.9, fract((p.y - cy) / span * 2.5));
    c += vec3(.02, .07, .06) * min(grid, 1.);
    float x = p.x * 90. - (steady > .5 ? 0. : clock * 2.4);
    float cell = floor(x), f = fract(x);
    float peak = (.3 + .7 * step(.45, hash(vec2(cell, 3.)))) * pow(max(0., 1. - abs(f - .5) * 2.6), 3.);
    float y = cy - span * .3 + effect * peak * span * 1.05;
    float w = max(fwidth(p.y) * 1.3, span * .05);
    float line = 1. - smoothstep(w * .5, w, abs(p.y - y));
    vec3 ink = mix(vec3(.3, 1., .5), vec3(1., .26, .18), effect);
    return c + ink * line * 1.25;
  }
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float kind = surface.z;
    float sky = effect * pulse;
    vec3 c;
    if (!gl_FrontFacing && kind > .5 && kind < 1.5) {
      float hatch = step(.5, fract((p.x - p.y) * 60.));
      c = mix(vec3(.3, .36, .44), vec3(.44, .52, .6), hatch * .55);
      c = mix(c, tint, .35);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = tint * (.3 + .45 * lit) * vec3(.92, .95, 1.);
    } else if (kind > 2.5) {
      c = terminal();
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * night(normal);
      c += vec3(.9, .93, 1.) * surface.x * .55 * spot(r, KEY, 32.);
      c += vec3(.5, .6, .8) * surface.x * .1 * spot(r, vec3(.3, .2, 1.), 4.);
      if (surface.y > .01) c = mix(c, tint * 1.2, surface.y);
      float up = max(0., o.y);
      c += (tint * .7 + .12) * vec3(.95, .16, .1) * sky * up * .35;
      if (kind > 1.5) {
        vec3 glass = vec3(.14, .025, .03) + vec3(.8, .45, .45) * spot(r, KEY, 20.) * .6;
        float core = .55 + 1.5 * pulse;
        c = mix(glass, vec3(1., .3, .18) * core + vec3(.25, .05, 0.) * spot(r, KEY, 20.), effect);
      }
    }
    c = mix(c, vec3(.55, .9, 1.), blade() * .85);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.22, .85, 1.) * chosen * (.06 + .55 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, effect = { value: 0 }, pulse = { value: 0 }, steady = { value: 0 };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutZ, clock, effect, pulse, steady, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { cutZ, clock, effect, pulse, steady, material };
}

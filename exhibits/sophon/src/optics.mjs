import { DoubleSide, Matrix4, ShaderMaterial } from 'three';

// Mirror-and-circuit shading for the sophon. Every mesh carries a `place`
// matrix (mesh space -> part space); the section plane is part-space
// z = cutZ, and model.pick() runs the identical test on the CPU. Back faces of
// closed solids only show through the cut, so they are painted as hatched
// section fill; the open Möbius strip is mirror on both sides.
const vertex = /* glsl */`
  attribute vec3 alloy;
  attribute vec3 finish;
  uniform mat4 place;
  varying vec3 p, lp, o, n, tint, surface;
  void main() {
    lp = position;
    o = normal;
    p = (place * vec4(position, 1.)).xyz;
    n = normalMatrix * normal;
    tint = alloy;
    surface = finish;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const fragment = /* glsl */`
  varying vec3 p, lp, o, n, tint, surface;
  uniform float cutZ, chosen, clock, glow, steady;
  const vec3 KEY = vec3(-.5, .62, .6);
  float hash(vec2 v) {
    v = fract(v * vec2(123.34, 456.21));
    v += dot(v, v + 45.32);
    return fract(v.x * v.y);
  }
  bool is(float k) { return abs(surface.z - k) < .5; }
  // Studio sky reflected by the mirrors: a dark zenith with stars, a warm
  // horizon band over a brown planet, one sun and a cool fill lamp.
  vec3 env(vec3 r) {
    float up = r.y;
    vec3 c = mix(vec3(.24, .3, .42), vec3(.07, .1, .19), smoothstep(0., .85, up));
    c = mix(c, vec3(.4, .29, .2), smoothstep(-.03, -.4, up));
    c += vec3(1., .6, .3) * exp(-pow(up / .075, 2.)) * .6;
    c += vec3(.35, .55, .95) * exp(-pow((up - .16) / .22, 2.)) * .16;
    vec3 s = normalize(vec3(-.5, .45, .75));
    float d = max(0., dot(r, s));
    c += vec3(1., .95, .86) * pow(d, 700.) * 9. + vec3(1., .78, .5) * pow(d, 16.) * .3;
    float lamp = max(0., dot(r, normalize(vec3(.8, .25, .5))));
    c += vec3(.55, .8, 1.) * pow(lamp, 60.) * 1.8 + vec3(.4, .6, .9) * pow(lamp, 6.) * .25;
    vec2 g = vec2(atan(r.z, r.x) * 36., up * 36.);
    float h = hash(floor(g));
    c += step(.965, h) * step(.05, up) * (1. - smoothstep(.06, .28, length(fract(g) - .5))) * .9;
    return c;
  }
  vec3 lit(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.7, -.35, .45))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.1, .11, .15) + vec3(1., .95, .86) * key * .95 + vec3(.3, .42, .62) * fill * .4 + vec3(.35, .55, .9) * rim * .25;
  }
  float blade() {
    if (cutZ > 8.) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .004), cutZ - p.z);
  }
  // Manhattan maze etched into the proton plane.
  float etch() {
    vec2 q = lp.xz * 15.;
    vec2 cell = floor(q), f = fract(q);
    float w = .07;
    float lx = step(.42, hash(cell)) * (1. - smoothstep(w * .5, w, f.y));
    float ly = step(.5, hash(cell + 7.3)) * (1. - smoothstep(w * .5, w, f.x));
    float via = step(.8, hash(cell + 1.7)) * (1. - smoothstep(.1, .16, length(f - vec2(.05))));
    float fade = 1. - smoothstep(.18, .45, fwidth(q.x));
    return max(max(lx, ly), via) * fade;
  }
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    bool open = is(7.);
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float wave = steady > .5 ? .6 : .5 + .5 * sin(length(lp.xz) * 18. - clock * 3.2);
    vec3 c;
    if (!gl_FrontFacing && !open) {
      float hatch = step(.5, fract((p.x - p.y) * 40.));
      c = mix(vec3(.3, .4, .5), vec3(.42, .54, .64), hatch * .55);
      c = mix(c, tint, .55);
      if (is(6.)) c = tint * 1.25;
      if (is(4.)) c += vec3(.2, .55, .8) * glow * (.3 + .4 * wave);
    } else if (is(2.) || is(3.) || open) {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      if (is(3.)) r = normalize(r + vec3(p.x, 0., -p.z) * .3);
      c = env(r) * tint + vec3(.35, .6, .95) * pow(1. - abs(normal.z), 3.) * .35;
      if (is(3.) && abs(o.y) > .5 && length(lp.xz) > .32) {
        float e = etch();
        c = mix(c, c * .45 + vec3(.04, .06, .1), e * .55);
        c += vec3(.3, .8, 1.) * e * glow * (.3 + .7 * wave);
      }
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * lit(normal);
      c += vec3(.9, .93, 1.) * surface.x * .5 * pow(max(0., dot(r, normalize(KEY))), 30.);
      if (surface.y > .01) c = mix(c, tint * 1.2, surface.y);
      if (is(4.)) {
        float pulse = steady > .5 ? .5 : pow(wave, 6.);
        c = mix(c, c * .7, glow * .4) + vec3(.35, .85, 1.) * glow * (.22 + 1.1 * pulse);
      }
      if (is(5.)) {
        float throb = steady > .5 ? 1. : .86 + .14 * sin(clock * 1.7);
        c = mix(c, vec3(.62, .11, .05) + c * .3, glow * throb);
      }
      if (is(6.)) c = tint * (1.1 + .35 * glow * (steady > .5 ? 1. : .5 + .5 * sin(clock * 2.6)));
      if (is(8.)) c = tint * (.75 + .9 * glow);
    }
    c = mix(c, vec3(.55, .9, 1.), blade() * .85);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.22, .85, 1.) * chosen * (.06 + .55 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, glow = { value: 0 }, steady = { value: 0 };
  function material(chosen) {
    return new ShaderMaterial({
      uniforms: { cutZ, clock, glow, steady, chosen, place: { value: new Matrix4() } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { cutZ, clock, glow, steady, material };
}

import { DoubleSide, ShaderMaterial } from 'three';
import { SCREEN } from './layout.mjs';

// Deep-space shading. Fragments with z > cutZ are discarded; pick() uses the
// same test. Solid back faces through the cut are hatched. The observation
// screen (kind 3) draws a processed star field: three hazy suns, and while
// observing, a brush of dust wakes with no handle.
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
  uniform float cutZ, chosen, clock, effect, steady;
  const vec3 KEY = vec3(-.48, .64, .58);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  float hash(vec2 v) {
    v = fract(v * vec2(123.34, 456.21));
    v += dot(v, v + 45.32);
    return fract(v.x * v.y);
  }
  vec3 starlight(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.65, -.28, .5))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.07, .085, .12) + vec3(.98, .95, .88) * key * .92 + vec3(.28, .4, .62) * fill * .4 + vec3(.32, .52, .86) * rim * .2;
  }
  float blade() {
    if (cutZ > 8. || abs(o.z) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .004), cutZ - p.z);
  }
  vec3 field(vec2 uv) {
    vec3 c = vec3(.012, .016, .03);
    for (int i = 0; i < 28; i++) {
      float fi = float(i);
      vec2 s = vec2(hash(vec2(fi, 1.3)), hash(vec2(fi, 4.8)));
      float d = length(uv - s);
      c += vec3(.7, .78, .95) * smoothstep(.012, 0., d) * (.25 + .5 * hash(vec2(fi, 9.)));
    }
    vec2 zoom = mix(vec2(1.), vec2(1.55), effect);
    vec2 origin = mix(vec2(.5), vec2(.42, .52), effect);
    vec2 q = (uv - origin) * zoom + vec2(.5);
    vec3 sun = vec3(0.);
    sun += vec3(.95, .82, .55) * exp(-dot(q - vec2(.3, .6), q - vec2(.3, .6)) * 140.);
    sun += vec3(.7, .82, 1.) * exp(-dot(q - vec2(.46, .7), q - vec2(.46, .7)) * 150.);
    sun += vec3(1., .7, .45) * exp(-dot(q - vec2(.4, .5), q - vec2(.4, .5)) * 145.);
    c += sun * 1.05;
    float grow = mix(.4, 1., effect) * (steady > .5 ? 1. : .6 + .4 * smoothstep(0., 1.4, clock));
    float brush = 0.;
    for (int i = 0; i < 72; i++) {
      float fi = float(i);
      float h = hash(vec2(fi, 2.2)), h2 = hash(vec2(fi, 7.4));
      vec2 o2 = vec2(.58 + (h - .5) * .3, .4 + (h2 - .5) * .28);
      float ang = -.85 + (hash(vec2(fi, 5.1)) - .5) * .38;
      vec2 dir = vec2(cos(ang), sin(ang));
      vec2 r = q - o2;
      float along = dot(r, dir), across = abs(dot(r, vec2(-dir.y, dir.x)));
      float len = (.1 + h * .24) * grow;
      brush += smoothstep(.012, .002, across) * smoothstep(-.01, .012, along) * (1. - smoothstep(len - .02, len, along)) * (.28 + .5 * h);
    }
    c += vec3(.78, .84, .95) * brush * effect * 1.15;
    float scan = steady > .5 ? 0. : .04 * sin(uv.y * 80. - clock * 3.);
    return c + scan * effect;
  }
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float kind = surface.z;
    vec3 c;
    if (!gl_FrontFacing && kind > .5 && kind < 2.5) {
      float hatch = step(.5, fract((p.x - p.y) * 42.));
      c = mix(vec3(.3, .38, .48), vec3(.44, .54, .64), hatch * .55);
      c = mix(c, tint, .4);
    } else if (!gl_FrontFacing && kind > 2.5) {
      c = vec3(.08, .09, .12);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = tint * (.32 + .42 * lit);
    } else if (kind > 2.5) {
      if (o.z < .45) c = tint * .35;
      else {
        vec2 uv = vec2((p.x - (${SCREEN.cx.toFixed(3)} - ${ (SCREEN.w / 2).toFixed(3) })) / ${SCREEN.w.toFixed(3)},
                       (p.y - (${SCREEN.cy.toFixed(3)} - ${ (SCREEN.h / 2).toFixed(3) })) / ${SCREEN.h.toFixed(3)});
        c = field(clamp(uv, 0., 1.));
      }
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * starlight(normal);
      c += vec3(.9, .93, 1.) * surface.x * .58 * spot(r, KEY, 34.);
      c += vec3(.5, .62, .8) * surface.x * .12 * spot(r, vec3(.3, .2, 1.), 4.);
      if (surface.y > .01) c = mix(c, tint * 1.25, surface.y);
    }
    c = mix(c, vec3(.55, .9, 1.), blade() * .85);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.22, .85, 1.) * chosen * (.06 + .55 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, effect = { value: 0 }, steady = { value: 0 };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutZ, clock, effect, steady, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { cutZ, clock, effect, steady, material };
}

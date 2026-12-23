import { DoubleSide, NormalBlending, ShaderMaterial } from 'three';
import { RING } from './layout.mjs';

// Shading for the ring in the four-dimensional fragment. All parts share one
// section plane: fragments with object-space z > cutZ are discarded, and
// model.pick() applies the same test on the CPU. Back faces of solids only
// show through the cut and are painted as section fill. The hoop's fill is a
// set of nested bands, a fan picture of the depth the explorers felt inside
// a closed four-dimensional body. Echoes and glass use a second, translucent
// material (veil = 1).
const vertex = /* glsl */`
  attribute vec3 alloy;
  attribute vec3 finish;
  varying vec3 p, n, o, tint, surface, view;
  void main() {
    p = position;
    o = normal;
    view = inverse(mat3(modelViewMatrix)) * vec3(0., 0., -1.);
    n = normalMatrix * normal;
    tint = alloy;
    surface = finish;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const fragment = /* glsl */`
  varying vec3 p, n, o, tint, surface, view;
  uniform float cutZ, chosen, clock, collapse, steady, veil, fade;
  const float R = ${RING.radius.toFixed(3)}, TUBE = ${RING.tube.toFixed(3)};
  const vec3 KEY = vec3(-.45, .6, .65);
  float hash(vec2 v) {
    v = fract(v * vec2(123.34, 456.21));
    v += dot(v, v + 45.32);
    return fract(v.x * v.y);
  }
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 light(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.7, -.4, .45))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.08, .085, .11) + vec3(1., .93, .8) * key * .95 + vec3(.3, .38, .6) * fill * .4 + vec3(.55, .45, .9) * rim * .25;
  }
  // Circuit-like lines that turn out to be collision scratches: broken
  // segments along and across the tube, plus long diagonal gouges.
  float scratches() {
    float a = atan(p.y, p.x) / 6.2832 + .5;
    float b = atan(p.z, length(p.xy) - R) / 6.2832 + .5;
    vec2 g = vec2(a * 180., b * 28.);
    vec2 cell = floor(g), f = fract(g);
    float h = hash(cell);
    float line = h < .3 ? exp(-pow((f.y - .5) * 16., 2.)) : h < .52 ? exp(-pow((f.x - .5) * 16., 2.)) : 0.;
    line *= step(.25, hash(cell + 3.7));
    vec2 d = vec2(a * 70. + b * 9., a * 22. - b * 5.);
    float gouge = exp(-pow((fract(d.x) - .5) * 40., 2.)) * step(.82, hash(floor(d) + 1.3));
    return clamp(line * .8 + gouge, 0., 1.);
  }
  float blade() {
    if (cutZ > 8. || abs(o.z) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .004), cutZ - p.z);
  }
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float kind = surface.z, alpha = 1.;
    float facing = clamp(normalize(n).z * (gl_FrontFacing ? 1. : -1.), 0., 1.);
    vec3 c;
    if (kind > 3.5) {
      float edge = pow(1. - abs(normalize(n).z), 2.2);
      if (kind < 4.5) {
        float shimmer = steady > .5 ? .5 : .5 + .5 * sin(atan(p.y, p.x) * 3. + p.z * 9. - clock * 1.4);
        c = tint * (.25 + 1.1 * edge) * (.7 + .3 * shimmer) + vec3(.6, .5, 1.) * collapse * edge * .4;
        alpha = (.04 + .5 * edge) * fade;
      } else {
        vec3 r = reflect(vec3(0., 0., -1.), normal);
        c = tint * (.1 + .6 * edge) + vec3(1.) * spot(r, KEY, 40.) * .9;
        alpha = .1 + .55 * edge + .5 * spot(r, KEY, 40.);
      }
    } else if (!gl_FrontFacing && kind > .5) {
      if (kind > 1.5 && kind < 2.5) {
        // Back faces sit on the far wall; trace back along the view ray to
        // the section plane so the bands describe the cut face itself.
        vec3 dir = normalize(view);
        vec3 q = abs(dir.z) > .02 ? p + dir * (cutZ - p.z) / dir.z : p;
        float d = clamp(length(vec2(length(q.xy) - R, q.z)) / TUBE, 0., 1.);
        float bands = .5 + .5 * cos(d * 3.1416 * 13.);
        float drift = steady > .5 ? 0. : clock * .25;
        float inner = .5 + .5 * cos((d + drift) * 3.1416 * 4.);
        c = mix(vec3(.14, .09, .06), vec3(1., .78, .42), pow(bands, 6.) * (.45 + .55 * (1. - d)));
        c += vec3(.55, .42, .9) * pow(1. - d, 3.) * (.35 + .25 * inner);
      } else {
        float hatch = step(.5, fract((p.x - p.y) * 60.));
        c = mix(vec3(.3, .32, .4), vec3(.44, .46, .54), hatch * .55);
        if (surface.y > .5) c = mix(c, tint, .55);
      }
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = tint * (.34 + .42 * lit);
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      vec3 base = tint;
      if (kind > 1.5 && kind < 2.5) {
        float s = scratches();
        base = mix(tint, vec3(.86, .66, .38), s * .75);
        base = mix(base, vec3(.2, .17, .2), collapse * .45);
      }
      c = base * light(normal);
      c += vec3(1., .9, .72) * surface.x * .55 * spot(r, KEY, 26.);
      c += vec3(.5, .55, .8) * surface.x * .12 * spot(r, vec3(.3, .2, 1.), 4.);
      if (kind > 1.5 && kind < 2.5) c += vec3(.55, .75, 1.) * collapse * pow(1. - facing, 2.) * .7;
      if (surface.y > .01) c = mix(c, tint * 1.25, surface.y);
    }
    c = mix(c, vec3(1., .85, .55), blade() * .8);
    float f = pow(1. - facing, 2.6);
    c += vec3(.4, .85, 1.) * chosen * (.06 + .55 * f);
    if (veil > .5) alpha = clamp(alpha + chosen * .3, 0., 1.);
    gl_FragColor = vec4(c * (veil > .5 ? alpha : 1.), veil > .5 ? alpha : 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, collapse = { value: 0 }, steady = { value: 0 }, fade = { value: 1 };
  function material({ veil = false } = {}) {
    return new ShaderMaterial({
      uniforms: { cutZ, clock, collapse, steady, fade, veil: { value: veil ? 1 : 0 }, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false,
      ...(veil ? { transparent: true, depthWrite: false, blending: NormalBlending, premultipliedAlpha: true } : {})
    });
  }
  return { cutZ, clock, collapse, steady, fade, material };
}

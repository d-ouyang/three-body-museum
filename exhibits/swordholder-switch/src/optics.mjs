import { DoubleSide, Matrix4, ShaderMaterial } from 'three';

// Studio shading for the white control hall. All parts share one section
// plane: fragments whose part-space x exceeds cutX are discarded, and
// model.pick() applies the identical test on the CPU. `place` maps a mesh's
// own coordinates into its part's assembled coordinates (identity except for
// the hinged lid). Back faces of solids only show through the cut, so they are
// painted as hatched section fill; back faces of thin shells read as interior
// walls. `alarm` (the "last ten minutes" switch) turns the inner face of the
// arc wall red and casts its glow over the floor.
const vertex = /* glsl */`
  attribute vec3 alloy;
  attribute vec3 finish;
  uniform mat4 place;
  varying vec3 p, n, o, tint, surface;
  void main() {
    p = (place * vec4(position, 1.)).xyz;
    o = mat3(place) * normal;
    n = normalMatrix * normal;
    tint = alloy;
    surface = finish;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const fragment = /* glsl */`
  varying vec3 p, n, o, tint, surface;
  uniform float cutX, chosen, clock, alarm, steady, alpha;
  const vec3 KEY = vec3(-.45, .7, .55);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 studio(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.75, -.2, .5))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.16, .17, .2) + vec3(1., .97, .92) * key * .78 + vec3(.5, .58, .72) * fill * .32 + vec3(.45, .55, .7) * rim * .16;
  }
  float blade() {
    if (cutX > 8. || abs(o.x) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.x) * 1.6, .004), cutX - p.x);
  }
  float flash() {
    return steady > .5 ? 1. : .25 + .75 * smoothstep(.15, .3, fract(clock * 1.25)) * (1. - smoothstep(.55, .7, fract(clock * 1.25)));
  }
  void main() {
    if (p.x > cutX + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    vec3 on = normalize(o) * (gl_FrontFacing ? 1. : -1.);
    float kind = surface.z;
    vec3 c;
    if (!gl_FrontFacing && kind > .5) {
      float hatch = step(.5, fract((p.y - p.z) * 42.));
      c = mix(vec3(.38, .42, .48), vec3(.52, .56, .62), hatch * .6);
      c = mix(c, tint, .45);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = tint * (.3 + .45 * lit);
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * studio(normal);
      c += vec3(1.) * surface.x * .45 * spot(r, KEY, 30.);
      if (surface.y > .01) c = mix(c, tint * 1.25, surface.y);
      if (kind > 1.5 && kind < 2.5) {
        float inner = step(dot(on.xz, p.xz), 0.) * step(abs(on.y), .5);
        float frost = .5 + .5 * sin(p.y * 40. + atan(p.x, -p.z) * 23.);
        c += vec3(.1, .16, .22) * pow(1. - abs(normal.z), 2.) + vec3(.03, .05, .07) * frost;
        vec3 red = vec3(.95, .1, .07) * (1.05 + .25 * (1. - p.y / .42));
        c = mix(c, red, alarm * inner);
      } else if (kind > 2.5 && kind < 3.5) {
        c = mix(tint * .35 + c * .2, vec3(1., .3, .2) * 1.6, alarm * flash());
      } else if (kind > 3.5 && kind < 4.5) {
        float flicker = steady > .5 ? 1. : .9 + .1 * sin(clock * 23. + p.y * 60.);
        c = tint * mix(.55, 1.35, alarm) * flicker;
      } else if (kind > 4.5) {
        c = mix(c, vec3(1., .55, .35) * 1.3, alarm * (steady > .5 ? .8 : .55 + .35 * sin(clock * 5.)));
      }
    }
    if (kind < 2.5 || kind > 4.5) {
      float inside = step(p.z, 0.) * step(length(p.xz), 1.);
      vec3 toward = normalize(vec3(p.x, .25, min(p.z, 0.) - .45));
      float wash = max(0., dot(on, toward)) * (.25 + .75 * smoothstep(.2, 1., length(p.xz))) * inside;
      c += vec3(.7, .06, .04) * alarm * wash * .55;
    }
    c = mix(c, vec3(1., .45, .35), blade() * .8);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(1., .35, .25) * chosen * (.06 + .55 * f);
    float a = alpha;
    if (alpha < .999) a = clamp(alpha + .5 * pow(1. - abs(normal.z), 3.) + chosen * .2, 0., 1.);
    gl_FragColor = vec4(c, a);
  }`;

export function optics() {
  const cutX = { value: 9 }, clock = { value: 0 }, alarm = { value: 0 }, steady = { value: 0 };
  function material({ alpha = 1, place = new Matrix4() } = {}) {
    const glassy = alpha < 1;
    return new ShaderMaterial({
      uniforms: { cutX, clock, alarm, steady, chosen: { value: 0 }, alpha: { value: alpha }, place: { value: place } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      transparent: glassy,
      depthWrite: !glassy,
      toneMapped: false
    });
  }
  return { cutX, clock, alarm, steady, material };
}

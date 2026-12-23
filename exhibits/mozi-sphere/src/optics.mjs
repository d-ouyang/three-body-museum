import { DoubleSide, Matrix4, ShaderMaterial, Vector3, Vector4 } from 'three';
import { STARS } from './layout.mjs';

// Dawn-lit bronze shading for the cosmos machine. Every mesh carries its own
// material whose `local` uniform is the mesh matrix inside its part group, so
// the section test (z > cutZ discarded) runs in part space even for turning
// gears and shells; model.pick() applies the same test on the CPU.
// Back faces of solids only show through the cut and are painted as hatch.
const vertex = /* glsl */`
  attribute vec3 alloy;
  attribute vec3 finish;
  uniform mat4 local;
  varying vec3 p, q, n, o, raw, tint, surface;
  void main() {
    q = position;
    raw = normal;
    p = (local * vec4(position, 1.)).xyz;
    o = mat3(local) * normal;
    n = normalMatrix * normal;
    tint = alloy;
    surface = finish;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const fragment = /* glsl */`
  #define STARS ${STARS.length}
  varying vec3 p, q, n, o, raw, tint, surface;
  uniform float cutZ, chosen, clock, glow, steady, inside;
  uniform vec3 sun;
  uniform vec4 stars[STARS];
  const vec3 KEY = vec3(-.55, .6, .58);
  const vec3 COLD = vec3(.62, 1., .78);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  float hash(vec3 v) { return fract(sin(dot(v, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec3 v) {
    vec3 i = floor(v), f = fract(v);
    f = f * f * (3. - 2. * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  vec3 dawn(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.7, -.25, .5))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.1, .085, .09) + vec3(1., .86, .68) * key * .95 + vec3(.3, .42, .66) * fill * .4 + vec3(.95, .55, .35) * rim * .18;
  }
  float holes(vec3 d) {
    float m = 0.;
    for (int i = 0; i < STARS; i++) {
      float c = dot(d, stars[i].xyz);
      float e = (1. - stars[i].w) * .45;
      m = max(m, smoothstep(stars[i].w - e, stars[i].w + e * .3, c));
    }
    return m;
  }
  float blade() {
    if (cutZ > 8. || abs(normalize(o).z) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .004), cutZ - p.z);
  }
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float kind = surface.z;
    vec3 c;
    if (!gl_FrontFacing && kind > .5) {
      float hatch = step(.5, fract((p.x - p.y) * 40.));
      c = mix(vec3(.36, .3, .24), vec3(.5, .42, .32), hatch * .6);
      c = mix(c, tint, .45);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = tint * (.3 + .4 * lit);
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * dawn(normal);
      c += vec3(1., .9, .75) * surface.x * .55 * spot(r, KEY, 30.);
      c += vec3(.5, .6, .8) * surface.x * .1 * spot(r, vec3(.3, .2, 1.), 4.);
      bool innerFace = dot(raw, q) < 0.;
      if (kind > 1.5 && kind < 2.5) {
        float g = noise(q * 7.) * .6 + noise(q * 19.) * .4;
        float drip = smoothstep(.2, -.9, q.y);
        c = mix(c, vec3(.3, .5, .44) * dawn(normal), smoothstep(.7 - .12 * drip, .86, g) * .4);
        c *= .92 + .16 * noise(q * 60.);
        if (innerFace) c = c * (1. - .5 * glow) + COLD * glow * .22;
      } else if (kind > 2.5 && kind < 3.5) {
        vec3 d = normalize(q);
        float hole = holes(d);
        float sd = dot(normalize(p), sun);
        if (innerFace) {
          c = c * (1. - .62 * glow);
          c += vec3(.42, .62, .95) * glow * .42 * pow(max(sd, 0.), 2.);
          c = mix(c, c * .25, hole * (1. - glow));
          c = mix(c, vec3(.9, 1., .92) * 1.7, hole * glow);
          float core = smoothstep(.975, .992, sd), halo = pow(max(sd, 0.), 14.);
          c += vec3(1., .96, .82) * glow * (2.2 * core + .8 * halo);
        } else {
          c += COLD * glow * (.14 + .9 * smoothstep(.86, .97, sd));
          c = mix(c, vec3(.03, .03, .035), hole * .85);
        }
      } else if (kind > 3.5 && kind < 4.5) {
        float pulse = steady > .5 ? .8 : .72 + .28 * sin(q.y * 7. - clock * 1.6);
        c = mix(c, COLD * 1.35 * pulse, glow * .8);
      } else if (kind > 4.5 && kind < 5.5) {
        c = mix(tint * .35, COLD * 1.9, .12 + .88 * glow);
      } else if (kind > 5.5 && kind < 6.5) {
        float flick = steady > .5 ? 1. : .82 + .18 * sin(clock * 13. + q.x * 40.) * sin(clock * 7.3 + q.z * 30.);
        c = mix(vec3(.35, .08, .02), vec3(1.4, .62, .2), (.45 + .55 * glow) * flick);
      } else if (kind > 6.5) {
        vec3 a = abs(normalize(o));
        float u = a.y > .7 ? p.x + p.z * .37 : p.x + p.z;
        float v = a.y > .7 ? p.z : p.y;
        float row = floor(v * 9.);
        float mortar = max(step(fract(v * 9.), .07), step(fract(u * 4.5 + row * .5), .045));
        c *= mix(1., .55, mortar) * (.9 + .2 * hash(vec3(floor(u * 4.5 + row * .5), row, 0.)));
      }
      if (inside > .5) c = c * (1. - .4 * glow) + COLD * glow * .16 * (.4 + .6 * max(0., dot(normal, normalize(KEY))));
    }
    c = mix(c, vec3(1., .78, .5), blade() * .8);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(1., .72, .4) * chosen * (.06 + .5 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, glow = { value: 0 }, steady = { value: 0 };
  const sun = { value: new Vector3() };
  const stars = { value: STARS.map(({ dir, size }) => new Vector4(dir.x, dir.y, dir.z, Math.cos(size))) };
  function material(inside = 0) {
    return new ShaderMaterial({
      uniforms: { cutZ, clock, glow, steady, sun, stars, inside: { value: inside }, local: { value: new Matrix4() }, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { cutZ, clock, glow, steady, sun, material };
}

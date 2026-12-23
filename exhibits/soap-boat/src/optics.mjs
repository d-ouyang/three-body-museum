import { DoubleSide, ShaderMaterial } from 'three';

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
  uniform float cutZ, chosen, clock, warp, steady, boatX;
  const vec3 KEY = vec3(-.42, .7, .58);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 gallery(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.65, -.2, .5))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.08, .09, .11) + vec3(1., .96, .9) * key * .92 + vec3(.28, .42, .55) * fill * .38 + vec3(.35, .55, .7) * rim * .2;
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
    if (!gl_FrontFacing && kind > .5 && kind < 1.5) {
      float hatch = step(.5, fract((p.x - p.y) * 34.));
      c = mix(vec3(.32, .4, .46), vec3(.46, .56, .62), hatch * .55);
      c = mix(c, tint, .45);
    } else if (!gl_FrontFacing && kind > 1.5 && kind < 2.5) {
      float hatch = step(.5, fract((p.x + p.z) * 28.));
      c = mix(vec3(.12, .32, .42), vec3(.2, .48, .58), hatch * .6);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = tint * (.38 + .4 * lit);
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * gallery(normal);
      c += vec3(.95, .97, 1.) * surface.x * .55 * spot(r, KEY, 32.);
      if (kind > 1.5 && kind < 2.5) {
        float t = steady > .5 ? 0. : clock;
        float d = length(vec2(p.x - boatX + .18, p.z));
        float ripple = warp * (.5 + .5 * sin(d * 42. - t * 7.)) * exp(-d * 1.6);
        float wake = warp * smoothstep(.02, -.22, p.x - boatX) * exp(-abs(p.z) * 4.2) * (1. - smoothstep(.15, .85, boatX - p.x));
        c = mix(c, vec3(.55, .86, .95), .18 + ripple * .35);
        c += vec3(.75, .9, 1.) * wake * .35;
        c += vec3(.4, .7, .85) * surface.y * .2;
      }
      if (kind > 2.5) {
        float ahead = step(boatX, p.x);
        c = mix(c, tint * (1.15 + warp * (.25 + .35 * ahead - .2 * (1. - ahead))), .35 + warp * .4);
      }
    }
    c = mix(c, vec3(.55, .9, 1.), blade() * .85);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.22, .85, 1.) * chosen * (.06 + .55 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, warp = { value: 0 }, steady = { value: 0 }, boatX = { value: -0.52 };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutZ, clock, warp, steady, boatX, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { cutZ, clock, warp, steady, boatX, material };
}

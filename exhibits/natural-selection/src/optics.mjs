import { DoubleSide, ShaderMaterial } from 'three';

// Deep-space orthographic shading for Natural Selection. All parts share one
// section plane: fragments with object-space z > cutZ are discarded, and
// model.pick() applies the identical test on the CPU.
// finish.z channels: 0 metal, 1 hull plating, 2 drive glow, 3 immersed surface,
// 4 tank wall (immersed on its inner face), 5 habitat drum (farmland inside).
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
  uniform float cutZ, chosen, clock, emission, steady, level;
  const float TAU = 6.28318530718;
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  float hash(vec2 v) {
    v = fract(v * vec2(123.34, 456.21));
    v += dot(v, v + 45.32);
    return fract(v.x * v.y);
  }
  vec3 starlight(vec3 normal) {
    float key = max(0., dot(normal, normalize(vec3(-.5, .62, .6))));
    float fill = max(0., dot(normal, normalize(vec3(.55, -.55, .35))));
    float rim = pow(1. - abs(normal.z), 3.);
    return vec3(.055, .065, .09) + vec3(1., .97, .93) * key * .92 + vec3(.22, .32, .48) * fill * .55 + vec3(.32, .5, .78) * rim * .3;
  }
  float blade() {
    if (cutZ > 8. || abs(o.z) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .004), cutZ - p.z);
  }
  vec3 liquid() {
    float ripple = steady > .5 ? .5 : .5 + .5 * sin(p.x * 40. + p.y * 25. - clock * 3.);
    return mix(vec3(.12, .55, .95), vec3(.5, .95, 1.), ripple * .35);
  }
  float immersed() { return emission * (1. - smoothstep(level - .006, level + .006, p.y)); }
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    float channel = surface.z;
    vec3 base = tint;
    vec3 c;
    if (channel > .5 && channel < 1.5) {
      float a = atan(p.z, p.y) / TAU + .5;
      if (gl_FrontFacing) {
        vec2 cell = vec2(floor(p.x * 9.), floor(a * 26.));
        float seam = max(smoothstep(.46, .5, abs(fract(p.x * 9.) - .5)), smoothstep(.46, .5, abs(fract(a * 26.) - .5)));
        base *= .93 + .1 * hash(cell);
        base = mix(base, vec3(.3, .33, .37), seam * .55);
        float band = step(.47, abs(fract(p.x * 1.6 + .2) - .5));
        base = mix(base, vec3(.36, .39, .43), band * .7);
      } else {
        float rib = smoothstep(.42, .49, abs(fract(p.x * 14.) - .5));
        float rail = smoothstep(.43, .49, abs(fract(a * 20.) - .5));
        base = vec3(.07, .09, .12) + (rib * .16 + rail * .1) * vec3(.5, .62, .78);
      }
    }
    if (channel > 4.5 && !gl_FrontFacing) {
      float a = atan(p.z, p.y) / TAU + .5;
      float strip = step(.5, fract(a * 36.));
      base = mix(vec3(.2, .42, .2), vec3(.34, .56, .24), strip) * (.9 + .2 * hash(vec2(floor(p.x * 30.), floor(a * 36.))));
    }
    c = base * starlight(normal);
    c += vec3(.75, .85, 1.) * surface.x * .5 * spot(r, vec3(-.45, .65, .55), 36.);
    if (surface.y > .01) c = mix(c, tint * 1.15, surface.y);
    if (channel > 4.5 && !gl_FrontFacing) c += base * vec3(1., .9, .7) * .45;
    if (channel > 1.5 && channel < 2.5) {
      float flicker = steady > .5 ? 1. : .92 + .08 * sin(clock * 37. + p.x * 60.);
      float power = mix(.28, 2.1 * flicker, emission);
      c = tint * (.08 + mix(vec3(.55, .75, 1.), vec3(1.), emission) * power);
    }
    float wet = channel > 2.5 && channel < 3.5 ? immersed() : channel > 3.5 && channel < 4.5 && !gl_FrontFacing ? immersed() : 0.;
    if (wet > 0.) c = mix(c, c * .35 + liquid() * 1.15, wet);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c = mix(c, vec3(.55, .85, 1.), blade() * .85);
    c += vec3(.22, .85, 1.) * chosen * (.06 + .55 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const uniforms = {
    cutZ: { value: 9 }, clock: { value: 0 }, emission: { value: 0 }, steady: { value: 0 }, level: { value: -1 }
  };
  function material() {
    return new ShaderMaterial({
      uniforms: { ...uniforms, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { ...uniforms, uniforms, material };
}

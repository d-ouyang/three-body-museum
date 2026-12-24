import { DoubleSide, ShaderMaterial } from 'three';

// Reflection-vector driven ceramic alloy, with a separate ribbed inner lining.
// finish.z: 0 metal, 1 hull, 2 drive glow, 3 immersed, 4 tank, 5 habitat,
// 6 glazing, 7 terrace crops. Only HULL meshes take the radial wedge cut.
const vertex = /* glsl */`
  attribute vec3 alloy;
  attribute vec3 finish;
  varying vec3 p, n, tint, surface;
  void main() {
    p = position;
    n = normalMatrix * normal;
    tint = alloy;
    surface = finish;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const fragment = /* glsl */`
  varying vec3 p, n, tint, surface;
  uniform float cut, spread, chosen, clock, emission, steady, level;
  const float TAU = 6.28318530718;
  float gauss(float x) { return exp(-x * x); }
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  float hash2(vec2 v) {
    v = fract(v * vec2(123.34, 456.21));
    v += dot(v, v + 45.32);
    return fract(v.x * v.y);
  }
  float hash3(vec3 v) {
    v = fract(v * vec3(.1031, .11369, .13787));
    v += dot(v, v.yzx + 19.19);
    return fract((v.x + v.y) * v.z);
  }
  float noise3(vec3 v) {
    vec3 i = floor(v), b = fract(v);
    b = b * b * (3. - 2. * b);
    return mix(mix(mix(hash3(i), hash3(i+vec3(1,0,0)), b.x),
                   mix(hash3(i+vec3(0,1,0)), hash3(i+vec3(1,1,0)), b.x), b.y),
               mix(mix(hash3(i+vec3(0,0,1)), hash3(i+vec3(1,0,1)), b.x),
                   mix(hash3(i+vec3(0,1,1)), hash3(i+vec3(1,1,1)), b.x), b.y), b.z);
  }
  vec3 lightField(vec3 r) {
    float h = r.y - .12 * r.x + .14 * r.z;
    vec3 steel = vec3(.73, .84, .98), white = vec3(1., .992, .965);
    vec3 c = vec3(.012, .022, .043);
    c += smoothstep(.06, .68, h) * mix(vec3(.18, .32, .51), steel, .55 + .35 * r.x);
    c += white * 1.05 * spot(r, vec3(-.62, .72, .4), 8.);
    c += steel * .72 * spot(r, vec3(.65, .42, -.48), 12.);
    c += vec3(.26, .52, .88) * .42 * gauss((h + .36) * 8.);
    c += white * .5 * gauss((h - .26 + .12 * r.x) * 42.);
    c += vec3(.75, .88, 1.) * .5 * spot(r, vec3(-.25, -.92, -.31), 9.);
    return c;
  }
  vec3 focus(vec3 c, float f) {
    return c + vec3(.2, .82, 1.) * chosen * (.07 + .65 * f);
  }
  vec3 whiteSpindle(vec3 normal, vec3 r, float f) {
    float a = atan(p.y, p.z) / TAU + .5;
    float s = (p.x + 1.05) / 3.1;
    float ring = abs(fract(s * 18.) - .5);
    float longitudinal = abs(fract(a * 24.) - .5);
    float seam = smoothstep(.472, .498, ring) * .15 + smoothstep(.482, .498, longitudinal) * .095;
    float grain = noise3(p * 32.) * .65 + noise3(p * 117.) * .35;
    vec3 base = vec3(.84, .885, .94) * (.94 + grain * .1) - seam * vec3(.23, .26, .29);
    float trim = gauss((s - .105) * 65.) + gauss((s - .84) * 65.);
    base = mix(base, vec3(.3, .43, .57), trim * .5);
    float l1 = max(0., dot(normal, normalize(vec3(-.42, .78, .48))));
    float l2 = max(0., dot(normal, normalize(vec3(.55, -.58, .35))));
    vec3 c = base * (.25 + .58 * l1 + .17 * l2 * vec3(.68, .82, 1.));
    c += lightField(r) * .32;
    c += vec3(.68, .84, 1.) * f * .42;
    c += spot(r, vec3(-.5, .75, .42), 120.) * vec3(.75, .82, .9);
    c += spot(r, vec3(.32, -.51, .85), 620.) * vec3(.55, .78, 1.);
    if (s > .15 && s < .83) {
      vec2 cell = vec2(floor(s * 72.), floor(a * 64.));
      vec2 uv = fract(vec2(s * 72., a * 64.));
      float rnd = hash2(cell);
      float window = step(.68, rnd) * step(.31, uv.x) * step(uv.x, .69) * step(.37, uv.y) * step(uv.y, .63);
      float gallery = pow(1. - abs(sin(s * 9. * 3.14159)), 18.) * step(.4, uv.y) * step(uv.y, .6) * step(.52, hash2(cell + 7.1));
      vec3 warm = mix(vec3(1., .77, .43), vec3(.75, .92, 1.), step(.86, rnd));
      c += warm * (window * 1.1 + gallery * .65);
    }
    float phase = steady > .5 ? .5 : clock;
    float wave = pow(.5 + .5 * sin(p.x * 18. - phase * 6.2), 7.);
    c += vec3(.18, .72, 1.) * wave * emission * (.14 + .55 * f);
    return c;
  }
  vec3 lining(vec3 normal, vec3 r, float f) {
    float a = atan(p.y, p.z) / TAU;
    float s = (p.x + 1.05) / 3.1;
    float rib = smoothstep(.42, .49, abs(fract(s * 24.) - .5));
    float rail = smoothstep(.43, .49, abs(fract(a * 32.) - .5));
    vec3 c = vec3(.035, .06, .095) + lightField(r) * .24;
    c += (rib * .2 + rail * .13) * vec3(.48, .66, .84);
    float guide = 1. - smoothstep(.0, .023, abs(fract(s * 6.) - .5));
    c += vec3(.12, .68, .95) * guide * (.55 + .55 * emission);
    return c + f * vec3(.32, .48, .65);
  }
  vec3 liquid() {
    float phase = steady > .5 ? 0. : clock;
    float ripple = .5 + .5 * sin(p.x * 40. + p.y * 25. - phase * 3.);
    return mix(vec3(.1, .48, .95), vec3(.5, .95, 1.), ripple * .35);
  }
  float immersed() { return emission * (1. - smoothstep(level - .006, level + .006, p.y)); }
  void main() {
    #ifdef HULL
      float longitude = p.z / max(length(p.yz), .00001);
      float distanceToCut = cut - longitude;
      float width = max(fwidth(longitude), .001);
      if (cut < 1. && distanceToCut < 0.) discard;
    #endif
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.7);
    float channel = surface.z;
    vec3 base = tint;
    vec3 c;
    if (channel > .5 && channel < 1.5) {
      c = gl_FrontFacing ? whiteSpindle(normal, r, f) : lining(normal, r, f);
    } else {
      if (channel > 4.5 && channel < 5.5 && !gl_FrontFacing) {
        float a = atan(p.z, p.y) / TAU + .5;
        float terrace = floor((p.x + .55) * 10.);
        float crop = noise3(vec3(p.x * 18., a * 35., terrace));
        float row = .5 + .5 * sin(a * 230. + terrace * 1.7);
        base = mix(vec3(.075, .16, .105), vec3(.25, .38, .16), crop * .72 + row * .18);
        float path = 1. - smoothstep(.015, .045, abs(fract((p.x + .55) * 5.) - .5));
        base = mix(base, vec3(.48, .43, .28), path * .7);
        float windows = step(.82, hash2(vec2(floor(p.x * 42.), floor(a * 72.))));
        c = base * (.65 + .35 * max(0., normal.y)) + vec3(1., .73, .4) * windows * .3;
      } else if (channel > 6.5 && channel < 7.5) {
        float angle = atan(p.z, p.y);
        float rows = .5 + .5 * sin(angle * 92.);
        float n = noise3(p * 36.);
        if (gl_FrontFacing) {
          float seam = smoothstep(.46, .49, abs(fract((p.x + .55) * 18.) - .5));
          base = mix(vec3(.075, .12, .16), vec3(.2, .27, .3), n);
          c = base * (.42 + .35 * max(0., normal.z)) + lightField(r) * .32;
          c = mix(c, vec3(.055, .075, .09), seam * .7);
          float lamp = step(.91, hash2(vec2(floor(p.x * 38.), floor(angle * 28.))));
          c += vec3(1., .72, .38) * lamp * .38;
        } else {
          base = mix(vec3(.12, .24, .15), vec3(.34, .48, .22), n * .75 + rows * .18);
          c = base * (.82 + .35 * max(0., normal.y));
        }
      } else {
        float l1 = max(0., dot(normal, normalize(vec3(-.38, .82, .44))));
        float l2 = max(0., dot(normal, normalize(vec3(.48, -.68, .45))));
        c = base * (.18 + .64 * l1 + vec3(.3, .5, .72) * l2);
        c += lightField(r) * surface.x * (tint * .68 + .32);
        c += vec3(.42, .72, .98) * f * (.2 + .2 * emission);
        c += vec3(.85, .94, 1.) * surface.x * spot(r, vec3(-.34, .67, .51), 95.);
      }
      if (channel > 5.5 && channel < 6.5) {
        c = mix(c, vec3(.25, .65, .86) + lightField(r) * .65, .46);
        c += vec3(.6, .9, 1.) * f * .55;
      }
      if (surface.y > .01) {
        float pulse = steady > .5 ? 1. : .9 + .1 * cos(clock * 3.4 + p.x * 11.);
        c = c * .32 + tint * surface.y * (.65 + emission * .55 * pulse);
      }
      if (channel > 1.5 && channel < 2.5) {
        float flicker = steady > .5 ? 1. : .92 + .08 * sin(clock * 37. + p.x * 60.);
        float power = mix(.24, 2.15 * flicker, emission);
        c = tint * (.08 + mix(vec3(.5, .72, 1.), vec3(1.), emission) * power);
      }
      float wet = channel > 2.5 && channel < 3.5 ? immersed() : channel > 3.5 && channel < 4.5 && !gl_FrontFacing ? immersed() : 0.;
      if (wet > 0.) c = mix(c, c * .35 + liquid() * 1.15, wet);
    }
    #ifdef HULL
      float blade = cut < 1. ? 1. - smoothstep(.15, 1.55, distanceToCut / width) : 0.;
      float boundary = (1. - smoothstep(.003, .012, abs(p.y))) * smoothstep(0., .15, spread);
      c = mix(c, mix(vec3(.65, .82, 1.), vec3(.35, .95, 1.), emission), max(blade, boundary) * .9);
    #endif
    gl_FragColor = vec4(focus(c, f), 1.);
  }`;

export function optics() {
  const uniforms = {
    cut: { value: 1 }, spread: { value: 0 }, clock: { value: 0 },
    emission: { value: 0 }, steady: { value: 0 }, level: { value: -1 }
  };
  function material(isHull = false) {
    return new ShaderMaterial({
      defines: isHull ? { HULL: 1 } : {},
      uniforms: { ...uniforms, chosen: { value: 0 } },
      vertexShader: vertex, fragmentShader: fragment,
      side: DoubleSide, toneMapped: false
    });
  }
  return { ...uniforms, uniforms, material };
}

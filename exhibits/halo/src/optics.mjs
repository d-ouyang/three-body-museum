import { DoubleSide, ShaderMaterial } from 'three';

// Reflection-vector driven ceramic and machined alloy. The object-space z
// section is shared with model.pick(); solid back faces become layered cut
// surfaces while open cabin shells reveal a ribbed, pipe-lined inner wall.
// finish = [reflectance, emission, role]: 0 shell, 1 metal, 2 warp emitter,
// 3 fusion glow, 4 ceramic solid, 5 radiator, 6 glazing, 8 engine-ring alloy.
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
  uniform float cutZ, chosen, clock, warp, steady;
  const float TAU = 6.28318530718;
  const vec3 KEY = vec3(-.5, .72, .48);
  const vec3 ICE = vec3(.42, .82, 1.);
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
  float filament(float x) {
    float d = abs(fract(x) - .5);
    return 1. - smoothstep(0., max(fwidth(x) * .8, .005), d);
  }
  float fresnel(vec3 normal) {
    return pow(1. - clamp(abs(normal.z), 0., 1.), 2.65);
  }
  float ringAngle() { return atan(p.z, p.y); }

  // Cold softboxes, a warm remote horizon and narrow moving reflection strips.
  vec3 lightField(vec3 r) {
    float h = r.y - .12 * r.x + .15 * r.z;
    vec3 c = vec3(.009, .017, .032);
    c += smoothstep(-.10, .70, h) * mix(vec3(.13, .22, .34), vec3(.64, .76, .89), .48 + .34 * r.x);
    c += vec3(.95, .98, 1.) * .88 * spot(r, KEY, 7.);
    c += vec3(.37, .57, .81) * .54 * spot(r, vec3(.7, .3, -.54), 13.);
    c += vec3(.16, .34, .59) * .43 * gauss((h + .36) * 6.8);
    c += vec3(.74, .85, .96) * .46 * gauss((h - .23 + .11 * r.x) * 27.);
    c += vec3(.94, .98, 1.) * .86 * spot(r, vec3(-.31, .82, .48), 180.);
    c += vec3(.62, .84, 1.) * .52 * spot(r, vec3(.72, -.38, .58), 620.);
    c += vec3(.68, .48, .28) * .13 * gauss((h + .61) * 14.);
    return c;
  }
  vec3 shade(vec3 base, vec3 normal, float reflectance, float dim) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.62, -.38, .45))));
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    float f = fresnel(normal);
    vec3 c = base * (vec3(.13, .16, .21) + vec3(1., .965, .91) * key * .68 + vec3(.29, .46, .66) * fill * .27);
    c += lightField(r) * (.12 + reflectance * .32) * (base * .52 + .48) * dim;
    c += vec3(.88, .95, 1.) * reflectance * dim * (.50 * spot(r, KEY, 145.) + .32 * spot(r, vec3(.52, -.46, .72), 540.));
    c += vec3(.25, .51, .78) * f * (.16 + .24 * reflectance);
    return c;
  }
  float blade() {
    if (cutZ > 8.) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.7, .004), cutZ - p.z);
  }

  vec3 ringAlloy(vec3 normal, float distortion, float dim) {
    float a = ringAngle(), u = a / TAU + .5;
    vec2 grid = vec2(u * 48., (p.x / .34 + .5) * 7.);
    vec2 cell = floor(grid), uv = fract(grid);
    float broad = max(filament(grid.x), filament(grid.y));
    float fine = filament(u * 192.) * .28 + filament(p.x * 58.) * .20;
    float panel = hash2(cell);
    float brush = noise3(vec3(p.x * 170., u * 210., length(p.yz) * 90.));
    vec3 base = tint * (.82 + panel * .22 + brush * .07) * (1. - broad * .27 - fine * .11);
    vec3 c = shade(base, normal, surface.x, dim);
    c += vec3(.3, .43, .57) * broad * .10;
    float circumference = pow(.5 + .5 * cos(a * 2. + .65), 18.);
    float edge = gauss((abs(p.x) - .128) * 150.);
    c += vec3(.68, .79, .91) * circumference * (.07 + .16 * edge);
    c += vec3(.95, .79, .51) * edge * .075;
    // Two frequencies of spatial shear travel over the ring after node ignition.
    float phase = steady > .5 ? .7 : clock;
    float wave = pow(.5 + .5 * sin(a * 12. + length(p.yz) * 54. - phase * 4.2), 12.);
    float shear = pow(.5 + .5 * sin(a * 5. - p.x * 74. + phase * 2.1), 20.);
    c += ICE * distortion * (wave * .19 + shear * .13) * (.35 + .65 * circumference);
    c += vec3(.32, .46, 1.) * distortion * broad * .07;
    return c;
  }

  vec3 ceramic(vec3 normal, float dim) {
    float a = ringAngle() / TAU + .5;
    float broad = max(filament(p.x * 8.5), filament(a * 32.));
    float fine = filament(p.x * 31.) * .30 + filament(a * 96.) * .18;
    float panel = hash2(floor(vec2(p.x * 8.5, a * 32.)));
    float grain = noise3(p * 95.) * .55 + noise3(p * 260.) * .45;
    vec3 base = tint * (.90 + panel * .12 + grain * .035) * (1. - broad * .19 - fine * .065);
    vec3 c = shade(base, normal, surface.x, dim);
    c += vec3(.28, .4, .51) * broad * .055;
    // Deterministic occupied cabins, with tiny warm and cold glazed apertures.
    if ((p.x > -.11 && p.x < .43 || p.x > -.56 && p.x < -.20) && abs(normalize(o).z) > .10) {
      vec2 grid = vec2((p.x + 1.22) * 22., a * 36.);
      vec2 cell = floor(grid), uv = fract(grid);
      float rnd = hash2(cell);
      float window = step(.85, rnd) * step(.25, uv.x) * step(uv.x, .75) * step(.31, uv.y) * step(uv.y, .69);
      vec3 warm = mix(vec3(1., .68, .34), vec3(.52, .81, 1.), step(.94, rnd));
      c += warm * window * .54;
      float frame = step(.85, rnd) * (filament(grid.x) + filament(grid.y));
      c += vec3(.4, .5, .59) * frame * .08;
    }
    return c + tint * .055;
  }

  vec3 lining(vec3 normal) {
    float a = ringAngle() / TAU + .5;
    float ribs = filament(p.x * 18.);
    float rails = filament(a * 32.);
    float pipes = filament(a * 12. + p.x * .16);
    float guides = filament(p.x * 5.5);
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    vec3 c = vec3(.026, .043, .066) + lightField(r) * .17 + tint * .045;
    c += vec3(.37, .49, .61) * (ribs * .52 + rails * .31);
    c += vec3(.55, .48, .32) * pipes * .17;
    c += ICE * guides * (.38 + warp * .52);
    c += vec3(.3, .48, .65) * fresnel(normal) * .30;
    return c;
  }

  vec3 radiator(vec3 normal, float dim) {
    float r = length(p.yz);
    float frame = max(filament(p.x * 8.), filament(r * 10.));
    float grid = max(filament(p.x * 34.), filament(r * 38.));
    float cell = hash2(floor(vec2(p.x * 17., r * 19.)));
    vec3 base = tint * (.78 + cell * .19) * (1. - frame * .21 - grid * .10);
    vec3 c = shade(base, normal, surface.x, dim);
    c += vec3(.64, .76, .85) * frame * .12;
    c += vec3(.64, .30, .13) * grid * .045;
    c += vec3(.94, .65, .31) * surface.y * (.22 + .20 * frame);
    c += vec3(.73, .87, 1.) * fresnel(normal) * .18;
    return c;
  }

  vec3 sectionSurface(float kind, vec3 normal) {
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    float key = max(0., dot(normal, normalize(KEY)));
    float grain = noise3(p * 62.) * .65 + noise3(p * 173.) * .35;
    vec3 c;
    if (kind > 7.5) {
      float lathe = .5 + .5 * sin(length(p.yz) * 410. + grain * 2.);
      float laminate = .5 + .5 * sin(p.x * 260.);
      c = mix(vec3(.12, .17, .23), tint, .42 + key * .30);
      c += vec3(.43, .57, .69) * (lathe * .16 + laminate * .12);
      c += lightField(r) * .18;
    } else if (kind > 4.5 && kind < 5.5) {
      float strata = .5 + .5 * sin((length(p.yz) + p.x * .31) * 150.);
      c = mix(vec3(.12, .09, .07), tint * .62, .35 + key * .34);
      c += vec3(.63, .36, .18) * strata * .17 + vec3(grain * .035);
    } else if (kind > 3.5 && kind < 4.5) {
      c = tint * (.26 + key * .48 + grain * .18);
      c += vec3(.45, .54, .61) * grain * .055;
    } else if (kind > 1.5 && kind < 2.5) {
      c = mix(vec3(.07, .18, .25), ICE, .34 + key * .28 + grain * .14);
    } else {
      float brush = noise3(vec3(p.x * 18., p.y * 130., p.z * 130.));
      c = tint * (.22 + key * .48 + brush * .21) + lightField(r) * surface.x * .15;
    }
    return c;
  }

  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float kind = surface.z;
    float nodes = smoothstep(.02, .34, warp);
    float distortion = smoothstep(.22, .72, warp);
    float trail = smoothstep(.50, .96, warp);
    float dim = 1. - trail * .58;
    vec3 c;
    if (!gl_FrontFacing && kind < .5) {
      c = lining(normal);
    } else if (!gl_FrontFacing && !(kind > 5.5 && kind < 6.5)) {
      c = sectionSurface(kind, normal);
    } else if (kind > 7.5) {
      c = ringAlloy(normal, distortion, dim);
    } else if (kind < .5) {
      c = ceramic(normal, dim);
    } else if (kind > 4.5 && kind < 5.5) {
      c = radiator(normal, dim);
    } else if (kind > 1.5 && kind < 2.5) {
      float a = ringAngle(), u = fract(a / TAU + .5);
      float sequential = smoothstep(u * .74, u * .74 + .17, warp);
      float phase = steady > .5 ? 1.15 : clock;
      float crest = pow(.5 + .5 * cos(a - phase * 3.4), 22.);
      c = shade(tint, normal, surface.x, dim) * .26 + tint * .055;
      c += mix(vec3(.08, .24, .34), vec3(.7, .95, 1.), sequential) * (.10 + nodes * (.38 + crest * 1.65));
      c += ICE * distortion * crest * .30;
    } else if (kind > 2.5 && kind < 3.5) {
      float power = 1. - smoothstep(.55, .94, warp);
      c = tint * (.08 + power * 1.2) + ICE * power * .28;
    } else if (kind > 5.5 && kind < 6.5) {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = shade(tint, normal, surface.x, dim) * .52;
      c += tint * surface.y * .40 + lightField(r) * .24;
      c += vec3(.5, .79, 1.) * fresnel(normal) * .42;
      c += vec3(.85, .95, 1.) * spot(r, KEY, 260.) * .42;
    } else {
      c = shade(tint, normal, surface.x, dim);
      float machined = filament(p.x * 29.) * .035 + filament((p.y + p.z) * 37.) * .025;
      c *= 1. - machined;
      if (surface.y > .01) {
        float phase = steady > .5 ? .4 : clock;
        float pulse = .90 + .10 * sin(phase * 2.4 + p.x * 9.);
        c = c * .42 + tint * surface.y * (.66 + pulse * .28);
      }
    }
    c = mix(c, mix(vec3(.55, .84, 1.), ICE * 1.25, distortion), blade() * .62);
    c += ICE * blade() * .12;
    float f = fresnel(normal);
    c += ICE * chosen * (.06 + .55 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, warp = { value: 0 }, steady = { value: 0 };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutZ, clock, warp, steady, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { cutZ, clock, warp, steady, material };
}

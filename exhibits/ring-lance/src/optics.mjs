import { DoubleSide, ShaderMaterial } from 'three';

// Reflection-vector driven mirror alloy and white ceramic. finish = [reflect,
// emission, channel]: 1 cut hull, 2 ring emitter, 3 thruster, 4 ceramic,
// 5 glass, 6 red identification band, 7 inner glow core, 8 charged rail,
// 9 engine metal. HULL meshes take the radial wedge cut; their back faces
// become a ribbed, cold-lit inner lining.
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
  vec3 r;
  uniform float cut, spread, chosen, clock, emission, steady;
  const float TAU = 6.28318530718;
  vec3 KEY = vec3(-.46, .76, .46);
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
  // Steel-blue softboxes, a warm fleet-red horizon and crisp moving strips.
  vec3 lightField(vec3 v) {
    float h = v.y - .12 * v.x + .14 * v.z;
    vec3 steel = vec3(.74, .84, .98), white = vec3(1., .99, .965);
    vec3 c = vec3(.012, .022, .044);
    c += smoothstep(.06, .68, h) * mix(vec3(.18, .32, .52), steel, .55 + .35 * v.x);
    c += white * 1.04 * spot(v, vec3(-.62, .72, .4), 8.);
    c += steel * .70 * spot(v, vec3(.65, .42, -.48), 12.);
    c += vec3(.26, .52, .88) * .44 * gauss((h + .36) * 8.);
    c += white * .5 * gauss((h - .26 + .12 * v.x) * 42.);
    c += vec3(.76, .88, 1.) * .48 * spot(v, vec3(-.25, -.92, -.31), 9.);
    c += vec3(.88, .26, .22) * .12 * gauss((h + .62) * 15.);
    return c;
  }
  float fresnel(vec3 normal) { return pow(1. - clamp(normal.z, 0., 1.), 2.65); }
  float pulse() { return steady > .5 ? .92 : .86 + .14 * sin(clock * 2.6 + p.x * 11.); }

  vec3 shade(vec3 base, vec3 normal, float reflectance, float f) {
    float l1 = max(0., dot(normal, normalize(KEY)));
    float l2 = max(0., dot(normal, normalize(vec3(.55, -.52, .36))));
    vec3 c = base * (.20 + .62 * l1 + .16 * l2 * vec3(.68, .82, 1.));
    c += lightField(r) * reflectance * (base * .68 + .30);
    c += vec3(.45, .72, 1.) * f * (.16 + .22 * reflectance);
    c += vec3(.88, .95, 1.) * reflectance * .34 * spot(r, KEY, 130.);
    c += spot(r, vec3(.32, -.52, .8), 620.) * vec3(.55, .8, 1.) * reflectance * .24;
    return c;
  }

  vec3 hull(vec3 normal, vec3 v, float f) {
    float a = atan(p.z, p.y) / TAU + .5;
    float s = (p.x + 1.5) / 4.;
    float axialSeam = smoothstep(.455, .497, abs(fract(s * 18.) - .5));
    float longSeam = smoothstep(.465, .497, abs(fract(a * 24.) - .5));
    float seam = axialSeam * .10 + longSeam * .06;
    float grain = noise3(p * 28.) * .62 + noise3(p * 96.) * .38;
    vec2 cell = floor(vec2(s * 18., a * 24.));
    float panel = hash2(cell);
    vec3 base = tint * (.88 + panel * .07 + grain * .05) * (1. - seam);
    // A pale ceramic flush panel around identification banding.
    float tile = step(.94, hash2(cell + 3.7));
    base = mix(base, vec3(.88, .91, .94), tile * .24);
    vec3 c = shade(base, normal, surface.x, f);
    c += vec3(.62, .76, .9) * axialSeam * .08;
    // Scattered cold nav lights and two fine caution lines.
    vec2 ncell = floor(vec2(s * 74., a * 64.));
    float nav = step(.973, hash2(ncell + 11.)) * step(.32, fract(s * 74.)) * step(fract(s * 74.), .68)
      * step(.34, fract(a * 64.)) * step(fract(a * 64.), .66);
    c += vec3(.55, .89, 1.) * nav * .75;
    float caution = gauss((abs(p.x + .02) - .03) * 130.) * step(.55, fract(a * 24.)) * step(.2, abs(p.x));
    c += vec3(.9, .22, .2) * caution * .22;
    return c;
  }

  vec3 lining(vec3 normal, float f) {
    float a = atan(p.z, p.y) / TAU + .5;
    float s = (p.x + 1.5) / 4.;
    float rib = smoothstep(.42, .495, abs(fract(s * 34.) - .5));
    float rail = smoothstep(.44, .495, abs(fract(a * 36.) - .5));
    vec3 c = vec3(.028, .048, .074) + lightField(r) * .2;
    c += (rib * .22 + rail * .10) * vec3(.46, .64, .82);
    float guide = 1. - smoothstep(0., .028, abs(fract(s * 9.) - .5));
    c += vec3(.26, .74, 1.) * guide * (.42 + .58 * emission);
    c += vec3(.7, .32, .26) * (1. - smoothstep(0., .012, abs(fract(s * 18. + .5) - .5))) * .28;
    return c + f * vec3(.24, .46, .66);
  }

  vec3 ceramicShade(vec3 normal, float f) {
    float a = atan(p.z, p.y) / TAU + .5;
    float seam = smoothstep(.46, .495, abs(fract((p.x + 1.5) * 6.5) - .5)) * .12
      + smoothstep(.46, .495, abs(fract(a * 20.) - .5)) * .07;
    float grain = noise3(p * 38.) * .6 + noise3(p * 124.) * .4;
    vec3 base = tint * (.88 + grain * .07) * (1. - seam);
    vec3 c = shade(base, normal, surface.x, f);
    c += vec3(.6, .74, .88) * seam * .16;
    return c;
  }

  void main() {
    #ifdef HULL
      float longitude = p.z / max(length(p.yz), .00001);
      float distanceToCut = cut - longitude;
      float width = max(fwidth(longitude), .001);
      if (cut < 1. && distanceToCut < 0.) discard;
    #endif
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    r = reflect(vec3(0., 0., -1.), normal);
    float f = fresnel(normal);
    float channel = surface.z;
    vec3 c;
    if (channel > .5 && channel < 1.5) {
      c = gl_FrontFacing ? hull(normal, r, f) : lining(normal, f);
    } else if (channel > 1.5 && channel < 2.5) {
      float a = atan(p.z, p.y) / TAU + .5;
      float sequential = smoothstep(a * .72, a * .72 + .16, emission);
      float phase = steady > .5 ? 1.15 : clock;
      float crest = pow(.5 + .5 * cos(atan(p.z, p.y) - phase * 3.4), 22.);
      c = shade(tint * .45, normal, .2, f);
      vec3 lit = mix(vec3(.16, .44, .64), vec3(.72, .96, 1.), sequential);
      c += lit * (.10 + surface.y * .35 + emission * (.42 + sequential * (.52 + crest * 1.25)));
    } else if (channel > 2.5 && channel < 3.5) {
      float power = 1. - .68 * smoothstep(.35, 1., emission);
      float flicker = steady > .5 ? 1. : .9 + .1 * sin(clock * 31. + p.x * 22.);
      vec3 hot = mix(vec3(.24, .5, .96), vec3(.72, .92, 1.), power);
      c = tint * (.12 + power * .22) + hot * power * (.68 + .32 * flicker);
    } else if (channel > 3.5 && channel < 4.5) {
      c = ceramicShade(normal, f);
    } else if (channel > 4.5 && channel < 5.5) {
      c = shade(tint, normal, .86, f) * .55;
      c += tint * .34 + lightField(r) * .26;
      c += vec3(.52, .8, 1.) * f * .42;
      c += vec3(.86, .95, 1.) * spot(r, KEY, 260.) * .38;
    } else if (channel > 5.5 && channel < 6.5) {
      c = shade(tint, normal, .38, f) * 1.12;
      c += vec3(.9, .45, .38) * f * .08;
    } else if (channel > 6.5 && channel < 7.5) {
      float power = (.34 + .66 * emission) * pulse();
      c = tint * (power * 1.15) + vec3(.14, .38, .58) * power * .3;
    } else if (channel > 7.5 && channel < 8.5) {
      float phase = steady > .5 ? .9 : clock;
      float wave = pow(.5 + .5 * sin(p.x * 14. - phase * 8.), 5.);
      c = shade(tint, normal, surface.x, f) * .8;
      c += vec3(.5, .86, 1.) * (emission * (.55 + .9 * wave) + .10) * (.55 + surface.y * 1.3);
    } else {
      c = shade(tint, normal, surface.x, f);
      if (channel > 8.5) {
        float facet = noise3(p * 42.) * .55 + noise3(p * 130.) * .45;
        c *= .86 + facet * .22;
      }
      if (surface.y > .01) {
        c = c * .35 + tint * surface.y * (.52 + .38 * emission) * pulse();
      }
    }
    #ifdef HULL
      float blade = cut < 1. ? 1. - smoothstep(.15, 1.55, distanceToCut / width) : 0.;
      c = mix(c, mix(vec3(.62, .84, 1.), vec3(.4, .95, 1.), emission), blade * .88);
    #endif
    c += vec3(.2, .82, 1.) * chosen * (.07 + .65 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const uniforms = {
    cut: { value: 1 }, spread: { value: 0 }, clock: { value: 0 },
    emission: { value: 0 }, steady: { value: 0 }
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

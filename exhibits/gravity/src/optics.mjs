import { DoubleSide, ShaderMaterial } from 'three';

// Orthographic view-space shading for the Gravity ship:
// - Outer hull: pristine white ceramic-alloy cylinder with warm illuminated
//   portholes and exterior gallery lights, faithful to Death's End.
// - Inner lining: structural ribbed truss revealed in 4D cutaway / exploded view.
const vertex = /* glsl */`
  varying vec3 p, n;
  #ifdef INSIDE
    attribute vec3 alloy;
    attribute vec3 finish;
    varying vec3 tint, surface;
  #endif
  void main() {
    p = position;
    n = normalMatrix * normal;
    #ifdef INSIDE
      tint = alloy;
      surface = finish;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const shared = /* glsl */`
  varying vec3 p, n;
  uniform float broadcast, chosen, clock;
  const float TAU = 6.28318530718;
  float gauss(float x) { return exp(-x * x); }
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  float hash2(vec2 v) {
    v = fract(v * vec2(123.34, 456.21));
    v += dot(v, v + 45.32);
    return fract(v.x * v.y);
  }
  vec3 lightField(vec3 r) {
    float h = r.y - .12 * r.x + .14 * r.z;
    vec3 steel = vec3(.75, .85, .97);
    vec3 white = vec3(1., .985, .96);
    vec3 c = vec3(.018, .028, .048);
    c += smoothstep(.08, .68, h) * mix(vec3(.22, .34, .5), steel, .55 + .35 * r.x);
    c += white * .9 * spot(r, vec3(-.62, .72, .4), 8.);
    c += steel * .65 * spot(r, vec3(.65, .42, -.48), 12.);
    c += vec3(.32, .56, .88) * .35 * gauss((h + .36) * 8.);
    return c;
  }
  vec3 focus(vec3 c, float f) {
    vec3 ice = vec3(.22, .85, 1.);
    return c + ice * chosen * (.07 + .65 * f);
  }
`;

const hull = shared + /* glsl */`
  uniform float cut, spread;

  vec3 whiteCylinder(vec3 normal, vec3 r, float f) {
    float a = atan(p.y, p.z) / TAU + .5;
    float s = (p.x + 1.8) / 3.6;

    // Subtle matte white ceramic-composite plating
    float ringBand = abs(fract(s * 18.) - .5);
    float longBand = abs(fract(a * 24.) - .5);
    float seam = smoothstep(.475, .498, ringBand) * .12 + smoothstep(.482, .498, longBand) * .08;

    float l1 = max(0., dot(normal, normalize(vec3(-.42, .78, .48))));
    float l2 = max(0., dot(normal, normalize(vec3(.55, -.58, .35))));
    vec3 base = vec3(.86, .89, .93) - seam * vec3(.22, .25, .28);
    // Faint blue-grey trim rings near bow and stern
    float trim = gauss((s - .11) * 58.) + gauss((s - .88) * 58.);
    base = mix(base, vec3(.34, .46, .58), trim * .45);

    vec3 c = base * (.24 + .72 * l1 + .18 * l2 * vec3(.65, .8, 1.));
    c += lightField(r) * .18;
    c += vec3(.75, .88, 1.) * f * .36;
    c += spot(r, vec3(-.5, .75, .42), 95.) * vec3(.45, .5, .58);

    // Warm illuminated portholes & exterior gallery lights (Death's End)
    if (s > .14 && s < .84) {
      vec2 cell = vec2(floor(s * 72.), floor(a * 64.));
      vec2 uv = vec2(fract(s * 72.), fract(a * 64.));
      float rnd = hash2(cell);
      float lit = step(.68, rnd) * step(.32, uv.x) * step(uv.x, .68) * step(.38, uv.y) * step(uv.y, .62);
      // Gallery strips along midship decks
      float gallery = step(.45, abs(fract(s * 9.) - .5)) * step(.35, uv.y) * step(uv.y, .65) * step(.55, hash2(cell + 7.1));
      vec3 warm = mix(vec3(1., .86, .62), vec3(.88, .95, 1.), step(.85, rnd));
      c += warm * (lit * .95 + gallery * .45);
    }

    // Subtle gravitational-wave resonance shimmer along the cylinder when broadcasting
    if (broadcast > .01) {
      float wave = pow(.5 + .5 * sin(p.x * 16. - clock * 5.2), 6.);
      c += vec3(.22, .78, 1.) * wave * broadcast * (.12 + .35 * f);
    }
    return c;
  }

  vec3 lining(vec3 normal, vec3 r, float f) {
    float a = atan(p.y, p.z) / TAU;
    float s = (p.x + 1.8) / 3.6;
    float rib = smoothstep(.42, .49, abs(fract(s * 24.) - .5));
    float rail = smoothstep(.43, .49, abs(fract(a * 32.) - .5));
    vec3 c = vec3(.05, .075, .11) + lightField(r) * .2;
    c += (rib * .14 + rail * .1) * vec3(.52, .68, .84);
    c += vec3(.14, .62, .85) * (1. - smoothstep(.0, .02, abs(fract(s * 6.) - .5))) * (.35 + .45 * broadcast);
    return c + f * vec3(.34, .48, .64);
  }

  void main() {
    float longitudinal = p.z / max(length(p.yz), .00001);
    float distanceToCut = cut - longitudinal;
    float width = max(fwidth(longitudinal), .001);
    if (cut < 1. && distanceToCut < 0.) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.8);
    vec3 c = gl_FrontFacing ? whiteCylinder(normal, r, f) : lining(normal, r, f);
    float blade = cut < 1. ? 1. - smoothstep(.15, 1.55, distanceToCut / width) : 0.;
    float boundary = (1. - smoothstep(.003, .012, abs(p.y))) * smoothstep(0., .15, spread);
    c = mix(c, mix(vec3(.55, .82, .98), vec3(.45, .95, 1.), broadcast), max(blade, boundary) * .88);
    gl_FragColor = vec4(focus(c, f), 1.);
  }`;

const inner = shared + /* glsl */`
  varying vec3 tint, surface;
  void main() {
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.3);
    float l1 = max(0., dot(normal, normalize(vec3(-.38, .82, .44))));
    float l2 = max(0., dot(normal, normalize(vec3(.48, -.68, .45))));
    vec3 c = tint * (.16 + .74 * l1 + vec3(.32, .52, .72) * l2);
    c += lightField(r) * surface.x * (tint * .75 + .25);
    c += vec3(.44, .74, .96) * f * (.22 + .22 * broadcast);
    c += vec3(.82, .92, 1.) * surface.x * .95 * spot(r, vec3(-.34, .67, .51), 80.);

    // surface.y > 0: steady or broadcast-boosted emission (lights, engine glow, core)
    if (surface.y > .01) {
      float pulse = .85 + .15 * cos(clock * 3.4 + p.x * 11.);
      c = c * .3 + tint * surface.y * (.45 + broadcast * .95 * pulse);
    }
    // surface.z > 0: degenerate vibrating string / resonance energy
    if (surface.z > .01) {
      float wave = .5 + .5 * sin(p.x * 24. - clock * 9.5);
      float glow = .25 + broadcast * (.85 + .65 * pow(wave, 3.));
      c += tint * surface.z * glow + vec3(.45, .9, 1.) * f * broadcast * surface.z;
    }
    gl_FragColor = vec4(focus(c, f), 1.);
  }`;

export function optics() {
  const broadcast = { value: 0 }, clock = { value: 0 }, cut = { value: 1 }, spread = { value: 0 };
  function material(isHull) {
    return new ShaderMaterial({
      defines: isHull ? {} : { INSIDE: 1 },
      uniforms: { broadcast, clock, cut, spread, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: isHull ? hull : inner,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { broadcast, clock, cut, spread, material };
}

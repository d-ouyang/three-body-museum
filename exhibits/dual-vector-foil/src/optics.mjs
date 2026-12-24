import {
  AddEquation, CustomBlending, DoubleSide, OneFactor, ShaderMaterial, ZeroFactor
} from 'three';
import { PLANE } from './layout.mjs';

// All materials use the same object-space z section. The boat additionally
// removes geometry below y=0 after its sink translation, mirrored by pick().
// Reflections are evaluated in view space, so narrow highlights travel as the
// visitor rotates the model instead of staying painted on the hull.
export const additive = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};

const kitVertex = /* glsl */`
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

const plainVertex = /* glsl */`
  varying vec3 p, n, o;
  varying vec2 st;
  void main() {
    p = position;
    o = normal;
    st = uv;
    n = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const common = /* glsl */`
  const vec3 KEY = vec3(-.45, .72, .53);
  const vec3 ICE = vec3(.32, .76, 1.);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  float gauss(float x) { return exp(-x * x); }
  float hash2(vec2 v) {
    v = fract(v * vec2(123.34, 456.21));
    v += dot(v, v + 45.32);
    return fract(v.x * v.y);
  }
  float hash3(vec3 v) { return fract(sin(dot(v, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise3(vec3 v) {
    vec3 i = floor(v), f = fract(v);
    f = f * f * (3. - 2. * f);
    return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + 1.), f.x), f.y), f.z);
  }
  float filament(float x) {
    float d = abs(fract(x) - .5);
    return 1. - smoothstep(0., max(fwidth(x) * .8, .006), d);
  }
  float fresnel(vec3 normal) { return pow(1. - clamp(abs(normal.z), 0., 1.), 2.65); }
  vec3 light(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.7, -.3, .5))));
    return vec3(.075, .09, .13) + vec3(1., .96, .89) * key * .74
      + vec3(.32, .48, .72) * fill * .29;
  }
  // Broad softboxes, a cool horizon and three polished-metal strip glints.
  vec3 lightField(vec3 r) {
    float h = r.y - .12 * r.x + .15 * r.z;
    vec3 c = vec3(.012, .019, .034);
    c += smoothstep(-.12, .68, h) * mix(vec3(.16, .24, .34), vec3(.68, .79, .9), .5 + .35 * r.x);
    c += vec3(.94, .97, 1.) * .76 * spot(r, KEY, 8.);
    c += vec3(.38, .58, .82) * .46 * spot(r, vec3(.7, .32, -.58), 14.);
    c += vec3(.19, .34, .55) * .42 * gauss((h + .36) * 6.5);
    c += vec3(.73, .84, .96) * .42 * gauss((h - .24 + .1 * r.x) * 28.);
    c += vec3(1., .94, .82) * .68 * spot(r, vec3(-.3, .82, .48), 165.);
    c += vec3(.72, .9, 1.) * .58 * spot(r, vec3(.62, -.4, .68), 540.);
    return c;
  }
  vec3 alloyLight(vec3 base, vec3 normal, float reflectance) {
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    float f = fresnel(normal);
    vec3 c = base * light(normal);
    c += lightField(r) * (.10 + reflectance * .34) * (base * .54 + .46);
    c += vec3(.94, .97, 1.) * reflectance * (.52 * spot(r, KEY, 145.) + .38 * spot(r, vec3(.55, -.44, .71), 620.));
    c += vec3(.3, .54, .78) * f * (.13 + reflectance * .25);
    return c;
  }
  float blade(vec3 p, vec3 o, float cutZ) {
    if (cutZ > 8. || abs(o.z) > .995) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .003), cutZ - p.z);
  }
  // The spill is derived from the boat: ceramic silver, rescue orange,
  // gunmetal and instrument cyan, never an unrelated RGB rainbow.
  vec3 hullPalette(float t, float grain) {
    vec3 c = mix(vec3(.12, .18, .25), vec3(.68, .77, .86), smoothstep(.08, .82, t));
    c = mix(c, vec3(.95, .48, .14), smoothstep(.69, .96, sin(t * 19. + grain * 4.)) * .8);
    c = mix(c, vec3(.18, .75, .93), smoothstep(.72, .98, cos(t * 27. - grain * 3.)) * .7);
    return c;
  }
`;

const kitFragment = /* glsl */`
  varying vec3 p, n, o, tint, surface;
  uniform float cutZ, chosen, sink, melt, clock, effect, decay;
  ${common}

  vec3 lining(vec3 normal) {
    float ribs = filament(p.x * 18.);
    float rails = filament((p.z + p.x * .035) * 29.);
    float guides = filament((p.z - p.x * .025) * 5.);
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    vec3 c = vec3(.075, .105, .14) + lightField(r) * .22;
    c += vec3(.48, .59, .68) * (ribs * .6 + rails * .4);
    c += ICE * guides * (.32 + .22 * (1. - decay));
    c += vec3(.32, .43, .57) * fresnel(normal) * .4;
    return c;
  }

  // Closed solids expose a material-specific section rather than a flat hatch.
  vec3 sectionSurface(float role, vec3 normal) {
    float grain = noise3(p * 55.) * .65 + noise3(p * 143.) * .35;
    float hatch = pow(.5 + .5 * sin((p.x - p.y + p.z * .2) * 230.), 10.);
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    if (role > 3.5 && role < 4.5) {
      return tint * (.26 + grain * .25) + vec3(.18, .24, .29) * hatch * .12;
    }
    if (role > 4.5) {
      float flow = .5 + .5 * sin(p.y * 35. + p.x * 17. - clock * 1.8);
      return tint * (.35 + .35 * flow) + vec3(.48, .35, .82) * (hatch * .15 + fresnel(normal) * .25);
    }
    if (role > 2.5 && role < 3.5) return tint * (.62 + grain * .25 + hatch * .28);
    if (role > 1.5) return tint * (.24 + grain * .16) + ICE * fresnel(normal) * .24;
    vec3 c = tint * (.22 + max(0., dot(normal, normalize(KEY))) * .46 + grain * .17 + hatch * .1);
    return c + lightField(r) * max(.12, surface.x) * .17;
  }

  void main() {
    if (p.z > cutZ + 1e-4) discard;
    float h = p.y - sink;
    if (melt > .5 && h < 0.) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float role = surface.z;
    vec3 c;
    if (!gl_FrontFacing && role < .5) {
      c = lining(normal);
    } else if (!gl_FrontFacing) {
      c = sectionSurface(role, normal);
    } else if (role < .5) {
      // Two seam frequencies, deterministic cabin windows and service lights.
      float broad = max(filament(p.x * 13.5), filament((p.z + p.x * .04) * 18.));
      float fine = filament(p.x * 43.) * .3 + filament(p.z * 39.) * .2;
      float panel = hash2(floor(vec2(p.x * 13.5, p.z * 18.)));
      vec3 base = tint * (.9 + panel * .14) * (1. - broad * .22 - fine * .08);
      c = alloyLight(base, normal, surface.x);
      c += vec3(.24, .36, .48) * broad * .07;
      vec2 grid = vec2((p.x + .25) * 25., (p.y + .05) * 53.);
      vec2 cell = floor(grid), uv = fract(grid);
      float rnd = hash2(cell);
      float window = step(.78, rnd) * step(.22, uv.x) * step(uv.x, .78) * step(.28, uv.y) * step(uv.y, .72);
      window *= step(.2, abs(normalize(o).z));
      vec3 cabin = mix(vec3(1., .58, .25), vec3(.28, .76, 1.), step(.93, rnd));
      c += cabin * window * .72;
      float service = step(.975, hash2(cell + 8.3)) * filament(p.x * 25.);
      c += ICE * service * .24;
    } else if (role > 3.5 && role < 4.5) {
      float weave = sin(p.x * 310.) * sin(p.y * 280.) * .035;
      c = tint * (light(normal) + weave + .24);
      c += vec3(.055, .08, .1) + vec3(.2, .29, .35) * fresnel(normal) * .09;
    } else if (role > 4.5) {
      float flow = .5 + .5 * sin(p.y * 29. + p.x * 16. + noise3(p * 12.) * 4. - clock * 1.7);
      float vein = pow(.5 + .5 * sin(p.y * 71. - p.x * 23. - clock * 2.4), 8.);
      c = alloyLight(tint, normal, surface.x) * .72;
      c += tint * (.14 + flow * .3 + vein * .34) * (1. - decay * .5);
      c += vec3(.38, .55, 1.) * fresnel(normal) * .3;
    } else {
      c = alloyLight(tint, normal, surface.x);
      if (role > 1.5 && role < 2.5) {
        float f = fresnel(normal);
        c = c * .52 + vec3(.035, .12, .17) + vec3(.2, .58, .74) * f * .5;
        c += vec3(.75, .93, 1.) * spot(reflect(vec3(0., 0., -1.), normal), KEY, 240.) * .55;
      }
    }
    if (surface.y > .01) c += tint * surface.y * (.38 + .24 * (1. - decay));
    if (cutZ < 8.) c += tint * .11 + ICE * .026;
    if (melt > .5) {
      // The moving contact line is horizontal in model space. Just above it,
      // metal loses its view-dependent reflection and becomes flat alloy ink.
      float flatBand = (1. - smoothstep(.008, .105, h)) * effect;
      vec3 ink = hullPalette(p.x * 2.1 + p.z * 3.4, noise3(p * 30.));
      c = mix(c, ink * (.68 + .22 * max(0., normal.y)), flatBand * .86);
      float contact = exp(-pow(h / .014, 2.));
      vec3 hot = mix(vec3(.4, .86, 1.), vec3(1.3, .92, .48), .55 + .45 * sin(p.x * 16.));
      c = mix(c, hot * (1.05 + effect * .38), contact * (.35 + effect * .62));
    }
    c = mix(c, vec3(.82, .94, 1.), blade(p, o, cutZ) * .86);
    c += vec3(.72, .58, 1.) * chosen * (.06 + .55 * fresnel(normal));
    gl_FragColor = vec4(c, 1.);
  }`;

// The foil stays white and self-luminous; only its intensity decays with the
// encapsulating field. It ignores the section because it has no thickness.
const foilFragment = /* glsl */`
  varying vec3 p, n, o;
  varying vec2 st;
  uniform float cutZ, chosen, glow, clock;
  ${common}
  void main() {
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    vec2 e = min(st, 1. - st);
    float edge = 1. - smoothstep(0., .065, min(e.x, e.y));
    vec2 g = st * vec2(70., 43.);
    float h = hash2(floor(g));
    float speck = step(.965, h) * (1. - smoothstep(.04, .2, length(fract(g) - .5)));
    vec3 c = vec3(.94, .965, 1.) * (.86 + .14 * st.y) * glow;
    c = mix(c, vec3(.54, .58, .65), speck * (.22 + .35 * fract(h * 17.)));
    c += vec3(.72, .8, .9) * edge * .36 * glow;
    if (abs(o.z) < .5) c = vec3(.98) * glow;
    c += vec3(.75, .6, 1.) * chosen * (.1 + .5 * fresnel(normal));
    gl_FragColor = vec4(c, 1.);
  }`;

// Two independently scaled membranes: thin-film interference at the rim,
// fine energy packets and a slower large-scale latitude current.
const shellFragment = /* glsl */`
  varying vec3 p, n, o;
  varying vec2 st;
  uniform float cutZ, chosen, strength, clock, layer;
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    float facing = abs(normalize(n).z);
    float rim = pow(1. - facing, 2.25);
    float film = st.y * 2.4 + st.x * .7 + sin(st.x * 19.) * .07 + layer * .19;
    vec3 interference = .62 + .38 * cos(6.28318 * (vec3(.02, .19, .31) + film));
    float current = .5 + .5 * sin(st.y * 54. + sin(st.x * 31.) * 1.7 - clock * (1.15 + layer * .35));
    float packets = pow(.5 + .5 * sin(st.x * 110. - st.y * 23. - clock * 2.1), 12.);
    float a = strength * (.018 + rim * .43 + current * .055 + packets * .07);
    vec3 c = mix(vec3(.34, .68, 1.), interference, .42) * a;
    c += vec3(.72, .58, 1.) * chosen * .25 * rim;
    gl_FragColor = vec4(c, 1.);
  }`;

// The tentacle has an opaque luminous vascular core and this separate
// semi-transparent outer sheath. The sheath carries a different flow scale.
const veilFragment = /* glsl */`
  varying vec3 p, n, o;
  varying vec2 st;
  uniform float cutZ, chosen, strength, clock;
  ${common}
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n);
    float f = fresnel(normal);
    float broad = .5 + .5 * sin(p.y * 23. + p.x * 13. - clock * 1.4);
    float stream = pow(.5 + .5 * sin(p.y * 83. - p.x * 29. - clock * 3.), 10.);
    vec3 c = mix(vec3(.28, .18, .66), vec3(.38, .64, 1.), broad);
    c *= strength * (.018 + f * .19 + stream * .12);
    c += vec3(.7, .55, 1.) * chosen * f * .18;
    gl_FragColor = vec4(c, 1.);
  }`;

const planeFragment = /* glsl */`
  varying vec3 p, n, o;
  varying vec2 st;
  uniform float cutZ, chosen, spill, flow, clock;
  uniform vec2 splash;
  ${common}
  float noise(vec2 v) {
    vec2 i = floor(v), f = fract(v);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash2(i), hash2(i + vec2(1., 0.)), f.x), mix(hash2(i + vec2(0., 1.)), hash2(i + vec2(1.)), f.x), f.y);
  }
  float fbm(vec2 v) { return .55 * noise(v) + .3 * noise(v * 2.1 + 3.7) + .15 * noise(v * 4.3 + 9.1); }
  float line(float v, float w) { float d = abs(fract(v) - .5); return 1. - smoothstep(w, w + fwidth(v) * 1.5, d); }
  vec3 swirl(vec2 q, vec2 c, float R, float turn, vec3 deep, vec3 bright) {
    vec2 d = q - c;
    float r = length(d), t = r / R;
    if (t > 1.) return vec3(0.);
    float a = atan(d.y, d.x) + turn * (1. - t) * 3. - clock * flow * (1. - t);
    float stroke = .5 + .5 * sin(a * 2. + t * 34. + fbm(q * 11.) * 3.);
    float dab = noise(vec2(a * 9., t * 60.));
    vec3 col = mix(deep, bright, smoothstep(.4, .95, stroke) * (.6 + .4 * dab));
    col = mix(col, vec3(1., .9, .55), (1. - smoothstep(0., .2, t)) * .85);
    return col * (1. - smoothstep(.55, 1., t)) * .85;
  }
  vec3 planet(vec2 q, vec2 c, float R) {
    float t = length(q - c) / R;
    if (t > 1.) return vec3(0.);
    float fine = .8 + .2 * sin(t * 90. + fbm(q * 14.) * 4.);
    vec3 col = mix(vec3(.16, .12, .2), vec3(.78, .84, .92), smoothstep(.34, .42, t));
    col = mix(col, vec3(.16, .48, 1.), smoothstep(.74, .8, t));
    return col * fine * (1. - smoothstep(.9, 1., t) * .7) * .85;
  }
  vec3 painting(vec2 q) {
    vec3 col = vec3(.009, .015, .037) + vec3(.022, .032, .085) * fbm(q * 2.5);
    float grid = max(line(q.x / .15, .008), line(q.y / .15, .008));
    col += vec3(.1, .18, .32) * grid * .25;
    col += swirl(q, vec2(-.95, .62), .5, 1.2, vec3(.05, .12, .42), vec3(.35, .62, 1.));
    col += swirl(q, vec2(.92, -.72), .44, -1., vec3(.06, .16, .5), vec3(.5, .75, 1.));
    col += swirl(q, vec2(-.25, -.95), .3, 1.5, vec3(.1, .2, .5), vec3(.95, .85, .4)) * .9;
    vec3 pl = planet(q, vec2(-.72, -.42), .34);
    col = mix(col, pl, step(.001, dot(pl, pl)));
    vec2 d = (q - splash) * vec2(.78, 1.);
    float r = length(d), t = r / spill;
    float ang = atan(d.y, d.x);
    if (t < 1.) {
      float detail = fbm(vec2(ang * 3., r * 9.) + 4.);
      float rays = pow(.5 + .5 * sin(ang * 23. + detail * 6.), 3.);
      float strata = t * .72 + detail * .3 + rays * .08;
      vec3 ink = hullPalette(strata, detail) * (.78 + .5 * rays);
      ink = mix(ink, vec3(.9, .94, .96), (1. - smoothstep(0., .2, t)) * .56);
      float etch = pow(.5 + .5 * sin(t * 130. + detail * 9.), 14.);
      ink += vec3(.38, .62, .78) * etch * .18;
      float alpha = (1. - smoothstep(.82, 1., t)) * (.7 + .3 * detail);
      col = mix(col, ink, alpha);
    }
    float wave = exp(-pow((t - 1.04) * 14., 2.)) + .5 * exp(-pow((t - 1.18 - .04 * sin(clock * flow)) * 16., 2.));
    col += mix(vec3(.18, .62, .82), vec3(.95, .48, .14), .18) * wave * .46;
    return col;
  }
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    float r = length(p.xz);
    if (r > ${PLANE.fade[1].toFixed(3)}) discard;
    float fade = 1. - smoothstep(${PLANE.fade[0].toFixed(3)}, ${PLANE.fade[1].toFixed(3)}, r);
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    vec3 c;
    if (!gl_FrontFacing) {
      float hatch = step(.5, fract((p.x - p.y) * 60.));
      c = mix(vec3(.17, .21, .3), vec3(.35, .41, .53), hatch * .55);
    } else if (o.y > .5) {
      c = painting(p.xz);
    } else {
      c = vec3(.045, .065, .12) * light(normal) + vec3(.12, .24, .42) * .2;
    }
    c = mix(c, vec3(.75, .9, 1.), blade(p, o, cutZ) * .8);
    c += vec3(.75, .6, 1.) * chosen * .14;
    gl_FragColor = vec4(c, max(fade, .0));
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, decay = { value: 0 };
  const make = (vertexShader, fragmentShader, uniforms, options = {}) => new ShaderMaterial({
    uniforms: { cutZ, clock, decay, chosen: { value: 0 }, ...uniforms },
    vertexShader, fragmentShader, side: DoubleSide, toneMapped: false, ...options
  });
  return {
    cutZ, clock, decay,
    kit: (melt = false) => make(kitVertex, kitFragment, {
      sink: { value: 0 }, melt: { value: melt ? 1 : 0 }, effect: { value: 0 }
    }),
    foil: () => make(plainVertex, foilFragment, { glow: { value: 1 } }),
    shell: (layer = 1) => make(plainVertex, shellFragment, {
      strength: { value: 1 }, layer: { value: layer }
    }, additive),
    veil: () => make(plainVertex, veilFragment, { strength: { value: 1 } }, additive),
    plane: splash => make(plainVertex, planeFragment, {
      spill: { value: 0.4 }, flow: { value: 0 }, splash: { value: splash }
    }, { transparent: true })
  };
}

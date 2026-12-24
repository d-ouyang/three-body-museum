import {
  AddEquation, CustomBlending, DoubleSide, OneFactor, ShaderMaterial, ZeroFactor
} from 'three';
import { ECO } from './layout.mjs';

// Orthographic, view-space optics for Blue Space. The model keeps its original
// flat arrow planform and object-space z section plane; only the finish changes.
// finish = [reflectance, emission, role], role: 0 metal, 1 ceramic, 2 radiator.
const vertex = /* glsl */`
  varying vec3 p, n, on;
  #ifdef PAINTED
    attribute vec3 alloy;
    attribute vec3 finish;
    varying vec3 tint, surface;
  #endif
  void main() {
    p = position;
    on = normal;
    n = normalMatrix * normal;
    #ifdef PAINTED
      tint = alloy;
      surface = finish;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const shared = /* glsl */`
  varying vec3 p, n, on;
  uniform float cutZ, chosen, clock, fold, steady;
  const vec3 KEY = vec3(-.5, .72, .48);
  const vec3 ICE = vec3(.45, .86, 1.);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  float gauss(float x) { return exp(-x * x); }
  float hash(vec2 v) {
    v = fract(v * vec2(123.34, 456.21));
    v += dot(v, v + 45.32);
    return fract(v.x * v.y);
  }
  float filament(float x) {
    float d = abs(fract(x) - .5);
    return 1. - smoothstep(0., max(fwidth(x) * .8, .004), d);
  }
  float fresnel(vec3 normal) {
    return pow(1. - clamp(abs(normal.z), 0., 1.), 2.65);
  }

  // Reflection-vector driven environment: broad cool softboxes, a dim warm
  // horizon, and two narrow strips. Highlights travel as the visitor rotates.
  vec3 lightField(vec3 r) {
    float h = r.y - .11 * r.x + .14 * r.z;
    vec3 c = vec3(.012, .021, .036);
    c += smoothstep(-.08, .7, h) * mix(vec3(.16, .25, .36), vec3(.62, .74, .85), .48 + .34 * r.x);
    c += vec3(.94, .975, 1.) * .82 * spot(r, KEY, 7.);
    c += vec3(.42, .62, .84) * .54 * spot(r, vec3(.68, .34, -.55), 13.);
    c += vec3(.18, .36, .58) * .45 * gauss((h + .34) * 6.5);
    c += vec3(.73, .83, .91) * .44 * gauss((h - .24 + .12 * r.x) * 24.);
    c += vec3(.93, .98, 1.) * .74 * spot(r, vec3(-.31, .82, .48), 180.);
    c += vec3(.64, .86, 1.) * .46 * spot(r, vec3(.72, -.38, .58), 620.);
    c += vec3(.65, .47, .29) * .11 * gauss((h + .62) * 15.);
    return c;
  }
  vec3 shade(vec3 base, vec3 normal, float reflectance) {
    normal = normalize(normal);
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.62, -.38, .45))));
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    float f = fresnel(normal);
    vec3 c = base * (vec3(.13, .16, .21) + vec3(1., .965, .91) * key * .72 + vec3(.29, .46, .66) * fill * .28);
    c += lightField(r) * (.11 + reflectance * .30) * (base * .55 + .45);
    c += vec3(.88, .95, 1.) * reflectance * (.52 * spot(r, KEY, 145.) + .30 * spot(r, vec3(.52, -.46, .72), 540.));
    c += vec3(.27, .52, .76) * f * (.17 + .23 * reflectance);
    return c;
  }
  float blade() {
    if (cutZ > 8.) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.7, .004), cutZ - p.z);
  }
  vec3 finishColor(vec3 c, vec3 normal) {
    float f = fresnel(normal);
    float pulse = steady > .5 ? .72 : .72 + .28 * sin(p.x * 9. - clock * 2.4);
    vec3 cutLight = mix(vec3(.48, .79, 1.), vec3(.67, .48, 1.), fold * pulse);
    c = mix(c, cutLight * (1.05 + fold * .32), blade() * .90);
    return c + vec3(.22, .85, 1.) * chosen * (.06 + .55 * f);
  }
  float lattice() {
    vec3 q = p / .075;
    vec3 g = abs(fract(q - .5) - .5) / max(fwidth(q), vec3(1e-5));
    return clamp(1. - min(min(g.x, g.y), g.z), 0., 1.);
  }
  bool opened() {
    #ifdef HOLLOW
      vec3 e = (p - vec3(${ECO.x.toFixed(3)}, ${ECO.y.toFixed(3)}, 0.)) / vec3(${ECO.rx.toFixed(3)}, ${ECO.ry.toFixed(3)}, ${ECO.rz.toFixed(3)});
      return dot(e, e) < 1.;
    #else
      return false;
    #endif
  }
  float scan() {
    return steady > .5 ? .5 : .5 + .5 * sin(p.x * 5. - clock * 1.6);
  }
`;

const shell = shared + /* glsl */`
  varying vec3 tint, surface;

  vec3 ceramic(vec3 normal) {
    float broad = max(filament(p.x * 7.5), filament((p.z + p.x * .09) * 9.));
    float fine = filament(p.x * 31.) * .32 + filament(p.z * 27.) * .20;
    float panel = hash(floor(vec2(p.x * 7.5, p.z * 9.)));
    vec3 base = tint * (.91 + panel * .13) * (1. - broad * .25 - fine * .09);
    vec3 c = shade(base, normal, surface.x);
    // Recessed maintenance seams retain a cold metallic glint instead of
    // becoming black graphic lines.
    c += vec3(.23, .38, .52) * broad * surface.x * .08;

    // Deterministic warm cabins and cold inspection lights on the side plating.
    if (p.x > -1.62 && p.x < 1.35 && p.y > -.055 && abs(normalize(on).z) > .18) {
      vec2 grid = vec2((p.x + 1.9) * 23., (p.z + .8) * 17.);
      vec2 cell = floor(grid), uv = fract(grid);
      float rnd = hash(cell);
      float window = step(.81, rnd) * step(.24, uv.x) * step(uv.x, .76) * step(.31, uv.y) * step(uv.y, .69);
      vec3 warm = mix(vec3(1., .61, .28), vec3(.48, .76, 1.), step(.965, rnd));
      c += warm * window * (.72 + .26 * fold);
      float service = step(.978, hash(cell + 8.3)) * filament(p.x * 23.);
      c += ICE * service * .22;
    }
    return c;
  }

  vec3 lining(vec3 normal) {
    float ribs = filament(p.x * 15.);
    float rails = filament((p.z + p.x * .035) * 10.);
    float guides = filament((p.z - p.x * .025) * 4.);
    vec3 c = vec3(.052, .075, .105) + lightField(reflect(vec3(0., 0., -1.), normal)) * .16;
    c += vec3(.34, .45, .55) * (ribs * .58 + rails * .38);
    c += vec3(.12, .58, .82) * guides * (.48 + fold * .95);
    c += vec3(.32, .48, .64) * fresnel(normal) * .42;
    return c;
  }

  void main() {
    if (p.z > cutZ + 1e-4 || opened()) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float keep = 0.;
    if (fold > .001) {
      float grazing = smoothstep(.75, .97, 1. - abs(normalize(n).z));
      keep = max(lattice(), grazing);
      if (keep < .5 && hash(gl_FragCoord.xy) < fold) discard;
    }
    vec3 c;
    #ifdef GLASS
      float f = fresnel(normal);
      c = shade(tint, normal, surface.x) * .48;
      c += vec3(.19, .42, .37) * .10 + vec3(.38, .73, .91) * f * .58;
      float transmission = filament(p.y * 48. + p.x * 2.4);
      c += vec3(.34, .63, .48) * transmission * .055;
      c += vec3(.52, .82, 1.) * spot(reflect(vec3(0., 0., -1.), normal), KEY, 260.) * .65;
      float alpha = .10 + .38 * f + .035 * transmission;
    #else
      if (gl_FrontFacing) {
        bool isCeramic = surface.z > .5 && surface.z < 1.5;
        c = isCeramic ? ceramic(normal) : shade(tint, normal, surface.x);
        if (!isCeramic) {
          float seam = filament(p.x * 18.) * .12 + filament(p.z * 18.) * .08;
          c *= 1. - seam;
        }
        if (surface.y > .01) c += tint * surface.y * (.55 + fold * .85);
      } else {
        c = lining(normal);
      }
      float alpha = 1.;
    #endif
    c = finishColor(c, normal);
    if (fold > .001) {
      c = mix(c, ICE * (.42 + .55 * scan()), fold * keep);
      alpha = mix(alpha, 1., fold * keep);
    }
    gl_FragColor = vec4(c, alpha);
  }`;

const core = shared + /* glsl */`
  varying vec3 tint, surface;
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    vec3 c = shade(tint, normal, surface.x);
    if (surface.z > 1.5 && surface.z < 2.5) {
      // Radiator cells: a coarse thermal-panel rhythm plus two finer grids.
      float frame = max(filament(p.x * 5.8 + p.z * .12), filament(p.z * 8.8));
      float grid = max(filament(p.x * 38.), filament(p.z * 43.));
      float cell = hash(floor(vec2(p.x * 19., p.z * 22.)));
      c *= .88 + cell * .14 - frame * .19 - grid * .085;
      c += vec3(.56, .72, .86) * frame * .11;
      c += vec3(.58, .31, .16) * filament(p.x * 4. + p.z * .25) * .045;
    } else {
      float machined = filament(p.x * 27.) * .04 + filament(p.z * 24.) * .035;
      c *= 1. - machined;
    }
    float pulse = steady > .5 ? .9 : .9 + .1 * sin(clock * 2.2 + p.x * 8.);
    if (surface.y > .01) {
      c = c * .48 + tint * surface.y * (.68 + .24 * pulse + fold * 1.05);
      c += ICE * surface.y * fold * fresnel(normal) * .40;
    }
    float resonance = steady > .5 ? .55 : .5 + .5 * sin(p.x * 14. - p.z * 5. - clock * 3.2);
    // In 4D every internal layer brightens, including non-emissive machinery.
    c += tint * fold * (.10 + .20 * resonance) + ICE * fold * fresnel(normal) * .28;
    gl_FragColor = vec4(finishColor(c, normal), 1.);
  }`;

// Overlays add light without raising canvas alpha, so the baked sky behind the
// transparent canvas is brightened rather than covered.
export const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};

const wire = shared + /* glsl */`
  void main() {
    if (p.z > cutZ + 1e-4 || opened()) discard;
    gl_FragColor = vec4(mix(ICE, vec3(.66, .46, 1.), scan() * .35) * fold * (.62 + .48 * scan()), 1.);
  }`;

const veil = shared + /* glsl */`
  void main() {
    if (p.z > cutZ + 1e-4 || opened()) discard;
    float rim = fresnel(normalize(n));
    float wave = steady > .5 ? .5 : .5 + .5 * sin(p.x * 11. + p.y * 17. - clock * 2.);
    gl_FragColor = vec4(mix(vec3(.22, .57, 1.), vec3(.48, .31, .92), wave) * fold * (.035 + .25 * rim), 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, fold = { value: 0 }, steady = { value: 0 };
  const uniforms = () => ({ cutZ, clock, fold, steady, chosen: { value: 0 } });
  const fragments = { shell, skin: shell, glass: shell, core, wire, veil };
  function material(kind, hollow = kind === 'skin') {
    const painted = kind !== 'wire' && kind !== 'veil';
    return new ShaderMaterial({
      defines: {
        ...(painted ? { PAINTED: 1 } : {}),
        ...(kind === 'glass' ? { GLASS: 1 } : {}),
        ...(hollow ? { HOLLOW: 1 } : {})
      },
      uniforms: uniforms(),
      vertexShader: vertex,
      fragmentShader: fragments[kind],
      side: DoubleSide,
      toneMapped: false,
      ...(kind === 'glass' ? { transparent: true, depthWrite: false } : {}),
      ...(kind === 'wire' || kind === 'veil' ? glow : {})
    });
  }
  return { cutZ, clock, fold, steady, material };
}

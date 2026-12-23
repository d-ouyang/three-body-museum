import {
  AddEquation, CustomBlending, DoubleSide, OneFactor, ShaderMaterial, ZeroFactor
} from 'three';
import { ECO } from './layout.mjs';

// Deep-space orthographic shading for Blue Space. Every material shares one
// section plane (fragments with object-space z > cutZ are discarded; the CPU
// pick applies the same test) and one 4D fold value: at fold = 1 outer shells
// keep only a glowing object-space lattice, so the interior shows through.
const vertex = /* glsl */`
  varying vec3 p, n;
  #ifdef PAINTED
    attribute vec3 alloy;
    attribute vec3 finish;
    varying vec3 tint, surface;
  #endif
  void main() {
    p = position;
    n = normalMatrix * normal;
    #ifdef PAINTED
      tint = alloy;
      surface = finish;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const shared = /* glsl */`
  varying vec3 p, n;
  uniform float cutZ, chosen, clock, fold, steady;
  const vec3 KEY = vec3(-.5, .72, .48);
  const vec3 ICE = vec3(.45, .86, 1.);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  float hash(vec2 v) {
    v = fract(v * vec2(123.34, 456.21));
    v += dot(v, v + 45.32);
    return fract(v.x * v.y);
  }
  vec3 starlight(vec3 r) {
    float h = r.y - .1 * r.x + .12 * r.z;
    vec3 c = vec3(.015, .025, .05);
    c += smoothstep(.05, .7, h) * vec3(.22, .34, .52);
    c += vec3(1., .97, .92) * .9 * spot(r, KEY, 10.);
    c += vec3(.3, .5, .85) * .3 * exp(-pow((h + .35) * 7., 2.));
    return c;
  }
  vec3 shade(vec3 tint, vec3 normal, float reflectance) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.62, -.38, .45))));
    vec3 c = tint * (vec3(.07, .09, .14) + vec3(1., .96, .9) * key * .95 + vec3(.25, .42, .75) * fill * .5);
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    c += reflectance * (starlight(r) * .32 * (tint + .35) + vec3(.9, .95, 1.) * spot(r, KEY, 70.) * .7);
    c += vec3(.25, .5, .9) * pow(1. - abs(normal.z), 3.) * .12;
    return c;
  }
  float blade() {
    if (cutZ > 8.) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .004), cutZ - p.z);
  }
  vec3 finishColor(vec3 c, vec3 normal) {
    float f = pow(1. - clamp(abs(normal.z), 0., 1.), 2.6);
    c = mix(c, vec3(.55, .88, 1.), blade() * .85);
    return c + vec3(.22, .85, 1.) * chosen * (.06 + .55 * f);
  }
  // 1 on the 4D lattice lines (object-space grid, about one pixel wide).
  float lattice() {
    vec3 q = p / .075;
    vec3 g = abs(fract(q - .5) - .5) / max(fwidth(q), vec3(1e-5));
    return clamp(1. - min(min(g.x, g.y), g.z), 0., 1.);
  }
  // Hull skin opening under the ecology dome.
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
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    if (opened()) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float keep = 0.;
    if (fold > .001) {
      float grazing = smoothstep(.75, .97, 1. - abs(normalize(n).z));
      keep = max(lattice(), grazing);
      if (keep < .5 && hash(gl_FragCoord.xy) < fold) discard;
    }
    vec3 c;
    #ifdef GLASS
      c = shade(tint, normal, surface.x);
      float rim = pow(1. - abs(normal.z), 2.);
      c = c * .6 + vec3(.3, .85, .5) * .08 + vec3(.5, .85, 1.) * rim * .35;
      float alpha = .16 + .5 * rim;
    #else
      if (gl_FrontFacing) {
        c = shade(tint, normal, surface.x);
        float g = abs(fract(p.x * 5. + .5) - .5) / max(fwidth(p.x * 5.), 1e-5);
        float seam = 1. - clamp(g, 0., 1.);
        float spine = 1. - clamp(abs(p.z) / max(fwidth(p.z) * 1.2, 1e-5), 0., 1.);
        c *= 1. - .32 * max(seam, spine * step(.0, p.y));
        if (surface.y > .01) c = mix(c, tint * 1.2, surface.y);
      } else {
        float rib = .5 + .5 * smoothstep(.42, .5, abs(fract(p.x * 12.) - .5));
        c = vec3(.13, .17, .23) * (.55 + .45 * max(0., dot(normal, normalize(KEY)))) * (.8 + .2 * rib);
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
    if (surface.y > .01) c = mix(c, tint * (1.15 + .25 * fold), surface.y);
    c += ICE * fold * pow(1. - abs(normal.z), 2.) * .3;
    gl_FragColor = vec4(finishColor(c, normal), 1.);
  }`;

// Overlays add light without raising canvas alpha, so the CSS sky behind the
// transparent canvas is brightened rather than covered.
export const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};

const wire = shared + /* glsl */`
  void main() {
    if (p.z > cutZ + 1e-4 || opened()) discard;
    gl_FragColor = vec4(ICE * fold * (.55 + .45 * scan()), 1.);
  }`;

const veil = shared + /* glsl */`
  void main() {
    if (p.z > cutZ + 1e-4 || opened()) discard;
    float rim = pow(1. - abs(normalize(n).z), 2.);
    gl_FragColor = vec4(vec3(.3, .62, 1.) * fold * (.035 + .22 * rim), 1.);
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

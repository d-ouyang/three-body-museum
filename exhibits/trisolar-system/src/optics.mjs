import {
  AddEquation, CustomBlending, DoubleSide, Matrix4, OneFactor, ShaderMaterial, Vector3, ZeroFactor
} from 'three';

// Orrery shading. Every material clips at one section plane in part space:
// p = local * position, where `local` is the mesh's own matrix inside its part
// group (identity for baked meshes). model.pick() runs the same test on the CPU
// after part.worldToLocal(hit.point).
export const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};

const head = /* glsl */`
  uniform mat4 local;
  varying vec3 p, n, o, tint, surface;
`;
const vertex = /* glsl */`
  attribute vec3 alloy;
  attribute vec3 finish;
  ${head}
  void main() {
    p = (local * vec4(position, 1.)).xyz;
    o = normalize(mat3(local) * normal);
    n = normalMatrix * normal;
    tint = alloy;
    surface = finish;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const common = /* glsl */`
  uniform float cutZ, chosen;
  const vec3 KEY = vec3(.55, .6, .58);
  float blade() {
    if (cutZ > 8. || abs(o.z) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .004), cutZ - p.z);
  }
  vec3 hatchFill(vec3 tint, float lamp) {
    float hatch = step(.5, fract((p.x - p.y) * 60.));
    vec3 c = mix(vec3(.36, .28, .2), vec3(.52, .4, .26), hatch * .6);
    return lamp > .5 ? mix(c, tint, .6) : c;
  }
  vec3 finishUp(vec3 c, vec3 normal) {
    c = mix(c, vec3(1., .82, .5), blade() * .8);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    return c + vec3(1., .78, .4) * chosen * (.06 + .5 * f);
  }
`;

// Brass, lacquer and enamel: warm key light from the suns' side.
const brassFragment = /* glsl */`
  ${head}
  ${common}
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float kind = surface.z;
    vec3 c;
    if (!gl_FrontFacing && kind > .5) {
      c = hatchFill(tint, surface.y);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = vec3(.16, .13, .11) * (.5 + .6 * lit) + tint * .4;
    } else {
      float key = max(0., dot(normal, normalize(KEY)));
      float fill = max(0., dot(normal, normalize(vec3(-.7, -.2, .5))));
      float rim = pow(1. - max(0., normal.z), 3.);
      vec3 light = vec3(.08, .07, .08) + vec3(1., .88, .7) * key * .95 + vec3(.35, .42, .6) * fill * .35 + vec3(1., .7, .4) * rim * .22;
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * light;
      c += mix(vec3(1.), tint, .5) * surface.x * (.7 * spot(r, KEY, 30.) + .12 * spot(r, vec3(.2, .3, 1.), 3.));
      if (surface.y > .01) c = mix(c, tint * 1.25, surface.y);
    }
    gl_FragColor = vec4(finishUp(c, normal), 1.);
  }`;

// Planet: lit by the three suns in part space; `scorch` whitens the day side.
const planetFragment = /* glsl */`
  ${head}
  ${common}
  uniform vec3 suns[3], hues[3];
  uniform float power[3], scorch;
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    vec3 c;
    if (!gl_FrontFacing) {
      c = hatchFill(tint, 0.);
    } else {
      vec3 N = normalize(o);
      vec3 g = normalize(p);
      float f = sin(g.x * 3.1 + 1.3) * cos(g.z * 2.7 - .4) + .55 * sin(g.y * 4.3 + g.x * 2.2)
        + .32 * sin(g.z * 7.1 + g.y * 5.3 + .8) + .16 * cos(g.x * 11.3 - g.z * 9.1)
        + .07 * sin(g.x * 23. + g.y * 17.) * sin(g.z * 19. - g.y * 13.);
      float shine = .6;
      vec3 ground = mix(vec3(.1, .24, .42), vec3(.05, .13, .28), smoothstep(.1, -.7, f));
      if (f > .14) { ground = mix(vec3(.66, .58, .42), mix(vec3(.56, .4, .26), vec3(.36, .25, .17), smoothstep(.35, 1.1, f)), smoothstep(.14, .24, f)); shine = .12; }
      float ice = smoothstep(.8, .86, abs(g.y) + .03 * sin(g.x * 20. + g.z * 14.));
      ground = mix(ground, vec3(.86, .88, .9), ice);
      vec3 light = vec3(.05, .06, .09) + vec3(.1, .12, .18) * pow(1. - max(0., normal.z), 2.);
      float day = 0.;
      for (int i = 0; i < 3; i++) {
        vec3 d = suns[i] - p;
        float l = max(0., dot(N, normalize(d)));
        light += hues[i] * l * power[i];
        day = max(day, l * min(1., power[i] * 1.5));
      }
      c = ground * light * 1.3;
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c += vec3(.5, .6, .7) * shine * .25 * pow(max(0., dot(r, normalize(vec3(.4, .3, 1.)))), 20.) * day;
      vec3 hot = mix(vec3(1., .55, .25), vec3(1., .97, .9), day);
      c = mix(c, hot * (.55 + .75 * day), scorch * (.35 + .65 * day));
    }
    gl_FragColor = vec4(finishUp(c, normal), 1.);
  }`;

// Sun core: a dense white-hot ball with slow granulation.
const coreFragment = /* glsl */`
  ${head}
  ${common}
  uniform vec3 hue;
  uniform float clock;
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float mu = max(0., normal.z);
    float grain = sin(p.x * 180. + clock) * sin(p.y * 170. - clock * .7) * sin(p.z * 190. + clock * .4);
    vec3 c = mix(hue * .9, vec3(1., .98, .92), .55 * mu) * (.75 + .35 * pow(mu, .4)) * (1. + .06 * grain);
    if (!gl_FrontFacing) c = hue * .8;
    gl_FragColor = vec4(finishUp(c * 1.15, normal), 1.);
  }`;

const sphereVertex = /* glsl */`
  ${head}
  void main() {
    p = (local * vec4(position, 1.)).xyz;
    o = normalize(normal);
    n = normalMatrix * normal;
    tint = position;
    surface = vec3(0.);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

// Gaseous outer layer: additive, densest through the middle of the disc.
// `level` near 0.1 is a flying star: the layer is almost invisible.
const envelopeFragment = /* glsl */`
  ${head}
  ${common}
  uniform vec3 hue;
  uniform float level, clock, steady;
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    float facing = abs(normalize(n).z);
    float swirl = steady > .5 ? .5 : .5 + .5 * sin(atan(tint.y, tint.x) * 7. + clock * 1.3 + tint.z * 30.);
    float body = pow(facing, 1.4) * (.8 + .2 * swirl);
    vec3 c = hue * level * (.13 + .2 * body) + vec3(1., .8, .45) * chosen * .06;
    gl_FragColor = vec4(c, 1.);
  }`;

const capVertex = /* glsl */`
  varying vec2 q;
  void main() {
    q = uv * 2. - 1.;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

// Section caps: flat discs on the cut plane, coloured by radius / body radius.
// mode 0 planet layers, 1 sun core, 2 sun envelope (additive, hollow).
const capFragment = /* glsl */`
  varying vec2 q;
  uniform float mode, ratio, level, hollow, chosen, clock;
  uniform vec3 hue;
  void main() {
    float s = length(q);
    if (s > 1.) discard;
    float r = s * ratio;
    vec3 c;
    if (mode < .5) {
      float hatch = step(.5, fract((q.x - q.y) * 9.));
      if (r > .9) c = mix(vec3(.42, .36, .3), vec3(.5, .44, .36), hatch * .5);
      else if (r > .55) c = mix(vec3(.95, .42, .12), vec3(.7, .22, .08), (r - .55) / .35);
      else if (r > .27) c = mix(vec3(1., .82, .4), vec3(1., .6, .2), (r - .27) / .28);
      else c = vec3(1., .96, .86);
      float seam = min(min(abs(r - .9), abs(r - .55)), abs(r - .27));
      c *= .7 + .3 * smoothstep(0., .015, seam);
      c += vec3(1., .78, .4) * chosen * .12;
    } else if (mode < 1.5) {
      float rings = .5 + .5 * sin(r * 40. - clock * .5);
      c = mix(vec3(1., .99, .95), hue, smoothstep(.2, 1., r)) * (1.05 + .1 * rings);
      c += vec3(1., .78, .4) * chosen * .1;
    } else {
      if (r < hollow) discard;
      float t = (r - hollow) / max(1e-3, 1. - hollow);
      float wisps = .5 + .5 * sin(atan(q.y, q.x) * 11. + r * 26. - clock * .6);
      c = hue * level * (.42 - .3 * t) * (.8 + .3 * wisps);
    }
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, steady = { value: 0 };
  const shared = { cutZ, clock, steady };
  const make = (vertexShader, fragmentShader, extra = {}, options = {}) => new ShaderMaterial({
    uniforms: { ...shared, local: { value: new Matrix4() }, chosen: { value: 0 }, ...extra },
    vertexShader, fragmentShader, side: DoubleSide, toneMapped: false, ...options
  });
  return {
    ...shared,
    brass: () => make(vertex, brassFragment),
    planet: () => make(vertex, planetFragment, {
      suns: { value: [new Vector3(), new Vector3(), new Vector3()] },
      hues: { value: [new Vector3(), new Vector3(), new Vector3()] },
      power: { value: [0, 0, 0] }, scorch: { value: 0 }
    }),
    core: hue => make(sphereVertex, coreFragment, { hue: { value: new Vector3(...hue) } }),
    envelope: hue => make(sphereVertex, envelopeFragment, { hue: { value: new Vector3(...hue) }, level: { value: 1 } }, glow),
    cap: (mode, hue = [1, 1, 1], hollow = 0) => make(capVertex, capFragment, {
      mode: { value: mode }, ratio: { value: 1 }, level: { value: 1 }, hollow: { value: hollow },
      hue: { value: new Vector3(...hue) }
    }, mode === 2 ? glow : {})
  };
}

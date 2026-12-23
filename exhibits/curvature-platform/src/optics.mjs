import {
  AddEquation, CustomBlending, DoubleSide, OneFactor, ShaderMaterial, ZeroFactor
} from 'three';

// Lab shading for the curvature platform. All parts share one section plane:
// fragments with object-space z > cutZ are discarded, and model.pick() applies
// the identical test on the CPU. Back faces of solids only show through the
// cut, so they are painted as hatched section fill; back faces of thin shells
// are lit as the hemisphere's inner wall.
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
  const vec3 KEY = vec3(-.42, .68, .58);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 lamp(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.72, -.18, .5))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.09, .1, .13) + vec3(1., .96, .9) * key * .92 + vec3(.28, .48, .68) * fill * .38 + vec3(.32, .55, .88) * rim * .2;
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
    if (!gl_FrontFacing && kind > .5) {
      float hatch = step(.5, fract((p.x - p.y) * 38.));
      c = mix(vec3(.32, .28, .24), vec3(.5, .4, .32), hatch * .55);
      if (surface.y > .5) c = mix(c, tint, .5);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = tint * (.32 + .4 * lit) * vec3(.95, .97, 1.);
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * lamp(normal);
      c += vec3(.94, .96, 1.) * surface.x * .58 * spot(r, KEY, 42.);
      c += vec3(.48, .66, .88) * surface.x * .12 * spot(r, vec3(.3, .2, 1.), 4.);
      if (surface.y > .01) c = mix(c, tint * 1.22, surface.y);
      if (kind > 1.5 && kind < 2.5) {
        float pulse = steady > .5 ? .72 : .55 + .45 * sin(clock * 5.4 + p.y * 18.);
        vec3 hot = vec3(1., .28, .12) * (1.15 + .55 * pulse);
        c = mix(c * .8 + vec3(.04, .02, .02), hot, warp);
      }
    }
    c = mix(c, vec3(1., .7, .42), blade() * .82);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.22, .85, 1.) * chosen * (.06 + .55 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};

const plainVertex = /* glsl */`
  varying vec3 lp, vn;
  void main() {
    lp = position;
    vn = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

// Glass dome: fresnel rim plus a faint fill so the stage stays visible inside.
const glassFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float cutZ, chosen, warp;
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    float rim = pow(1. - abs(normalize(vn).z), 2.1);
    vec3 c = vec3(.55, .82, 1.) * (.08 + .55 * rim);
    c += vec3(.7, .9, 1.) * warp * .08;
    c += vec3(.22, .85, 1.) * chosen * (.05 + .4 * rim);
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
  function glass() {
    return new ShaderMaterial({
      uniforms: { cutZ, warp, chosen: { value: 0 } },
      vertexShader: plainVertex, fragmentShader: glassFragment,
      side: DoubleSide, toneMapped: false, ...glow
    });
  }
  return { cutZ, clock, warp, steady, material, glass };
}

import { AddEquation, CustomBlending, DoubleSide, OneFactor, ShaderMaterial, ZeroFactor } from 'three';

// Sunlit orthographic shading for the stellar bomb. Every part shares one
// section plane: fragments with object-space z > cutZ are discarded, and
// model.pick() applies the identical test on the CPU. Back faces of solids only
// show through the cut, so they are painted as hatched section fill tinted by
// the material; back faces of thin shells are lit as inner walls.
const KEY = 'vec3(.55, .6, .58)';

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
  uniform float cutZ, chosen, flare;
  const vec3 KEY = ${KEY};
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 sunlight(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(-.7, -.3, .5))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.07, .08, .11) + vec3(1., .9, .72) * key * 1.05 + vec3(.3, .42, .62) * fill * .38 + vec3(.95, .7, .4) * rim * .2;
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
      float hatch = step(.5, fract((p.x - p.y) * 40.));
      c = mix(vec3(.28, .3, .36), vec3(.4, .42, .48), hatch * .6);
      c = mix(c, tint * (.75 + .25 * hatch), .5 + .4 * surface.y);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = tint * (.3 + .4 * lit) + vec3(.03, .035, .045);
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * sunlight(normal);
      c += vec3(1., .93, .8) * surface.x * .65 * spot(r, KEY, 40.);
      c += vec3(.55, .62, .8) * surface.x * .1 * spot(r, vec3(-.3, .2, 1.), 4.);
      if (surface.y > .01) c = mix(c, tint * 1.25, surface.y);
    }
    if (kind > 1.5) c = mix(c, tint * .18, flare);
    c += vec3(1., .62, .3) * flare * .22 * (gl_FrontFacing ? 1. : .4);
    c = mix(c, vec3(1., .82, .5), blade() * .8);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.22, .85, 1.) * chosen * (.06 + .55 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

// Glow adds light without raising canvas alpha, so the CSS sky behind the
// transparent canvas is brightened instead of being covered.
export const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};

const plainVertex = /* glsl */`
  varying vec3 p, n, o;
  void main() {
    p = position;
    o = normal;
    n = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

// The oil film is a clear solid ball, like a glass marble. It is drawn
// additively: a faint body, thin-film interference colours toward the rim and
// a small reflected sun. `fade` drops as the film vaporises.
const filmFragment = /* glsl */`
  varying vec3 p, n, o;
  uniform float cutZ, chosen, fade;
  const vec3 KEY = ${KEY};
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float facing = abs(normalize(n).z);
    float fres = pow(1. - facing, 2.4);
    float t = fres * 1.8 + o.y * 1.3 + .22 * sin(o.x * 5. + o.z * 3.);
    vec3 iri = .5 + .5 * cos(6.2832 * (t + vec3(0., .33, .67)));
    vec3 c = vec3(.035, .05, .065) + iri * fres * .42 + vec3(.45, .7, 1.) * fres * .22;
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    c += vec3(1., .9, .66) * (pow(max(0., dot(r, normalize(KEY))), 260.) * 2.4 + pow(max(0., dot(r, normalize(KEY))), 18.) * .08);
    if (!gl_FrontFacing) c *= .4;
    c += vec3(.22, .85, 1.) * chosen * (.03 + .4 * fres);
    gl_FragColor = vec4(c * fade, 1.);
  }`;

// Section cap for the oil film: a hatched amber disc on the cut plane.
const capFragment = /* glsl */`
  varying vec3 p, n, o;
  uniform float chosen, fade, size;
  void main() {
    float r = length(p.xy);
    float hatch = step(.55, fract((p.x - p.y) * 40. * size));
    float rim = smoothstep(.93, 1., r);
    vec3 c = vec3(.95, .74, .4) * (.07 + .09 * hatch) + vec3(1., .82, .5) * rim * .6;
    c += vec3(.22, .85, 1.) * chosen * .08;
    gl_FragColor = vec4(c * fade, 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, flare = { value: 0 }, fade = { value: 1 };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutZ, flare, chosen: { value: 0 } },
      vertexShader: vertex, fragmentShader: fragment, side: DoubleSide, toneMapped: false
    });
  }
  function film() {
    return new ShaderMaterial({
      uniforms: { cutZ, fade, chosen: { value: 0 } },
      vertexShader: plainVertex, fragmentShader: filmFragment, side: DoubleSide, toneMapped: false, ...glow
    });
  }
  function cap() {
    return new ShaderMaterial({
      uniforms: { fade, chosen: { value: 0 }, size: { value: 1 } },
      vertexShader: plainVertex, fragmentShader: capFragment, side: DoubleSide, toneMapped: false, ...glow
    });
  }
  return { cutZ, flare, fade, material, film, cap };
}

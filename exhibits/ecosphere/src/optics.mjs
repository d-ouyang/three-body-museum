import { BackSide, DoubleSide, FrontSide, Matrix4, ShaderMaterial, Vector3 } from 'three';

// Shading for the ecosphere. Every material works in root (model) space so the
// section plane z = cutZ stays fixed while the sphere drifts and turns:
// fragments with root-space z > cutZ are discarded, and model.pick() applies
// the same test on the CPU. Light comes mostly from the little sun inside the
// sphere (a warm point light at sunPos), plus a dim gallery key light.
const vertex = /* glsl */`
  attribute vec3 alloy;
  attribute vec3 finish;
  uniform mat4 rootInv;
  varying vec3 m, nr, nv, vdir, tint, surface;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.);
    m = (rootInv * w).xyz;
    nr = mat3(rootInv) * mat3(modelMatrix) * normal;
    nv = normalMatrix * normal;
    vdir = normalize(mat3(rootInv) * (transpose(mat3(viewMatrix)) * vec3(0., 0., 1.)));
    tint = alloy;
    surface = finish;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

const common = /* glsl */`
  uniform float cutZ, chosen, clock, flow, steady;
  uniform vec3 sunPos;
  const vec3 KEY = vec3(-.45, .6, .65);
  // Interference of drifting sine fields: bright, thin, net-like caustics.
  float caustic(vec2 uv, float t) {
    vec2 p = mod(uv * 6.2832, 6.2832) - 250.;
    vec2 i = p;
    float c = 1.;
    for (int n = 0; n < 4; n++) {
      float tt = t * (1. - 3.5 / float(n + 1));
      i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
      c += 1. / length(vec2(p.x / (sin(i.x + tt) / .005), p.y / (cos(i.y + tt) / .005)));
    }
    c /= 4.;
    c = 1.17 - pow(c, 1.4);
    return clamp(pow(abs(c), 8.), 0., 1.6);
  }
  float blade() {
    if (cutZ > 8.) return 0.;
    return 1. - smoothstep(0., max(fwidth(m.z) * 1.6, .004), cutZ - m.z);
  }
  vec3 sunRay(out float att) {
    vec3 L = sunPos - m;
    float d = length(L);
    att = 1. / (1. + d * d * 1.1);
    return L / max(d, 1e-4);
  }`;

// kind: 0 thin shell (back faces lit as an inner wall), 1 solid (back faces
// seen through the cut are hatched section fill), 2 glowing body.
const solidFragment = /* glsl */`
  varying vec3 m, nr, nv, vdir, tint, surface;
  ${common}
  void main() {
    if (m.z > cutZ + 1e-4) discard;
    float face = gl_FrontFacing ? 1. : -1.;
    vec3 N = normalize(nv) * face, R = normalize(nr) * face;
    float att;
    vec3 L = sunRay(att);
    float sunLam = max(0., dot(R, L));
    float key = max(0., dot(N, normalize(KEY)));
    float kind = surface.z;
    vec3 c;
    if (!gl_FrontFacing && kind > .5 && kind < 1.5) {
      float hatch = step(.5, fract((m.x - m.y) * 42.));
      c = mix(tint * .5 + vec3(.04, .06, .07), tint * .8 + vec3(.12, .16, .16), hatch * .7);
    } else if (!gl_FrontFacing && kind < .5) {
      c = tint * (.26 + .55 * sunLam * att + .18 * key);
    } else {
      vec3 light = vec3(.09, .1, .12) + vec3(.6, .66, .78) * key * .72
        + vec3(1., .87, .62) * sunLam * att * 1.55
        + vec3(.25, .4, .5) * pow(1. - max(0., N.z), 3.) * .22;
      c = tint * light;
      vec3 H = normalize(L + vdir);
      c += vec3(1., .9, .72) * surface.x * pow(max(0., dot(R, H)), 40.) * att * 1.3;
      c += vec3(.8, .86, .95) * surface.x * .3 * pow(max(0., dot(reflect(vec3(0., 0., -1.), N), normalize(KEY))), 30.);
      if (flow > .001) {
        float k = caustic(m.xz * 3.2 + vec2(m.y * .9, -m.y * .5), clock * .55);
        c += (tint * .8 + .2) * vec3(.85, 1., .9) * k * flow * (.3 + sunLam) * att * 2.4;
      }
    }
    if (kind > 1.5) c = tint * (1.25 + .25 * float(!gl_FrontFacing));
    else if (surface.y > .01) c = mix(c, tint * 1.2 + .04, surface.y);
    c = mix(c, vec3(.62, 1., .86), blade() * .82);
    float f = pow(1. - clamp(N.z, 0., 1.), 2.6);
    c += vec3(.4, 1., .8) * chosen * (.05 + .5 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

// Glass shell and water balls: thin transparent veils with Fresnel rims, a
// glint of the inner sun and, while drifting, a faint caustic shimmer.
const veilFragment = /* glsl */`
  varying vec3 m, nr, nv, vdir, tint, surface;
  uniform vec3 color;
  uniform float base, rim, water;
  ${common}
  void main() {
    if (m.z > cutZ + 1e-4) discard;
    float face = gl_FrontFacing ? 1. : -1.;
    vec3 N = normalize(nv) * face, R = normalize(nr) * face;
    float att;
    vec3 L = sunRay(att);
    float fres = pow(1. - abs(N.z), 2.4);
    vec3 H = normalize(L + vdir);
    float glint = pow(max(0., dot(R, H)), 90.) * att * 2.2;
    float key = pow(max(0., dot(reflect(vec3(0., 0., -1.), N), normalize(KEY))), 60.);
    vec3 c = color * (.35 + .65 * fres) + vec3(1., .93, .78) * glint + vec3(.85, .92, 1.) * key * .6;
    float a = base + rim * fres + glint * .6 + key * .4;
    if (water > .5) {
      c += color * max(0., dot(R, L)) * att * .35;
      if (flow > .001) {
        float k = caustic(m.xy * 3.6 + m.z * 1.2, clock * .7);
        c += vec3(.8, 1., .92) * k * flow * .7;
        a += k * flow * .12;
      }
    }
    float b = blade();
    c = mix(c, vec3(.7, 1., .9), b * .9);
    a = max(a, b * .9);
    c += vec3(.4, 1., .8) * chosen * (.08 + .5 * fres);
    a += chosen * (.06 + .25 * fres);
    gl_FragColor = vec4(c, clamp(a, 0., 1.));
  }`;

// Section caps: a flat disc (or annulus) placed on the cut plane over each
// water ball and the glass wall, so the cut shows a filled face, not a hollow.
const capFragment = /* glsl */`
  varying vec3 m;
  varying vec2 disc;
  uniform vec3 color;
  uniform float alpha, inner, chosen;
  void main() {
    float r = length(disc);
    if (r < inner || r > 1.) discard;
    float hatch = step(.5, fract((m.x - m.y) * 42.));
    float edge = smoothstep(.93, 1., r) + (inner > 0. ? 1. - smoothstep(inner, inner + .02, r) : 0.);
    vec3 c = color * (.62 + .38 * (1. - r * r)) + color * hatch * .14 + vec3(.6, 1., .86) * edge * .5;
    c += vec3(.4, 1., .8) * chosen * .35;
    gl_FragColor = vec4(c, alpha + edge * .25);
  }`;

const capVertex = /* glsl */`
  uniform mat4 rootInv;
  varying vec3 m;
  varying vec2 disc;
  void main() {
    disc = position.xy;
    vec4 w = modelMatrix * vec4(position, 1.);
    m = (rootInv * w).xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

export function optics() {
  const shared = {
    cutZ: { value: 9 }, clock: { value: 0 }, flow: { value: 0 }, steady: { value: 0 },
    sunPos: { value: new Vector3(0, 0.8, 0) }, rootInv: { value: new Matrix4() }
  };
  const looks = [];
  const make = (fragmentShader, extra, options, vertexShader = vertex) => {
    const look = new ShaderMaterial({
      uniforms: { ...shared, ...extra },
      vertexShader, fragmentShader, toneMapped: false, ...options
    });
    looks.push(look);
    return look;
  };
  // chosen is shared by every material of one part.
  const solid = chosen => make(solidFragment, { chosen }, { side: DoubleSide });
  const veil = (chosen, kind, back) => make(veilFragment, {
    chosen,
    color: { value: kind === 'water' ? new Vector3(0.36, 0.74, 0.92) : new Vector3(0.7, 0.86, 0.95) },
    base: { value: kind === 'water' ? 0.14 : 0.035 },
    rim: { value: kind === 'water' ? 0.45 : 0.42 },
    water: { value: kind === 'water' ? 1 : 0 }
  }, { side: back ? BackSide : FrontSide, transparent: true, depthWrite: false });
  const cap = (chosen, kind) => make(capFragment, {
    chosen,
    color: { value: kind === 'water' ? new Vector3(0.3, 0.66, 0.85) : new Vector3(0.62, 0.84, 0.9) },
    alpha: { value: kind === 'water' ? 0.42 : 0.82 },
    inner: { value: 0 }
  }, { side: DoubleSide, transparent: true, depthWrite: false }, capVertex);
  return { ...shared, solid, veil, cap, looks };
}

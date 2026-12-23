import { DoubleSide, ShaderMaterial } from 'three';

// 晨曦中的正交着色。所有部件共用一个剖切面：物体空间 x > cutX 的片元被丢弃，
// model.pick() 在 CPU 上做同样的判断。摆锤绕 x 轴摆动，不改变物体空间的 x，
// 所以剖面始终与画面一致。实心体的背面只会从切口露出，画成斜线剖面；
// 薄壳的背面（镜面摆锤的内壁）按舱内墙面照亮。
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
  uniform float cutX, chosen, drive, steady, clock;
  const vec3 KEY = vec3(.62, .42, .66);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  float hash(vec3 v) {
    v = fract(v * vec3(123.34, 456.21, 271.9));
    v += dot(v, v + 45.32);
    return fract(v.x * v.y * v.z);
  }
  vec3 dawn(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(-.7, .3, .45))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.07, .075, .11) + vec3(1., .82, .62) * key * .95 + vec3(.32, .42, .72) * fill * .45 + vec3(.55, .6, .95) * rim * .2;
  }
  // 镜面倒映的天地：上方晨空、地平线霞光、下方戈壁，以及银色的巨月
  vec3 world(vec3 r) {
    float h = r.y;
    vec3 up = mix(vec3(.98, .64, .4), vec3(.14, .2, .42), smoothstep(.02, .6, h));
    vec3 down = mix(vec3(.36, .27, .2), vec3(.08, .07, .08), smoothstep(-.02, -.5, h));
    vec3 c = h > 0. ? up : down;
    c += vec3(1., .72, .46) * exp(-abs(h) * 16.) * .7;
    float m = dot(r, normalize(vec3(-.58, .3, .76)));
    float moon = smoothstep(.935, .945, m);
    c = mix(c, vec3(.82, .86, .95) * (.85 + .15 * hash(floor(r * 40.))), moon);
    return c;
  }
  float blade() {
    if (cutX > 8. || abs(o.x) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.x) * 1.6, .004), cutX - p.x);
  }
  void main() {
    if (p.x > cutX + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float kind = surface.z;
    vec3 c;
    if (!gl_FrontFacing && surface.y < .5) {
      float hatch = step(.5, fract((p.y + p.z) * 40.));
      c = mix(tint * .55 + vec3(.12, .14, .17), tint * .75 + vec3(.2, .22, .25), hatch * .6);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = vec3(.42, .46, .52) * (.35 + .45 * lit);
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * dawn(normal);
      if (kind > 1.5 && kind < 2.5) c *= .82 + .3 * hash(floor(p * 70.));
      if (kind > .5 && kind < 1.5) c = tint * world(r) * 1.05 + vec3(.06, .07, .09);
      c += vec3(1., .9, .78) * surface.x * .55 * spot(r, KEY, 40.);
      if (kind > 2.5 && kind < 3.5) c = tint * 1.35;
      if (kind > 3.5) c = mix(c, vec3(1., .62, .3) * 1.7, drive);
    }
    c = mix(c, vec3(1., .86, .62), blade() * .8);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(.22, .85, 1.) * chosen * (.06 + .55 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cutX = { value: 9 }, drive = { value: 0 }, steady = { value: 0 }, clock = { value: 0 };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutX, drive, steady, clock, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { cutX, drive, steady, clock, material };
}

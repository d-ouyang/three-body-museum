import { DoubleSide, MeshBasicMaterial, ShaderMaterial } from 'three';
import { BUS, CPU_CENTER } from './layout.mjs';

// 黎明平原上的沙盘着色。所有部件共用一个剖切面：模型坐标 x > cutX 的片元被丢弃，
// model.pick() 在 CPU 上做同样的判断。实体的背面只会透过切口露出来，画成带地层纹的剖面。
// 实例化人群在顶点着色器里按“运算时钟” run 计算旗色：白旗为 0、黑旗为 1，
// 信号从 CPU 中心呈波纹向外扩散；轻骑兵沿总线奔驰。run 只在开关打开且允许动态时前进。
const vertex = /* glsl */`
  attribute vec3 alloy;
  attribute vec3 finish;
  #ifdef USE_INSTANCING
  attribute vec4 crowd;
  #endif
  uniform float run, effect;
  varying vec3 p, n, o, tint, surface;
  float hash(vec2 v) {
    v = fract(v * vec2(123.34, 456.21));
    v += dot(v, v + 45.32);
    return fract(v.x * v.y);
  }
  vec3 palette(float k) {
    if (k < 1.) return vec3(.86, .18, .12);
    if (k < 2.) return vec3(.95, .78, .2);
    if (k < 3.) return vec3(.2, .45, .9);
    if (k < 4.) return vec3(.25, .72, .35);
    if (k < 5.) return vec3(.94, .93, .88);
    return vec3(.06, .06, .07);
  }
  void main() {
    vec3 col = alloy;
    vec3 fin = finish;
    vec4 world = vec4(position, 1.);
    vec3 nor = normal;
    #ifdef USE_INSTANCING
    world = instanceMatrix * world;
    nor = mat3(instanceMatrix) * nor;
    float role = crowd.x, seed = crowd.y;
    if (role > 3.5 && role < 4.5) {
      float span = ${(BUS.z1 - BUS.z0).toFixed(4)};
      float u = crowd.z;
      float moved = fract(u + crowd.w * run * .045 + 4.);
      world.z += (moved - u) * span;
    }
    if (fin.z > 1.5 && fin.z < 2.5) {
      vec2 c = vec2(${CPU_CENTER[0].toFixed(3)}, ${CPU_CENTER[1].toFixed(3)});
      float d = length(world.xz - c);
      float reach = effect * 3.4 - .2;
      float front = 1. - smoothstep(reach - .3, reach, d);
      float pulse = .5 + .5 * sin(d * 15. - run * 2.6);
      float tick = floor(run * 7. + seed * 5.);
      float bit = step(.5, hash(vec2(seed * 17.3, tick)));
      vec3 signal = mix(vec3(.94, .93, .88), vec3(.05, .05, .06), bit);
      float on = 0.;
      if (role < .5) on = front * (.7 + .3 * pulse);
      else if (role < 1.5) {
        on = front * smoothstep(.25, .7, pulse);
        signal = palette(floor(hash(vec2(seed * 9.1, floor(run * 2.5 + seed * 3.))) * 6.));
      } else if (role < 2.5) {
        on = front;
        if (crowd.w < .5) {
          float progress = fract(run / 16.);
          signal = crowd.z < progress ? vec3(.2, .85, .35) : vec3(.12, .2, .14);
        } else signal = palette(floor(hash(vec2(seed * 5.7, floor(run * 1.6 + seed))) * 5.));
      } else if (role < 3.5) {
        on = front * .9;
        signal = mix(vec3(.95, .92, .82), vec3(.35, .32, .28), step(.62, hash(vec2(seed * 3.3, floor(run * 1.2 + seed * 4.)))));
      } else if (role < 4.5) {
        on = effect;
        signal = vec3(.95, .82, .3);
      } else {
        on = effect;
        signal = mix(vec3(.94, .93, .88), vec3(.05, .05, .06), step(.5, sin(run * 3. + crowd.w * 1.3 + crowd.z * 4.)));
      }
      col = mix(col, signal, clamp(on, 0., 1.));
      fin.y = .25 * on;
      world.y += .004 * on * bit * step(role, 1.5);
    }
    #endif
    p = world.xyz;
    o = nor;
    n = normalize(normalMatrix * nor);
    tint = col;
    surface = fin;
    gl_Position = projectionMatrix * modelViewMatrix * world;
  }`;

const fragment = /* glsl */`
  varying vec3 p, n, o, tint, surface;
  uniform float cutX, chosen;
  const vec3 SUN = vec3(-.42, .78, .46);
  float blade() {
    if (cutX > 8. || abs(o.x) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.x) * 1.6, .003), cutX - p.x);
  }
  void main() {
    if (p.x > cutX + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float kind = surface.z;
    vec3 c;
    if (kind > 2.5) {
      c = tint * 1.25;
    } else if (!gl_FrontFacing && kind > .5) {
      float hatch = step(.5, fract((p.z - p.y) * 70.));
      float strata = .9 + .1 * sin(p.y * 260.);
      c = tint * (.5 + .16 * hatch) * strata + vec3(.05, .03, .02);
    } else {
      float sun = max(0., dot(normal, normalize(SUN)));
      float sky = .5 + .5 * normal.y;
      float rim = pow(1. - max(0., normal.z), 3.);
      c = tint * (vec3(.3, .32, .38) * (.55 + .45 * sky) + vec3(1., .88, .7) * sun * .95);
      c += vec3(1., .85, .6) * surface.x * .25 * pow(max(0., dot(reflect(vec3(0., 0., -1.), normal), normalize(SUN))), 18.);
      c += vec3(.95, .6, .35) * rim * .06;
      if (surface.y > .01) c = mix(c, tint * 1.15, surface.y);
    }
    c = mix(c, vec3(1., .82, .5), blade() * .7);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.4);
    c += vec3(1., .78, .35) * chosen * (.08 + .45 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cutX = { value: 9 }, run = { value: 3 }, effect = { value: 0 };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutX, run, effect, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  // 人群上方的拾取包围盒：不绘制，只参与射线检测。
  const proxy = new MeshBasicMaterial({ visible: false, side: DoubleSide });
  return { cutX, run, effect, material, proxy };
}

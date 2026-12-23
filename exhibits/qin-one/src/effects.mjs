import {
  AddEquation, ConeGeometry, CustomBlending, DoubleSide, Mesh, OneFactor, PlaneGeometry, ShaderMaterial, ZeroFactor
} from 'three';
import { BUS, DINGS, LANES, PYRAMID, TOP } from './layout.mjs';

// 发光只叠加亮度、不抬高画布 alpha，让 CSS 天空透过透明画布被照亮而不是被遮住。
const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};
const unpickable = () => {};

const vertex = /* glsl */`
  varying vec3 p;
  varying vec2 st;
  void main() {
    p = position;
    st = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

// 总线数据流：沿车道流动的金色短脉冲，主干左右两半方向相反。
const flowFragment = /* glsl */`
  varying vec3 p;
  varying vec2 st;
  uniform float strength, run, cutX, dense, both;
  void main() {
    if (p.x > cutX + 1e-4) discard;
    float dir = both > .5 && st.x > .5 ? -1. : 1.;
    float lane = both > .5 ? abs(fract(st.x * 2.) - .5) * 2. : abs(st.x - .5) * 2.;
    float edge = 1. - smoothstep(.55, 1., lane);
    float k = fract(st.y * dense - dir * run * .9);
    float dash = smoothstep(0., .08, k) * (1. - smoothstep(.22, .5, k));
    vec3 c = vec3(1., .78, .36) * (dash * .9 + .12) * edge * strength;
    gl_FragColor = vec4(c, 1.);
  }`;

// 鼎火：沿锥体自下而上由白热转为橙红并渐隐，随运算时钟跳动。
const flameFragment = /* glsl */`
  varying vec3 p;
  varying vec2 st;
  uniform float strength, run, cutX;
  void main() {
    if (p.x > cutX + 1e-4) discard;
    float t = st.y;
    float lick = .5 + .5 * sin(st.x * 37.7 + run * 9. + t * 6.);
    float body = (1. - t) * (.7 + .3 * lick) * smoothstep(0., .12, t + .1);
    vec3 c = mix(vec3(1., .9, .6), vec3(1., .35, .08), t) * body * strength;
    gl_FragColor = vec4(c * .9, 1.);
  }`;

function shader(fragmentShader, uniforms) {
  return new ShaderMaterial({
    uniforms: { strength: { value: 0 }, ...uniforms },
    vertexShader: vertex, fragmentShader, toneMapped: false, side: DoubleSide, ...glow
  });
}

// 「运算开始」：总线与支线上流动的数据脉冲、塔顶四尊大鼎燃起火焰；
// 方阵的黑白旗波纹与轻骑兵奔驰在部件材质的顶点着色器里完成，共用 run 时钟。
export function computeEffects(probe) {
  const { run, cutX } = probe.finishes;
  const [pyramidPart, , , busPart] = probe.parts;
  const flows = [], flames = [];
  const place = (mesh, parent, list) => {
    mesh.raycast = unpickable;
    mesh.renderOrder = 2;
    parent.add(mesh);
    list.push(mesh);
    return mesh;
  };

  const trunk = new PlaneGeometry(BUS.half * 1.6, BUS.z1 - BUS.z0).rotateX(-Math.PI / 2)
    .translate(0, 0.0045, (BUS.z0 + BUS.z1) / 2);
  place(new Mesh(trunk, shader(flowFragment, { run, cutX, dense: { value: 14 }, both: { value: 1 } })), busPart, flows);
  const length = 1.1;
  for (const z of LANES) {
    for (const s of [-1, 1]) {
      const geometry = new PlaneGeometry(0.03, length).rotateX(-Math.PI / 2).rotateY(-s * Math.PI / 2)
        .translate(s * (BUS.half + length / 2 + 0.005), 0.004, z);
      place(new Mesh(geometry, shader(flowFragment, { run, cutX, dense: { value: 9 }, both: { value: 0 } })), busPart, flows);
    }
  }
  for (const [dx, dz] of DINGS) {
    const geometry = new ConeGeometry(0.012, 0.055, 14, 1, true).translate(dx, TOP + 0.005 + 0.027 + 0.0275, PYRAMID.z + dz);
    place(new Mesh(geometry, shader(flameFragment, { run, cutX })), pyramidPart, flames);
  }

  let last = null;
  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const dt = last === null ? 0 : Math.min(0.1, Math.max(0, time - last));
    last = time;
    if (!steady) run.value += dt * v.effect;
    const on = v.effect > 0.005;
    for (const mesh of flows) {
      mesh.visible = on && (solo < 0 || solo === 3);
      mesh.material.uniforms.strength.value = v.effect;
    }
    for (const mesh of flames) {
      mesh.visible = on && (solo < 0 || solo === 0);
      mesh.material.uniforms.strength.value = v.effect;
    }
    return on && !steady;
  }
  update({ effect: 0 });
  return update;
}

import {
  AddEquation, CustomBlending, CylinderGeometry, DoubleSide, Mesh, OneFactor, ShaderMaterial, SphereGeometry, ZeroFactor
} from 'three';
import { SUN } from './layout.mjs';

// Glow adds light without raising canvas alpha, so the CSS void behind the
// transparent canvas is brightened instead of being covered.
const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};
const unpickable = () => {};

const vertex = /* glsl */`
  uniform mat4 rootInv;
  varying vec3 lp, nv, m;
  void main() {
    lp = position;
    nv = normalMatrix * normal;
    vec4 w = modelMatrix * vec4(position, 1.);
    m = (rootInv * w).xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

// Soft corona around the little sun: brightest where the sphere faces the viewer.
const coronaFragment = /* glsl */`
  varying vec3 lp, nv, m;
  uniform float strength;
  void main() {
    float facing = abs(normalize(nv).z);
    float core = pow(facing, 3.2);
    gl_FragColor = vec4(vec3(1., .86, .55) * core * strength, 1.);
  }`;

// Light falling from the sun through the water: a faint cone of slowly
// shifting streaks, cut by the same section plane as the model.
const shaftFragment = /* glsl */`
  varying vec3 lp, nv, m;
  uniform float strength, clock, cutZ, height;
  void main() {
    if (m.z > cutZ + 1e-4) discard;
    float t = clamp(-lp.y / height, 0., 1.);
    float a = atan(lp.z, lp.x);
    float streak = pow(.5 + .5 * sin(a * 11. + sin(a * 3. + clock * .5) * 2.2 + clock * .22), 3.);
    float facing = abs(normalize(nv).z);
    float fade = smoothstep(0., .08, t) * pow(1. - t, 1.6);
    vec3 c = vec3(.95, .9, .62) * streak * fade * (.25 + .75 * facing) * strength;
    gl_FragColor = vec4(c, 1.);
  }`;

function shader(fragmentShader, uniforms) {
  return new ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader, toneMapped: false, ...glow, side: DoubleSide });
}

// 漂流: the drift itself, swimming fish and the rising dew drop are posed in
// model.mjs; this adds the sun's corona and the light shafts. No effect mesh
// is pickable.
export function driftEffects(probe) {
  const sunPart = probe.parts[1];
  const { rootInv, cutZ, clock } = probe.optics;
  const place = (mesh, order) => {
    mesh.raycast = unpickable;
    mesh.renderOrder = order;
    mesh.onBeforeRender = probe.sync;
    sunPart.add(mesh);
    return mesh;
  };
  const corona = place(new Mesh(
    new SphereGeometry(0.3, 40, 24).translate(...SUN.bulb),
    shader(coronaFragment, { rootInv, strength: { value: 0 } })
  ), 7);
  const height = 1.5;
  // Local y runs from 0 at the bulb down to -height.
  const shafts = place(new Mesh(
    new CylinderGeometry(0.12, 0.88, height, 96, 1, true).translate(0, -height / 2, 0),
    shader(shaftFragment, { rootInv, cutZ, clock, strength: { value: 0 }, height: { value: height } })
  ), 7);
  shafts.position.y = SUN.bulb[1] - 0.04;

  function update(v, { solo = -1, mode = 'whole' } = {}) {
    const lit = solo < 0 || solo === 1;
    corona.visible = lit && probe.sun.z <= cutZ.value + 0.05;
    corona.material.uniforms.strength.value = 0.32 + 0.4 * v.effect;
    shafts.visible = v.effect > 0.005 && solo < 0 && mode !== 'apart';
    shafts.material.uniforms.strength.value = v.effect * 0.2;
  }
  update({ effect: 0 });
  return update;
}

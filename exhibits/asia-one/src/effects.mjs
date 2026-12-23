import {
  AddEquation, CustomBlending, CylinderGeometry, DoubleSide, FrontSide, Mesh, OneFactor,
  ShaderMaterial, SphereGeometry, ZeroFactor
} from 'three';
import { GROUND, SOUTH, SUNS } from './layout.mjs';

// Glow adds light without raising canvas alpha, so the CSS sky behind the
// transparent canvas is brightened instead of being covered.
const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};
const unpickable = () => {};

const vertex = /* glsl */`
  varying vec3 lp, vn;
  void main() {
    lp = position;
    vn = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

// Seen face-on, a sphere whose brightness follows n·v reads as a soft corona.
const coronaFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength;
  uniform vec3 tint;
  void main() {
    float f = max(0., normalize(vn).z);
    gl_FragColor = vec4(tint * strength * (pow(f, 2.6) * .55 + pow(f, 14.) * .7), 1.);
  }`;

// Cloud axis: a faint white tube whose brightness peaks along its centre line,
// broken into drifting puffs.
const cloudFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, clock;
  float hash(float v) { return fract(sin(v * 91.7) * 43758.5); }
  void main() {
    float f = pow(abs(normalize(vn).z), 1.6);
    float u = lp.y * 9. + clock * .08;
    float cell = floor(u), k = fract(u);
    float puff = mix(hash(cell), hash(cell + 1.), smoothstep(0., 1., k));
    float ends = smoothstep(2.2, 1.9, abs(lp.y));
    gl_FragColor = vec4(vec3(.85, .88, .95) * strength * f * (.35 + .65 * puff) * ends, 1.);
  }`;

// Position-keeping plume: an additive blue cone that fades along its length.
const plumeFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, clock, cutZ;
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    float t = clamp(-lp.x / ${SOUTH.plume.toFixed(3)}, 0., 1.);
    float facing = abs(normalize(vn).z);
    float flicker = .92 + .08 * sin(clock * 31. + t * 18.);
    vec3 c = mix(vec3(.8, .92, 1.), vec3(.25, .45, 1.), t) * pow(1. - t, 1.4) * facing * strength * flicker;
    gl_FragColor = vec4(c * .7, 1.);
  }`;

function shader(fragmentShader, extra, options) {
  return new ShaderMaterial({
    uniforms: { strength: { value: 0 }, clock: { value: 0 }, ...extra },
    vertexShader: vertex, fragmentShader, toneMapped: false, ...glow, ...options
  });
}

// 「人造太阳」: coronas around the three suns, the cloud axis, and periodic
// position-keeping burns at the south end. Coronas and clouds hang on the sun
// group and vanish once the section plane passes the axis, like the suns; the
// plume follows the thruster group and shares its section plane.
export function sunEffects(probe) {
  const [, , sunPart, , , thrusterPart] = probe.parts;
  const light = probe.light;
  const meshes = [];
  const place = (mesh, parent, order) => {
    mesh.raycast = unpickable;
    mesh.renderOrder = order;
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  const coronas = SUNS.xs.map(x => {
    const mesh = place(new Mesh(new SphereGeometry(0.2, 40, 24), shader(coronaFragment, { tint: { value: light.color } }, { side: FrontSide })), sunPart, 3);
    mesh.position.x = x;
    return mesh;
  });
  const cloud = place(new Mesh(
    new CylinderGeometry(0.02, 0.02, 2 * GROUND.reach, 48, 1, true),
    shader(cloudFragment, {}, { side: DoubleSide })
  ), sunPart, 2);
  cloud.rotation.z = -Math.PI / 2;
  const plume = place(new Mesh(
    new CylinderGeometry(0.08, 0.19, SOUTH.plume, 48, 1, true).translate(0, SOUTH.plume / 2, 0).rotateZ(Math.PI / 2),
    shader(plumeFragment, { cutZ: thrusterPart.userData.cutU }, { side: DoubleSide })
  ), thrusterPart, 2);
  plume.position.x = SOUTH.exit;

  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const clock = steady ? 0 : time;
    for (const mesh of meshes) mesh.material.uniforms.clock.value = clock;
    const axisShown = light.power > 0.005 && light.cut > -1e-6 && (solo < 0 || solo === 2);
    for (const corona of coronas) {
      corona.visible = axisShown;
      corona.material.uniforms.strength.value = light.power * (0.35 + 0.65 * light.tone);
    }
    cloud.visible = axisShown;
    cloud.material.uniforms.strength.value = light.power * (0.1 + 0.35 * light.lights);
    plume.visible = light.burn > 0.005 && (solo < 0 || solo === 5);
    plume.material.uniforms.strength.value = light.burn;
  }
  update({ effect: 0 });
  return update;
}

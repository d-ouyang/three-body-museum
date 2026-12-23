import {
  AddEquation, CustomBlending, CylinderGeometry, DoubleSide, Mesh, OneFactor,
  RingGeometry, ShaderMaterial, ZeroFactor
} from 'three';
import { BEAM, SHADE } from './layout.mjs';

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

const beamFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, clock, steady, cutZ;
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    float t = clamp((lp.x - ${SHADE.fore.toFixed(2)}) / ${BEAM.length.toFixed(2)}, 0., 1.);
    float facing = abs(normalize(vn).z);
    float pulse = steady > .5 ? 1. : .88 + .12 * sin(clock * 2.4);
    vec3 c = mix(vec3(.55, .82, 1.), vec3(.2, .35, .7), t) * pow(1. - t, 1.3) * facing * strength * pulse;
    gl_FragColor = vec4(c * .55, 1.);
  }`;

const ringFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, clock, steady, cutZ;
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    float r = length(lp.yz);
    float band = exp(-pow((r - ${SHADE.rIn.toFixed(3)}) / .018, 2.));
    float pulse = steady > .5 ? .7 : .55 + .45 * sin(clock * 3.1);
    gl_FragColor = vec4(vec3(.45, .78, 1.) * strength * band * pulse, 1.);
  }`;

function shader(fragmentShader, extra) {
  return new ShaderMaterial({
    uniforms: { strength: { value: 0 }, clock: { value: 0 }, steady: { value: 0 }, ...extra },
    vertexShader: vertex, fragmentShader, toneMapped: false, ...glow, side: DoubleSide
  });
}

export function observeEffects(probe) {
  const shadePart = probe.parts[0];
  const cutZ = probe.section ?? { value: 9 };
  const meshes = [];
  const place = (mesh, parent, order) => {
    mesh.raycast = unpickable;
    mesh.renderOrder = order;
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  const beam = place(new Mesh(
    new CylinderGeometry(0.04, SHADE.rIn * 0.72, BEAM.length, 40, 1, true)
      .translate(0, BEAM.length / 2, 0).rotateZ(-Math.PI / 2),
    shader(beamFragment, { cutZ })
  ), shadePart, 2);
  beam.position.x = SHADE.fore;

  const rim = place(new Mesh(
    new RingGeometry(SHADE.rIn - 0.04, SHADE.rOut + 0.02, 64, 1).rotateY(Math.PI / 2),
    shader(ringFragment, { cutZ })
  ), shadePart, 2);
  rim.position.x = SHADE.fore + 0.004;

  const looks = meshes.map(mesh => mesh.material);
  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const clock = steady ? 0 : time;
    for (const look of looks) {
      look.uniforms.clock.value = clock;
      look.uniforms.steady.value = steady ? 1 : 0;
      look.uniforms.cutZ.value = cutZ.value;
    }
    const show = v.effect > 0.005 && (solo < 0 || solo === 0);
    beam.visible = rim.visible = show;
    beam.material.uniforms.strength.value = v.effect;
    rim.material.uniforms.strength.value = v.effect * 0.9;
    return !steady && v.effect > 0.005;
  }
  update({ effect: 0 });
  return update;
}

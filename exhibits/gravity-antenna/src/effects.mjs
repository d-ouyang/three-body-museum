import {
  AddEquation, CustomBlending, DoubleSide, Mesh, OneFactor, RingGeometry,
  ShaderMaterial, SphereGeometry, ZeroFactor
} from 'three';
import { ANTENNA } from './layout.mjs';

const RINGS = 5;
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

// Cylindrical wavefront wrapped around the antenna: a bright band at the
// current radius, brightest where the ring faces the camera.
const ringFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, cutZ;
  void main() {
    if (lp.z > cutZ + 1e-4 && lp.z < 8.) discard;
    float facing = abs(normalize(vn).z);
    float band = pow(facing, 1.4);
    gl_FragColor = vec4(vec3(.45, .86, 1.) * strength * (.35 + .65 * band), 1.);
  }`;

const cloudFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, clock, steady;
  void main() {
    float n = sin(lp.x * 7. + lp.z * 5.) * sin(lp.y * 9. - clock * (steady > .5 ? 0. : .4));
    float puff = smoothstep(-.2, .7, n) * strength;
    float rim = pow(1. - abs(normalize(vn).z), 1.6);
    gl_FragColor = vec4(vec3(.86, .9, .94) * puff * (.35 + .4 * rim), puff * .55);
  }`;

function shader(fragmentShader, extra, options) {
  return new ShaderMaterial({
    uniforms: { strength: { value: 0 }, clock: { value: 0 }, steady: { value: 0 }, cutZ: { value: 9 }, ...extra },
    vertexShader: vertex, fragmentShader, toneMapped: false, ...options
  });
}

// Broadcast: rings expand away from the antenna axis, unlike the ship exhibit
// whose rings are spaced along the hull. A cloud cap recalls the rain cloud
// the unmodulated beam gathered over the North China antenna.
export function broadcastEffects(probe) {
  const cutZ = probe.section ?? { value: 9 };
  const meshes = [];
  const place = (mesh, order) => {
    mesh.raycast = unpickable;
    mesh.renderOrder = order;
    probe.root.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  const rings = Array.from({ length: RINGS }, () => place(new Mesh(
    new RingGeometry(0.9, 1.0, 96, 1).rotateY(Math.PI / 2),
    shader(ringFragment, { cutZ }, { ...glow, side: DoubleSide })
  ), 2));
  for (const ring of rings) ring.position.y = ANTENNA.y;

  const cloud = place(new Mesh(
    new SphereGeometry(1, 28, 16).scale(0.85, 0.2, 0.62).translate(0, ANTENNA.y + 0.48, 0),
    shader(cloudFragment, {}, { transparent: true, depthWrite: false, side: DoubleSide, ...glow })
  ), 3);

  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const clock = steady ? 0 : time;
    const on = v.effect > 0.005 && (solo < 0 || solo <= 2);
    rings.forEach((ring, k) => {
      const phase = steady ? (k + 0.5) / RINGS : ((k + 0.5) / RINGS + clock * 0.18) % 1;
      ring.visible = on;
      ring.scale.setScalar(ANTENNA.radius + 0.04 + phase * 1.15);
      ring.material.uniforms.strength.value = v.effect * 0.85 * Math.sin(Math.PI * phase);
      ring.material.uniforms.clock.value = clock;
      ring.material.uniforms.cutZ.value = cutZ.value ?? 9;
    });
    cloud.visible = on && solo < 0;
    cloud.material.uniforms.strength.value = v.effect * 0.45;
    cloud.material.uniforms.clock.value = clock;
    cloud.material.uniforms.steady.value = steady ? 1 : 0;
    return on && !steady;
  }
  update({ effect: 0 });
  return update;
}

import {
  AddEquation, CustomBlending, CylinderGeometry, DoubleSide, FrontSide, Mesh, OneFactor,
  ShaderMaterial, SphereGeometry, ZeroFactor
} from 'three';
import { CAPSULE, ROUTE, cycle } from './layout.mjs';
import { routeX } from './model.mjs';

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

// Fireball: a hot core whose glow falls off toward the limb; `rim` turns the
// same sphere into the thin expanding radiation front. Light is not sectioned.
const burstFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, rim;
  uniform vec3 hue;
  void main() {
    float facing = abs(normalize(vn).z);
    float body = mix(pow(facing, 1.6), pow(1. - facing, 4.) * .9, rim);
    gl_FragColor = vec4(hue * strength * body, 1.);
  }`;

// Route: a dashed guide line through the waiting bombs; dashes drift aft
// with the bombs while the drive fires.
const routeFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, shift, cutZ, length;
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    float t = lp.x / length + .5;
    float dash = step(.45, fract(t * 34. + shift));
    float fade = smoothstep(0., .08, t) * smoothstep(1., .82, t);
    gl_FragColor = vec4(vec3(.45, .72, 1.) * strength * dash * fade, 1.);
  }`;

function shader(fragmentShader, uniforms, options) {
  return new ShaderMaterial({
    uniforms: { strength: { value: 0 }, ...uniforms },
    vertexShader: vertex, fragmentShader, toneMapped: false, ...glow, ...options
  });
}

// Nuclear pulse drive: each bomb that reaches the blast point behind the sail
// rim flashes, sends out a radiation front, and the capsule's evaporative
// crust flares. Bomb motion, the sail ripple and the craft's surge live in
// model.pose so picking always matches the picture. No effect mesh is pickable.
export function pulseEffects(probe) {
  const [, , capsulePart, , bombPart] = probe.parts;
  const cutZ = probe.section ?? { value: 9 };
  const meshes = [];
  const place = (mesh, parent, order) => {
    mesh.raycast = unpickable;
    mesh.renderOrder = order;
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  };
  const sphere = new SphereGeometry(1, 40, 24);
  const blastAt = [ROUTE.blast, ROUTE.y, ROUTE.z];

  const core = place(new Mesh(sphere, shader(burstFragment, {
    rim: { value: 0 }, hue: { value: [1, 0.78, 0.5] }
  }, { side: FrontSide })), bombPart, 3);
  core.position.set(...blastAt);

  const front = place(new Mesh(sphere, shader(burstFragment, {
    rim: { value: 1 }, hue: { value: [1, 0.55, 0.28] }
  }, { side: FrontSide })), bombPart, 2);
  front.position.set(...blastAt);

  const vapour = place(new Mesh(sphere, shader(burstFragment, {
    rim: { value: 1 }, hue: { value: [1, 0.72, 0.45] }
  }, { side: FrontSide })), capsulePart, 2);
  vapour.position.set(CAPSULE.x, 0, 0);
  vapour.scale.setScalar(CAPSULE.r * 1.35);

  const span = routeX(ROUTE.count) - routeX(0) + 0.3;
  const route = place(new Mesh(
    new CylinderGeometry(0.0035, 0.0035, span, 6, 1, true).rotateZ(-Math.PI / 2),
    shader(routeFragment, { cutZ, shift: { value: 0 }, length: { value: span } }, { side: DoubleSide })
  ), bombPart, 1);
  route.position.set((routeX(0) + routeX(ROUTE.count)) / 2 + 0.1, ROUTE.y, ROUTE.z);

  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const { u, age } = cycle(time, steady);
    const power = v.effect ?? 0;
    const firing = power > 0.005 && (solo < 0 || solo === 4);
    const flash = Math.exp(-age * 3.2) * (1 - Math.exp(-age * 30));

    core.visible = front.visible = firing;
    const coreSize = 0.09 + age * 0.3;
    core.scale.setScalar(coreSize);
    core.material.uniforms.strength.value = power * flash * 2.2;
    const reach = 0.15 + age * 1.5;
    front.scale.setScalar(reach);
    front.material.uniforms.strength.value = power * Math.exp(-age * 2.2) * 0.5;

    vapour.visible = power > 0.005 && (solo < 0 || solo === 2);
    vapour.material.uniforms.strength.value = power * flash * 0.7;

    route.visible = solo < 0 || solo === 4;
    route.material.uniforms.strength.value = 0.35 + 0.35 * power;
    route.material.uniforms.shift.value = firing ? (u * ROUTE.spacing / span * 34) % 1 : 0;
  }
  update({ effect: 0 });
  return update;
}

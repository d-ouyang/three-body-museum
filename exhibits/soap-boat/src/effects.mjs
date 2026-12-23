import {
  AddEquation, CustomBlending, DoubleSide, Mesh, OneFactor, PlaneGeometry, RingGeometry,
  ShaderMaterial, ZeroFactor
} from 'three';
import { BOAT, WATER } from './layout.mjs';

const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};
const unpickable = () => {};

const vertex = /* glsl */`
  varying vec2 v;
  void main() {
    v = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const ringFrag = /* glsl */`
  varying vec2 v;
  uniform float strength, clock, steady;
  void main() {
    float r = length(v - .5) * 2.;
    float band = smoothstep(.62, .78, r) * (1. - smoothstep(.88, 1., r));
    gl_FragColor = vec4(vec3(.45, .82, 1.) * band * strength, 1.);
  }`;

const wakeFrag = /* glsl */`
  varying vec2 v;
  uniform float strength;
  void main() {
    float x = v.x, z = abs(v.y - .5) * 2.;
    float body = (1. - z) * (1. - x) * smoothstep(0., .12, x);
    gl_FragColor = vec4(vec3(.7, .9, 1.) * body * strength * .55, 1.);
  }`;

function shader(fragmentShader) {
  return new ShaderMaterial({
    uniforms: { strength: { value: 0 }, clock: { value: 0 }, steady: { value: 0 } },
    vertexShader: vertex, fragmentShader, ...glow, side: DoubleSide, toneMapped: false
  });
}

export function sailEffects(probe) {
  const meshes = [];
  const place = (mesh, order) => {
    mesh.raycast = unpickable;
    mesh.renderOrder = order;
    probe.root.add(mesh);
    meshes.push(mesh);
    return mesh;
  };
  const rings = Array.from({ length: 4 }, () => place(new Mesh(
    new RingGeometry(0.04, 0.28, 48).rotateX(-Math.PI / 2),
    shader(ringFrag)
  ), 3));
  const wake = place(new Mesh(
    new PlaneGeometry(0.95, 0.38).rotateX(-Math.PI / 2),
    shader(wakeFrag)
  ), 2);
  wake.position.y = WATER + 0.004;

  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const clock = steady ? 0 : time;
    const on = v.effect > 0.005 && solo < 0 && (v.spread ?? 0) < 0.02;
    const boatX = probe.parts[1].position.x + BOAT.x;
    rings.forEach((ring, k) => {
      const phase = ((k + 0.35) / rings.length + clock * 0.28) % 1;
      ring.visible = on;
      ring.position.set(boatX - 0.2, WATER + 0.006, 0);
      ring.scale.setScalar(0.55 + phase * 2.8);
      ring.material.uniforms.strength.value = v.effect * 0.85 * (1 - phase);
      ring.material.uniforms.clock.value = clock;
      ring.material.uniforms.steady.value = steady ? 1 : 0;
    });
    wake.visible = on;
    wake.position.set(boatX - 0.42, WATER + 0.005, 0);
    wake.material.uniforms.strength.value = v.effect;
    return on && !steady;
  }
  update({ effect: 0 });
  return update;
}

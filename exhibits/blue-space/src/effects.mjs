import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, ShaderMaterial, Vector3 } from 'three';
import { glow } from './optics.mjs';

// Large shards of the 4D fragment drifting around the ship: [center, a, b, c offsets, spin axis].
const SHARDS = [
  [[0.6, 0.55, -0.9], [-1.2, 0.3, 0.2], [0.9, 0.6, -0.4], [0.4, -0.7, 0.5]],
  [[-1.4, 0.4, 0.8], [-0.8, -0.5, 0.6], [1.0, 0.2, -0.3], [-0.2, 0.9, -0.5]],
  [[1.7, -0.2, 0.6], [-0.6, 0.6, 0.4], [0.7, 0.3, -0.7], [0.1, -0.8, 0.2]],
  [[-0.6, -0.5, -1.4], [-1.1, 0.2, 0.3], [1.0, -0.3, 0.4], [0.2, 0.7, -0.6]],
  [[-2.4, 0.3, -0.5], [0.4, 0.8, 0.5], [0.5, -0.6, -0.4], [-0.7, 0.1, 0.6]],
  [[0.2, 0.9, 1.3], [-0.9, -0.2, 0.3], [0.8, 0.3, 0.3], [0.1, 0.2, -0.9]],
  [[2.4, 0.5, -1.0], [-0.5, -0.5, 0.3], [0.5, 0.6, 0.4], [0.2, -0.3, -0.7]]
];

const look = () => new ShaderMaterial({
  uniforms: { clock: { value: 0 }, strength: { value: 0 } },
  vertexShader: /* glsl */`
    attribute vec3 bary;
    varying vec3 b, w;
    void main() {
      b = bary;
      w = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    }`,
  fragmentShader: /* glsl */`
    varying vec3 b, w;
    uniform float clock, strength;
    void main() {
      float e = min(min(b.x, b.y), b.z);
      float edge = 1. - smoothstep(0., max(fwidth(e) * 1.5, .002), e);
      float sheen = .5 + .5 * sin(dot(w, vec3(3.1, 4.7, 2.3)) * 2.2 - clock * .7);
      float fade = smoothstep(0., .25, e);
      vec3 c = vec3(.32, .68, 1.) * strength * (.018 + .05 * sheen * fade + .32 * edge);
      gl_FragColor = vec4(c, 1.);
    }`,
  side: DoubleSide, ...glow
});

// "进入四维空间": translucent shards of the 4D fragment around the hull. The
// shell dissolve, lattice and veil live in the part materials (see model.mjs).
export function foldEffects(probe) {
  const material = look();
  const field = new Group();
  const spins = SHARDS.map(([center, ...corners], i) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(corners.flat(), 3));
    geometry.setAttribute('bary', new Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1], 3));
    const shard = new Mesh(geometry, material);
    shard.position.set(...center);
    shard.renderOrder = 4;
    shard.raycast = () => {};
    field.add(shard);
    return { shard, axis: new Vector3(Math.sin(i * 2.4), 1, Math.cos(i * 1.7)).normalize(), rate: 0.05 + 0.03 * (i % 3) };
  });
  field.visible = false;
  probe.root.add(field);

  return (v, { solo, time, steady }) => {
    const on = v.effect > 0.01 && solo < 0;
    field.visible = on;
    if (!on) return;
    material.uniforms.clock.value = steady ? 0 : time;
    material.uniforms.strength.value = v.effect;
    for (const { shard, axis, rate } of spins) shard.quaternion.setFromAxisAngle(axis, steady ? 0 : time * rate);
  };
}

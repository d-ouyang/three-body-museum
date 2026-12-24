import {
  BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, ShaderMaterial,
  TorusGeometry, Vector3
} from 'three';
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
      vec3 c = mix(vec3(.25, .61, 1.), vec3(.55, .36, .94), sheen) * strength * (.012 + .035 * sheen * fade + .25 * edge);
      gl_FragColor = vec4(c, 1.);
    }`,
  side: DoubleSide, ...glow
});

const resonanceLook = () => new ShaderMaterial({
  uniforms: { clock: { value: 0 }, strength: { value: 0 }, steady: { value: 0 } },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    }`,
  fragmentShader: /* glsl */`
    varying vec2 vUv;
    uniform float clock, strength, steady;
    void main() {
      float phase = steady > .5 ? .3 : vUv.x * 113.097 - clock * 2.4;
      float wave = .5 + .5 * sin(phase);
      float packet = pow(wave, 9.);
      vec3 c = mix(vec3(.19, .65, 1.), vec3(.63, .40, 1.), wave);
      gl_FragColor = vec4(c * strength * (.32 + .95 * packet), 1.);
    }`,
  side: DoubleSide, ...glow
});

// "进入四维空间": translucent shards, three resonance sections and a material
// level interior boost. No geometry is cut, and none of these meshes can be picked.
export function foldEffects(probe) {
  const material = look();
  const resonanceMaterial = resonanceLook();
  const field = new Group();
  field.name = '四维碎片与共振辉光';
  const spins = SHARDS.map(([center, ...corners], i) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(corners.flat(), 3));
    geometry.setAttribute('bary', new Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1], 3));
    const shard = new Mesh(geometry, material);
    shard.position.set(...center);
    shard.renderOrder = 4;
    shard.raycast = () => {};
    shard.userData.overlay = true;
    field.add(shard);
    return { shard, axis: new Vector3(Math.sin(i * 2.4), 1, Math.cos(i * 1.7)).normalize(), rate: 0.05 + 0.03 * (i % 3) };
  });

  const rings = [-1.15, -.15, .85].map((x, i) => {
    const ring = new Mesh(new TorusGeometry(1, .0032, 5, 160).rotateY(Math.PI / 2), resonanceMaterial);
    ring.position.x = x;
    ring.scale.set(1, .50 + i * .025, .85 + i * .035);
    ring.renderOrder = 3;
    ring.raycast = () => {};
    ring.userData.overlay = true;
    field.add(ring);
    return ring;
  });
  field.visible = false;
  probe.root.add(field);

  return (v, { solo, time, steady }) => {
    const on = v.effect > 0.01 && solo < 0;
    field.visible = on;
    if (!on) return;
    material.uniforms.clock.value = steady ? 0 : time;
    material.uniforms.strength.value = v.effect;
    resonanceMaterial.uniforms.clock.value = steady ? 0 : time;
    resonanceMaterial.uniforms.strength.value = v.effect;
    resonanceMaterial.uniforms.steady.value = steady ? 1 : 0;
    for (const { shard, axis, rate } of spins) shard.quaternion.setFromAxisAngle(axis, steady ? 0 : time * rate);
    for (let i = 0; i < rings.length; i++) {
      const breath = steady ? 1 : 1 + .025 * Math.sin(time * 1.8 - i * 1.3);
      rings[i].scale.y = (.50 + i * .025) * breath;
      rings[i].scale.z = (.85 + i * .035) * breath;
    }
  };
}

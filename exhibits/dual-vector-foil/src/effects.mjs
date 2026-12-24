import {
  BufferGeometry, DoubleSide, Float32BufferAttribute, LineSegments, Mesh, Points, RingGeometry, ShaderMaterial
} from 'three';
import { additive } from './optics.mjs';
import { BOAT, HULL, PLANE } from './layout.mjs';

const MOTES = 1500;
const SLICES = 6;
const HEIGHT = 1.35;
const unpickable = () => {};

// Three particle populations fall at different speeds: fine remote dust,
// brighter mid-depth grains and rare vertically stretched near-plane streaks.
const moteVertex = /* glsl */`
  attribute vec3 seed;
  uniform float clock, strength;
  varying float glow, tone, streak, layer;
  varying vec3 at;
  void main() {
    float speed = .045 + .075 * seed.z;
    float y = mod(seed.y * ${HEIGHT.toFixed(2)} - clock * speed, ${HEIGHT.toFixed(2)});
    vec3 p = vec3(position.x, y, position.z);
    at = p;
    float low = 1. - smoothstep(0., .18, y);
    float altitude = 1. - clamp(y / ${HEIGHT.toFixed(2)}, 0., 1.);
    glow = strength * (.12 + .88 * altitude) * (.28 + 1.15 * low) * (.45 + seed.z * .65);
    tone = low;
    streak = step(.84, seed.z);
    layer = seed.z;
    gl_PointSize = 1. + seed.x * 1.8 + low * 2.4 + streak * 1.2;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  }`;

const moteFragment = /* glsl */`
  uniform float cutZ;
  varying float glow, tone, streak, layer;
  varying vec3 at;
  void main() {
    if (at.z > cutZ + 1e-4) discard;
    vec2 q = gl_PointCoord - .5;
    float d = length(mix(vec2(q.x, q.y), vec2(q.x * 3.4, q.y * .72), streak));
    if (d > .5) discard;
    vec3 dust = mix(vec3(.25, .4, .6), vec3(.72, .82, .94), layer);
    vec3 contact = mix(vec3(.18, .75, .93), vec3(.95, .48, .14), step(.93, layer));
    vec3 c = mix(dust, contact, tone * .82);
    gl_FragColor = vec4(c * glow * (1. - d * 1.7), 1.);
  }`;

// Sequential horizontal cross-sections widen and flatten after leaving the
// hull. Their silver/orange/cyan palette comes from the boat's own materials.
const sliceVertex = /* glsl */`
  varying vec3 lp;
  void main() {
    lp = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const sliceFragment = /* glsl */`
  uniform float cutZ, strength, shade, size;
  varying vec3 lp;
  void main() {
    if (lp.z * size > cutZ + 1e-4) discard;
    vec3 silver = vec3(.64, .77, .88);
    vec3 orange = vec3(.95, .48, .14);
    vec3 cyan = vec3(.18, .75, .93);
    vec3 c = mix(silver, orange, smoothstep(.68, .96, sin(shade * 19. + lp.x * 3.)));
    c = mix(c, cyan, smoothstep(.75, .98, cos(shade * 23. + lp.z * 4.)) * .65);
    gl_FragColor = vec4(c * strength, 1.);
  }`;

const guideVertex = /* glsl */`
  attribute float along;
  varying float travel;
  void main() {
    travel = along;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;
const guideFragment = /* glsl */`
  uniform float strength;
  varying float travel;
  void main() {
    if (fract(travel * 14.) > .52) discard;
    gl_FragColor = vec4(vec3(.31, .54, .72) * strength, 1.);
  }`;

export function foldEffects(probe) {
  const boatPart = probe.parts[3], planePart = probe.parts[4];
  const cutZ = probe.section ?? { value: 9 };
  const meshes = [];
  const place = (mesh, parent) => {
    mesh.raycast = unpickable;
    mesh.renderOrder = 4;
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  let state = 12345;
  const random = () => ((state = (state * 16807) % 2147483647) - 1) / 2147483646;
  const position = [], seed = [];
  for (let i = 0; i < MOTES; i++) {
    const r = Math.sqrt(random()) * (PLANE.fade[0] + 0.1), a = random() * Math.PI * 2;
    position.push(Math.cos(a) * r, 0, Math.sin(a) * r);
    seed.push(random(), random(), random());
  }
  const cloud = new BufferGeometry();
  cloud.setAttribute('position', new Float32BufferAttribute(position, 3));
  cloud.setAttribute('seed', new Float32BufferAttribute(seed, 3));
  cloud.computeBoundingSphere();
  cloud.boundingSphere.radius += HEIGHT;
  const motes = place(new Points(cloud, new ShaderMaterial({
    uniforms: { cutZ, clock: { value: 0 }, strength: { value: 0 } },
    vertexShader: moteVertex, fragmentShader: moteFragment, toneMapped: false, ...additive
  })), planePart);

  const mid = (HULL.nose + HULL.tail) / 2, half = (HULL.nose - HULL.tail) / 2;
  const slices = Array.from({ length: SLICES }, () => place(new Mesh(
    new RingGeometry(0.94, 1, 128, 1).rotateX(-Math.PI / 2).scale(half * 1.02, 1, HULL.pods + 0.07),
    new ShaderMaterial({
      uniforms: { cutZ, strength: { value: 0 }, shade: { value: 0 }, size: { value: 1 } },
      vertexShader: sliceVertex, fragmentShader: sliceFragment, side: DoubleSide, toneMapped: false, ...additive
    })
  ), boatPart));

  // Separation guides are overlay lines, never part of bounds or picking.
  const guideGeometry = new BufferGeometry();
  guideGeometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(probe.parts.length * 6), 3));
  guideGeometry.setAttribute('along', new Float32BufferAttribute(probe.parts.flatMap(() => [0, 1]), 1));
  const guides = new LineSegments(guideGeometry, new ShaderMaterial({
    uniforms: { strength: { value: 0 } }, vertexShader: guideVertex, fragmentShader: guideFragment,
    toneMapped: false, ...additive
  }));
  guides.name = '拆解分离引导虚线';
  guides.raycast = unpickable;
  guides.visible = false;
  probe.root.add(guides);
  const guidePositions = guideGeometry.attributes.position;

  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const clock = steady ? 0 : time;
    const on = v.effect > 0.005;
    motes.visible = on && (solo < 0 || solo === 4);
    motes.material.uniforms.clock.value = clock;
    motes.material.uniforms.strength.value = v.effect;
    const sink = boatPart.userData.sink ?? BOAT.rest;
    const progress = Math.min(1, Math.max(0, (sink - BOAT.rest) / (BOAT.deep - BOAT.rest)));
    const top = HULL.axis + HULL.radius - sink;
    slices.forEach((slice, k) => {
      const phase = ((k + 0.35) / SLICES + clock * 0.12 + progress * 0.28) % 1;
      slice.visible = on && (solo < 0 || solo === 3);
      slice.position.set(mid, Math.max(0.002, top * (1 - phase)), 0);
      const grow = 1 + phase * phase * 0.55;
      slice.scale.set(grow, 1, grow);
      slice.material.uniforms.size.value = grow;
      slice.material.uniforms.shade.value = phase * 0.8 + k * 0.13 + progress * .2;
      slice.material.uniforms.strength.value = v.effect * 0.58 * Math.sin(Math.PI * phase);
    });

    const spread = v.spread ?? 0;
    guides.visible = spread > 0.04 && solo < 0;
    guides.material.uniforms.strength.value = Math.min(1, spread * 1.5) * .65;
    if (guides.visible) {
      probe.parts.forEach((part, i) => {
        const a = part.userData.center, b = part.userData.travel;
        guidePositions.setXYZ(i * 2, a.x, a.y, a.z);
        guidePositions.setXYZ(i * 2 + 1, a.x + b.x * spread, a.y + b.y * spread, a.z + b.z * spread);
      });
      guidePositions.needsUpdate = true;
      guideGeometry.computeBoundingSphere();
    }
  }
  update({ effect: 0, spread: 0 });
  return update;
}

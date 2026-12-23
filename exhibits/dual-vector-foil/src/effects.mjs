import {
  BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, Points, RingGeometry, ShaderMaterial
} from 'three';
import { additive } from './optics.mjs';
import { BOAT, HULL, PLANE } from './layout.mjs';

const MOTES = 900;
const SLICES = 4;
const HEIGHT = 1.1;
const unpickable = () => {};

// Space itself flowing into the plane: motes drift down at a steady pace,
// streak brighter and pick up colour just before they touch the surface.
const moteVertex = /* glsl */`
  attribute vec3 seed;
  uniform float clock, strength;
  varying float glow, tone;
  varying vec3 at;
  void main() {
    float y = mod(seed.y * ${HEIGHT.toFixed(2)} - clock * (.07 + .05 * seed.z), ${HEIGHT.toFixed(2)});
    vec3 p = vec3(position.x, y, position.z);
    at = p;
    float low = 1. - smoothstep(0., .14, y);
    glow = strength * smoothstep(${HEIGHT.toFixed(2)}, ${(HEIGHT * 0.6).toFixed(2)}, y) * (.35 + .9 * low);
    tone = low;
    gl_PointSize = 1.6 + 2.2 * low + seed.z;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  }`;

const moteFragment = /* glsl */`
  uniform float cutZ, clock;
  varying float glow, tone;
  varying vec3 at;
  void main() {
    if (at.z > cutZ + 1e-4) discard;
    float d = length(gl_PointCoord - .5);
    if (d > .5) discard;
    vec3 rainbow = .55 + .45 * cos(6.2832 * (vec3(0., .33, .67) + at.x * 1.3 + at.z));
    vec3 c = mix(vec3(.55, .75, 1.), rainbow * 1.3, tone);
    gl_FragColor = vec4(c * glow * (1. - d * 1.6), 1.);
  }`;

// Horizontal slice outlines of the hull sliding down into the plane, widening
// as they flatten: the boat falling into 2D one layer at a time.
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
    vec3 c = .55 + .45 * cos(6.2832 * (vec3(0., .33, .67) + shade + lp.x * .8));
    gl_FragColor = vec4(c * strength, 1.);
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
  cloud.boundingSphere = null;
  cloud.computeBoundingSphere();
  cloud.boundingSphere.radius += HEIGHT;
  const motes = place(new Points(cloud, new ShaderMaterial({
    uniforms: { cutZ, clock: { value: 0 }, strength: { value: 0 } },
    vertexShader: moteVertex, fragmentShader: moteFragment, toneMapped: false, ...additive
  })), planePart);

  const mid = (HULL.nose + HULL.tail) / 2, half = (HULL.nose - HULL.tail) / 2;
  const slices = Array.from({ length: SLICES }, () => place(new Mesh(
    new RingGeometry(0.93, 1, 72, 1).rotateX(-Math.PI / 2).scale(half * 1.02, 1, HULL.pods + 0.07),
    new ShaderMaterial({
      uniforms: { cutZ, strength: { value: 0 }, shade: { value: 0 }, size: { value: 1 } },
      vertexShader: sliceVertex, fragmentShader: sliceFragment, side: DoubleSide, toneMapped: false, ...additive
    })
  ), boatPart));

  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const clock = steady ? 0 : time;
    const on = v.effect > 0.005;
    motes.visible = on && (solo < 0 || solo === 4);
    motes.material.uniforms.clock.value = clock;
    motes.material.uniforms.strength.value = v.effect;
    const top = HULL.axis + HULL.radius - (boatPart.userData.sink ?? BOAT.rest);
    slices.forEach((slice, k) => {
      const phase = ((k + 0.5) / SLICES + clock * 0.16) % 1;
      slice.visible = on && (solo < 0 || solo === 3);
      slice.position.set(mid, Math.max(0.002, top * (1 - phase)), 0);
      const grow = 1 + phase * phase * 0.45;
      slice.scale.set(grow, 1, grow);
      slice.material.uniforms.size.value = grow;
      slice.material.uniforms.shade.value = phase * 0.8 + k * 0.13;
      slice.material.uniforms.strength.value = v.effect * 0.75 * Math.sin(Math.PI * phase);
    });
  }
  update({ effect: 0 });
  return update;
}

import {
  BufferGeometry, ConeGeometry, DoubleSide, Float32BufferAttribute, Mesh, Points, Quaternion, ShaderMaterial,
  SphereGeometry, Vector3
} from 'three';
import { glow } from './optics.mjs';
import { PLANET } from './layout.mjs';

const STREAM = 900;
const UP = new Vector3(0, 1, 0);
const unpickable = () => {};

// Atmosphere rim: thin blue in a stable era; under three suns it swells,
// turns white-hot and leans away from the suns (`away`, in part space).
const atmosphereVertex = /* glsl */`
  uniform vec3 away;
  uniform float strip;
  varying vec3 lp, vn;
  void main() {
    float lee = max(0., dot(normal, away));
    vec3 q = position * (1. + .25 * strip) + away * strip * lee * lee * .09;
    lp = q;
    vn = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.);
  }`;
const atmosphereFragment = /* glsl */`
  uniform float strip, cutZ;
  varying vec3 lp, vn;
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    float facing = abs(normalize(vn).z);
    float rim = pow(1. - facing, 2.2);
    vec3 calm = vec3(.35, .62, 1.) * (rim * .55 + .03);
    vec3 hot = vec3(1., .9, .72) * (rim * .9 + .14 * facing);
    gl_FragColor = vec4(mix(calm, hot, strip), 1.);
  }`;

// Stripped gas: an additive cone trailing from the night side.
const tailVertex = /* glsl */`
  uniform mat4 local;
  varying vec3 lp, mp, vn;
  void main() {
    lp = position;
    mp = (local * vec4(position, 1.)).xyz;
    vn = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;
const tailFragment = /* glsl */`
  uniform float strip, clock, steady, length, cutZ;
  varying vec3 lp, mp, vn;
  void main() {
    if (mp.z > cutZ + 1e-4) discard;
    float t = clamp(lp.y / length, 0., 1.);
    float facing = abs(normalize(vn).z);
    float ripple = steady > .5 ? .8 : .7 + .3 * sin(t * 26. - clock * 5.);
    vec3 c = mix(vec3(1., .92, .8), vec3(.55, .7, 1.), t) * pow(1. - t, 1.5) * pow(facing, 1.5) * strip * ripple * .45;
    gl_FragColor = vec4(c, 1.);
  }`;

// Stripped-atmosphere particles: seeded on the planet, blown along `away`.
const streamVertex = /* glsl */`
  attribute vec4 seed;
  uniform vec3 away;
  uniform float strip, clock, size, cutZ;
  varying float fade;
  void main() {
    vec3 s = normalize(seed.xyz * 2. - 1.);
    float t = fract(seed.w + clock * .16);
    vec3 side = s - away * dot(s, away);
    vec3 q = s * ${(PLANET.radius * 1.05).toFixed(4)} + away * t * .95 + side * t * .28;
    fade = strip * (1. - t) * smoothstep(0., .08, t) * (q.z > cutZ ? 0. : 1.);
    gl_PointSize = size * (1.3 - t * .6);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.);
  }`;
const streamFragment = /* glsl */`
  varying float fade;
  void main() {
    float d = length(gl_PointCoord - .5);
    if (d > .5 || fade < .002) discard;
    gl_FragColor = vec4(vec3(1., .88, .66) * fade * (1. - d * 2.) * .8, 1.);
  }`;

function seeds() {
  let s = 20070615;
  const rand = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  return Array.from({ length: STREAM * 4 }, rand);
}

// Three suns aloft: the planet's atmosphere swells and is blown off into a
// tail and a stream of particles. All effect geometry hangs off the planet
// group (so it follows disassembly and isolation) and none of it is pickable.
export function aloftEffects(probe) {
  const planetPart = probe.parts[1];
  const cutZ = probe.section ?? { value: 9 };
  const away = { value: new Vector3(-1, 0, 0) };
  const strip = { value: 0 };
  const clock = { value: 0 }, steady = { value: 0 };
  const meshes = [];
  const place = (mesh, order) => {
    mesh.raycast = unpickable;
    mesh.renderOrder = order;
    planetPart.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  const atmosphere = place(new Mesh(
    new SphereGeometry(PLANET.atmosphere, 48, 32),
    new ShaderMaterial({ uniforms: { away, strip, cutZ }, vertexShader: atmosphereVertex, fragmentShader: atmosphereFragment, toneMapped: false, ...glow })
  ), 4);

  const length = 0.95;
  const tail = place(new Mesh(
    new ConeGeometry(PLANET.radius * 1.15, length, 48, 1, true).rotateX(Math.PI).translate(0, length / 2, 0),
    new ShaderMaterial({ uniforms: { strip, clock, steady, cutZ, local: { value: null }, length: { value: length } }, vertexShader: tailVertex, fragmentShader: tailFragment, toneMapped: false, side: DoubleSide, ...glow })
  ), 4);
  tail.material.uniforms.local.value = tail.matrix;

  const cloud = new BufferGeometry();
  cloud.setAttribute('position', new Float32BufferAttribute(new Float32Array(STREAM * 3), 3));
  cloud.setAttribute('seed', new Float32BufferAttribute(seeds(), 4));
  const size = { value: 3 * (globalThis.devicePixelRatio ?? 1) };
  const stream = new Points(cloud, new ShaderMaterial({
    uniforms: { away, strip, clock, size, cutZ }, vertexShader: streamVertex, fragmentShader: streamFragment, toneMapped: false, ...glow
  }));
  stream.frustumCulled = false;
  place(stream, 5);

  const mean = new Vector3(), quat = new Quaternion();
  function update(v, { solo = -1, time = 0, steady: still = false } = {}) {
    clock.value = still ? 0 : time;
    steady.value = still ? 1 : 0;
    const { centers, levels } = probe.state;
    mean.set(0, 0, 0);
    centers.forEach((c, i) => mean.addScaledVector(c.clone().normalize(), levels[i] / c.lengthSq()));
    away.value.copy(mean).negate().normalize();
    const level = Math.max(0, Math.min(1, (v.effect - 0.2) / 0.8));
    strip.value = level;
    const show = solo < 0 || solo === 1;
    atmosphere.visible = show;
    tail.visible = stream.visible = show && level > 0.003;
    tail.quaternion.copy(quat.setFromUnitVectors(UP, away.value));
    tail.position.copy(away.value).multiplyScalar(PLANET.radius * 0.2);
  }
  update({ effect: 0 });
  return update;
}

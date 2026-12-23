import { BufferGeometry, Float32BufferAttribute, Mesh, Points, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import { glow } from './optics.mjs';

export const DUST = 4200;
const unpickable = () => {};

// Deterministic so every load (and every test) scatters the same cloud.
function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Each grain leaves the film surface along its own direction, swirls a little,
// cools from white-gold through oily interference colours to grey dust and
// fades out; its phase loops with time. With reduced motion the clock stops
// and the cloud stays frozen mid-expansion.
const dustVertex = /* glsl */`
  attribute vec3 dir;
  attribute float seed;
  uniform float clock, steady, cutZ;
  varying float life, hue, cut;
  void main() {
    life = steady > .5 ? seed : fract(seed + clock * .07);
    hue = fract(seed * 7.31);
    float r = .95 + 1.7 * pow(life, .7);
    float a = life * 1.4 * (hue - .5);
    float cs = cos(a), sn = sin(a);
    vec3 d = vec3(dir.x * cs - dir.z * sn, dir.y * .72, dir.x * sn + dir.z * cs);
    vec3 pos = d * r;
    cut = pos.z - cutZ;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.);
    gl_PointSize = 2.2 + 4. * life;
  }`;

const dustFragment = /* glsl */`
  uniform float strength;
  varying float life, hue, cut;
  void main() {
    if (cut > 0.) discard;
    float d = length(gl_PointCoord - .5);
    if (d > .5) discard;
    float soft = 1. - smoothstep(.05, .5, d);
    vec3 hot = vec3(1., .86, .58);
    vec3 oil = .55 + .45 * cos(6.2832 * (hue * 1.3 + life * 1.5 + vec3(0., .33, .67)));
    vec3 dust = vec3(.42, .47, .58);
    vec3 col = life < .22 ? mix(hot, oil, life / .22) : mix(oil, dust, smoothstep(.22, .8, life));
    float a = strength * soft * smoothstep(0., .05, life) * pow(1. - life, 1.2);
    gl_FragColor = vec4(col * a * 1.25, 1.);
  }`;

// The ignited core: an additive ball that is brightest through its middle.
const sunFragment = /* glsl */`
  varying vec3 vn;
  uniform float strength, clock, steady;
  void main() {
    float facing = abs(normalize(vn).z);
    float flicker = steady > .5 ? 1. : .92 + .08 * sin(clock * 23.) * sin(clock * 7.1);
    vec3 c = mix(vec3(1., .45, .16), vec3(1., .95, .8), pow(facing, 3.)) * pow(facing, 3.2) * strength * flicker;
    gl_FragColor = vec4(c, 1.);
  }`;
const sunVertex = /* glsl */`
  varying vec3 vn;
  void main() {
    vn = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

export function dustGeometry() {
  const rand = random(20520);
  const dir = [], seed = [], pos = [];
  for (let i = 0; i < DUST; i++) {
    const y = rand() * 2 - 1, a = rand() * Math.PI * 2, r = Math.sqrt(1 - y * y);
    dir.push(r * Math.cos(a), y, r * Math.sin(a));
    pos.push(0, 0, 0);
    seed.push(rand());
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geometry.setAttribute('dir', new Float32BufferAttribute(dir, 3));
  geometry.setAttribute('seed', new Float32BufferAttribute(seed, 1));
  geometry.boundingSphere = null;
  geometry.computeBoundingSphere();
  geometry.boundingSphere.radius = 3;
  return geometry;
}

// 雪地工程: the core ignites into a small sun, the oil film (dimmed in the
// model's own pose) vaporises into an expanding dust cloud. Dust hangs on the
// film group and the sun on the core group, so both follow disassembly and
// isolation. Neither is pickable.
export function snowEffects(probe) {
  const [filmPart, , corePart] = probe.parts;
  const cutZ = probe.section ?? { value: 9 };

  const dust = new Points(dustGeometry(), new ShaderMaterial({
    uniforms: { strength: { value: 0 }, clock: { value: 0 }, steady: { value: 0 }, cutZ },
    vertexShader: dustVertex, fragmentShader: dustFragment, toneMapped: false, ...glow
  }));
  dust.frustumCulled = false;
  const sun = new Mesh(new SphereGeometry(0.85, 48, 32), new ShaderMaterial({
    uniforms: { strength: { value: 0 }, clock: { value: 0 }, steady: { value: 0 } },
    vertexShader: sunVertex, fragmentShader: sunFragment, toneMapped: false, ...glow
  }));
  for (const [mesh, parent, order] of [[dust, filmPart, 5], [sun, corePart, 6]]) {
    mesh.raycast = unpickable;
    mesh.renderOrder = order;
    parent.add(mesh);
  }
  const looks = [dust.material, sun.material];

  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const clock = steady ? 0 : time;
    for (const look of looks) {
      look.uniforms.clock.value = clock;
      look.uniforms.steady.value = steady ? 1 : 0;
    }
    const on = v.effect > 0.005;
    dust.visible = on && (solo < 0 || solo === 0);
    sun.visible = on && (solo < 0 || solo === 2);
    dust.material.uniforms.strength.value = v.effect;
    sun.material.uniforms.strength.value = v.effect * 0.85;
  }
  update({ effect: 0 });
  return update;
}

export const cloudReach = new Vector3(1.75, 1.3, 1.75);

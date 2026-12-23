import {
  AddEquation, BufferAttribute, BufferGeometry, Color, CustomBlending, DoubleSide, Mesh, OneFactor,
  ShaderMaterial, Vector3, ZeroFactor
} from 'three';
import { HISTORY } from './orbits.mjs';
import { FLIGHT } from './layout.mjs';

// Glow adds light without raising canvas alpha, so the CSS backdrop behind the
// transparent canvas is brightened instead of being covered.
const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};
const unpickable = () => {};
const COLORS = ['#7fd3ff', '#ffd27f', '#ff8f6b'];

// Camera-facing ribbon: each sample is a vertex pair pushed apart across the
// screen-space direction of travel. The orthographic view makes view-space xy
// proportional to screen xy, so no aspect correction is needed.
const vertex = /* glsl */`
  attribute vec3 ahead;
  attribute vec2 edge;
  uniform float width;
  varying float age;
  varying vec3 lp;
  void main() {
    vec4 a = modelViewMatrix * vec4(position, 1.);
    vec4 b = modelViewMatrix * vec4(ahead, 1.);
    vec2 d = b.xy - a.xy;
    d = dot(d, d) < 1e-12 ? vec2(1., 0.) : normalize(d);
    float w = width * (1. - .65 * edge.y);
    a.xy += vec2(-d.y, d.x) * w * edge.x;
    age = edge.y;
    lp = position;
    gl_Position = projectionMatrix * a;
  }`;

const fragment = /* glsl */`
  uniform vec3 tint;
  uniform float strength, cutZ;
  varying float age;
  varying vec3 lp;
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    float fade = pow(1. - age, 1.6);
    gl_FragColor = vec4(tint * fade * strength, 1.);
  }`;

function ribbon(color, cutZ) {
  const count = HISTORY;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 6), 3));
  geometry.setAttribute('ahead', new BufferAttribute(new Float32Array(count * 6), 3));
  const edge = new Float32Array(count * 4);
  for (let k = 0; k < count; k++) {
    edge.set([-1, k / (count - 1), 1, k / (count - 1)], k * 4);
  }
  geometry.setAttribute('edge', new BufferAttribute(edge, 2));
  const index = [];
  for (let k = 0; k < count - 1; k++) {
    const a = k * 2;
    index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  geometry.setIndex(index);
  const mesh = new Mesh(geometry, new ShaderMaterial({
    uniforms: { tint: { value: new Color(color) }, strength: { value: 0 }, width: { value: 0.013 }, cutZ },
    vertexShader: vertex, fragmentShader: fragment, side: DoubleSide, toneMapped: false, ...glow
  }));
  mesh.frustumCulled = false;
  mesh.raycast = unpickable;
  mesh.renderOrder = 2;
  return mesh;
}

// 「三体运动」：each ball drags a fading trail of its last few seconds of
// integrated motion. Trails hang on the ball's part group, so they follow the
// group; they draw only while the balls are actually flying.
export function orbitEffects(probe) {
  const { orbits, balls } = probe;
  const cutZ = probe.section ?? { value: 9 };
  const center = new Vector3(...FLIGHT.center);
  const trails = balls.map((ball, b) => {
    const mesh = ribbon(COLORS[b], cutZ);
    ball.parent.add(mesh);
    return mesh;
  });
  const sample = [0, 0, 0], prev = [0, 0, 0];
  let stamp = -1;

  function fill(mesh, b) {
    const position = mesh.geometry.getAttribute('position');
    const ahead = mesh.geometry.getAttribute('ahead');
    const recorded = orbits.recorded;
    for (let k = 0; k < HISTORY; k++) {
      orbits.past(Math.min(k, recorded - 1), b, sample);
      orbits.past(Math.max(0, Math.min(k, recorded - 1) - 1), b, prev);
      // The newer neighbour sets the travel direction; the newest sample
      // looks back at the one before it instead.
      const flip = k === 0;
      if (flip) orbits.past(Math.min(1, recorded - 1), b, prev);
      for (const side of [0, 1]) {
        const o = (k * 2 + side) * 3;
        position.array[o] = sample[0] + center.x;
        position.array[o + 1] = sample[1] + center.y;
        position.array[o + 2] = sample[2] + center.z;
        const s = flip ? -1 : 1;
        ahead.array[o] = sample[0] + center.x + s * (prev[0] - sample[0]);
        ahead.array[o + 1] = sample[1] + center.y + s * (prev[1] - sample[1]);
        ahead.array[o + 2] = sample[2] + center.z + s * (prev[2] - sample[2]);
      }
    }
    position.needsUpdate = ahead.needsUpdate = true;
  }

  return function update(v, { solo = -1 } = {}) {
    const motion = probe.motion;
    const shown = motion > 0.01 && solo < 0;
    trails.forEach((mesh, b) => {
      mesh.visible = shown;
      mesh.material.uniforms.strength.value = shown ? motion : 0;
    });
    if (shown && stamp !== orbits.time) {
      stamp = orbits.time;
      trails.forEach(fill);
    }
    if (!shown) stamp = -1;
    return shown;
  };
}

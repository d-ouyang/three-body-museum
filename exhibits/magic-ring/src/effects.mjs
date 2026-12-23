import {
  AddEquation, BufferGeometry, CustomBlending, DoubleSide, Float32BufferAttribute, Mesh, OneFactor,
  ShaderMaterial, ZeroFactor
} from 'three';
import { RING } from './layout.mjs';
import { SHRINK } from './model.mjs';

const SEGMENTS = 240;
const PERIOD = 10;
// Frozen frame for reduced motion: the line has just formed and still glows
// blue-white, before it reddens and bends.
const STEADY_PHASE = 0.3;
const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};
const unpickable = () => {};

// A strand of SEGMENTS short pieces. Each vertex stores its position along
// the strand (s), which piece it belongs to (k), which way it is pushed off
// the centre line (side) and in which of two crossed ribbons it sits (plane).
function strandGeometry() {
  const s = [], k = [], side = [], plane = [], index = [];
  for (let i = 0; i < SEGMENTS; i++) {
    for (let q = 0; q < 2; q++) {
      const base = s.length;
      for (const [t, d] of [[0, -1], [1, -1], [1, 1], [0, 1]]) {
        s.push((i + t) / SEGMENTS);
        k.push(i);
        side.push(d);
        plane.push(q);
      }
      index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(new Array(s.length * 3).fill(0), 3));
  g.setAttribute('s', new Float32BufferAttribute(s, 1));
  g.setAttribute('k', new Float32BufferAttribute(k, 1));
  g.setAttribute('side', new Float32BufferAttribute(side, 1));
  g.setAttribute('plane', new Float32BufferAttribute(plane, 1));
  g.setIndex(index);
  return g;
}

// phase u runs 0 → 1 once per cycle:
//   0–0.16  the hoop unrolls from its circle into a straight line (unroll = 1)
//   0.16    flash; the line glows blue-white
//   →0.6    it reddens; 0.45–0.85 it widens, bends and breaks into pieces
//   →1      it settles as a faint silver-grey dust band and fades
const strandVertex = /* glsl */`
  attribute float s, k, side, plane;
  uniform float phase, unroll, radius, span, width, seed;
  varying float vSide, vS, vU;
  float hash(float x) { return fract(sin(x * 91.7 + seed * 17.3) * 43758.5453); }
  void main() {
    float u = phase;
    float m = unroll > .5 ? smoothstep(0., .16, u) : 1.;
    float bend = smoothstep(.45, .85, u);
    float c = (k + .5) / ${SEGMENTS}.;
    float gap = bend * (.25 + .55 * hash(k));
    float t = c + (s - c) * (1. - gap);
    float a = t * 6.2832 + 3.1416;
    vec3 circle = vec3(cos(a), sin(a), 0.) * radius;
    vec3 line = vec3((t - .5) * span, 0., 0.);
    float wave = sin(t * 19. + seed * 3.) * .5 + sin(t * 47. + seed) * .25 + (hash(k) - .5) * .1;
    line.y += bend * wave * .22;
    line.z += bend * sin(t * 13. + seed * 5.) * .18;
    vec3 center = mix(circle, line, m);
    vec3 across = plane < .5 ? normalize(mix(vec3(cos(a), sin(a), 0.), vec3(0., 1., 0.), m)) : vec3(0., 0., 1.);
    float w = width * (1. + 5. * bend) * (1. + 1.5 * exp(-pow((u - .17) / .03, 2.)));
    vSide = side; vS = t; vU = u;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(center + across * side * w, 1.);
  }`;

const strandFragment = /* glsl */`
  varying float vSide, vS, vU;
  uniform float strength;
  void main() {
    float u = vU;
    float core = exp(-vSide * vSide * 3.);
    float flash = exp(-pow((u - .17) / .035, 2.));
    float redden = smoothstep(.18, .6, u), dust = smoothstep(.55, .9, u);
    vec3 col = mix(vec3(.75, .88, 1.), vec3(1., .35, .18), redden);
    col = mix(col, vec3(.55, .57, .62), dust);
    float level = mix(1.4, .32, dust) * (1. - smoothstep(.88, 1., u)) * smoothstep(0., .04, u) + flash * 2.5;
    float ends = smoothstep(0., .08, vS) * smoothstep(0., .08, 1. - vS);
    gl_FragColor = vec4(col * core * level * ends * strength, 1.);
  }`;

function strand({ unroll, span, width, seed, offset }) {
  const material = new ShaderMaterial({
    uniforms: {
      phase: { value: 0 }, unroll: { value: unroll ? 1 : 0 }, radius: { value: RING.radius },
      span: { value: span }, width: { value: width }, seed: { value: seed }, strength: { value: 0 }
    },
    vertexShader: strandVertex, fragmentShader: strandFragment, toneMapped: false, side: DoubleSide, ...glow
  });
  const mesh = new Mesh(strandGeometry(), material);
  mesh.frustumCulled = false;
  mesh.raycast = unpickable;
  mesh.renderOrder = 3;
  mesh.userData.offset = offset;
  return mesh;
}

// 四维坍缩: the hoop shrinks (model.pose) while its 3D trace unrolls into a
// long glowing line across space, then reddens, bends and fades to a dust
// band; shorter lines flicker at the shrinking edge of the fragment. With
// reduced motion everything holds one frame. No effect mesh is pickable.
export function collapseEffects(probe) {
  const hoopPart = probe.parts[0];
  const main = strand({ unroll: true, span: 7, width: 0.012, seed: 1, offset: 0 });
  hoopPart.add(main);
  const sparks = [
    { x: 0.2, y: 1.55, z: -0.7, rot: 0.12, span: 1.6, offset: 0.35, seed: 2 },
    { x: -0.4, y: -1.6, z: -0.6, rot: -0.2, span: 1.2, offset: 0.62, seed: 3 },
    { x: 1.9, y: 0.25, z: -0.8, rot: 1.35, span: 1.1, offset: 0.15, seed: 4 },
    { x: -1.95, y: -0.1, z: -0.8, rot: 1.75, span: 1.4, offset: 0.82, seed: 5 }
  ].map(({ x, y, z, rot, span, offset, seed }) => {
    const mesh = strand({ unroll: false, span, width: 0.006, seed, offset });
    mesh.position.set(x, y, z);
    mesh.rotation.z = rot;
    hoopPart.add(mesh);
    return mesh;
  });
  const strands = [main, ...sparks];

  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const on = v.effect > 0.005 && (solo < 0 || solo === 0);
    for (const mesh of strands) {
      const u = steady ? (mesh === main ? STEADY_PHASE : (STEADY_PHASE + mesh.userData.offset) % 1)
        : (time / PERIOD + mesh.userData.offset) % 1;
      mesh.visible = on;
      mesh.material.uniforms.phase.value = u;
      mesh.material.uniforms.strength.value = v.effect * (mesh === main ? 1 : 0.7);
      mesh.material.uniforms.radius.value = RING.radius * (1 - SHRINK * v.effect);
    }
    return !steady;
  }
  update({ effect: 0 });
  return update;
}

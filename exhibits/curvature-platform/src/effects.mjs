import {
  BufferGeometry, DoubleSide, Float32BufferAttribute, LineSegments, Mesh, RingGeometry, ShaderMaterial
} from 'three';
import { CORE, GLASS, TABLE, stageTop } from './layout.mjs';
import { glow } from './optics.mjs';

const RIPPLES = 3;
const unpickable = () => {};

const vertex = /* glsl */`
  varying vec3 lp;
  varying vec2 vuv;
  void main() {
    lp = position;
    vuv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const head = /* glsl */`
  varying vec3 lp;
  varying vec2 vuv;
  uniform float strength, clock, steady, cutZ, size, shift;
  bool cut() { return lp.z * size + shift > cutZ + 1e-4; }
`;

const rippleFragment = head + /* glsl */`
  void main() {
    if (cut()) discard;
    float r = length(lp.xz);
    float band = exp(-pow((r - 1.) / .07, 2.));
    gl_FragColor = vec4(vec3(.55, .88, 1.) * band * strength, 1.);
  }`;

const gridVertex = /* glsl */`
  uniform float warp, clock, steady, cutZ;
  varying vec3 lp;
  varying float fade;
  void main() {
    lp = position;
    vec3 p = position;
    float r = length(p.xz);
    float well = warp * exp(-r * r * 5.4) * (.28 + .04 * (steady > .5 ? 0. : sin(clock * 2.2)));
    p.y -= well;
    p.xz *= 1. - warp * .42 * exp(-r * r * 3.6);
    fade = 1. - smoothstep(.34, .48, r);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  }`;

const gridFragment = /* glsl */`
  varying vec3 lp;
  varying float fade;
  uniform float strength, cutZ;
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    gl_FragColor = vec4(vec3(.45, .82, 1.) * (.35 + .65 * fade) * strength, 1.);
  }`;

function shader(fragmentShader, cutZ) {
  return new ShaderMaterial({
    uniforms: {
      strength: { value: 0 }, clock: { value: 0 }, steady: { value: 0 }, cutZ,
      size: { value: 1 }, shift: { value: 0 }
    },
    vertexShader: vertex, fragmentShader, toneMapped: false, side: DoubleSide, ...glow
  });
}

function spaceGrid() {
  const pos = [];
  const n = 9, span = 0.28, y0 = stageTop() + 0.02, y1 = CORE.y + GLASS.r - 0.08;
  const ys = [y0, (y0 + y1) / 2, y1];
  for (const y of ys) {
    for (let i = 0; i <= n; i++) {
      const t = -span + (2 * span) * i / n;
      pos.push(-span, y, t, span, y, t);
      pos.push(t, y, -span, t, y, span);
    }
  }
  for (let i = 0; i <= n; i += 2) {
    const t = -span + (2 * span) * i / n;
    for (const s of [-span, span]) {
      pos.push(t, y0, s, t, y1, s);
      pos.push(s, y0, t, s, y1, t);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(pos, 3));
  return geometry;
}

// 「曲率实验」: a space grid inside the dome warps toward the sample, ripples
// spread across the stage, and hot pipes glow through the shared warp uniform.
export function curvatureEffects(probe) {
  const [, , domePart, samplePart] = probe.parts;
  const cutZ = probe.section ?? { value: 9 };
  const meshes = [];
  const place = (mesh, parent, order = 4) => {
    mesh.raycast = unpickable;
    mesh.renderOrder = order;
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  const grid = place(new LineSegments(spaceGrid(), new ShaderMaterial({
    uniforms: {
      strength: { value: 0 }, clock: { value: 0 }, steady: { value: 0 }, warp: { value: 0 }, cutZ
    },
    vertexShader: gridVertex, fragmentShader: gridFragment, toneMapped: false, ...glow
  })), domePart);

  const ripples = Array.from({ length: RIPPLES }, () => {
    const mesh = place(new Mesh(new RingGeometry(0.9, 1.12, 80, 1).rotateX(-Math.PI / 2), shader(rippleFragment, cutZ)), samplePart);
    mesh.position.set(0, stageTop() + 0.006, 0);
    return mesh;
  });

  const looks = meshes.map(mesh => mesh.material);
  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const clock = steady ? 0 : time;
    for (const look of looks) {
      look.uniforms.clock.value = clock;
      look.uniforms.steady.value = steady ? 1 : 0;
    }
    const on = v.effect > 0.005;
    const show = id => on && (solo < 0 || solo === id);

    grid.visible = show(2);
    grid.material.uniforms.strength.value = v.effect;
    grid.material.uniforms.warp.value = v.effect;

    ripples.forEach((ripple, k) => {
      const phase = steady ? (k + 0.5) / RIPPLES * 0.65 : ((k + 0.5) / RIPPLES + clock * 0.38) % 1;
      const size = 0.08 + phase * 0.28;
      ripple.visible = show(3);
      ripple.scale.setScalar(size);
      ripple.material.uniforms.size.value = size;
      ripple.material.uniforms.strength.value = v.effect * 0.7 * (1 - phase);
    });
    return !steady;
  }
  update({ effect: 0, spread: 0 });
  return update;
}

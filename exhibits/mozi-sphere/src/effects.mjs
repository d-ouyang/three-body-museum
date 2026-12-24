import {
  AddEquation, BufferGeometry, Color, CustomBlending, CylinderGeometry, DoubleSide, Float32BufferAttribute,
  FrontSide, Matrix4, Mesh, OneFactor, Quaternion, ShaderMaterial, SphereGeometry, Vector3, ZeroFactor
} from 'three';
import { INNER, LAMP, LAMP_DIR, PIT, STARS } from './layout.mjs';
import { coldLightStages } from './model.mjs';

const UP = new Vector3(0, 1, 0);
// Additive light that leaves canvas alpha alone, so the CSS sky behind the
// transparent canvas brightens instead of being covered.
const additive = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};
const unpickable = () => {};

const vertex = /* glsl */`
  uniform mat4 local;
  varying vec3 lp, op, vn;
  void main() {
    op = position;
    lp = (local * vec4(position, 1.)).xyz;
    vn = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const head = /* glsl */`
  varying vec3 lp, op, vn;
  uniform float strength, clock, steady, cutZ;
  uniform vec3 sun, tint;
`;

// Faint cold rim around the copper ball: light leaking through the seams.
const auraFragment = head + /* glsl */`
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    float facing = abs(normalize(vn).z);
    float rim = pow(1. - facing, 2.4) * (1. - pow(1. - facing, 12.));
    gl_FragColor = vec4(tint * strength * rim * .55, 1.);
  }`;

// Light filling the gap between the shells, brightest where the lamp shines.
const hazeFragment = head + /* glsl */`
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    float facing = abs(normalize(vn).z);
    float toward = pow(max(dot(normalize(lp), sun), 0.), 3.);
    float a = strength * (.025 + .16 * toward) * (.35 + .65 * (1. - facing));
    gl_FragColor = vec4(tint * a, 1.);
  }`;

// Star beams: thin shafts from the plaster holes converging on the centre.
const beamFragment = head + /* glsl */`
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    float t = clamp(length(op) / ${INNER.inner.toFixed(3)}, 0., 1.);
    float facing = abs(normalize(vn).z);
    gl_FragColor = vec4(tint * strength * pow(t, 2.2) * (.35 + .65 * facing) * .36, 1.);
  }`;

// The "sun": a soft cone from the bright spot on the plaster toward the centre.
const sunFragment = head + /* glsl */`
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    float t = clamp((op.y - .1) / .65, 0., 1.);
    float facing = abs(normalize(vn).z);
    gl_FragColor = vec4(tint * strength * pow(t, 1.6) * pow(facing, 1.5) * .32, 1.);
  }`;

const lampFragment = head + /* glsl */`
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    float facing = abs(normalize(vn).z);
    gl_FragColor = vec4(tint * strength * pow(facing, 2.5) * .9, 1.);
  }`;

const flameFragment = head + /* glsl */`
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    float t = clamp(op.y / .26 + .5, 0., 1.);
    float facing = abs(normalize(vn).z);
    float flick = steady > .5 ? 1. : .78 + .22 * sin(clock * 11. + op.x * 60.) * sin(clock * 6.1 + op.z * 50.);
    vec3 c = mix(vec3(1., .78, .35), vec3(.9, .25, .05), t) * pow(1. - t, 1.3) * pow(facing, 1.2);
    gl_FragColor = vec4(c * strength * flick * .8, 1.);
  }`;

function shader(fragmentShader, tint, cutZ, sun, side = DoubleSide) {
  return new ShaderMaterial({
    uniforms: {
      strength: { value: 0 }, clock: { value: 0 }, steady: { value: 0 }, cutZ, sun,
      tint: { value: new Color(...tint) }, local: { value: new Matrix4() }
    },
    vertexShader: vertex, fragmentShader, toneMapped: false, side, ...additive
  });
}

function merge(list) {
  const pos = [], norm = [], index = [];
  for (const g of list) {
    const offset = pos.length / 3, p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      norm.push(n.getX(i), n.getY(i), n.getZ(i));
    }
    for (let i = 0; i < g.index.count; i++) index.push(offset + g.index.getX(i));
    g.dispose();
  }
  const out = new BufferGeometry();
  out.setAttribute('position', new Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new Float32BufferAttribute(norm, 3));
  out.setIndex(index);
  return out;
}

export const BEAMS = STARS.filter(star => star.size > 0.018);

// 「点燃太阳」: wall strips ignite first, then star holes transmit light and
// finally the lining bounces cold light onto the mechanism. The gap haze, beams
// and sun cone share those stages. Effect meshes hang on the part they belong to
// (or on that part's turning mesh) so they follow disassembly, isolation and
// motion; none is pickable and all share the section plane.
export function sunEffects(probe) {
  const [outerPart, innerPart, lampPart, , , pitPart] = probe.parts;
  const cutZ = probe.section ?? { value: 9 };
  const sun = probe.sun ?? { value: LAMP_DIR.clone() };
  const effects = [];
  const place = (mesh, parent, owner, order = 2) => {
    mesh.raycast = unpickable;
    mesh.renderOrder = order;
    mesh.matrixAutoUpdate = false;
    parent.add(mesh);
    effects.push({ mesh, owner });
    return mesh;
  };
  const innerMesh = innerPart.userData.pieces[0];
  const lampMesh = lampPart.userData.pieces[0];
  const COLD = [0.55, 1, 0.75];

  const aura = place(new Mesh(new SphereGeometry(1.06, 64, 32), shader(auraFragment, COLD, cutZ, sun, FrontSide)), outerPart, 0);
  aura.name = 'cold-aura';
  const haze = [0.82, 0.87, 0.92].map((r, i) => {
    const mesh = place(new Mesh(new SphereGeometry(r, 64, 32), shader(hazeFragment, [0.75, 1, 0.82], cutZ, sun)), innerPart, 1);
    mesh.name = `cold-haze-${i}`;
    return mesh;
  });

  const beams = place(new Mesh(merge(BEAMS.map(({ dir, size }) => {
    const length = INNER.inner - 0.12;
    return new CylinderGeometry(size * INNER.inner * 0.8, 0.002, length, 8, 1, true)
      .translate(0, 0.12 + length / 2, 0)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, dir));
  })), shader(beamFragment, [0.65, 1, 0.82], cutZ, sun)), innerMesh, 1);
  beams.name = 'star-beams';

  const sunCone = place(new Mesh(new CylinderGeometry(0.13, 0.025, 0.65, 40, 1, true).translate(0, 0.1 + 0.325, 0),
    shader(sunFragment, [0.7, 1, 0.86], cutZ, sun)), innerPart, 1);
  sunCone.name = 'sun-cone';

  const glowAt = LAMP_DIR.clone().multiplyScalar(LAMP.seat - 0.05);
  const inward = LAMP_DIR.clone().negate();
  const lampGlow = place(new Mesh(new SphereGeometry(0.055, 32, 16).translate(glowAt.x, glowAt.y, glowAt.z),
    shader(lampFragment, COLD, cutZ, sun)), lampMesh, 2);
  lampGlow.name = 'lamp-glow';
  const throwCone = place(new Mesh(new CylinderGeometry(0.045, 0.09, 0.12, 32, 1, true)
    .translate(0, -0.06, 0)
    .applyQuaternion(new Quaternion().setFromUnitVectors(UP, inward))
    .translate(glowAt.x, glowAt.y, glowAt.z), shader(lampFragment, COLD, cutZ, sun)), lampMesh, 2);
  throwCone.name = 'lamp-throw';

  const flames = [-0.55, 0.55].map(x => place(new Mesh(new CylinderGeometry(0.005, 0.06, 0.26, 20, 1, true),
    shader(flameFragment, [1, 0.6, 0.2], cutZ, sun)), pitPart, 5));
  flames.forEach((flame, i) => { flame.name = `pit-flame-${i}`; });
  flames.forEach((flame, k) => flame.matrix.makeTranslation(k ? 0.55 : -0.55, PIT.bottom + 0.34, -0.55));

  const turn = new Quaternion(), scratch = new Matrix4();
  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const clock = steady ? 0 : time;
    const lit = v.effect > 0.005;
    const [wall, transmission, bounce] = coldLightStages(v.effect);
    const flicker = steady ? 1 : 0.85 + 0.15 * Math.sin(clock * 9.1) * Math.sin(clock * 4.3);
    sunCone.matrix.makeRotationFromQuaternion(turn.setFromUnitVectors(UP, sun.value));
    for (const { mesh, owner } of effects) {
      const u = mesh.material.uniforms;
      u.clock.value = clock;
      u.steady.value = steady ? 1 : 0;
      u.local.value.copy(mesh.parent.isMesh ? scratch.multiplyMatrices(mesh.parent.matrix, mesh.matrix) : mesh.matrix);
      mesh.matrixWorldNeedsUpdate = true;
      mesh.visible = (solo < 0 || solo === owner) && (owner === 5 || lit);
    }
    aura.material.uniforms.strength.value = wall * (0.72 + 0.28 * bounce) * (0.85 + 0.15 * flicker);
    for (const h of haze) h.material.uniforms.strength.value = transmission * (0.35 + 0.65 * bounce);
    beams.material.uniforms.strength.value = transmission;
    sunCone.material.uniforms.strength.value = bounce;
    lampGlow.material.uniforms.strength.value = wall;
    throwCone.material.uniforms.strength.value = wall * 0.45;
    for (const flame of flames) flame.material.uniforms.strength.value = 0.45 + 0.55 * v.effect;
  }
  update({ effect: 0 });
  return update;
}

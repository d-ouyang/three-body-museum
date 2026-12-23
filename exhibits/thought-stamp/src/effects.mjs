import {
  CircleGeometry, DoubleSide, Mesh, QuadraticBezierCurve3, RingGeometry, ShaderMaterial, TorusGeometry, TubeGeometry, Vector3
} from 'three';
import { HEAD, HOLO, HOOD, lockCentre } from './layout.mjs';
import { glow } from './optics.mjs';

const RIPPLES = 3;
const unpickable = () => {};

// `size` and `shift` map the mesh's local coordinates back to model space for
// the section test when a mesh is scaled or offset about its own origin.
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

// Horizontal scan sheet sweeping through the hood: a bright rim and fine lines.
const sheetFragment = head + /* glsl */`
  void main() {
    if (cut()) discard;
    float r = length(lp.xz - vec2(${HEAD.x.toFixed(3)}, ${HEAD.z.toFixed(3)})) / .25;
    float lines = .55 + .45 * sin(r * 70.);
    float body = smoothstep(1., .55, r) * .22 * lines + exp(-pow((r - .92) / .06, 2.)) * .8;
    gl_FragColor = vec4(vec3(.45, .9, 1.) * body * strength, 1.);
  }`;

// Ripples spreading outward from the scan ring.
const rippleFragment = head + /* glsl */`
  void main() {
    if (cut()) discard;
    float r = length(lp.xz);
    float band = exp(-pow((r - 1.) / .05, 2.));
    gl_FragColor = vec4(vec3(.5, .9, 1.) * band * strength, 1.);
  }`;

// Signal link from the scan ring to the hologram: pulses flow toward the cloud.
const linkFragment = head + /* glsl */`
  void main() {
    if (cut()) discard;
    float flow = steady > .5 ? vuv.x * 7. : vuv.x * 7. - clock * 1.6;
    float pulse = pow(fract(flow), 6.);
    gl_FragColor = vec4(mix(vec3(.4, .85, 1.), vec3(1., .5, .35), vuv.x) * (.12 + pulse * .9) * strength, 1.);
  }`;

// Lock reticle around the stamped region.
const reticleFragment = head + /* glsl */`
  void main() {
    float tick = step(.5, fract(vuv.x * 12.));
    gl_FragColor = vec4(vec3(1., .66, .36) * (.45 + .55 * tick) * strength, 1.);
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

// 「打上钢印」: the scan sheet sweeps the hood, ripples leave the scan ring,
// pulses run to the hologram and a reticle locks onto one region of the cloud.
// The ring, bands, button, clamps and cloud colours are driven by pose()
// through the shared `stamp` uniform. No effect mesh is pickable.
export function stampEffects(probe) {
  const [hoodPart, , , , holoPart] = probe.parts;
  const cutZ = probe.section ?? { value: 9 };
  const meshes = [];
  const place = (mesh, parent, order = 4) => {
    mesh.raycast = unpickable;
    mesh.renderOrder = order;
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  const sheet = place(new Mesh(
    new CircleGeometry(0.25, 72).rotateX(-Math.PI / 2).translate(HEAD.x, 0, HEAD.z),
    shader(sheetFragment, cutZ)
  ), hoodPart);

  const ripples = Array.from({ length: RIPPLES }, () => {
    const mesh = place(new Mesh(new RingGeometry(0.9, 1.1, 96, 1).rotateX(-Math.PI / 2), shader(rippleFragment, cutZ)), hoodPart);
    mesh.position.set(HEAD.x, HOOD.ringY, HEAD.z);
    mesh.material.uniforms.shift.value = HEAD.z;
    return mesh;
  });

  const [lx, ly, lz] = lockCentre();
  const curve = new QuadraticBezierCurve3(
    new Vector3(HEAD.x + HOOD.ring + 0.02, HOOD.ringY, HEAD.z),
    new Vector3((HEAD.x + HOLO.x) / 2 + 0.05, HOOD.ringY + 0.42, (HEAD.z + HOLO.z) / 2),
    new Vector3(HOLO.x - 0.05, HOLO.y + HOLO.size[1] * 0.95, HOLO.z)
  );
  const link = place(new Mesh(new TubeGeometry(curve, 64, 0.006, 6, false), shader(linkFragment, cutZ)), probe.root);

  const reticles = [0.1, 0.075].map(r => {
    const mesh = place(new Mesh(new TorusGeometry(r, 0.0035, 6, 96), shader(reticleFragment, cutZ)), holoPart);
    mesh.position.set(lx, ly, lz);
    return mesh;
  });

  const finishes = probe.finishes;
  const looks = meshes.map(mesh => mesh.material);
  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const clock = steady ? 0 : time;
    for (const look of looks) {
      look.uniforms.clock.value = clock;
      look.uniforms.steady.value = steady ? 1 : 0;
    }
    if (finishes && typeof window !== 'undefined') finishes.dpr.value = Math.min(window.devicePixelRatio || 1, 2);
    const on = v.effect > 0.005;
    const show = id => on && (solo < 0 || solo === id);

    sheet.visible = show(0);
    sheet.position.y = steady ? HEAD.y : HEAD.y + 0.17 * Math.sin(clock * 2.4);
    sheet.material.uniforms.strength.value = v.effect;

    ripples.forEach((ripple, k) => {
      const phase = steady ? (k + 0.5) / RIPPLES * 0.6 : ((k + 0.5) / RIPPLES + clock * 0.45) % 1;
      const size = HOOD.ring * (1 + phase * 1.4);
      ripple.visible = show(0);
      ripple.scale.setScalar(size);
      ripple.material.uniforms.size.value = size;
      ripple.material.uniforms.strength.value = v.effect * 0.55 * (1 - phase);
    });

    link.visible = on && solo < 0 && (v.spread ?? 0) < 0.02;
    link.material.uniforms.strength.value = v.effect;

    const lockVisible = show(4) && cutZ.value >= lz;
    reticles.forEach((mesh, k) => {
      mesh.visible = lockVisible;
      const spin = clock * (k ? -0.9 : 0.6);
      mesh.rotation.set(k ? 1.1 : 0.4, spin + k, 0.3);
      mesh.material.uniforms.strength.value = v.effect * (k ? 0.7 : 1);
    });
    return !steady;
  }
  update({ effect: 0, spread: 0 });
  return update;
}

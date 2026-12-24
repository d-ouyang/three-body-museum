import {
  AddEquation, BufferGeometry, CustomBlending, CylinderGeometry, DoubleSide, Float32BufferAttribute,
  FrontSide, Line, LineDashedMaterial, Mesh, OneFactor, RingGeometry, ShaderMaterial, Vector3, ZeroFactor
} from 'three';
import { REACTOR, RING, VANES } from './layout.mjs';

const TRAIL = 8;
const RIPPLES = 5;
const clamp01 = x => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
// Glow adds light without raising canvas alpha, so the baked sky behind the
// transparent canvas is brightened instead of being covered.
const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};
const unpickable = () => {};

const vertex = /* glsl */`
  varying vec3 lp, vn;
  void main() {
    lp = position;
    vn = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

// A dark low-light-speed wake dims the same blue-black field used by sky.mjs.
// Sparse warm/cold stars are stretched into long, narrow axial streaks.
const trailFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, clock, steady;
  float hash(vec2 v) {
    v = fract(v * vec2(123.34, 456.21));
    v += dot(v, v + 45.32);
    return fract(v.x * v.y);
  }
  void main() {
    float t = clamp(-lp.x / ${TRAIL.toFixed(1)}, 0., 1.);
    float facing = abs(normalize(vn).z);
    float body = smoothstep(0., .055, t) * (1. - smoothstep(.48, 1., t));
    float a = strength * body * (.42 + .50 * facing);
    float drift = steady > .5 ? .17 : clock * .045;
    float angle = atan(lp.z, lp.y) / 6.2831853 + .5;
    vec2 g = vec2(angle * 142., (t - drift) * 13.);
    vec2 cell = floor(g), f = fract(g);
    float h = hash(cell), len = .28 + .64 * hash(cell + 7.1);
    float star = step(.80, h) * exp(-pow((f.x - .5) * 11., 2.))
      * smoothstep(0., .045, f.y) * (1. - smoothstep(len - .045, len, f.y));
    vec2 g2 = vec2(angle * 233. + 4.7, (t - drift * .7) * 29.);
    vec2 cell2 = floor(g2), f2 = fract(g2);
    float h2 = hash(cell2 + 19.3);
    float filament = step(.91, h2) * exp(-pow((f2.x - .5) * 17., 2.))
      * smoothstep(0., .04, f2.y) * (1. - smoothstep(.72, .96, f2.y));
    vec3 starTint = mix(vec3(.74, .86, 1.), vec3(1., .71, .48), hash(cell + 3.7));
    vec3 col = vec3(.003, .007, .018);
    col += starTint * (star * (.34 + .38 * h) + filament * .23) * (1. - t * .62);
    float lane = pow(.5 + .5 * sin(angle * 190. + t * 5.), 18.) * .025;
    col += vec3(.12, .25, .43) * lane;
    float rim = pow(1. - facing, 5.) * body * strength;
    col += vec3(.40, .68, 1.) * rim * .8;
    gl_FragColor = vec4(col, max(a, rim * .52));
  }`;

// Annular spatial distortion follows node ignition and precedes the long wake.
const haloFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, clock, steady, peak, width, ripple, size, cutZ;
  void main() {
    if (lp.z * size > cutZ + 1e-4) discard;
    float r = length(lp.yz), a = atan(lp.z, lp.y);
    float band = exp(-pow((r - peak) / width, 2.));
    float phase = steady > .5 ? .65 : clock;
    float wave = steady > .5 ? .6 : .5 + .5 * sin(r * 34. - phase * 3.2);
    float spread = exp(-pow((r - peak) / (width * 5.), 2.)) * wave * ripple;
    float shear = pow(.5 + .5 * sin(a * 14. + r * 47. - phase * 3.7), 14.);
    float lens = pow(.5 + .5 * cos(a * 3. - r * 12.), 24.);
    vec3 c = mix(vec3(.32, .64, 1.), vec3(.61, .48, 1.), shear * .32);
    gl_FragColor = vec4(c * strength * (band * (.60 + shear * .7 + lens * .2) + spread * .4), 1.);
  }`;

// Conventional fusion exhaust disappears only after the warp wake has formed.
const plumeFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, clock, steady, cutZ;
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    float t = clamp(-lp.x / .62, 0., 1.);
    float facing = abs(normalize(vn).z);
    float flicker = steady > .5 ? 1. : .9 + .1 * sin(clock * 37. + t * 20.);
    vec3 c = mix(vec3(.85, .93, 1.), vec3(.3, .5, 1.), t) * pow(1. - t, 1.6) * facing * strength * flicker;
    gl_FragColor = vec4(c * .5, 1.);
  }`;

function shader(fragmentShader, extra, options) {
  return new ShaderMaterial({
    uniforms: { strength: { value: 0 }, clock: { value: 0 }, steady: { value: 0 }, size: { value: 1 }, ...extra },
    vertexShader: vertex, fragmentShader, toneMapped: false, ...options
  });
}

// Three-stage sequence: node travelling wave (in optics) -> annular spatial
// distortion -> dark stellar wake + fusion shutdown + reduced hull reflections.
// Overlay geometry never participates in picking or framing. Reduced-motion
// pins every time-dependent value while retaining the final static state.
export function warpEffects(probe) {
  const [ringPart, , , reactorPart, vanePart] = probe.parts;
  const cutZ = probe.section ?? { value: 9 };
  const meshes = [];
  const place = (mesh, parent, order) => {
    mesh.raycast = unpickable;
    mesh.userData.overlay = true;
    mesh.renderOrder = order;
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  const trail = place(new Mesh(
    new CylinderGeometry(0.62, 1.0, TRAIL, 96, 1, true).translate(0, TRAIL / 2, 0).rotateZ(Math.PI / 2),
    shader(trailFragment, {}, { transparent: true, depthWrite: false, side: FrontSide })
  ), probe.root, 1);

  const crown = place(new Mesh(
    new RingGeometry(0.55, 1.6, 192, 1).rotateY(Math.PI / 2),
    shader(haloFragment, { cutZ, peak: { value: RING.inner - 0.03 }, width: { value: 0.05 }, ripple: { value: 1 } }, { ...glow, side: DoubleSide })
  ), ringPart, 2);

  const ripples = Array.from({ length: RIPPLES }, () => place(new Mesh(
    new RingGeometry(0.75, 1.25, 160, 1).rotateY(Math.PI / 2),
    shader(haloFragment, { cutZ, peak: { value: RING.mid }, width: { value: 0.035 }, ripple: { value: 0 } }, { ...glow, side: DoubleSide })
  ), ringPart, 2));

  const plume = place(new Mesh(
    new CylinderGeometry(0.025, 0.11, 0.62, 64, 1, true).translate(0, 0.31, 0).rotateZ(Math.PI / 2),
    shader(plumeFragment, { cutZ }, { ...glow, side: DoubleSide })
  ), reactorPart, 2);
  plume.position.x = REACTOR.aft;

  // Dashed assembly axes are derived from rest centres + travel every frame;
  // they therefore cannot accumulate drift after repeated mode changes.
  const guides = probe.parts.slice(1).map((part, k) => {
    const i = k + 1;
    const rest = probe.boxes[i].getCenter(new Vector3());
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute([
      rest.x, rest.y, rest.z, rest.x, rest.y, rest.z
    ], 3));
    const line = new Line(geometry, new LineDashedMaterial({
      color: 0x79ccec, dashSize: 0.045, gapSize: 0.032,
      transparent: true, opacity: 0.46, depthWrite: false, toneMapped: false
    }));
    line.raycast = unpickable;
    line.userData.overlay = true;
    line.renderOrder = 3;
    probe.root.add(line);
    return { line, rest, part };
  });

  const looks = meshes.map(mesh => mesh.material);
  function update(v, { solo = -1, mode = 'whole', time = 0, steady = false } = {}) {
    const clock = steady ? 0 : time;
    for (const look of looks) {
      look.uniforms.clock.value = clock;
      look.uniforms.steady.value = steady ? 1 : 0;
    }
    const distortion = smooth(.20, .72, v.effect);
    const wake = smooth(.50, .96, v.effect);
    const warp = v.effect > 0.005 && (solo < 0 || solo === 0);
    trail.visible = warp && wake > .001;
    crown.visible = warp && distortion > .001;
    trail.material.uniforms.strength.value = wake;
    crown.material.uniforms.strength.value = distortion * .9;
    trail.position.x = solo === 0 ? -RING.width : vanePart.position.x + VANES.aft - 0.05;
    ripples.forEach((ripple, k) => {
      const phase = steady ? (k + .5) / RIPPLES : ((k + .5) / RIPPLES + clock * .22) % 1;
      ripple.visible = warp && distortion > .001;
      ripple.position.x = -.25 - phase * 3.2;
      ripple.scale.setScalar(1 + phase * .35);
      ripple.material.uniforms.size.value = ripple.scale.x;
      ripple.material.uniforms.strength.value = distortion * .3 * Math.sin(Math.PI * phase);
    });
    plume.visible = v.effect < .995 && (solo < 0 || solo === 3);
    plume.material.uniforms.strength.value = 1 - smooth(.55, .94, v.effect);

    const spread = v.spread ?? 0;
    for (const { line, rest, part } of guides) {
      line.visible = solo < 0 && spread > .015 && (mode === 'apart' || spread > .05);
      line.material.opacity = .18 + .34 * spread;
      const attr = line.geometry.getAttribute('position');
      attr.setXYZ(0, rest.x, rest.y, rest.z);
      attr.setXYZ(1, rest.x + part.position.x, rest.y + part.position.y, rest.z + part.position.z);
      attr.needsUpdate = true;
      line.geometry.computeBoundingSphere();
      line.computeLineDistances();
    }
  }
  update({ effect: 0, spread: 0 });
  return update;
}

import {
  AddEquation, BufferGeometry, CustomBlending, CylinderGeometry, DoubleSide, Float32BufferAttribute,
  FrontSide, Line, LineDashedMaterial, Mesh, OneFactor, RingGeometry, ShaderMaterial, SphereGeometry,
  Vector3, ZeroFactor
} from 'three';
import { DRIVE, FWD, RING } from './layout.mjs';

const BEAM_LEN = 1.35;
const clamp01 = x => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
// Additive light brightens the baked sky without covering the canvas alpha.
const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
  side: DoubleSide, toneMapped: false
};
const unpickable = () => {};

const vertex = /* glsl */`
  varying vec3 p, vn;
  varying vec2 v;
  void main() {
    p = position;
    v = uv;
    vn = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const plumeFragment = /* glsl */`
  varying vec3 p, vn;
  varying vec2 v;
  uniform float clock, steady, strength;
  void main() {
    float along = v.y;
    float face = pow(abs(normalize(vn).z), 1.25);
    float streak = .55 + .45 * sin((along * 7. + clock * 2.1) * 6.2832);
    float fade = smoothstep(0., .5, along) * (1. - smoothstep(.9, 1., along) * .55);
    vec3 tint = mix(vec3(.18, .44, 1.), vec3(.82, .94, 1.), along);
    gl_FragColor = vec4(tint * strength * fade * face * (.16 + .16 * streak), 1.);
  }`;

// Energy sheath in the ring plane. Follows the shell's radial wedge cut so it
// never lights the half that has been opened away.
const auraFragment = /* glsl */`
  varying vec3 p, vn;
  uniform float cut, strength, clock, steady;
  void main() {
    float radius = length(p.yz);
    if (cut < .98 && p.z / max(radius, 1e-4) > cut + .004) discard;
    float angle = atan(p.z, p.y);
    float band = exp(-pow((radius - ${RING.mid.toFixed(3)}) / .075, 2.));
    float outer = exp(-pow((radius - ${(RING.outer + .07).toFixed(3)}) / .16, 2.)) * .34;
    float phase = steady > .5 ? .8 : clock;
    float wave = .5 + .5 * sin(angle * 12. + radius * 26. - phase * 3.2);
    float spokes = pow(.5 + .5 * cos(angle * 6. - phase * 1.4), 18.);
    float arc = pow(.5 + .5 * sin(angle * 24. - phase * 2.3), 10.);
    vec3 c = mix(vec3(.26, .6, 1.), vec3(.62, .92, 1.), wave * .55);
    c += vec3(.85, .34, .3) * arc * .22;
    gl_FragColor = vec4(c * strength * (band * (.55 + .5 * wave + spokes * .45) + outer * (.4 + .3 * arc)), 1.);
  }`;

const rippleFragment = /* glsl */`
  varying vec3 p, vn;
  uniform float strength, clock, steady, cut, order;
  void main() {
    float radius = length(p.yz);
    if (cut < .98 && p.z / max(radius, 1e-4) > cut + .004) discard;
    float angle = atan(p.z, p.y);
    float rim = exp(-pow((radius - .86) / .05, 2.));
    float inner = exp(-pow((radius - .74) / .035, 2.)) * .5;
    float shimmer = steady > .5 ? .7 : .5 + .5 * sin(angle * 18. + order * 4.1 + clock * 2.6);
    vec3 c = mix(vec3(.3, .62, 1.), vec3(.66, .94, 1.), shimmer);
    gl_FragColor = vec4(c * strength * (rim * (.6 + .4 * shimmer) + inner), 1.);
  }`;

const beamFragment = /* glsl */`
  varying vec3 p, vn;
  uniform float strength, clock, steady, gain;
  void main() {
    float t = clamp((p.x - ${FWD.tip.toFixed(2)}) / ${BEAM_LEN.toFixed(2)}, 0., 1.);
    float face = pow(abs(normalize(vn).z), 1.1);
    float core = exp(-t * 3.1) * (1. - smoothstep(.72, 1., t));
    float phase = steady > .5 ? .35 : clock;
    float bands = .62 + .38 * sin((t * 9. - phase * 3.4) * 6.2832);
    float edge = pow(.5 + .5 * sin((t * 14. - phase * 5.1) * 6.2832), 4.);
    vec3 c = mix(vec3(.55, .86, 1.), vec3(1., .98, .9), core * .55 + edge * .25);
    gl_FragColor = vec4(c * strength * core * (.32 + .68 * face) * bands * gain, 1.);
  }`;

const burstFragment = /* glsl */`
  varying vec3 p, vn;
  varying vec2 v;
  uniform float strength, gain;
  void main() {
    float d = length(p) / .16;
    float bloom = exp(-d * d * 3.4);
    float rays = pow(.5 + .5 * cos(atan(p.z, p.y) * 12.), 14.) * exp(-d * 2.2);
    vec3 c = mix(vec3(.45, .82, 1.), vec3(1., .97, .9), bloom);
    gl_FragColor = vec4(c * strength * gain * (bloom + rays * .24), 1.);
  }`;

function shader(fragmentShader, shared, extra = {}, options = {}) {
  return new ShaderMaterial({
    uniforms: { ...shared, strength: { value: 0 }, gain: { value: 1 }, ...extra },
    vertexShader: vertex, fragmentShader, ...glow, ...options
  });
}

// Charge sequence: ring nodes & spokes -> rails and ring aura -> muzzle ->
// beam, while the idle engine plumes fade down. Overlay geometry never
// participates in picking or framing and freezes under reduced motion.
export function chargeEffects(probe) {
  const shared = probe.uniforms;
  const ringPart = probe.parts[0], lancePart = probe.parts[2], drivePart = probe.parts[4];
  const meshes = [];
  const place = (mesh, parent, order) => {
    mesh.raycast = unpickable;
    mesh.userData.overlay = true;
    mesh.renderOrder = order;
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  // Idle engine plumes on the four main nozzles and two verniers.
  const plumes = [];
  for (const { a, r } of DRIVE.nozzles) {
    const y = r * Math.cos(a), z = r * Math.sin(a);
    const length = 0.46, radius = 0.082;
    const geometry = new CylinderGeometry(radius * .08, radius, length, 24, 1, true)
      .rotateZ(Math.PI / 2).translate(DRIVE.exit - length / 2, y, z);
    const mesh = new Mesh(geometry, shader(plumeFragment, shared));
    mesh.userData.nozzle = { y, z, radius, length };
    plumes.push(place(mesh, drivePart, 2));
  }
  for (const a of DRIVE.verniers) {
    const y = 0.212 * Math.cos(a), z = 0.212 * Math.sin(a);
    const length = 0.3, radius = 0.045;
    const geometry = new CylinderGeometry(radius * .08, radius, length, 20, 1, true)
      .rotateZ(Math.PI / 2).translate(DRIVE.exit - length / 2, y, z);
    plumes.push(place(new Mesh(geometry, shader(plumeFragment, shared)), drivePart, 2));
  }

  const aura = place(new Mesh(
    new RingGeometry(RING.inner - .09, RING.outer + .46, 192, 1).rotateY(Math.PI / 2),
    shader(auraFragment, shared)
  ), ringPart, 2);
  aura.position.x = 0.02;

  const RIPPLES = 4;
  const ripples = Array.from({ length: RIPPLES }, (_, i) => place(new Mesh(
    new RingGeometry(0.58, 1.02, 128, 1).rotateY(Math.PI / 2),
    shader(rippleFragment, shared, { order: { value: i } })
  ), ringPart, 2));

  // Molten spear tip glow and a twin-layer beam down +x.
  const burst = place(new Mesh(
    new SphereGeometry(.16, 24, 16).translate(FWD.tip, 0, 0),
    shader(burstFragment, shared, {}, { side: FrontSide })
  ), lancePart, 3);
  burst.position.x = 0;
  const beamGeo = (near, far) => new CylinderGeometry(far, near, BEAM_LEN, 28, 10, true)
    .rotateZ(-Math.PI / 2).translate(FWD.tip + BEAM_LEN / 2, 0, 0);
  const beam = place(new Mesh(beamGeo(0.052, 0.006), shader(beamFragment, shared, { gain: { value: .62 } })), lancePart, 3);
  const beamCore = place(new Mesh(beamGeo(0.016, 0.002), shader(beamFragment, shared, { gain: { value: 1.7 } })), lancePart, 3);

  // Dashed assembly axes are derived from rest centres + travel every frame;
  // they cannot accumulate drift after repeated mode changes.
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
      if (look.uniforms.clock) look.uniforms.clock.value = clock;
      if (look.uniforms.steady) look.uniforms.steady.value = steady ? 1 : 0;
    }
    const charge = smooth(.08, .55, v.effect);
    const ready = smooth(.32, .72, v.effect);
    const firing = smooth(.55, .94, v.effect);
    const ringSolo = solo < 0 || solo === 0;
    const lanceSolo = solo < 0 || solo === 2;

    // Ring aura and travelling ripples.
    const warp = v.effect > 0.005 && ringSolo;
    aura.visible = warp && charge > .001;
    aura.material.uniforms.strength.value = charge * .92;
    ripples.forEach((ripple, k) => {
      const phase = steady ? (k + .5) / RIPPLES : ((k + .5) / RIPPLES + clock * .28) % 1;
      ripple.visible = v.effect > .02 && (ringSolo || solo === 2) && charge > .001;
      ripple.position.x = .12 + phase * 1.28;
      ripple.scale.setScalar(1 + phase * .24);
      ripple.material.uniforms.strength.value = charge * .30 * Math.sin(Math.PI * phase);
    });

    // Muzzle bloom first, then the beam extends.
    burst.visible = lanceSolo && ready > .001;
    burst.material.uniforms.strength.value = ready * .92;
    beam.visible = beamCore.visible = lanceSolo && firing > .001;
    beam.material.uniforms.strength.value = firing;
    beamCore.material.uniforms.strength.value = firing;

    // Idle plumes stay visible until the charge takes over.
    const idle = 1 - smooth(.42, .88, v.effect);
    const driveSolo = solo < 0 || solo === 4;
    for (const plume of plumes) {
      plume.visible = driveSolo && idle > .01;
      plume.material.uniforms.strength.value = idle * (plume.userData.nozzle ? 1 : .8);
    }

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

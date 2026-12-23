import {
  AddEquation, CustomBlending, CylinderGeometry, DoubleSide, FrontSide, Mesh, OneFactor,
  RingGeometry, ShaderMaterial, ZeroFactor
} from 'three';
import { REACTOR, RING, VANES } from './layout.mjs';

const TRAIL = 8;
const RIPPLES = 5;
// Glow adds light without raising canvas alpha, so the CSS sky behind the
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

// The trail is drawn with ordinary alpha blending in a near-black colour:
// opacity follows |n·v| (the chord through a tube), so the CSS starfield behind
// it is dimmed most along the middle. Stars inside are stretched along the
// wake and reddened, and a faint blue rim marks the lensing edge.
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
    float body = smoothstep(0., .08, t) * (1. - smoothstep(.4, 1., t));
    float a = strength * body * (.3 + .6 * facing);
    float drift = steady > .5 ? 0. : clock * .05;
    vec2 g = vec2((atan(lp.z, lp.y) / 6.2832 + .5) * 110., (t - drift) * 16.);
    vec2 cell = floor(g), f = fract(g);
    float h = hash(cell), len = .25 + .6 * hash(cell + 7.1);
    float star = step(.78, h) * exp(-pow((f.x - .5) * 7., 2.)) * smoothstep(0., .08, f.y) * (1. - smoothstep(len - .08, len, f.y));
    vec3 col = vec3(.004, .008, .02) + mix(vec3(.62, .72, .9), vec3(.85, .42, .3), t) * star * (.3 + .3 * h) * (1. - t * .6);
    float rim = pow(1. - facing, 5.) * body * strength;
    col += vec3(.45, .72, 1.) * rim;
    gl_FragColor = vec4(col, max(a, rim * .55));
  }`;

// Additive annulus: a Gaussian band at radius `peak` plus outward ripples.
const haloFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, clock, steady, peak, width, ripple, size, cutZ;
  void main() {
    if (lp.z * size > cutZ + 1e-4) discard;
    float r = length(lp.yz);
    float band = exp(-pow((r - peak) / width, 2.));
    float wave = steady > .5 ? .6 : .5 + .5 * sin(r * 34. - clock * 3.2);
    float spread = exp(-pow((r - peak) / (width * 5.), 2.)) * wave * ripple;
    gl_FragColor = vec4(vec3(.42, .78, 1.) * strength * (band + spread * .4), 1.);
  }`;

// Conventional fusion exhaust: an additive cone that fades along its length.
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

// Warp drive: ring glow, receding space ripples and a long dark wake that
// starts behind the radiator vanes. The fusion plume hangs off the reactor
// group so it follows disassembly and isolation. No effect mesh is pickable.
// Glow, ripples and plume share the model's section plane; the wake does not,
// since it lies wholly behind the ship.
export function warpEffects(probe) {
  const [ringPart, , , reactorPart, vanePart] = probe.parts;
  const cutZ = probe.section ?? { value: 9 };
  const meshes = [];
  const place = (mesh, parent, order) => {
    mesh.raycast = unpickable;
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
    new RingGeometry(0.55, 1.6, 160, 1).rotateY(Math.PI / 2),
    shader(haloFragment, { cutZ, peak: { value: RING.inner - 0.03 }, width: { value: 0.05 }, ripple: { value: 1 } }, { ...glow, side: DoubleSide })
  ), ringPart, 2);

  const ripples = Array.from({ length: RIPPLES }, () => place(new Mesh(
    new RingGeometry(0.75, 1.25, 128, 1).rotateY(Math.PI / 2),
    shader(haloFragment, { cutZ, peak: { value: RING.mid }, width: { value: 0.035 }, ripple: { value: 0 } }, { ...glow, side: DoubleSide })
  ), ringPart, 2));

  const plume = place(new Mesh(
    new CylinderGeometry(0.025, 0.11, 0.62, 48, 1, true).translate(0, 0.31, 0).rotateZ(Math.PI / 2),
    shader(plumeFragment, { cutZ }, { ...glow, side: DoubleSide })
  ), reactorPart, 2);
  plume.position.x = REACTOR.aft;

  const looks = meshes.map(mesh => mesh.material);
  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const clock = steady ? 0 : time;
    for (const look of looks) {
      look.uniforms.clock.value = clock;
      look.uniforms.steady.value = steady ? 1 : 0;
    }
    const warp = v.effect > 0.005 && (solo < 0 || solo === 0);
    trail.visible = crown.visible = warp;
    trail.material.uniforms.strength.value = v.effect;
    crown.material.uniforms.strength.value = v.effect * 0.9;
    trail.position.x = solo === 0 ? -RING.width : vanePart.position.x + VANES.aft - 0.05;
    ripples.forEach((ripple, k) => {
      const phase = ((k + 0.5) / RIPPLES + clock * 0.22) % 1;
      ripple.visible = warp;
      ripple.position.x = -0.25 - phase * 3.2;
      ripple.scale.setScalar(1 + phase * 0.35);
      ripple.material.uniforms.size.value = ripple.scale.x;
      ripple.material.uniforms.strength.value = v.effect * 0.3 * Math.sin(Math.PI * phase);
    });
    plume.visible = v.effect < 0.995 && (solo < 0 || solo === 3);
    plume.material.uniforms.strength.value = 1 - v.effect;
  }
  update({ effect: 0 });
  return update;
}

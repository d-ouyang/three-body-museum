import {
  AddEquation, BufferGeometry, CustomBlending, DoubleSide, Float32BufferAttribute, Mesh, OneFactor,
  PlaneGeometry, Points, ShaderMaterial, SphereGeometry, ZeroFactor
} from 'three';
import { LAMPS, MONO, TUNNEL, lampHeads } from './layout.mjs';

// Glow adds light without raising canvas alpha, so the CSS sky behind the
// transparent canvas is brightened instead of covered.
const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};
const unpickable = () => {};
const CRYSTALS = 90;

const vertex = /* glsl */`
  varying vec3 lp, vn;
  void main() {
    lp = position;
    vn = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

// Soft warm halo around each lamp head: brightest where the sphere faces the
// viewer, fading to nothing at the silhouette.
const haloFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, clock, steady, cutZ;
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    float facing = abs(normalize(vn).z);
    float flicker = steady > .5 ? 1. : .92 + .08 * sin(clock * 4.7 + lp.x * 23.);
    gl_FragColor = vec4(vec3(1., .7, .34) * pow(facing, 3.) * .55 * strength * flicker, 1.);
  }`;

// Radial pools of lamp light on a flat quad; uv runs 0–1 across it.
const poolVertex = /* glsl */`
  varying vec3 lp; varying vec2 st;
  void main() {
    lp = position; st = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;
const poolFragment = /* glsl */`
  varying vec3 lp; varying vec2 st;
  uniform float strength, cutZ, fan;
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    vec2 d = st - vec2(.5, fan > .5 ? 0. : .5);
    float r = fan > .5 ? length(d * vec2(1.6, 1.)) : length(d) * 2.;
    float a = fan > .5 ? smoothstep(1., .0, r) * smoothstep(.0, .08, st.y) : exp(-r * r * 4.);
    gl_FragColor = vec4(vec3(1., .72, .38) * a * strength * .32, 1.);
  }`;

// Ice crystals condensing out of the air that escapes when the door opens:
// they drift out and up, glinting. Positions come from a per-point seed.
const crystalVertex = /* glsl */`
  attribute vec3 seed;
  uniform float clock, steady, size, x0, x1, face;
  varying float fade; varying vec3 lp;
  void main() {
    float t = fract(seed.x + (steady > .5 ? 0. : clock * (.05 + .05 * seed.y)));
    vec3 q = vec3(mix(x0, x1, seed.z) + (seed.y - .5) * .1 * t,
                  .02 + seed.y * .2 + t * (.12 + .1 * seed.z),
                  face + t * (.22 + .25 * seed.y));
    lp = q;
    fade = sin(3.14159 * t);
    gl_PointSize = size * (.6 + .8 * seed.z);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.);
  }`;
const crystalFragment = /* glsl */`
  varying float fade; varying vec3 lp;
  uniform float strength, cutZ, clock, steady;
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    vec2 d = gl_PointCoord - .5;
    float a = smoothstep(.5, .0, length(d));
    float sparkle = steady > .5 ? .8 : .55 + .45 * sin(clock * 9. + lp.x * 140. + lp.y * 90.);
    gl_FragColor = vec4(vec3(.85, .93, 1.) * a * fade * sparkle * strength, 1.);
  }`;

function shader(vertexShader, fragmentShader, extra, options = {}) {
  return new ShaderMaterial({
    uniforms: { strength: { value: 0 }, clock: { value: 0 }, steady: { value: 0 }, ...extra },
    vertexShader, fragmentShader, toneMapped: false, ...glow, side: DoubleSide, ...options
  });
}

// 「十万年灯」: warm halos around the seven torch lamps, light pools on the
// tunnel floor, light spilling out of the opened monolith door onto the snow
// and ice crystals drifting out of it. The door slide itself and the lit
// carvings live in the model shader. No effect mesh is pickable; every one
// honours the shared section plane.
export function lampEffects(probe) {
  const [monolith, , , tunnelPart, lampPart] = probe.parts;
  const cutZ = probe.section ?? { value: 9 };
  const meshes = [];
  const place = (mesh, parent) => {
    mesh.raycast = unpickable;
    mesh.renderOrder = 2;
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  const halos = lampHeads().map(([x, y, z]) => place(new Mesh(
    new SphereGeometry(0.085, 20, 14).translate(x, y, z),
    shader(vertex, haloFragment, { cutZ })
  ), lampPart));

  const pools = [...LAMPS.back.map(x => [x, -1]), ...LAMPS.front.map(x => [x, 1])].map(([x, side]) => {
    const wallZ = side * (TUNNEL.inner - 0.002);
    const floor = new PlaneGeometry(0.34, 0.3).rotateX(-Math.PI / 2).translate(x, TUNNEL.floor + 0.002, side * 0.07);
    const wall = new PlaneGeometry(0.36, 0.24).translate(x, -0.6, wallZ);
    return [
      place(new Mesh(floor, shader(poolVertex, poolFragment, { cutZ, fan: { value: 0 } })), tunnelPart),
      place(new Mesh(wall, shader(poolVertex, poolFragment, { cutZ, fan: { value: 0 } })), tunnelPart)
    ];
  }).flat();

  const face = MONO.z[1];
  const { door } = MONO;
  const spill = place(new Mesh(
    new PlaneGeometry(0.3, 0.5).rotateX(-Math.PI / 2).translate((door.x[0] + door.x[1]) / 2, 0.003, face + 0.25),
    shader(poolVertex, poolFragment, { cutZ, fan: { value: 1 } })
  ), monolith);
  spill.geometry.attributes.uv.array.forEach((v, i, a) => { if (i % 2 === 1) a[i] = 1 - v; });
  const doorway = place(new Mesh(
    new PlaneGeometry(door.x[1] - door.x[0], door.top).translate((door.x[0] + door.x[1]) / 2, door.top / 2, face - MONO.wall - 0.002),
    shader(poolVertex, poolFragment, { cutZ, fan: { value: 0 } })
  ), monolith);

  const seeds = [];
  for (let i = 0; i < CRYSTALS; i++) {
    const h = k => { const s = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
    seeds.push(h(1), h(2), h(3));
  }
  const crystalGeometry = new BufferGeometry();
  crystalGeometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(CRYSTALS * 3), 3));
  crystalGeometry.setAttribute('seed', new Float32BufferAttribute(seeds, 3));
  crystalGeometry.boundingSphere = null;
  const crystals = new Points(crystalGeometry, shader(crystalVertex, crystalFragment, {
    cutZ, size: { value: 3 }, x0: { value: door.x[0] }, x1: { value: door.x[1] }, face: { value: face }
  }));
  crystals.frustumCulled = false;
  place(crystals, monolith);

  const looks = meshes.map(mesh => mesh.material);
  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const clock = steady ? 0 : time;
    for (const look of looks) {
      look.uniforms.clock.value = clock;
      look.uniforms.steady.value = steady ? 1 : 0;
    }
    const on = v.effect > 0.005;
    for (const halo of halos) {
      halo.visible = on && (solo < 0 || solo === 4);
      halo.material.uniforms.strength.value = v.effect;
    }
    for (const pool of pools) {
      pool.visible = on && solo < 0;
      pool.material.uniforms.strength.value = v.effect;
    }
    const outside = on && (solo < 0 || solo === 0);
    spill.visible = doorway.visible = crystals.visible = outside;
    spill.material.uniforms.strength.value = v.effect * 2.4;
    doorway.material.uniforms.strength.value = v.effect * 3;
    crystals.material.uniforms.strength.value = v.effect;
    return on && !steady;
  }
  update({ effect: 0 });
  return update;
}

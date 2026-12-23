import {
  AddEquation, CustomBlending, CylinderGeometry, DoubleSide, Matrix4, Mesh, OneFactor,
  RingGeometry, ShaderMaterial, TorusGeometry, ZeroFactor
} from 'three';
import { ARCH, FILM, SHIPS } from './layout.mjs';

// Glow adds light without raising canvas alpha, so the CSS sky behind the
// transparent canvas is brightened instead of being covered.
const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
  side: DoubleSide, toneMapped: false
};
const unpickable = () => {};

const vertex = /* glsl */`
  uniform mat4 place;
  varying vec3 lp, p, vn;
  void main() {
    lp = position;
    p = (place * vec4(position, 1.)).xyz;
    vn = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;
const head = /* glsl */`
  varying vec3 lp, p, vn;
  uniform float strength, clock, steady, cutZ, seed;
`;

// Unfolding front: a bright band at the film's rim with ripples running
// outward across the mirror.
const rimFragment = head + /* glsl */`
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    float r = length(lp.xz);
    float band = exp(-pow((r - ${FILM.outer.toFixed(2)}) / .035, 2.));
    float run = steady > .5 ? .6 : .5 + .5 * sin(r * 40. - clock * 4.);
    float halo = exp(-pow((r - ${FILM.outer.toFixed(2)}) / .09, 2.)) * run;
    gl_FragColor = vec4(vec3(.45, .85, 1.) * strength * (band + halo * .45), 1.);
  }`;

// Etching beam from a ship down to the film: a cone brightest at its core.
const beamFragment = head + /* glsl */`
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    float facing = abs(normalize(vn).z);
    float flick = steady > .5 ? 1. : .75 + .25 * sin(clock * 9. + seed * 3.);
    float t = clamp(-lp.y / .2 + .5, 0., 1.);
    gl_FragColor = vec4(vec3(.55, .9, 1.) * strength * pow(facing, 2.) * (.35 + .65 * t) * flick, 1.);
  }`;

// Etching spot where a beam meets the film.
const spotFragment = head + /* glsl */`
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    float r = length(lp.xy);
    float flick = steady > .5 ? 1. : .8 + .2 * sin(clock * 11. + seed);
    gl_FragColor = vec4(vec3(.6, .95, 1.) * strength * exp(-r * r / .0009) * flick, 1.);
  }`;

// Beam pulses circling the accelerator arch.
const beamlineFragment = head + /* glsl */`
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    float a = atan(lp.y, lp.x);
    float edge = pow(1. - abs(normalize(vn).z), 1.5);
    float pulse = steady > .5 ? .5 : pow(.5 + .5 * sin(a * 14. - clock * 6.), 8.);
    gl_FragColor = vec4(vec3(.5, .78, 1.) * strength * (.06 + edge * .3 + pulse * .55), 1.);
  }`;

function shader(fragmentShader, cutZ, seed = 0) {
  return new ShaderMaterial({
    uniforms: {
      strength: { value: 0 }, clock: { value: 0 }, steady: { value: 0 }, seed: { value: seed },
      cutZ, place: { value: new Matrix4() }
    },
    vertexShader: vertex, fragmentShader, ...glow
  });
}

// 二维展开: rim glow on the unfolding film, etching beams under the ships and
// beam pulses in the accelerator. Every mesh hangs off a part group so it
// follows disassembly and isolation; none of them is pickable.
export function unfoldEffects(probe) {
  const [, filmPart, , shipPart, , archPart] = probe.parts;
  const cutZ = probe.section ?? { value: 9 };
  const meshes = [];
  const place = (mesh, parent, order = 2) => {
    mesh.raycast = unpickable;
    mesh.renderOrder = order;
    mesh.updateMatrix();
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  const filmMesh = filmPart.children.find(child => child.userData.index !== undefined);
  const rim = place(new Mesh(
    new RingGeometry(FILM.outer - 0.12, FILM.outer + 0.16, 192, 1).rotateX(-Math.PI / 2).translate(0, FILM.thick, 0),
    shader(rimFragment, cutZ)
  ), filmMesh);

  const beams = [], spots = [];
  SHIPS.forEach(([x, y, z], k) => {
    const height = y - 0.03;
    const beam = place(new Mesh(new CylinderGeometry(0.01, 0.034, height, 32, 1, true), shader(beamFragment, cutZ, k)), shipPart);
    beam.position.set(x + 0.01 * Math.cos(SHIPS[k][3]), height / 2 + 0.005, z - 0.01 * Math.sin(SHIPS[k][3]));
    beam.updateMatrix();
    beams.push(beam);
    const spot = place(new Mesh(new RingGeometry(0, 0.09, 40, 1), shader(spotFragment, cutZ, k)), shipPart);
    spot.rotation.x = -Math.PI / 2;
    spot.position.set(beam.position.x, FILM.thick + 0.012, beam.position.z);
    spot.updateMatrix();
    spots.push(spot);
  });

  const beamline = place(new Mesh(
    new TorusGeometry(ARCH.radius, ARCH.tube * 2.1, 12, 160, ARCH.to - ARCH.from),
    shader(beamlineFragment, cutZ)
  ), archPart);
  beamline.position.set(0, ARCH.y, ARCH.z);
  beamline.rotation.z = ARCH.from;
  beamline.updateMatrix();

  const relative = new Matrix4();
  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const clock = steady ? 0 : time;
    const shown = probe.unfold?.() ?? 1;
    const on = v.effect > 0.005;
    for (const mesh of meshes) {
      const { uniforms } = mesh.material;
      uniforms.clock.value = clock;
      uniforms.steady.value = steady ? 1 : 0;
      relative.copy(mesh.matrix);
      for (let node = mesh.parent; node && !probe.parts.includes(node); node = node.parent) relative.premultiply(node.matrix);
      uniforms.place.value.copy(relative);
    }
    rim.visible = on && shown > 0.002 && (solo < 0 || solo === 1);
    rim.material.uniforms.strength.value = v.effect * (0.45 + 1.3 * Math.sin(Math.PI * shown));

    const etching = on && shown > 0.97 && solo < 0 && v.spread < 0.02;
    for (const mesh of [...beams, ...spots]) {
      mesh.visible = etching;
      mesh.material.uniforms.strength.value = v.effect * (mesh.material.fragmentShader === spotFragment ? 1.1 : 0.9);
    }
    beamline.visible = on && (solo < 0 || solo === 5);
    beamline.material.uniforms.strength.value = v.effect;
    return probe.busy?.() === true;
  }
  update({ effect: 0, spread: 0 });
  return update;
}

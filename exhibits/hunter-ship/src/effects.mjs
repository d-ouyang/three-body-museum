import {
  AddEquation, CustomBlending, CylinderGeometry, DoubleSide, FrontSide, Mesh, OneFactor,
  ShaderMaterial, SphereGeometry, ZeroFactor
} from 'three';
import { NOZZLE } from './layout.mjs';
import { tetraVertices } from './layout.mjs';

const unpickable = () => {};
const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};

const vertex = /* glsl */`
  varying vec3 lp, vn, wp;
  void main() {
    lp = position;
    vn = normalMatrix * normal;
    wp = (modelMatrix * vec4(position, 1.)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const veilFragment = /* glsl */`
  varying vec3 lp, vn, wp;
  uniform float strength, clock, steady;
  float hash(vec2 v) {
    v = fract(v * vec2(123.34, 456.21));
    v += dot(v, v + 45.32);
    return fract(v.x * v.y);
  }
  void main() {
    vec3 dir = normalize(lp);
    float facing = abs(normalize(vn).z);
    float blue = smoothstep(.15, .85, dir.y);
    float red = smoothstep(.15, .85, -dir.y);
    float band = exp(-pow(dir.x * 2.4, 2.)) * (1. - abs(dir.y));
    float drift = steady > .5 ? 0. : clock * .07;
    vec2 g = vec2(atan(dir.z, dir.x) * 8. + drift, dir.y * 10.);
    vec2 cell = floor(g), f = fract(g);
    float h = hash(cell);
    float star = step(.82, h) * exp(-pow((f.x - .5) * 8., 2.)) * exp(-pow((f.y - .5) * 8., 2.));
    vec3 col = vec3(.01, .012, .02);
    col += vec3(.25, .45, 1.) * blue * .55;
    col += vec3(.95, .28, .18) * red * .5;
    col += vec3(.55, .72, 1.) * band * .22;
    col += mix(vec3(.7, .82, 1.), vec3(.9, .4, .28), red) * star * .7;
    float a = strength * (.16 + .12 * facing + .1 * band);
    gl_FragColor = vec4(col, a);
  }`;

const plumeFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, clock, steady, cutZ;
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    float t = clamp(-lp.y / .55, 0., 1.);
    float facing = abs(normalize(vn).z);
    float flicker = steady > .5 ? 1. : .88 + .12 * sin(clock * 34. + t * 18.);
    vec3 c = mix(vec3(.75, .9, 1.), vec3(.25, .45, 1.), t) * pow(1. - t, 1.5) * facing * strength * flicker;
    gl_FragColor = vec4(c * .55, 1.);
  }`;

function shader(fragmentShader, extra, options) {
  return new ShaderMaterial({
    uniforms: { strength: { value: 0 }, clock: { value: 0 }, steady: { value: 0 }, cutZ: { value: 9 }, ...extra },
    vertexShader: vertex, fragmentShader, toneMapped: false, ...options
  });
}

export function tombEffects(probe) {
  const fusionPart = probe.parts[2];
  const cutZ = probe.section ?? { value: 9 };
  const meshes = [];
  const place = (mesh, parent, order) => {
    mesh.raycast = unpickable;
    mesh.renderOrder = order;
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  const veil = place(new Mesh(
    new SphereGeometry(1.55, 48, 32),
    shader(veilFragment, {}, { transparent: true, depthWrite: false, side: DoubleSide })
  ), probe.root, 1);

  const bases = tetraVertices(1).slice(1);
  const plumes = bases.map(p => {
    const mesh = place(new Mesh(
      new CylinderGeometry(0.03, 0.09, 0.55, 20, 1, true).translate(0, -0.275, 0),
      shader(plumeFragment, { cutZ }, { ...glow, side: DoubleSide })
    ), fusionPart, 2);
    mesh.position.set(p[0] * 0.42, -0.4 - NOZZLE.length, p[2] * 0.42);
    return mesh;
  });

  const looks = meshes.map(mesh => mesh.material);
  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const clock = steady ? 0 : time;
    for (const look of looks) {
      look.uniforms.clock.value = clock;
      look.uniforms.steady.value = steady ? 1 : 0;
      if (look.uniforms.cutZ) look.uniforms.cutZ.value = cutZ.value ?? 9;
    }
    const tomb = v.effect > 0.005 && solo < 0;
    veil.visible = tomb;
    veil.material.uniforms.strength.value = v.effect;
    const burning = v.effect < 0.995 && (solo < 0 || solo === 2);
    for (const plume of plumes) {
      plume.visible = burning;
      plume.material.uniforms.strength.value = 1 - v.effect;
    }
    return tomb && !steady;
  }
  update({ effect: 0 });
  return update;
}

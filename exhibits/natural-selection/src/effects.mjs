import {
  AddEquation, CustomBlending, CylinderGeometry, DoubleSide, Mesh, OneFactor, ShaderMaterial, ZeroFactor
} from 'three';
import { nozzles, seaTank } from './components.mjs';

// Glow adds light without raising canvas alpha, so the CSS starfield behind the
// transparent canvas is brightened instead of being covered.
const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
  side: DoubleSide, toneMapped: false
};

const vertex = /* glsl */`
  varying vec3 p, n;
  varying vec2 v;
  void main() {
    p = position;
    v = uv;
    n = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const plumeShader = /* glsl */`
  varying vec3 p, n;
  varying vec2 v;
  uniform float cutZ, clock, strength, heat;
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    float along = v.y;
    float face = pow(abs(normalize(n).z), 1.4);
    float streak = .55 + .45 * sin((along * 7. + clock * 2.2) * 6.2832);
    float fade = smoothstep(0., .55, along) * (1. - smoothstep(.97, 1., along) * .4);
    vec3 tint = mix(vec3(.25, .5, 1.), vec3(.85, .95, 1.), along * heat);
    gl_FragColor = vec4(tint * strength * fade * face * (.16 + .14 * streak) * heat, 1.);
  }`;

const liquidShader = /* glsl */`
  varying vec3 p, n;
  varying vec2 v;
  uniform float cutZ, clock, strength, level;
  void main() {
    if (p.z > cutZ + 1e-4 || p.y > level) discard;
    float caustic = .5 + .5 * sin(p.x * 55. + sin(p.y * 31. + clock * 1.7) * 2. - clock * 1.3);
    float surface = 1. - smoothstep(0., .02, level - p.y);
    vec3 c = vec3(.08, .4, .85) * (.22 + .12 * caustic) + vec3(.5, .95, 1.) * surface * .35;
    gl_FragColor = vec4(c * strength, 1.);
  }`;

function inert(mesh, kind, part) {
  mesh.raycast = () => {};
  mesh.renderOrder = 2;
  mesh.userData.effect = kind;
  mesh.visible = false;
  part.add(mesh);
  return mesh;
}

// 前进四: full-power plumes behind every nozzle and luminous acceleration fluid
// filling the deep-sea tank. Both hang off their parts so they follow the pose
// and share the section plane with the hull.
export function forwardFour(probe) {
  const { cutZ, level } = probe.uniforms;
  const drive = probe.parts[5], tank = probe.parts[2];
  const clock = { value: 0 }, strength = { value: 0 };
  const plumeLook = heat => new ShaderMaterial({
    uniforms: { cutZ, clock, strength, heat: { value: heat } },
    vertexShader: vertex, fragmentShader: plumeShader, ...glow
  });
  const ring = plumeLook(0.85), core = plumeLook(1.3);
  const plumes = nozzles().flatMap(({ x, y, z, r }, i, all) => {
    const main = i === all.length - 1;
    const cones = main ? [[r * 0.95, 1.7, ring], [r * 0.5, 1.0, core]] : [[r * 0.92, 0.85, ring]];
    return cones.map(([radius, length, look]) => {
      const geometry = new CylinderGeometry(radius, radius * 0.25, length, 28, 1, true)
        .rotateZ(-Math.PI / 2).translate(x - length / 2, y, z);
      return inert(new Mesh(geometry, look), 'plume', drive);
    });
  });

  const { liquid } = seaTank();
  const fluid = inert(new Mesh(
    new CylinderGeometry(liquid.radius, liquid.radius, liquid.x1 - liquid.x0, 48)
      .rotateZ(Math.PI / 2).translate((liquid.x0 + liquid.x1) / 2, 0, 0),
    new ShaderMaterial({
      uniforms: { cutZ, clock, strength, level },
      vertexShader: vertex, fragmentShader: liquidShader, ...glow
    })
  ), 'liquid', tank);

  return (v, { solo, time, steady }) => {
    const on = v.effect > 0.01;
    for (const plume of plumes) plume.visible = on && (solo < 0 || solo === 5);
    fluid.visible = on && (solo < 0 || solo === 2);
    if (!on) return;
    clock.value = steady ? 0 : time;
    strength.value = v.effect;
  };
}

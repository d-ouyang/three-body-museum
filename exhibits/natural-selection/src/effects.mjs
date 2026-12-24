import {
  AddEquation, AdditiveBlending, BufferGeometry, Color, CustomBlending, CylinderGeometry,
  DoubleSide, Line, LineDashedMaterial, Mesh, MeshBasicMaterial, OneFactor,
  ShaderMaterial, TorusGeometry, Vector3, ZeroFactor
} from 'three';
import { nozzles, seaTank } from './components.mjs';
import { DRIVE } from './layout.mjs';

// Additive light brightens the baked sky without covering the canvas alpha.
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
const wedge = /* glsl */`
  float longitude = p.z / max(length(p.yz), .00001);
  if (cut < 1. && longitude > cut) discard;
`;
const plumeShader = /* glsl */`
  varying vec3 p, n;
  varying vec2 v;
  uniform float cut, clock, strength, heat;
  void main() {
    ${wedge}
    float along = v.y;
    float face = pow(abs(normalize(n).z), 1.4);
    float streak = .55 + .45 * sin((along * 7. + clock * 2.2) * 6.2832);
    float fade = smoothstep(0., .55, along) * (1. - smoothstep(.97, 1., along) * .4);
    vec3 tint = mix(vec3(.2, .46, 1.), vec3(.85, .95, 1.), along * heat);
    gl_FragColor = vec4(tint * strength * fade * face * (.15 + .14 * streak) * heat, 1.);
  }`;
const liquidShader = /* glsl */`
  varying vec3 p, n;
  varying vec2 v;
  uniform float cut, clock, strength, level;
  void main() {
    ${wedge}
    if (p.y > level) discard;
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

// 前进四：尾焰、液舱与舰尾扩散环；拆解时另有中轴虚线。
export function forwardFour(probe) {
  const { cut, level } = probe.uniforms;
  const drive = probe.parts[5], tank = probe.parts[2];
  const clock = { value: 0 }, strength = { value: 0 };
  const plumeLook = heat => new ShaderMaterial({
    uniforms: { cut, clock, strength, heat: { value: heat } },
    vertexShader: vertex, fragmentShader: plumeShader, ...glow
  });
  const ring = plumeLook(.85), core = plumeLook(1.3);
  const plumes = nozzles().flatMap(({ x, y, z, r }, i, all) => {
    const main = i === all.length - 1;
    const cones = main ? [[r * .95, 1.7, ring], [r * .5, 1., core]] : [[r * .92, .85, ring]];
    return cones.map(([radius, length, look]) => {
      const geometry = new CylinderGeometry(radius, radius * .25, length, 32, 1, true)
        .rotateZ(-Math.PI / 2).translate(x - length / 2, y, z);
      return inert(new Mesh(geometry, look), 'plume', drive);
    });
  });

  const { liquid } = seaTank();
  const fluid = inert(new Mesh(
    new CylinderGeometry(liquid.radius, liquid.radius, liquid.x1 - liquid.x0, 56)
      .rotateZ(Math.PI / 2).translate((liquid.x0 + liquid.x1) / 2, 0, 0),
    new ShaderMaterial({
      uniforms: { cut, clock, strength, level },
      vertexShader: vertex, fragmentShader: liquidShader, ...glow
    })
  ), 'liquid', tank);

  const axis = new Line(
    new BufferGeometry().setFromPoints([new Vector3(-3.05, 0, 0), new Vector3(2.55, 0, 0)]),
    new LineDashedMaterial({ color: 0x8fdcff, dashSize: .045, gapSize: .055, transparent: true, opacity: 0, depthWrite: false })
  );
  axis.computeLineDistances();
  axis.raycast = () => {};
  axis.userData.effect = 'axis';
  axis.visible = false;
  probe.root.add(axis);

  const ringGeometry = new TorusGeometry(1, .008, 8, 96).rotateY(Math.PI / 2);
  const cold = new Color(0x48bfff), hot = new Color(0xe8f8ff);
  const waves = Array.from({ length: 6 }, () => inert(new Mesh(ringGeometry, new MeshBasicMaterial({
    color: cold.clone(), transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending
  })), 'wave', drive));

  return (v, { solo, time, steady }) => {
    const on = v.effect > .01, spread = v.spread ?? 0;
    axis.visible = spread > .12 && solo < 0;
    axis.material.opacity = spread * .48;
    for (const plume of plumes) plume.visible = on && (solo < 0 || solo === 5);
    fluid.visible = on && (solo < 0 || solo === 2);
    clock.value = steady ? 0 : time;
    strength.value = v.effect;
    for (let i = 0; i < waves.length; i++) {
      const wave = waves[i];
      wave.visible = on && (solo < 0 || solo === 5);
      const phase = ((steady ? 0 : time) * .48 + i / waves.length) % 1;
      wave.position.x = DRIVE.main.x1 - .08 - phase * 1.28;
      wave.scale.setScalar(.24 + phase * .88);
      wave.material.color.copy(cold).lerp(hot, phase * .5);
      wave.material.opacity = Math.sin(Math.PI * phase) * .42 * v.effect;
    }
  };
}

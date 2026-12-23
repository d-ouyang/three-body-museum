import {
  AddEquation, CircleGeometry, CustomBlending, DoubleSide, Mesh, OneFactor, ShaderMaterial, TorusGeometry, ZeroFactor
} from 'three';
import { AMPLITUDE, BOB, CABLE, HALL, PIVOT, STONE } from './layout.mjs';

// 辉光只加亮、不提高画布 alpha，CSS 天幕不会被遮住。
const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};
const unpickable = () => {};

const vertex = /* glsl */`
  varying vec3 lp;
  void main() {
    lp = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

// 轨迹弧：整条弧线微亮，摆锤所在处最亮，身后拖一段随速度变长的余辉。
const arcFragment = /* glsl */`
  varying vec3 lp;
  uniform float strength, angle, speed, cutX, py, pz;
  void main() {
    if (lp.x > cutX + 1e-4) discard;
    float a = atan(-(lp.z - pz), -(lp.y - py));
    float head = exp(-pow((a - angle) / .06, 2.));
    float d = (angle - a) * sign(speed);
    float tail = d > 0. ? exp(-d / (.08 + .35 * abs(speed))) * min(1., abs(speed) * 1.4) : 0.;
    vec3 c = vec3(1., .78, .5) * (.16 + head * 1.1 + tail * .7) + vec3(.4, .6, 1.) * head * .3;
    gl_FragColor = vec4(c * strength, 1.);
  }`;

// 摆锤投在观测平台上的软影：只落在平台范围内，随摆锤升高变淡。
const shadowFragment = /* glsl */`
  varying vec3 lp;
  uniform float strength, cutX, z0, sx, sz, edge;
  void main() {
    float x = lp.x * sx, z = z0 + lp.z * sz;
    if (x > cutX + 1e-4 || abs(z) > edge) discard;
    float r = length(lp.xz);
    float a = strength * pow(max(0., 1. - r * r), 1.4);
    gl_FragColor = vec4(vec3(.02, .015, .03), a);
  }`;

function arc(radius, tube, py, pz, cutX) {
  const span = AMPLITUDE + 0.08;
  const geometry = new TorusGeometry(radius, tube, 6, 120, span * 2)
    .rotateZ(-Math.PI / 2 - span).rotateY(Math.PI / 2).translate(0, py, pz);
  return new Mesh(geometry, new ShaderMaterial({
    uniforms: {
      strength: { value: 0 }, angle: { value: 0 }, speed: { value: 0 }, cutX,
      py: { value: py }, pz: { value: pz }
    },
    vertexShader: vertex, fragmentShader: arcFragment, toneMapped: false, ...glow, side: DoubleSide
  }));
}

// 「摆动」特效：主摆与石摆的轨迹弧挂在各自部件组上，平台软影挂在基座组上。
// 摆锤本身的摆动由 model.pose 完成，这里只读取它算出的角度与角速度。
export function swingEffects(probe) {
  const [, , bobPart, , basePart, stonePart] = probe.parts;
  const cutX = probe.section ?? { value: 9 };
  const meshes = [];
  const place = (mesh, parent, order) => {
    mesh.raycast = unpickable;
    mesh.renderOrder = order;
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  };
  const trail = place(arc(CABLE, 0.007, PIVOT.y, 0, cutX), bobPart, 2);
  const stoneTrail = place(arc(STONE.pivot - STONE.bob, 0.004, STONE.pivot, STONE.z, cutX), stonePart, 2);

  const shadow = place(new Mesh(
    new CircleGeometry(1, 48).rotateX(-Math.PI / 2),
    new ShaderMaterial({
      uniforms: {
        strength: { value: 0.5 }, cutX, z0: { value: 0 },
        sx: { value: BOB.radius }, sz: { value: BOB.length }, edge: { value: HALL.z + 0.03 }
      },
      vertexShader: vertex, fragmentShader: shadowFragment, toneMapped: false,
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
    })
  ), basePart, 1);
  shadow.position.y = HALL.deck + 0.007;
  shadow.scale.set(BOB.radius, 1, BOB.length);

  function update(v, { solo = -1 } = {}) {
    const angle = probe.angle, speed = probe.velocity;
    const moving = v.effect > 0.005 && solo < 0;
    for (const [mesh, scale] of [[trail, 1], [stoneTrail, 0.7]]) {
      mesh.visible = moving;
      const u = mesh.material.uniforms;
      u.strength.value = v.effect * scale;
      u.angle.value = angle;
      u.speed.value = speed;
    }
    shadow.visible = solo < 0 && (v.spread ?? 0) < 0.02;
    const z = -CABLE * Math.sin(angle);
    shadow.position.z = z;
    const s = shadow.material.uniforms;
    s.z0.value = z;
    s.strength.value = 0.55 - 0.3 * (1 - Math.cos(angle)) / (1 - Math.cos(AMPLITUDE));
  }
  update({ effect: 0, spread: 0 });
  return update;
}

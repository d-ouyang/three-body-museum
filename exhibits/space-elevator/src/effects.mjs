import {
  AddEquation, CustomBlending, CylinderGeometry, DoubleSide, Mesh, OneFactor, ShaderMaterial, SphereGeometry, ZeroFactor
} from 'three';
import { RAIL } from './layout.mjs';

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

// Sheen on the rail below the climbing car: brightest just under the car,
// fading toward Earth, with faint bands drifting downward like the scale
// marks the car's camera sees slipping past.
const sheen = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, clock, steady, cutZ;
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    float facing = abs(normalize(vn).z);
    float t = clamp(lp.y, 0., 1.);
    float bands = steady > .5 ? .8 : .7 + .3 * sin(lp.y * 90. + clock * 9.);
    float a = strength * pow(t, 2.2) * pow(facing, 1.5) * bands;
    gl_FragColor = vec4(vec3(.35, 1., .8) * a * .9, 1.);
  }`;

const beacon = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, cutZ;
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    float facing = abs(normalize(vn).z);
    gl_FragColor = vec4(vec3(.4, 1., .75) * strength * pow(facing, 3.) * .8, 1.);
  }`;

// 「上升」: a sheen climbs the rail with the car. Lamps, car motion and the
// station spin live in model.pose(); this mesh hangs on the rail group so it
// follows isolation and never takes a pick.
export function climbEffects(probe) {
  const railPart = probe.parts[1];
  const cutZ = probe.section ?? { value: 9 };
  const material = new ShaderMaterial({
    uniforms: { strength: { value: 0 }, clock: { value: 0 }, steady: { value: 0 }, cutZ },
    vertexShader: vertex, fragmentShader: sheen, toneMapped: false, side: DoubleSide, ...glow
  });
  const trail = new Mesh(new CylinderGeometry(0.034, 0.034, 1, 32, 1, true).translate(0, 0.5, 0), material);
  trail.raycast = unpickable;
  trail.renderOrder = 2;
  railPart.add(trail);

  // A soft glow ball around each rail lamp once the car has passed it.
  const beacons = RAIL.lamps.map(y => {
    const look = new ShaderMaterial({
      uniforms: { strength: { value: 0 }, cutZ },
      vertexShader: vertex, fragmentShader: beacon, toneMapped: false, side: DoubleSide, ...glow
    });
    const ball = new Mesh(new SphereGeometry(0.06, 20, 12), look);
    ball.position.set(-0.003, y, 0);
    ball.raycast = unpickable;
    ball.renderOrder = 3;
    railPart.add(ball);
    return ball;
  });

  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const clock = steady ? 0 : time;
    const lit = railPart.userData.looks[0].uniforms.litY.value - 0.02;
    const height = Math.max(0.001, lit - RAIL.low - 0.02);
    material.uniforms.clock.value = clock;
    material.uniforms.steady.value = steady ? 1 : 0;
    material.uniforms.strength.value = v.effect;
    trail.visible = v.effect > 0.005 && solo < 0 && height > 0.01;
    trail.position.y = RAIL.low + 0.02;
    trail.scale.y = height;
    beacons.forEach((ball, k) => {
      const on = v.effect * Math.min(1, Math.max(0, (lit + 0.04 - RAIL.lamps[k]) / 0.04));
      ball.visible = on > 0.005 && (solo < 0 || solo === 1);
      ball.material.uniforms.strength.value = on;
    });
    return !steady;
  }
  update({ effect: 0 });
  return update;
}

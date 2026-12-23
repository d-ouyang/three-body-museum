import {
  AddEquation, CanvasTexture, Color, CustomBlending, CylinderGeometry, DoubleSide, Mesh,
  OneFactor, ShaderMaterial, Sprite, SpriteMaterial, Vector3, ZeroFactor
} from 'three';
import { DISH } from './layout.mjs';
import { dishPoint } from './components.mjs';

const pole = new Vector3(0, 1, 0);
const BEAM = 2.6;
// Glow adds light without raising canvas alpha, so the CSS night sky behind the
// transparent canvas is brightened instead of being covered.
const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};

function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d');
  const fill = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  fill.addColorStop(0, '#fff');
  fill.addColorStop(0.35, '#737373');
  fill.addColorStop(1, '#000');
  g.fillStyle = fill;
  g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}

// 25 MW microwave emission: a faint beam along the dish axis and three clouds
// lit blue overhead. Both hang off the antenna part so they follow its pose.
export function emissionEffects(probe) {
  const dish = probe.parts[1];
  const beamLook = new ShaderMaterial({
    uniforms: { clock: { value: 0 }, strength: { value: 0 } },
    vertexShader: /* glsl */`
      varying vec2 v;
      void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */`
      varying vec2 v;
      uniform float clock, strength;
      void main() {
        float stripe = .5 + .5 * sin((v.y * 9. - clock * 1.5) * 6.2832);
        float fade = smoothstep(0., .06, v.y) * (1. - smoothstep(.25, .9, v.y));
        gl_FragColor = vec4(vec3(.42, .72, 1.) * strength * fade * (.05 + .13 * stripe), 1.);
      }`,
    ...glow, side: DoubleSide
  });
  const beam = new Mesh(new CylinderGeometry(DISH.radius * 0.8, DISH.radius * 0.7, BEAM, 48, 1, true), beamLook);
  beam.quaternion.setFromUnitVectors(pole, DISH.axis);
  beam.position.copy(dishPoint(0, 0, DISH.focal)).addScaledVector(DISH.axis, BEAM / 2 - 0.2);
  beam.renderOrder = 2;
  dish.add(beam);

  const texture = glowTexture();
  const cloudTint = new Color(0x5fa8ff);
  const clouds = [[-0.5, 0.15, 1.25], [0.55, -0.1, 1.5], [0.05, 0.45, 1.8]].map(([u, w, s]) => {
    const cloud = new Sprite(new SpriteMaterial({
      map: texture, ...glow
    }));
    cloud.position.copy(dishPoint(0, 0, 0)).addScaledVector(DISH.axis, BEAM * 0.78)
      .addScaledVector(DISH.side, u).add(new Vector3(0, w, 0));
    cloud.scale.set(s, s * 0.42, 1);
    cloud.renderOrder = 3;
    dish.add(cloud);
    return cloud;
  });

  return (v, { solo, time, steady }) => {
    const on = v.effect > 0.01 && (solo < 0 || solo === 0 || solo === 1);
    beam.visible = on;
    for (const cloud of clouds) cloud.visible = on;
    if (!on) return;
    beamLook.uniforms.clock.value = steady ? 0 : time;
    beamLook.uniforms.strength.value = v.effect;
    clouds.forEach((cloud, i) => {
      const breath = steady ? 1 : 0.82 + 0.18 * Math.sin(time * 0.9 + i * 2.1);
      cloud.material.color.copy(cloudTint).multiplyScalar(0.3 * v.effect * breath);
    });
  };
}

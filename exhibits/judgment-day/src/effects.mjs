import {
  AddEquation, CustomBlending, CylinderGeometry, Mesh, OneFactor, ShaderMaterial, ZeroFactor
} from 'three';
import { PILLAR, filamentHeights } from './layout.mjs';
import { workshop } from './components.mjs';

// Glow adds light without raising canvas alpha, so the CSS sky behind the
// transparent canvas is brightened instead of being covered.
const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};

// The Guzheng array: one nano-filament per slab boundary, strung between the
// brackets of the two pillars. It hangs off the probe root rather than a part so
// it never takes part in picking, and it obeys the same section plane.
export function guzhengEffects(probe) {
  const kit = workshop();
  const reach = PILLAR.z - PILLAR.radius - 0.022;
  for (const h of filamentHeights) {
    kit.add(new CylinderGeometry(0.0032, 0.0032, 2 * reach, 6, 1, true).rotateX(Math.PI / 2).translate(PILLAR.x, h, 0), [0, 0, 0, 0, 0, 0]);
  }
  const look = new ShaderMaterial({
    uniforms: { cutZ: probe.optics.cutZ, clock: { value: 0 }, strength: { value: 0 } },
    vertexShader: /* glsl */`
      varying vec3 p;
      void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */`
      varying vec3 p;
      uniform float cutZ, clock, strength;
      void main() {
        if (p.z > cutZ + 1e-4) discard;
        float shimmer = .5 + .5 * sin(p.z * 34. - clock * 2.4 + p.y * 120.);
        gl_FragColor = vec4(vec3(1., .85, .58) * strength * (.5 + .5 * shimmer), 1.);
      }`,
    ...glow
  });
  const strings = new Mesh(kit.mesh(), look);
  strings.renderOrder = 3;
  strings.visible = false;
  probe.root.add(strings);

  return (v, { solo, time, steady }) => {
    const on = v.effect > 0.01 && (solo < 0 || solo === 0);
    strings.visible = on;
    if (!on) return;
    look.uniforms.clock.value = steady ? 0 : time;
    look.uniforms.strength.value = v.effect;
  };
}

import {
  AddEquation, CustomBlending, CylinderGeometry, DoubleSide, Mesh, OneFactor, ShaderMaterial,
  SphereGeometry, ZeroFactor
} from 'three';
import { BEACONS, CLOCK, DOOR, HALL, HOLO, SCREEN } from './layout.mjs';

// Glow adds light without raising canvas alpha, so the CSS backdrop behind
// the transparent canvas is brightened instead of being covered.
const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};
const unpickable = () => {};
export const WALL = 3, HOLO_PART = 2, DOOR_PART = 4;

const vertex = /* glsl */`
  varying vec3 lp, vn;
  void main() {
    lp = position;
    vn = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

// White seven-segment clock and countdown plus rows of glyph blocks, drawn on
// a strip just inside the arc wall. s runs along the arc, h up the wall.
const screenFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, cutX, secs, left;
  float hash(vec2 v) { v = fract(v * vec2(123.34, 456.21)); v += dot(v, v + 45.32); return fract(v.x * v.y); }
  float rect(vec2 q, vec2 c, vec2 h) {
    vec2 d = abs(q - c) - h;
    float e = max(d.x, d.y), aa = max(fwidth(e), 1e-4);
    return 1. - smoothstep(-aa, aa, e);
  }
  float bit(float m, float k) { return mod(floor(m / pow(2., k)), 2.); }
  // q in a 0.6 × 1 cell.
  float digit(vec2 q, float n) {
    q.x -= (q.y - .5) * .08;
    float m = n < .5 ? 63. : n < 1.5 ? 6. : n < 2.5 ? 91. : n < 3.5 ? 79. : n < 4.5 ? 102. : n < 5.5 ? 109. : n < 6.5 ? 125. : n < 7.5 ? 7. : n < 8.5 ? 127. : 111.;
    float v = 0.;
    v += bit(m, 0.) * rect(q, vec2(.3, .94), vec2(.2, .055));
    v += bit(m, 1.) * rect(q, vec2(.55, .72), vec2(.055, .19));
    v += bit(m, 2.) * rect(q, vec2(.55, .28), vec2(.055, .19));
    v += bit(m, 3.) * rect(q, vec2(.3, .06), vec2(.2, .055));
    v += bit(m, 4.) * rect(q, vec2(.05, .28), vec2(.055, .19));
    v += bit(m, 5.) * rect(q, vec2(.05, .72), vec2(.055, .19));
    v += bit(m, 6.) * rect(q, vec2(.3, .5), vec2(.2, .055));
    return min(v, 1.);
  }
  float colon(vec2 q) { return rect(q, vec2(.1, .3), vec2(.05, .06)) + rect(q, vec2(.1, .7), vec2(.05, .06)); }
  // Two-digit groups separated by colons; (x0, y0) is the lower left corner, size the digit height.
  float clockFace(vec2 q, float x0, float y0, float size, float a, float b, float c, float groups) {
    vec2 u = (q - vec2(x0, y0)) / size;
    float v = 0., x = 0.;
    for (int g = 0; g < 3; g++) {
      if (float(g) >= groups) break;
      float value = g == 0 ? a : g == 1 ? b : c;
      v += digit(u - vec2(x, 0.), floor(value / 10.));
      v += digit(u - vec2(x + .72, 0.), mod(value, 10.));
      x += 1.44;
      if (float(g) < groups - 1.) { v += colon(u - vec2(x, 0.)); x += .24; }
    }
    return step(0., u.y) * step(u.y, 1.) * min(v, 1.);
  }
  // Pseudo-glyph blocks standing in for the white warning text.
  float glyphs(vec2 q, float x0, float y0, float count, float size) {
    vec2 u = (q - vec2(x0, y0)) / size;
    float cell = floor(u.x / 1.2);
    if (u.y < 0. || u.y > 1. || cell < 0. || cell >= count) return 0.;
    vec2 f = vec2(fract(u.x / 1.2) * 1.2, u.y);
    float h = hash(vec2(cell, y0 * 17.));
    float v = rect(f, vec2(.5, .5 + (h - .5) * .5), vec2(.42, .06));
    v += rect(f, vec2(.25 + h * .5, .5), vec2(.06, .42));
    v += step(.4, h) * rect(f, vec2(.5, .12), vec2(.4, .05));
    v += step(.65, fract(h * 7.)) * rect(f, vec2(.8, .7), vec2(.05, .25));
    return min(v, 1.);
  }
  void main() {
    if (lp.x > cutX + 1e-4) discard;
    vec2 q = vec2(atan(lp.x, -lp.z) * ${HALL.R.toFixed(2)}, lp.y - ${SCREEN.y0.toFixed(3)});
    float h = floor(secs / 3600.), m = floor(mod(secs, 3600.) / 60.), s = mod(secs, 60.);
    float v = glyphs(q, -.5, .255, 24., .035);
    v += glyphs(q, -.36, .205, 17., .028) * .8;
    v += clockFace(q, -.336, .05, .14, h, m, s, 3.);
    v += glyphs(q, -.3, .008, 7., .03) * .85;
    v += clockFace(q, .02, .008, .032, floor(left / 60.), mod(left, 60.), 0., 2.);
    v += rect(q, vec2(0., .238), vec2(.62, .0015)) * .6;
    float edge = smoothstep(${SCREEN.span.toFixed(2)}, ${(SCREEN.span - 0.08).toFixed(2)}, abs(q.x));
    gl_FragColor = vec4(vec3(1., .96, .92) * min(v, 1.) * strength * edge * .95, 1.);
  }`;

// Soft halo around a beacon: bright where the sphere faces the camera.
const haloFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, cutX, offset;
  void main() {
    if (lp.x + offset > cutX + 1e-4) discard;
    float facing = abs(normalize(vn).z);
    gl_FragColor = vec4(vec3(1., .22, .12) * pow(facing, 3.) * strength, 1.);
  }`;

// Green projection cone from the floor pad up to the floating digits.
const beamFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, cutX, clock, steady, offset;
  void main() {
    if (lp.x + offset > cutX + 1e-4) discard;
    float t = clamp((lp.y - .015) / ${(HOLO.y - 0.03).toFixed(3)}, 0., 1.);
    float facing = abs(normalize(vn).z);
    float scan = steady > .5 ? .8 : .7 + .3 * sin(lp.y * 120. - clock * 6.);
    gl_FragColor = vec4(vec3(.3, 1., .5) * (1. - t) * (1. - facing * .6) * scan * strength * .35, 1.);
  }`;

function shader(fragmentShader, uniforms) {
  return new ShaderMaterial({
    uniforms: { strength: { value: 0 }, offset: { value: 0 }, ...uniforms },
    vertexShader: vertex, fragmentShader, toneMapped: false, ...glow, side: DoubleSide
  });
}

// "The last ten minutes": the countdown wall, flashing beacons and the
// hologram beam. The lid opening and the red wall live in the model's own
// pose. Every effect mesh hangs on its part, shares the section plane and is
// unpickable.
export function alarmEffects(probe) {
  const cutX = probe.section ?? { value: 9 };
  const wallPart = probe.parts[WALL], holoPart = probe.parts[HOLO_PART], doorPart = probe.parts[DOOR_PART];
  const meshes = [];
  const place = (mesh, parent, owner, order = 2) => {
    mesh.raycast = unpickable;
    mesh.renderOrder = order;
    mesh.userData.owner = owner;
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  const screen = place(new Mesh(
    new CylinderGeometry(HALL.R - 0.004, HALL.R - 0.004, SCREEN.y1 - SCREEN.y0, 96, 1, true, Math.PI - SCREEN.span, 2 * SCREEN.span)
      .translate(0, (SCREEN.y0 + SCREEN.y1) / 2, 0),
    shader(screenFragment, { cutX, secs: { value: CLOCK.start }, left: { value: CLOCK.warning } })
  ), wallPart, WALL);

  const mid = HALL.R + HALL.T / 2;
  const spots = [
    ...BEACONS.map(a => [wallPart, WALL, mid * Math.cos(a), HALL.H + 0.032, -mid * Math.sin(a)]),
    [doorPart, DOOR_PART, 0, DOOR.height + 0.072, HALL.front + 0.03]
  ];
  const halos = spots.map(([parent, owner, x, y, z]) => {
    const mesh = place(new Mesh(new SphereGeometry(0.075, 20, 12), shader(haloFragment, { cutX })), parent, owner, 4);
    mesh.position.set(x, y, z);
    mesh.material.uniforms.offset.value = x;
    return mesh;
  });

  const beam = place(new Mesh(
    new CylinderGeometry(0.26, 0.1, HOLO.y - 0.03, 48, 1, true).translate(0, (HOLO.y - 0.03) / 2 + 0.015, 0),
    shader(beamFragment, { cutX, clock: { value: 0 }, steady: { value: 0 } })
  ), holoPart, HOLO_PART, 3);
  beam.position.set(HOLO.x, 0, HOLO.z);
  beam.material.uniforms.offset.value = HOLO.x;

  let onset = null;
  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const on = v.effect > 0.005;
    if (on) onset ??= time;
    else onset = null;
    const elapsed = on && !steady ? Math.max(0, time - onset) : 0;
    const tick = Math.floor(elapsed);
    const shown = owner => on && (solo < 0 || solo === owner);
    screen.visible = shown(WALL);
    screen.material.uniforms.strength.value = v.effect;
    screen.material.uniforms.secs.value = Math.min(CLOCK.start + tick, CLOCK.end);
    screen.material.uniforms.left.value = Math.max(0, CLOCK.warning - tick);
    const pulse = steady ? 0.8 : Math.max(0, Math.sin(time * 1.25 * Math.PI * 2 - 1.2)) ** 2;
    for (const halo of halos) {
      halo.visible = shown(halo.userData.owner);
      halo.material.uniforms.strength.value = v.effect * pulse;
    }
    beam.visible = shown(HOLO_PART);
    beam.material.uniforms.strength.value = v.effect;
    beam.material.uniforms.clock.value = steady ? 0 : time;
    beam.material.uniforms.steady.value = steady ? 1 : 0;
    return on && !steady;
  }
  update({ effect: 0 });
  return update;
}

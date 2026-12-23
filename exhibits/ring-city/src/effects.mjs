import {
  AddEquation, CustomBlending, Mesh, OneFactor, SphereGeometry, ShaderMaterial,
  TorusGeometry, ZeroFactor
} from 'three';

const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};
const unpickable = () => {};
const SHIPS = 14;

const vertex = /* glsl */`
  varying vec3 lp, vn;
  void main() {
    lp = position;
    vn = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const shipFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, clock, steady;
  void main() {
    float facing = abs(normalize(vn).z);
    float pulse = steady > .5 ? .85 : .7 + .3 * sin(clock * 4. + lp.x * 12.);
    vec3 c = mix(vec3(.45, .72, 1.), vec3(1., .82, .45), .35) * facing * strength * pulse;
    gl_FragColor = vec4(c * 1.15, 1.);
  }`;

const ringFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float strength, clock, steady, cutZ;
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    float r = length(lp.xy);
    float band = exp(-pow((r - 1.55) / .045, 2.));
    float wave = steady > .5 ? .7 : .55 + .45 * sin(atan(lp.y, lp.x) * 8. - clock * 1.6);
    gl_FragColor = vec4(vec3(.42, .7, 1.) * strength * band * wave, 1.);
  }`;

function shader(fragmentShader, extra) {
  return new ShaderMaterial({
    uniforms: { strength: { value: 0 }, clock: { value: 0 }, steady: { value: 0 }, cutZ: { value: 9 }, ...extra },
    vertexShader: vertex, fragmentShader, toneMapped: false, ...glow
  });
}

export function siegeEffects(probe) {
  const cutZ = probe.section ?? { value: 9 };
  const meshes = [];
  const place = (mesh, parent, order) => {
    mesh.raycast = unpickable;
    mesh.renderOrder = order;
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  const ships = Array.from({ length: SHIPS }, (_, i) => {
    const mesh = place(new Mesh(new SphereGeometry(0.035, 10, 8), shader(shipFragment, {})), probe.root, 3);
    mesh.userData.phase = i / SHIPS;
    return mesh;
  });
  const halo = place(new Mesh(
    new TorusGeometry(1.55, 0.018, 8, 96),
    shader(ringFragment, { cutZ })
  ), probe.root, 2);

  const looks = meshes.map(mesh => mesh.material);
  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const clock = steady ? 0 : time;
    for (const look of looks) {
      look.uniforms.clock.value = clock;
      look.uniforms.steady.value = steady ? 1 : 0;
      if (look.uniforms.cutZ) look.uniforms.cutZ.value = cutZ.value;
    }
    const on = v.effect > 0.005 && (solo < 0 || solo === 0);
    halo.visible = on;
    halo.material.uniforms.strength.value = v.effect * 0.85;
    ships.forEach((ship, i) => {
      const a = (ship.userData.phase + clock * 0.08) * Math.PI * 2;
      const r = 1.62 + (i % 3) * 0.05;
      ship.visible = on;
      ship.position.set(Math.cos(a) * r, Math.sin(a) * r, ((i % 5) - 2) * 0.07);
      ship.material.uniforms.strength.value = v.effect;
    });
  }
  update({ effect: 0 });
  return update;
}

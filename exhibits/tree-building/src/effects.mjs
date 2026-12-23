import { DoubleSide, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import { workshop, paint } from './kit.mjs';
import { BILLBOARD } from './layout.mjs';

const WAKE_SECONDS = 4, SLEEP_SECONDS = 2.5;
const unpickable = () => {};

const vertex = /* glsl */`
  varying vec2 vUv;
  varying vec3 lp;
  void main() {
    vUv = uv;
    lp = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const adFragment = /* glsl */`
  varying vec2 vUv;
  varying vec3 lp;
  uniform float wake, clock, cutZ;
  void main() {
    if (cutZ < 8. && lp.z > cutZ + 1e-4) discard;
    vec2 uv = vUv;
    float scan = fract(uv.y * 8. - clock * 0.35);
    vec3 idle = vec3(.05, .08, .12);
    vec3 live = mix(vec3(.12, .32, .48), vec3(.95, .78, .42), step(.55, uv.x) * step(.35, uv.y));
    live += vec3(.2, .55, .8) * smoothstep(.48, .52, scan) * .35;
    float figure = smoothstep(.18, .12, length(uv - vec2(.32, .55)));
    live += vec3(.85, .9, .95) * figure * .45;
    vec3 c = mix(idle, live, wake);
    gl_FragColor = vec4(c, 1.);
  }`;

function carGeometry() {
  const kit = workshop();
  kit.disc(0, 0, 0, 0.075, 0.02, paint.car, 16);
  kit.disc(0, 0.016, 0, 0.038, 0.014, paint.steel, 12);
  kit.box(0.055, 0, 0, 0.02, 0.01, 0.02, paint.lamp);
  return kit.mesh();
}

function carMesh(material) {
  return new Mesh(carGeometry(), material);
}

// 「城市苏醒」: `wake` lights windows through the shared optics, brightens the
// billboard overlay and sends a small fleet along closed paths around the tree.
export function cityEffects(probe) {
  const trafficPart = probe.parts[3];
  const boardPart = probe.parts[4];
  const finishes = probe.finishes;
  const cutZ = probe.section ?? { value: 9 };
  const place = (mesh, parent, order) => {
    mesh.raycast = unpickable;
    mesh.renderOrder = order;
    parent.add(mesh);
    return mesh;
  };

  const fleetLook = finishes.material();
  const fleet = Array.from({ length: 6 }, (_, i) => {
    const mesh = place(carMesh(fleetLook), trafficPart, 2);
    mesh.userData.phase = i / 6 * Math.PI * 2;
    mesh.userData.radius = 0.86 + (i % 3) * 0.14;
    mesh.userData.height = 0.18 + (i % 3) * 0.4;
    mesh.userData.speed = 0.35 + (i % 2) * 0.12;
    return mesh;
  });

  const ad = place(new Mesh(
    new PlaneGeometry(BILLBOARD.w - 0.06, BILLBOARD.h - 0.06).translate(BILLBOARD.x, BILLBOARD.y, BILLBOARD.z + 0.024),
    new ShaderMaterial({
      uniforms: { wake: { value: 0 }, clock: { value: 0 }, cutZ },
      vertexShader: vertex,
      fragmentShader: adFragment,
      side: DoubleSide,
      toneMapped: false
    })
  ), boardPart, 4);

  let wake = 0, last = null;
  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const target = v.effect ?? 0;
    const dt = last === null ? 0 : Math.min(0.1, Math.max(0, time - last));
    last = time;
    if (steady) wake = target;
    else if (wake < target) wake = Math.min(target, wake + dt / WAKE_SECONDS);
    else wake = Math.max(target, wake - dt / SLEEP_SECONDS);

    finishes.wake.value = wake;
    const clock = steady ? 0 : time;
    const showFleet = wake > 0.02 && (solo < 0 || solo === 3);
    for (const car of fleet) {
      car.visible = showFleet;
      const t = car.userData.phase + clock * car.userData.speed * Math.max(wake, 0.15);
      car.position.set(Math.cos(t) * car.userData.radius, car.userData.height, Math.sin(t) * car.userData.radius);
      car.rotation.z = -t;
    }
    ad.visible = solo < 0 || solo === 4;
    ad.material.uniforms.wake.value = wake;
    ad.material.uniforms.clock.value = clock;
    return !steady && Math.abs(wake - target) > 1e-4;
  }
  update({ effect: 0 }, { steady: true });
  return update;
}

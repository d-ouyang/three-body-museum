import { DoubleSide, Mesh, ShaderMaterial, SphereGeometry } from 'three';
import { SOPHON } from './layout.mjs';

const RISE = 4.2, FALL = 2.4;
const unpickable = () => {};

const vertex = /* glsl */`
  varying vec3 lp, vn;
  void main() {
    lp = position;
    vn = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const fieldFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float link, clock, cutZ, steady;
  float hash(vec3 v) {
    v = fract(v * vec3(.1031, .1030, .0973));
    v += dot(v, v.yxz + 33.33);
    return fract((v.x + v.y) * v.z);
  }
  float noise(vec3 v) {
    vec3 i = floor(v), f = fract(v);
    f = f * f * (3. - 2. * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  void main() {
    if (lp.z > cutZ + 1e-4) discard;
    vec3 d = normalize(lp - vec3(1.28, .12, 0.));
    float snow = hash(floor(lp * 52. + clock * (steady > .5 ? 0. : 11.)));
    vec3 noiseCol = vec3(.75 + .25 * snow);

    float u = d.x, v = d.y;
    float wave = sin(u * 14. + clock * (steady > .5 ? 0. : 1.5)) * .03;
    float stalks = .55 + .45 * noise(vec3(u * 28., (v + wave) * 18., 2.));
    vec3 wheat = mix(vec3(.7, .5, .12), vec3(.96, .82, .3), stalks);
    vec3 soil = vec3(.035, .03, .028) + vec3(.62, .52, .28) * step(.9, hash(floor(vec3(u, v, .4) * 36.)));
    vec3 field = mix(soil, wheat, smoothstep(-.34, -.1, v + wave));

    float pipes = 0., glow = 0.;
    for (float k = 0.; k < 8.; k++) {
      vec2 q = vec2(u, v) * (2.4 + k * .35) + vec2(k * 1.7, -k * .9);
      float n = noise(vec3(q, k));
      float ridge = 1. - abs(n * 2. - 1.);
      pipes += smoothstep(.78, .96, ridge);
      float g = noise(vec3(q * .7, clock * (steady > .5 ? 0. : .15) + k));
      glow += smoothstep(.86, .98, ridge) * step(.55, g);
    }
    vec3 skyCol = vec3(.09, .1, .12) + vec3(.28, .29, .31) * clamp(pipes, 0., 1.);
    skyCol += vec3(1., .86, .48) * clamp(glow, 0., 1.4);
    float sky = smoothstep(-.04, .12, v);
    vec3 picture = mix(field, skyCol, sky);

    float body = 1. - smoothstep(.045, .07, length(vec2(u - .04, (v + .06) * 1.55)));
    float head = 1. - smoothstep(.028, .042, length(vec2(u - .04, v + .01)));
    picture = mix(picture, vec3(.84, .87, .9), max(body, head));
    float shovel = step(abs(u + .32), .014) * step(v, -.04) * step(-.3, v);
    float hat = 1. - smoothstep(.034, .05, length(vec2((u + .32) * 1.35, v + .03)));
    picture = mix(picture, vec3(.32, .24, .14), shovel);
    picture = mix(picture, vec3(.72, .6, .28), hat);

    float face = smoothstep(-.15, .35, d.z);
    float reveal = smoothstep(.28, .78, link);
    float snowAmt = smoothstep(.02, .28, link) * (1. - reveal);
    vec3 c = mix(vec3(.08), noiseCol, snowAmt);
    c = mix(c, picture, reveal * (.35 + .65 * face));
    float facing = abs(normalize(vn).z);
    float a = max(snowAmt, reveal) * (.82 + .16 * facing);
    gl_FragColor = vec4(c, a);
  }`;

export function callEffects(probe) {
  const finishes = probe.finishes;
  const cutZ = probe.section ?? { value: 9 };
  const screen = new Mesh(
    new SphereGeometry(SOPHON.r + 0.006, 48, 32).translate(SOPHON.x, SOPHON.y, 0),
    new ShaderMaterial({
      uniforms: {
        link: { value: 0 }, clock: { value: 0 }, cutZ, steady: { value: 0 }
      },
      vertexShader: vertex,
      fragmentShader: fieldFragment,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      toneMapped: false
    })
  );
  screen.raycast = unpickable;
  screen.renderOrder = 2;
  probe.parts[2].add(screen);

  let link = 0, last = null;
  function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const target = v.effect ?? 0;
    const dt = last === null ? 0 : Math.min(0.1, Math.max(0, time - last));
    last = time;
    if (steady) link = target;
    else if (link < target) link = Math.min(target, link + dt / RISE);
    else link = Math.max(target, link - dt / FALL);

    const clock = steady ? 0 : time;
    finishes.link.value = link;
    finishes.clock.value = clock;
    finishes.steady.value = steady ? 1 : 0;
    const cycle = steady ? 0 : (time % 9);
    finishes.warn.value = (!steady && link > 0.55 && ((cycle > 2.2 && cycle < 2.55) || (cycle > 4.6 && cycle < 4.95) || (cycle > 7.1 && cycle < 7.45))) ? 1 : 0;

    screen.visible = link > 0.01 && (solo < 0 || solo === 2);
    screen.material.uniforms.link.value = link;
    screen.material.uniforms.clock.value = clock;
    screen.material.uniforms.steady.value = steady ? 1 : 0;
    return (!steady && Math.abs(link - target) > 1e-4) || (!steady && link > 0.01);
  }
  update({ effect: 0 }, { steady: true });
  return update;
}

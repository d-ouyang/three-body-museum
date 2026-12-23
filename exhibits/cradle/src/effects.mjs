import {
  AddEquation, CustomBlending, DoubleSide, Mesh, OneFactor, PlaneGeometry, QuadraticBezierCurve3,
  ShaderMaterial, TubeGeometry, Vector3, ZeroFactor
} from 'three';
import { ORBIT, RELAY, TX, VITALS, WATCH, bombAt } from './layout.mjs';

const HALT_SECONDS = 5.2, LIVE_SECONDS = 2.4;
export const COUNTDOWN = 30;
export const countdownFor = halt => Math.max(0, COUNTDOWN * (1 - Math.min(1, Math.max(0, (halt - 0.22) / 0.78))));

const glow = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
  blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
};
const unpickable = () => {};

const vertex = /* glsl */`
  varying vec3 lp, vn;
  varying vec2 vUv;
  void main() {
    lp = position;
    vn = normalMatrix * normal;
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

function shader(fragmentShader, extra) {
  return new ShaderMaterial({
    uniforms: {
      cutZ: extra.cutZ, clock: extra.clock, halt: extra.halt, steady: extra.steady,
      strength: extra.strength ?? { value: 1 }
    },
    vertexShader: vertex,
    fragmentShader,
    side: DoubleSide,
    toneMapped: false,
    ...glow
  });
}

// ECG: a scrolling QRS while live; amplitude falls and the line flattens as halt rises.
const ecgFragment = /* glsl */`
  varying vec2 vUv;
  uniform float clock, halt, steady, cutZ, strength;
  float qrs(float t) {
    float p = fract(t);
    float beat = exp(-pow((p - .18) * 28., 2.)) * .18
      - exp(-pow((p - .24) * 42., 2.)) * .12
      + exp(-pow((p - .27) * 18., 2.)) * .85
      - exp(-pow((p - .31) * 36., 2.)) * .28
      + exp(-pow((p - .42) * 16., 2.)) * .22;
    return beat;
  }
  void main() {
    float t = vUv.x * 2.4 + (steady > .5 ? 0. : clock * .55);
    float y = .5 + qrs(t) * (1. - halt) * .38;
    float line = exp(-pow((vUv.y - y) * 42., 2.));
    float grid = step(.92, fract(vUv.x * 12.)) * .08 + step(.92, fract(vUv.y * 8.)) * .08;
    vec3 live = vec3(.25, 1., .55);
    vec3 dead = vec3(1., .22, .16);
    vec3 c = mix(live, dead, halt) * (line * 1.4 + grid);
    gl_FragColor = vec4(c * strength, 1.);
  }`;

const countFragment = /* glsl */`
  varying vec2 vUv;
  uniform float halt, strength;
  float bit(float mask, float i) { return mod(floor(mask / exp2(i)), 2.); }
  float box(vec2 p, vec2 c, vec2 h) {
    vec2 d = abs(p - c) - h;
    return 1. - smoothstep(0., .08, max(d.x, d.y));
  }
  float digit(vec2 p, float mask) {
    p.x -= (p.y - .5) * .08;
    float s = 0.;
    s += bit(mask, 0.) * box(p, vec2(.5, .92), vec2(.28, .05));
    s += bit(mask, 1.) * box(p, vec2(.82, .7), vec2(.05, .18));
    s += bit(mask, 2.) * box(p, vec2(.82, .28), vec2(.05, .18));
    s += bit(mask, 3.) * box(p, vec2(.5, .08), vec2(.28, .05));
    s += bit(mask, 4.) * box(p, vec2(.18, .28), vec2(.05, .18));
    s += bit(mask, 5.) * box(p, vec2(.18, .7), vec2(.05, .18));
    s += bit(mask, 6.) * box(p, vec2(.5, .5), vec2(.28, .05));
    return min(s, 1.);
  }
  float maskOf(float n) {
    if (n < .5) return 63.;
    if (n < 1.5) return 6.;
    if (n < 2.5) return 91.;
    if (n < 3.5) return 79.;
    if (n < 4.5) return 102.;
    if (n < 5.5) return 109.;
    if (n < 6.5) return 125.;
    if (n < 7.5) return 7.;
    if (n < 8.5) return 127.;
    return 111.;
  }
  void main() {
    if (halt < .08) discard;
    float left = floor(30. * (1. - clamp((halt - .22) / .78, 0., 1.)) + .001);
    float tens = floor(left / 10.), ones = left - tens * 10.;
    vec2 uv = vUv;
    float d = 0.;
    if (uv.x < .46) d = digit(vec2(uv.x / .46, uv.y), maskOf(tens));
    else if (uv.x > .54) d = digit(vec2((uv.x - .54) / .46, uv.y), maskOf(ones));
    vec3 c = vec3(1., .28, .18) * d * 1.5;
    gl_FragColor = vec4(c * strength, 1.);
  }`;

const linkFragment = /* glsl */`
  varying vec3 lp, vn;
  varying vec2 vUv;
  uniform float clock, halt, steady, strength;
  void main() {
    float flow = steady > .5 ? .5 : fract(vUv.x * 4. - clock * .8);
    float pulse = smoothstep(.0, .2, flow) * (1. - smoothstep(.35, .7, flow));
    float stage = halt * 4.;
    float local = clamp(stage - vUv.x * 3., 0., 1.);
    vec3 live = vec3(.25, .85, 1.) * (.25 + .75 * pulse);
    vec3 dead = vec3(1., .18, .12) * (.55 + .45 * pulse);
    gl_FragColor = vec4(mix(live, dead, local) * strength, 1.);
  }`;

const sparkFragment = /* glsl */`
  varying vec3 lp, vn;
  uniform float halt, strength;
  void main() {
    float facing = abs(normalize(vn).z);
    vec3 live = vec3(.4, 1., .55);
    vec3 dead = vec3(1., .2, .12);
    gl_FragColor = vec4(mix(live, dead, halt) * facing * strength, 1.);
  }`;

function hang(part, mesh) {
  mesh.raycast = unpickable;
  mesh.renderOrder = 4;
  part.add(mesh);
  return mesh;
}

export function cradleEffects(probe) {
  const finishes = probe.finishes;
  const shared = { cutZ: finishes.cutZ, clock: finishes.clock, halt: finishes.halt, steady: finishes.steady };

  const ecg = hang(probe.parts[1], new Mesh(
    new PlaneGeometry(VITALS.w * 0.82, VITALS.h * 0.48).rotateX(VITALS.tilt)
      .translate(VITALS.x, VITALS.y + 0.05, VITALS.z + 0.058),
    shader(ecgFragment, shared)
  ));
  const count = hang(probe.parts[1], new Mesh(
    new PlaneGeometry(0.22, 0.12).rotateX(VITALS.tilt)
      .translate(VITALS.x + 0.12, VITALS.y - 0.08, VITALS.z + 0.06),
    shader(countFragment, shared)
  ));

  const links = [];
  const hops = [
    [new Vector3(WATCH.x, WATCH.y, WATCH.z + 0.08), new Vector3(TX.x, TX.y, TX.z)],
    [new Vector3(TX.x + 0.04, TX.y + 0.2, TX.z + 0.02), new Vector3(RELAY.nodes[0].x, RELAY.nodes[0].y, RELAY.nodes[0].z)],
    [new Vector3(RELAY.nodes[0].x, RELAY.nodes[0].y, RELAY.nodes[0].z), new Vector3(RELAY.nodes[1].x, RELAY.nodes[1].y, RELAY.nodes[1].z)],
    [new Vector3(RELAY.nodes[1].x, RELAY.nodes[1].y, RELAY.nodes[1].z), new Vector3(RELAY.nodes[2].x, RELAY.nodes[2].y, RELAY.nodes[2].z)],
    [new Vector3(RELAY.nodes[2].x, RELAY.nodes[2].y, RELAY.nodes[2].z), new Vector3(...bombAt(0))]
  ];
  hops.forEach((pair, i) => {
    const mid = pair[0].clone().lerp(pair[1], 0.5).add(new Vector3(0, 0.08, 0.04));
    const curve = new QuadraticBezierCurve3(pair[0], mid, pair[1]);
    const mesh = new Mesh(new TubeGeometry(curve, 24, 0.012, 6, false), shader(linkFragment, { ...shared, strength: { value: 1 } }));
    mesh.userData.hop = i;
    hang(i < 1 ? probe.parts[2] : i < 4 ? probe.parts[3] : probe.parts[4], mesh);
    links.push(mesh);
  });

  const sparks = [];
  for (let i = 0; i < ORBIT.count; i++) {
    const [x, y, z] = bombAt(i);
    const mesh = hang(probe.parts[4], new Mesh(
      new PlaneGeometry(0.07, 0.07).translate(x, y, z + 0.03),
      shader(sparkFragment, { ...shared, strength: { value: 0.7 } })
    ));
    sparks.push(mesh);
  }

  let halt = 0, last = 0;
  return (state, view = {}) => {
    const target = state.effect ?? 0;
    const now = view.time ?? 0;
    const dt = Math.max(0, Math.min(0.08, now - last || 0.016));
    last = now;
    if (view.steady || state.steady) halt = target;
    else {
      const speed = target > halt ? 1 / HALT_SECONDS : 1 / LIVE_SECONDS;
      halt += Math.sign(target - halt) * Math.min(Math.abs(target - halt), speed * dt);
    }
    finishes.halt.value = halt;
    const solo = view.solo ?? -1;
    const show = id => solo < 0 || solo === id;
    ecg.visible = show(1);
    count.visible = show(1) && halt > 0.08;
    links.forEach((mesh, i) => {
      const owner = i < 1 ? 2 : i < 4 ? 3 : 4;
      mesh.visible = show(owner) && (solo < 0 || solo === owner);
    });
    sparks.forEach(mesh => { mesh.visible = show(4); });
    const moving = Math.abs(target - halt) > 0.002;
    const liveAnim = !(view.steady || state.steady);
    return moving || liveAnim;
  };
}

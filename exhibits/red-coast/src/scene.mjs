import {
  AddEquation, CanvasTexture, Color, CustomBlending, CylinderGeometry, DoubleSide, Euler, Mesh, OrthographicCamera,
  OneFactor, Quaternion, Raycaster, Scene, ShaderMaterial, Sprite, SpriteMaterial, Vector2, Vector3,
  WebGLRenderer, ZeroFactor
} from 'three';
import { createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { DISH } from './layout.mjs';
import { dishPoint } from './components.mjs';

const lerp = (v, t, a) => Math.abs(v - t) < 0.0001 ? t : v + (t - v) * a;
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
function emissionEffects(dish) {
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

  return (v, solo, time, steady) => {
    const on = v.emission > 0.01 && (solo < 0 || solo === 0 || solo === 1);
    beam.visible = on;
    for (const cloud of clouds) cloud.visible = on;
    if (!on) return;
    beamLook.uniforms.clock.value = steady ? 0 : time;
    beamLook.uniforms.strength.value = v.emission;
    clouds.forEach((cloud, i) => {
      const breath = steady ? 1 : 0.82 + 0.18 * Math.sin(time * 0.9 + i * 2.1);
      cloud.material.color.copy(cloudTint).multiplyScalar(0.3 * v.emission * breath);
    });
  };
}

export function createScene(canvas, drawHUD, shaderError) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.debug.onShaderError = (gl, program, vs, fs) => {
    console.error(gl.getProgramInfoLog(program), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs));
    shaderError();
  };

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 32);
  camera.position.set(0, 0, 12);
  camera.updateMatrixWorld();
  const probe = createProbe();
  const updateEffects = emissionEffects(probe.parts[1]);
  const ray = new Raycaster(), point = new Vector2();
  const delta = new Quaternion(), turn = new Euler();
  scene.add(probe.root);

  const q = probe.root.quaternion;
  const target = new Quaternion();
  const pivot = new Vector3(), aim = new Vector3();
  const v = { cx: 0, cy: 0, scale: 1, zoom: 1, spread: 0, slice: 0, isolation: 0, emission: 0 };
  let width, height, mode, tall, area, natural, solo = -1, isolating = -1;
  let dirty = true, lastTime = 0, started = false, raf = 0, time = 0;
  const state = { zoom: 1, auto: false, selected: -1, hover: -1, emission: false, spread: 0, slice: 0, dragging: false };

  function layout(box, view, portrait, index, reset) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (width !== w || height !== h) {
      width = w; height = h;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(5900000 / (w * h))));
      renderer.setSize(w, h, false);
    }
    mode = view;
    tall = portrait;
    area = box;
    solo = index;
    if (solo >= 0) isolating = solo;
    natural = frame(box, view, portrait, index);
    if (reset || !started) {
      target.copy(natural.q);
      state.zoom = 1;
    }
    if (!started) {
      q.copy(target);
      pivot.copy(natural.pivot);
      Object.assign(v, { cx: natural.cx, cy: natural.cy, scale: natural.scale });
    }
    started = true;
    request();
  }

  function step(stamp) {
    raf = 0;
    if (!started || document.hidden) return;
    const dt = Math.min(0.055, Math.max(1 / 240, (stamp - lastTime) / 1000));
    lastTime = stamp;
    if (!reduced.matches) time += dt;
    if (state.auto && !state.dragging) target.premultiply(delta.setFromAxisAngle(pole, dt * 0.24));
    const move = reduced.matches ? 1 : 1 - Math.exp(-dt * (state.dragging ? 55 : 10.4));
    const unfold = reduced.matches ? 1 : 1 - Math.exp(-dt * 7.9);
    if (q.angleTo(target) > 0.00008) q.slerp(target, move);
    else q.copy(target);

    const fit = frame(area, mode, tall, solo, q);
    const scale = Math.min(natural.scale * 1.025, fit.scale);
    const ratio = scale / fit.scale;
    const tx = (area.left + area.right) / 2, ty = (area.top + area.bottom) / 2;
    const dest = {
      cx: tx + (fit.cx - tx) * ratio, cy: ty + (fit.cy - ty) * ratio, scale, zoom: state.zoom,
      slice: solo < 0 ? state.slice : 0, spread: solo < 0 ? state.spread : 0,
      isolation: solo < 0 ? 0 : 1, emission: state.emission ? 1 : 0
    };
    let motion = q.angleTo(target) > 0.00002;
    for (const key in dest) {
      const a = key === 'spread' || key === 'slice' || key === 'emission' ? unfold : move;
      v[key] = lerp(v[key], dest[key], a);
      if (v[key] !== dest[key]) motion = true;
    }
    aim.copy(fit.pivot);
    if (pivot.distanceTo(aim) > 0.0001) { pivot.lerp(aim, move); motion = true; }
    else pivot.copy(aim);
    if (v.isolation === 0) isolating = -1;
    probe.pose({
      ...v, time, steady: reduced.matches,
      isolated: isolating, selected: state.selected, hover: state.hover
    });
    probe.root.position.copy(pivot).negate().applyQuaternion(q);

    const unit = v.scale * v.zoom;
    camera.left = -v.cx / unit;
    camera.right = (width - v.cx) / unit;
    camera.top = v.cy / unit;
    camera.bottom = (v.cy - height) / unit;
    camera.updateProjectionMatrix();
    updateEffects(v, solo, time, reduced.matches);
    renderer.render(scene, camera);

    if (dirty || motion || state.auto) {
      drawHUD({
        q, unit, tall, cx: v.cx, cy: v.cy, width, height, area, pivot,
        parts: probe.parts, boxes: probe.boxes, spread: v.spread, slice: v.slice,
        transitioning: Math.abs(v.spread - dest.spread) > 0.055 || Math.abs(v.slice - dest.slice) > 0.07 || v.isolation > 0.02
      });
    }
    dirty = motion;
    if (motion || state.auto || (!reduced.matches && state.emission)) {
      raf = requestAnimationFrame(step);
    }
  }

  function request() {
    dirty = true;
    if (!raf) raf = requestAnimationFrame(step);
  }
  function pick(x, y) {
    point.set(x / width * 2 - 1, 1 - y / height * 2);
    ray.setFromCamera(point, camera);
    return probe.pick(ray);
  }
  function rotate(dx, dy) {
    turn.set(dy, dx, 0, 'YXZ');
    target.premultiply(delta.setFromEuler(turn)).normalize();
    request();
  }
  function face(axis) {
    target.setFromEuler(turn.set(axis === 'y' ? Math.PI / 2 : 0, axis === 'x' ? -Math.PI / 2 : 0, 0));
    state.zoom = 1;
    request();
  }
  document.addEventListener('visibilitychange', request);
  return { state, request, layout, pick, rotate, face };
}

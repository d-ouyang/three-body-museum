import {
  Euler, OrthographicCamera, Quaternion, Raycaster, Scene, Vector2, Vector3, WebGLRenderer
} from 'three';

const lerp = (v, t, a) => Math.abs(v - t) < 0.0001 ? t : v + (t - v) * a;
const pole = new Vector3(0, 1, 0);

// Orthographic stage shared by every exhibit. The exhibit adapter supplies the
// model (createProbe), the framing (frame) and optional effects.
export function createScene(canvas, exhibit, drawHUD, shaderError) {
  const { createProbe, frame } = exhibit;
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
  scene.add(probe.root);
  const updateEffects = exhibit.effects?.(probe, scene) ?? (() => {});
  const ray = new Raycaster(), point = new Vector2();
  const delta = new Quaternion(), turn = new Euler();

  const q = probe.root.quaternion;
  const target = new Quaternion();
  const pivot = new Vector3(), aim = new Vector3();
  const defaultOn = Boolean(exhibit.text?.effect?.defaultOn);
  const v = { cx: 0, cy: 0, scale: 1, zoom: 1, spread: 0, slice: 0, isolation: 0, effect: defaultOn ? 1 : 0 };
  let width, height, mode, tall, area, natural, solo = -1, isolating = -1;
  let dirty = true, lastTime = 0, started = false, raf = 0, time = 0;
  const state = { zoom: 1, auto: false, selected: -1, hover: -1, effect: defaultOn, spread: 0, slice: 0, dragging: false };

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

    const frameState = { slice: state.slice, spread: state.spread, effect: state.effect };
    const fit = frame(area, mode, tall, solo, q, frameState);
    const scale = Math.min(natural.scale * 1.025, fit.scale);
    const ratio = scale / fit.scale;
    const tx = (area.left + area.right) / 2, ty = (area.top + area.bottom) / 2;
    const dest = {
      cx: tx + (fit.cx - tx) * ratio, cy: ty + (fit.cy - ty) * ratio, scale, zoom: state.zoom,
      slice: solo < 0 ? state.slice : 0, spread: solo < 0 ? state.spread : 0,
      isolation: solo < 0 ? 0 : 1, effect: state.effect ? 1 : 0
    };
    let motion = q.angleTo(target) > 0.00002;
    for (const key in dest) {
      const a = key === 'spread' || key === 'slice' || key === 'effect' ? unfold : move;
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
    const keep = updateEffects(v, { solo, mode, time, steady: reduced.matches, q, camera, request });
    renderer.render(scene, camera);

    if (dirty || motion || state.auto) {
      drawHUD({
        q, unit, tall, cx: v.cx, cy: v.cy, width, height, area, pivot,
        parts: probe.parts, boxes: probe.boxes, spread: v.spread, slice: v.slice,
        transitioning: Math.abs(v.spread - dest.spread) > 0.055 || Math.abs(v.slice - dest.slice) > 0.07 || v.isolation > 0.02
      });
    }
    dirty = motion;
    if (motion || state.auto || (!reduced.matches && (state.effect || keep === true))) {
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

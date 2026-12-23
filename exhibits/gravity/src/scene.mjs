import {
  AdditiveBlending, BufferGeometry, Color, Euler, Group, Line, LineDashedMaterial,
  Mesh, MeshBasicMaterial, OrthographicCamera, Quaternion, Raycaster, Scene,
  TorusGeometry, Vector2, Vector3, WebGLRenderer
} from 'three';
import { createProbe, catalog } from './model.mjs';
import { frame } from './framing.mjs';

const lerp = (v, t, a) => Math.abs(v - t) < 0.0001 ? t : v + (t - v) * a;
const AXIS = new Vector3(1, 0, 0);
const pole = new Vector3(0, 1, 0);

function gravitationalEffects(root) {
  // Exploded axial reference line
  const line = new Line(
    new BufferGeometry().setFromPoints([new Vector3(-2.85, 0, 0), new Vector3(2.85, 0, 0)]),
    new LineDashedMaterial({ color: 0x92c5df, dashSize: 0.045, gapSize: 0.053, transparent: true, depthWrite: false })
  );
  line.computeLineDistances();
  root.add(line);

  // Expanding gravitational-wave rings emitted along the hull when broadcast is active
  const waves = new Group();
  const ringGeo = new TorusGeometry(1, 0.008, 8, 96).rotateY(Math.PI / 2);
  const c1 = new Color(0x38c2ff), c2 = new Color(0xffd27a);
  for (let i = 0; i < 6; i++) {
    waves.add(new Mesh(ringGeo, new MeshBasicMaterial({
      color: c1.clone(), transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending
    })));
  }
  root.add(waves);

  return (v, solo, time) => {
    line.visible = v.spread > 0.14 && v.isolation < 0.45;
    line.material.opacity = v.spread * 0.48;
    waves.visible = v.broadcast > 0.01 && (solo < 0 || solo === 0 || solo === 2);
    if (!waves.visible) return;
    waves.children.forEach((ring, i) => {
      const phase = (time * 0.45 + i / 6) % 1;
      ring.position.x = -1.2 + (i % 3) * 1.2;
      ring.scale.setScalar(0.52 + phase * 1.65);
      ring.material.color.copy(c1).lerp(c2, phase * 0.35);
      ring.material.opacity = Math.sin(Math.PI * phase) * 0.55 * v.broadcast;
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
  const updateEffects = gravitationalEffects(probe.root);
  const ray = new Raycaster(), point = new Vector2();
  const delta = new Quaternion(), turn = new Euler();
  scene.add(probe.root);

  const q = probe.root.quaternion;
  const target = new Quaternion();
  const v = { cx: 0, cy: 0, scale: 1, zoom: 1, spread: 0, slice: 0, isolation: 0, broadcast: 0, pivot: 0 };
  let width, height, mode, tall, area, natural, solo = -1, isolating = -1;
  let dirty = true, lastTime = 0, started = false, raf = 0, time = 0;
  const state = { zoom: 1, auto: false, selected: -1, hover: -1, broadcast: false, spread: 0, slice: 0, dragging: false };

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
      isolation: solo < 0 ? 0 : 1, broadcast: state.broadcast ? 1 : 0,
      pivot: solo < 0 ? 0 : catalog[solo].x
    };
    let motion = q.angleTo(target) > 0.00002;
    for (const key in dest) {
      const a = key === 'spread' || key === 'slice' || key === 'broadcast' ? unfold : move;
      v[key] = lerp(v[key], dest[key], a);
      if (v[key] !== dest[key]) motion = true;
    }
    if (v.isolation === 0) isolating = -1;
    probe.pose({ ...v, time, isolated: isolating, selected: state.selected, hover: state.hover });
    probe.root.position.copy(AXIS).multiplyScalar(-v.pivot).applyQuaternion(q);

    const unit = v.scale * v.zoom;
    camera.left = -v.cx / unit;
    camera.right = (width - v.cx) / unit;
    camera.top = v.cy / unit;
    camera.bottom = (v.cy - height) / unit;
    camera.updateProjectionMatrix();
    updateEffects(v, solo, time);
    renderer.render(scene, camera);

    if (dirty || motion || state.auto) {
      drawHUD({
        q, unit, tall, cx: v.cx, cy: v.cy, width, height, area,
        parts: probe.parts, spread: v.spread, slice: v.slice,
        transitioning: Math.abs(v.spread - dest.spread) > 0.055 || Math.abs(v.slice - dest.slice) > 0.07 || v.isolation > 0.02
      });
    }
    dirty = motion;
    if (motion || state.auto || (!reduced.matches && state.broadcast)) {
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

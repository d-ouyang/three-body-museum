import {
  AdditiveBlending, BufferGeometry, CanvasTexture, Color, Euler, Group, Line, LineDashedMaterial,
  Mesh, MeshBasicMaterial, OrthographicCamera, Quaternion, Raycaster, RepeatWrapping, Scene,
  Sprite, SpriteMaterial, Texture, TorusGeometry, Vector2, Vector3, WebGLRenderer
} from 'three';
import {createProbe, catalog} from './model.mjs';
import {frame} from './framing.mjs';

const clamp = (v,lo,hi) => Math.min(hi,Math.max(lo,v));
const lerp = (v,t,a) => Math.abs(v-t)<.0001 ? t : v+(t-v)*a;
const AXIS = new Vector3(1,0,0);
const pole = new Vector3(0,1,0);

function illumination(root) {
  const line = new Line(new BufferGeometry().setFromPoints([new Vector3(-2.71,0,0),new Vector3(2.78,0,0)]),
    new LineDashedMaterial({color:0x92c5df,dashSize:.045,gapSize:.053,transparent:true,depthWrite:false}));
  line.computeLineDistances();
  root.add(line);

  const disc = document.createElement('canvas');
  disc.width = disc.height = 128;
  const brush = disc.getContext('2d');
  const grad = brush.createRadialGradient(64,64,0,64,64,64);
  for (const [t,a] of [[0,1],[.2,.72],[.35,.32],[.66,.075],[1,0]]) {
    grad.addColorStop(t,`rgba(64,190,255,${a})`);
  }
  brush.fillStyle = grad;
  brush.fillRect(0,0,128,128);
  const glow = new Sprite(new SpriteMaterial({ map:new CanvasTexture(disc),
    blending:AdditiveBlending,transparent:true,depthWrite:false,depthTest:true }));
  glow.scale.set(1.68,1.68,1);
  root.add(glow);

  // The only external trace of the imagined drive: expanding blue rings that
  // shift towards yellow and red. They appear only in its dedicated close-up.
  const wake = new Group();
  const colors = [new Color(0x2ca6ff),new Color(0xffd46d),new Color(0xff4b30)];
  const torus = new TorusGeometry(1,.012,7,120).rotateY(Math.PI/2);
  for (let i = 0; i < 3; i++) {
    wake.add(new Mesh(torus,new MeshBasicMaterial({transparent:true,depthWrite:false,blending:AdditiveBlending})));
  }
  root.add(wake);
  return (probe,v,solo,time) => {
    line.visible = v.spread > .14 && v.isolation < .45;
    line.material.opacity = v.spread*.49;
    glow.visible = probe.parts[2].visible && (solo === 2 || v.spread > .2 || v.slice > .24);
    if (glow.visible) {
      glow.position.copy(probe.parts[2].position);
      glow.material.opacity = .75*v.power*Math.min(1,solo === 2 ? v.isolation : v.spread+v.slice*1.6);
    }
    wake.visible = solo === 5 && v.isolation > .78 && v.power > .01;
    if (!wake.visible) return;
    wake.position.copy(probe.parts[5].position);
    wake.children.forEach((ring,i) => {
      const t = (time*.51+i/3)%1;
      ring.scale.setScalar(.035+t*.35);
      ring.position.x = .47-t*.2;
      ring.material.color.copy(colors[0]).lerp(colors[1],clamp(t*2,0,1))
        .lerp(colors[2],clamp((t-.5)*2,0,1));
      ring.material.opacity = Math.sin(Math.PI*t)**.61*v.power*.8;
    });
  };
}

export function createScene(canvas, image, drawHUD, shaderError) {
  const renderer = new WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'high-performance'});
  renderer.setClearColor(0x000000,0);
  renderer.debug.onShaderError = (gl,program,vs,fs) => {
    console.error(gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs));
    shaderError();
  };
  const env = new Texture(image);
  env.wrapS = env.wrapT = RepeatWrapping;
  env.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  if (image.complete) env.needsUpdate = true;
  else image.addEventListener('load',() => { env.needsUpdate=true; request(); },{once:true});

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const scene = new Scene();
  const camera = new OrthographicCamera(-1,1,1,-1,.1,32);
  camera.position.set(0,0,12);
  camera.updateMatrixWorld();
  const probe = createProbe(env);
  const illuminate = illumination(probe.root);
  const ray = new Raycaster(), point = new Vector2();
  const delta = new Quaternion(), turn = new Euler();
  scene.add(probe.root);
  const q = probe.root.quaternion;
  const target = new Quaternion();
  const v = {cx:0,cy:0,scale:1,zoom:1,spread:0,slice:0,isolation:0,power:1,pivot:0};
  let width, height, mode, tall, area, natural, solo = -1, isolating = -1;
  let dirty = true, lastTime = 0, started = false, raf = 0, time = 0;
  const state = {zoom:1, auto:false, selected:-1, hover:-1, power:true, spread:0, slice:0, dragging:false};

  function layout(box,view,portrait,index,reset) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (width !== w || height !== h) {
      width = w; height = h;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,2,Math.sqrt(5900000/(w*h))));
      renderer.setSize(w,h,false);
    }
    mode = view;
    tall = portrait;
    area = box;
    solo = index;
    if (solo >= 0) isolating = solo;
    natural = frame(box,view,portrait,index);
    if (reset || !started) {
      target.copy(natural.q);
      state.zoom = 1;
    }
    if (!started) {
      q.copy(target);
      Object.assign(v,{cx:natural.cx,cy:natural.cy,scale:natural.scale});
    }
    started = true;
    request();
  }

  function step(stamp) {
    raf = 0;
    if (!started || document.hidden) return;
    const dt = Math.min(.055, Math.max(1/240,(stamp-lastTime)/1000));
    lastTime = stamp;
    if (!reduced.matches) time += dt;
    if (state.auto && !state.dragging) target.premultiply(delta.setFromAxisAngle(pole,dt*.26));
    const move = reduced.matches ? 1 : 1-Math.exp(-dt*(state.dragging ? 55:10.4));
    const unfold = reduced.matches ? 1 : 1-Math.exp(-dt*7.9);
    if (q.angleTo(target) > .00008) q.slerp(target,move);
    else q.copy(target);
    const fit = frame(area,mode,tall,solo,q);
    const scale = Math.min(natural.scale*1.025,fit.scale);
    const ratio = scale / fit.scale;
    // Preserve a stable pivot on end-on views, without inflating the object
    // as its projection gets shorter.
    const tx = (area.left+area.right)/2, ty = (area.top+area.bottom)/2;
    const dest = {
      cx:tx+(fit.cx-tx)*ratio,cy:ty+(fit.cy-ty)*ratio,scale,zoom:state.zoom,
      slice:solo < 0 ? state.slice : 0, spread:solo < 0 ? state.spread : 0,
      isolation:solo < 0 ? 0 : 1, power:state.power ? 1 : 0,
      pivot:solo < 0 ? 0 : catalog[solo].x
    };
    let motion = q.angleTo(target) > .00002;
    for (const key in dest) {
      const a = key === 'spread' || key === 'slice' || key === 'power' ? unfold : move;
      v[key] = lerp(v[key],dest[key],a);
      if (v[key] !== dest[key]) motion = true;
    }
    if (v.isolation === 0) isolating = -1;
    probe.pose({...v, time, isolated:isolating, selected:state.selected, hover:state.hover});
    probe.root.position.copy(AXIS).multiplyScalar(-v.pivot).applyQuaternion(q);
    const unit = v.scale*v.zoom;
    camera.left = -v.cx/unit;
    camera.right = (width-v.cx)/unit;
    camera.top = v.cy/unit;
    camera.bottom = (v.cy-height)/unit;
    camera.updateProjectionMatrix();
    illuminate(probe,v,solo,time);
    renderer.render(scene,camera);
    if (dirty || motion || state.auto) {
      drawHUD({q, unit, tall, cx:v.cx, cy:v.cy, width,height, area,
        parts:probe.parts, spread:v.spread, slice:v.slice, transitioning:
          Math.abs(v.spread-dest.spread)>.055 || Math.abs(v.slice-dest.slice)>.07 || v.isolation>.02});
    }
    dirty = motion;
    if (motion || state.auto || (!reduced.matches && state.power &&
        (mode !== 'whole' && (solo < 0 || [1,2,3,5].includes(solo))))) {
      raf = requestAnimationFrame(step);
    }
  }
  function request() {
    dirty = true;
    if (!raf) raf = requestAnimationFrame(step);
  }
  function pick(x,y) {
    point.set(x/width*2-1,1-y/height*2);
    ray.setFromCamera(point,camera);
    return probe.pick(ray);
  }
  function rotate(dx,dy) {
    turn.set(dy,dx,0,'YXZ');
    target.premultiply(delta.setFromEuler(turn)).normalize();
    request();
  }
  function face(axis) {
    target.setFromEuler(turn.set(axis === 'y' ? Math.PI/2 : 0, axis === 'x' ? -Math.PI/2 : 0, 0));
    state.zoom = 1;
    request();
  }
  document.addEventListener('visibilitychange',request);
  return {state, request, layout, pick, rotate, face};
}

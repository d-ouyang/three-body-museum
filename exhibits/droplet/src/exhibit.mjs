import { Quaternion, RepeatWrapping, Texture, Vector3 } from 'three';
import { catalog, createProbe as buildProbe, radiusAt } from './model.mjs';
import { frame as frameDroplet } from './framing.mjs';
import { illumination } from './effects.mjs';
import { relayLeaders } from './leaders.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23050b16'/%3E%3Cpath fill='%23cdf1ff' d='M34 5C28 16 35 27 24 33A12 12 0 0 1 9 15Q14 11 34 5Z'/%3E%3C/svg%3E";

// buildExhibit replaces this placeholder everywhere in the page, bundled script
// included, so the literal must not appear in the script or the sky is inlined twice.
const PLATE = ['SKY', 'PLATE'].join('_');

// Icons the shared page template does not define.
const symbols = `<svg class="symbols" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>
      <symbol id="i-temp" viewBox="0 0 24 24"><path d="M9.1 5a3 3 0 0 1 6 0v8.1a5 5 0 1 1-6 0ZM12 9v8m6-12h2m-2 3h1.3"/><circle cx="12" cy="17" r="1.4" fill="currentColor"/></symbol>
      <symbol id="i-gleam" viewBox="0 0 24 24"><path d="M2 17h20M3.5 5l8.5 12 8-12m-5.5 1L20 5l.6 5.3M6 20h12"/></symbol>
      <symbol id="i-force" viewBox="0 0 24 24"><circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="11" ry="4.7" transform="rotate(45 12 12)"/><ellipse cx="12" cy="12" rx="11" ry="4.7" transform="rotate(-45 12 12)"/></symbol>
    </defs></svg>`;

const text = {
  title: '水滴 · 四维观测台｜三体档案',
  description: '在深空中观察《三体》的水滴探测器。旋转、剖视、拆解并单独查看六组部件。内部结构为同人推演。',
  icon,
  dossier: '探测器档案',
  eyebrow: '三体探测器',
  name: '水滴',
  english: 'DROPLET',
  facts: [
    { icon: 'length', label: '全长', value: '3.5', unit: 'm' },
    { icon: 'temp', label: '表面温度', value: '0', unit: 'K' },
    { icon: 'gleam', label: '光反射率', value: '≈100', unit: '%' }
  ],
  archive: '水滴',
  directoryNote: '内部形态为同人推演',
  partWord: '部件',
  canvas: {
    whole: '三维水滴，拖动旋转，点击或按回车拆解',
    inside: '水滴内部三维结构，点击选择部件'
  },
  hint: { whole: '点击水滴拆解', inside: '点击部件查看' },
  // The shell's effect switch is "field interrupted"; the droplet starts with the field on.
  effect: {
    label: '强互作用力场',
    tipOff: '关闭力场，观察失效的水滴',
    tipOn: '恢复力场与镜面',
    notifyOn: '力场中断，外壳变回普通金属。',
    notifyOff: '力场恢复，镜面重新闭合。'
  },
  about: {
    paragraphs: [
      '拖动水滴旋转，滚轮或双指缩放。轻点镜面，六组部件会沿轴线分离。点选任一部件，即可查看细节。',
      '在「四维剖视」里拖动滑块，可穿过镜面观察内部。关闭强互作用力场，可以看到水滴失去镜面的样子。'
    ],
    credit: '依据刘慈欣《三体Ⅱ·黑暗森林》《三体Ⅲ·死神永生》中的描写创作。水滴长 3.5 米，圆头尖尾，全封闭。曲线、内部布置与拆解方式为同人推演，不是原著工程图。'
  },
  sky: `<img id="sky" alt="" src="${PLATE}" draggable="false">\n    ${symbols}`
};

// The shell redraws on visibilitychange; it is the only way to ask it for a frame.
const redraw = () => document.dispatchEvent(new Event('visibilitychange'));

function createProbe() {
  const image = typeof document === 'undefined' ? null : document.getElementById('sky');
  let env = null;
  if (image) {
    env = new Texture(image);
    env.wrapS = env.wrapT = RepeatWrapping;
    env.anisotropy = 4;
    if (image.complete) env.needsUpdate = true;
    else image.addEventListener('load', () => { env.needsUpdate = true; redraw(); }, { once: true });
  }
  const probe = buildProbe(env);
  return {
    ...probe,
    pose(state = {}) {
      picked = { selected: state.selected ?? -1, hover: state.hover ?? -1 };
      probe.pose({ ...state, power: 1 - (state.effect ?? 0) });
    }
  };
}

// Latest view state seen by pose(), frame() and effects(); the shell calls them
// before it draws the labels in the same frame.
let viewMode = 'whole', viewArea, viewTall = false, spread = 0, picked = { selected: -1, hover: -1 };

// Original landscape area: the shell reserves at least 240 px for the facts and
// starts at 27 % of the width, the droplet used the facts width and 25.5 %.
// Recomputed only when the shell lays out a new area, like the original.
let shellArea, ownArea;
function landscapeArea(area, mode) {
  if (area === shellArea) return ownArea;
  const stage = document.getElementById('stage');
  const w = stage.clientWidth, h = stage.clientHeight;
  const dossier = document.getElementById('dossier').getBoundingClientRect();
  const info = mode === 'whole' ? document.querySelector('.facts').offsetWidth : dossier.width;
  shellArea = area;
  ownArea = { ...area, left: Math.max(dossier.left + info + Math.min(w, h) * .027, w * .255) };
  return ownArea;
}

function frame(area, mode, tall, solo = -1, orientation) {
  const box = typeof document !== 'undefined' && !tall ? landscapeArea(area, mode) : area;
  viewMode = mode;
  viewArea = box;
  viewTall = tall;
  return {
    ...frameDroplet(box, mode, tall, solo, orientation),
    pivot: new Vector3(solo < 0 ? 0 : catalog[solo].x, 0, 0)
  };
}

const X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1);
const inverse = new Quaternion(), axis = new Vector3(), look = new Vector3(), across = new Vector3();

// In-plane screen normal of the long axis, expressed in model space.
function normal(q) {
  axis.copy(X).applyQuaternion(q);
  const len = Math.max(.01, Math.hypot(axis.x, axis.y));
  inverse.copy(q).invert();
  across.set(-axis.y / len, axis.x / len, 0).applyQuaternion(inverse);
  return len;
}

const center = new Vector3();
const exterior = [
  { id: 0, label: '全反射镜面', labelOn: '普通金属表面', side: 'left', point: new Vector3() },
  { id: 5, label: '尾部尖端', side: 'right', point: new Vector3() }
];
const surface = [{ x: -.975, turn: .46 }, { x: 1.35, turn: -.15 }];

// Exterior anchors follow the view: they sit on the silhouette facing the camera.
function aimExterior(q) {
  const len = normal(q);
  look.copy(Z).applyQuaternion(inverse);
  const facing = Math.atan2(look.y, look.z);
  surface.forEach(({ x, turn }, i) => {
    const r = radiusAt(x), theta = facing + turn;
    if (i === 1 && len < .43) exterior[i].point.copy(X).multiplyScalar(1e6).applyQuaternion(inverse);
    else exterior[i].point.set(x, r * Math.sin(theta), r * Math.cos(theta));
  });
}

// Numbered anchors alternate sides of the axis, offset along its screen normal.
function partAnchor(id, groups) {
  normal(groups[0].parent.quaternion);
  const shell = id === 0, x = shell ? -.64 : groups[id].position.x;
  const out = viewMode === 'cut' ? radiusAt(x) : shell ? .69 + spread * .92 : catalog[id].size * .5;
  const start = shell ? out - .085 : Math.min(out * .55, .19);
  return new Vector3(x, 0, 0).sub(groups[id].position).addScaledVector(across, (id % 2 === 0 ? 1 : -1) * start);
}

// Field switch: shown "on" while the shell's effect is off, with the original
// icon and the two facts that change with it.
function patchPage() {
  const field = document.getElementById('field');
  const [, temperature, reflectance] = document.querySelectorAll('.facts dd');
  field.querySelector('use').setAttribute('href', '#i-force');
  const sync = broken => {
    field.setAttribute('aria-checked', String(!broken));
    temperature.innerHTML = broken ? '<span>未知</span>' : '0 <span>K</span>';
    reflectance.innerHTML = broken ? '<span>下降</span>' : '<span>≈</span>100<span>%</span>';
  };
  field.addEventListener('click', () => sync(field.getAttribute('aria-checked') === 'true'));
  sync(false);
}

function effects(probe) {
  const illuminate = illumination(probe.root);
  let patched = false;
  return (v, { solo, time, steady, q }) => {
    if (!patched) { patchPage(); patched = true; }
    spread = v.spread;
    illuminate(probe.parts, v, solo, time);
    aimExterior(q);
    const xs = probe.parts.filter(part => part.visible).map(part => part.position.x);
    center.set((Math.min(...xs) + Math.max(...xs)) / 2, 0, 0);
    const unit = v.scale * v.zoom, cx = v.cx, cy = v.cy;
    queueMicrotask(() => relayLeaders({
      q, unit, cx, cy, tall: viewTall, area: viewArea, mode: viewMode, spread, groups: probe.parts, ...picked
    }));
    if (!steady && viewMode !== 'whole' && (solo < 0 || [1, 2, 3, 5].includes(solo))) queueMicrotask(redraw);
  };
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  anchors: { center, part: partAnchor, exterior },
  effects,
  sound: {
    tones: [[55, .54], [82.407, .24], [110.18, .13], [164.9, .067], [220.55, .043]],
    chime: [330, 440, 493.88, 554.37, 659.26, 739.99]
  },
  enterPart: 2
};

import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { foldEffects } from './effects.mjs';

// The literal key occurs only in the final page. Splitting it here prevents the
// bundled module copy from retaining a second multi-hundred-kilobyte sky plate.
const SKY_PLATE = ['SKY', 'PLATE'].join('_');

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23050b16'/%3E%3Cpath d='M33 20 13 13.5 8 15.5v9l5 2z' fill='none' stroke='%23e8f2ff' stroke-width='2.2' stroke-linejoin='round'/%3E%3Cpath d='M15 14 10 5M15 26l-5 9' stroke='%237fd3ff' stroke-width='2.2' stroke-linecap='round'/%3E%3Ccircle cx='24' cy='20' r='2.2' fill='%237fd3ff'/%3E%3C/svg%3E";

const text = {
  title: '蓝色空间号 · 深空观测台｜三体档案',
  description: '在深空中观察《三体》恒星级战舰蓝色空间号。旋转、四维剖视、拆解六组舱段，并进入四维空间看见舰内的一切。',
  icon,
  dossier: '舰船档案',
  eyebrow: '驶向深空的恒星级战舰',
  name: '蓝色空间号',
  english: 'BLUE SPACE',
  facts: [
    { icon: 'pin', label: '舰长', value: '褚岩' },
    { icon: 'length', label: '全长', value: '≈ 1.7', unit: 'km · 推演' },
    { icon: 'clock', label: '舰级', value: '恒星级' },
    { icon: 'wave', label: '空间状态', effect: true }
  ],
  archive: '蓝色空间号',
  directoryNote: '外形与舱室布局为同人推演',
  partWord: '舱段',
  canvas: {
    whole: '蓝色空间号三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '蓝色空间号内部结构，点击选择舱段'
  },
  hint: { whole: '点击舰体拆解', inside: '点击舱段查看' },
  effect: {
    label: '进入四维空间',
    tipOff: '进入四维空间',
    tipOn: '回到三维空间',
    stateOff: '三维空间',
    stateOn: '四维碎片中',
    notifyOn: '进入四维碎片：外壳不再遮挡视线，舰内每一层结构同时展现在眼前。',
    notifyOff: '离开四维碎片，回到三维空间。'
  },
  about: {
    paragraphs: [
      '拖动舰体旋转，滚轮或双指缩放。轻点舰体，舰桥、生态循环舱与通讯阵列向上抬出，推进段向舰尾退开，两翼散热板向两侧展开；点选任一舱段可单独放大查看。',
      '「四维剖视」用一个竖直剖面从右舷推向左舷，50% 时正好沿中线切开舰体。左下角的「进入四维空间」不切开任何东西：外壳化作发光的线框，舰内各层同时可见，周围浮现四维碎片的微光。这对应原著中舰员在四维碎片里“看到一切物体内部”的体验。'
    ],
    credit: '依据刘慈欣《黑暗森林》《死神永生》中的情节创作：蓝色空间号在末日战役中幸存并驶离太阳系，舰长褚岩；威慑纪元末期，它与万有引力号一同遭遇四维碎片，舰员在四维空间中能看到一切物体的内部。原著几乎没有描写它的外形、尺寸与舱室布局，本页舰体造型、尺寸与各舱段结构均为同人推演，外观为原创设计。本页为非官方同人作品。'
  },
  sky: `<img id="sky" alt="" src="${SKY_PLATE}" draggable="false">`
};

// Number anchors sit on surfaces that stay visible at the 50 % cut (z <= 0).
const partAnchors = [
  new Vector3(1.2, 0.1, -0.04),
  new Vector3(-0.15, 0.34, -0.03),
  new Vector3(0.8, 0.23, -0.02),
  new Vector3(-1.19, 0.01, -1.28),
  new Vector3(-2.1, 0.06, -0.32),
  new Vector3(-0.9, 0.5, 0)
];

function anchor(id, groups) {
  const point = partAnchors[id].clone();
  if (id === 3) {
    const port = groups[3].children.find(child => child.userData.side === -1);
    if (port) point.z += port.position.z;
  }
  return point;
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: foldEffects,
  anchors: {
    center: new Vector3(-0.2, 0.15, 0),
    part: anchor,
    exterior: [
      { id: 2, label: '前部生态循环舱', side: 'right', point: new Vector3(0.95, 0.2, 0.06) },
      { id: 3, label: '两翼散热板', side: 'left', point: new Vector3(-1.27, 0.01, 1.41) }
    ]
  },
  sound: {
    tones: [[32.7, .5], [49, .22], [65.4, .12], [98, .05]],
    wind: { freq: 180, q: .7, gain: .5 },
    chime: [329.63, 392, 493.88, 587.33, 659.25, 783.99]
  },
  enterPart: 2
};

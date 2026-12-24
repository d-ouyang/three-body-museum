import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { hibernateEffects } from './effects.mjs';
import { screenMatrix } from './components.mjs';
import { CANOPY, COOLER, PUMP, SCREEN } from './layout.mjs';

// Splitting the key prevents the bundled module from retaining a second plate.
const SKY_PLATE = ['SKY', 'PLATE'].join('_');

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23040b14'/%3E%3Cpath d='M7 22h26v3a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4z' fill='none' stroke='%23e6f2fa' stroke-width='2.4' stroke-linejoin='round'/%3E%3Cpath d='M8 22c1-6 6-9 12-9s11 3 12 9' fill='none' stroke='%23e6f2fa' stroke-width='2.2'/%3E%3Ccircle cx='27' cy='18' r='2.4' fill='%239fe6ff'/%3E%3C/svg%3E";

export const text = {
  title: '冬眠舱 · 人体冬眠观测台｜三体档案',
  description: '观察《三体》危机纪元的人体冬眠舱：旋转、四维剖视、拆解舱盖、舱体、体外循环、冷却机组、控制面板与底座，并启动冬眠程序，看舱内凝雾、读数降到零下五十度、舱盖结霜。',
  icon,
  sky: `<img id="sky" alt="" src="${SKY_PLATE}" draggable="false">`,
  dossier: '冬眠舱档案',
  eyebrow: '危机纪元 · 跨越时间的设备',
  name: '冬眠舱',
  english: 'HIBERNATION POD',
  facts: [
    { icon: 'pin', label: '调研地', value: '三亚', unit: '冬眠研究中心' },
    { icon: 'wave', label: '冬眠温度', value: '约 −50', unit: '°C' },
    { icon: 'length', label: '全套设备', value: '约三吨' },
    { icon: 'clock', label: '舱内状态', effect: true }
  ],
  archive: '冬眠舱',
  directoryNote: '舱体外形与布局为同人推演',
  partWord: '部件',
  canvas: {
    whole: '冬眠舱三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '冬眠舱内部结构，点击选择部件'
  },
  hint: { whole: '点击冬眠舱拆解', inside: '点击部件查看' },
  effect: {
    label: '进入冬眠',
    tipOff: '启动冬眠程序',
    tipOn: '终止冬眠程序',
    stateOff: '常温待命',
    stateOn: '冬眠中',
    notifyOn: '冬眠程序启动：管路中的血液换成不冻液，舱内温度缓缓降向零下五十摄氏度，雾气凝结，舱盖结霜。',
    notifyOff: '冬眠程序终止：舱内回温，霜与雾渐渐散去。'
  },
  about: {
    paragraphs: [
      '拖动冬眠舱旋转，滚轮或双指缩放。轻点模型，舱盖向上掀起，循环塔与控制面板向右、冷却机组向左、底座向下分开；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面从舱前推向舱后。剖到一半时，舱盖只剩后半个穹顶，舱壁、床垫和冬眠者的切口显示为斜线剖面，冷却机组露出压缩机与蛇形盘管。开启左下角「进入冬眠」，管路由暗红转为冰蓝，舱内雾气从床垫上升起，屏幕读数降到零下五十度左右、心跳几乎停顿，霜花从舱盖底部向上蔓延。'
    ],
    credit: '依据刘慈欣《三体》系列创作。原著设定：危机出现后冬眠技术被解禁并很快实用化；冬眠温度在零下五十摄氏度左右，血液被不冻液替代，靠体外循环维持器官微弱的活动；一个冬眠人的全套设备（冬眠舱、体外生命维持系统、冷却设备）总重约三吨。原著没有描写冬眠舱的外形与尺寸，本页的舱盖、舱体、循环塔、冷却机组、控制面板与底座的造型和布局均为同人推演。本页为非官方同人作品。'
  }
};

// Number anchors sit on surfaces that stay visible at the 50 % cut (z <= 0).
// Once a deeper cut removes an anchor the shell hides its label.
const partAnchors = [
  new Vector3(-0.1, 0.03 + CANOPY.height, 0),
  new Vector3(0.3, -0.04, 0),
  new Vector3(PUMP.columns[0][0], PUMP.high + 0.04, PUMP.columns[0][1]),
  new Vector3(COOLER.x, COOLER.top + 0.03, 0),
  new Vector3(SCREEN.post[0], 0.57, SCREEN.post[1]),
  new Vector3(-1.0, -0.6, 0)
];
export function partAnchor(id, groups) {
  const cut = groups?.[id]?.userData.cut ?? 9;
  return partAnchors[id].z > cut + 1e-6 ? null : partAnchors[id];
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: hibernateEffects,
  anchors: {
    center: new Vector3(0, -0.1, 0),
    part: partAnchor,
    exterior: [
      { id: 0, label: '透明舱盖', labelOn: '结霜的舱盖', side: 'left', point: new Vector3(-0.5, 0.24, 0.2) },
      { id: 4, label: '体温读数', labelOn: '降至零下五十度左右', side: 'right', point: new Vector3(SCREEN.size[0] / 2, 0, 0.02).applyMatrix4(screenMatrix()) }
    ]
  },
  sound: {
    tones: [[50, .4], [100, .2], [150, .08], [300, .03], [600, .012]],
    wind: { freq: 1800, q: 0.8, gain: 0.15 },
    chime: [523.25, 587.33, 659.25, 783.99, 880, 1046.5]
  },
  enterPart: 1
};

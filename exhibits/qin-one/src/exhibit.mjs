import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { computeEffects } from './effects.mjs';
import { PYRAMID, TOP } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23120c08'/%3E%3Crect x='8' y='9' width='24' height='24' fill='none' stroke='%23f2e2c4' stroke-width='2'/%3E%3Cpath d='M20 9v24M13 15h4M23 15h4M13 21h4M23 21h4M13 27h4M23 27h4' stroke='%23f2e2c4' stroke-width='1.8'/%3E%3Ccircle cx='20' cy='21' r='2.6' fill='%23ffb347'/%3E%3C/svg%3E";

export const text = {
  title: '秦一号 · 人列计算机观测台｜三体档案',
  description: '俯瞰《三体》游戏里由三千万秦军组成的人列计算机“秦一号”。旋转、四维剖视、拆解六组模块，并下令“运算开始”，看黑白旗信号像波一样在方阵中传播。',
  icon,
  dossier: '人列计算机档案',
  eyebrow: '三体游戏 · 第184号文明',
  name: '秦一号',
  english: 'QIN ONE',
  facts: [
    { icon: 'pin', label: '组建', value: '秦始皇', unit: '三千万大军' },
    { icon: 'length', label: '方阵边长', value: '6', unit: '公里' },
    { icon: 'clock', label: '运行', value: '一年零四个月' },
    { icon: 'wave', label: '运算状态', effect: true }
  ],
  archive: '秦一号',
  directoryNote: '模块位置出自原著，排布细节为同人推演',
  partWord: '模块',
  canvas: {
    whole: '秦一号人列计算机三维沙盘，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '秦一号内部结构，点击选择模块'
  },
  hint: { whole: '点击沙盘拆解', inside: '点击模块查看' },
  effect: {
    label: '运算开始',
    tipOff: '下令运算开始',
    tipOn: '令计算机待机',
    stateOff: '方阵待命',
    stateOn: '运算中',
    notifyOn: '计算机启动：总线上的轻骑兵奔驰起来，黑白旗信号从 CPU 中心一波波扩散到整块主板。',
    notifyOff: '“秦1.0”进入待机，主板上的旗浪平静下来。'
  },
  about: {
    paragraphs: [
      '拖动沙盘旋转，滚轮或双指缩放。轻点沙盘，各模块会分层升起：CPU 最高，内存、显示阵列与外存次之，金字塔向后退开，总线与主板地基留在原地；点选任一模块可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面从右向左推过整块沙盘。剖到一半时，切口正好经过总线与金字塔的中轴，夯土地基的地层、士兵队列的截面，以及金字塔底层的门廊与大殿都会露出来。开启左下角「运算开始」，塔顶四鼎燃起，总线上数据奔流，黑白旗的涟漪从 CPU 中心向外扩散。'
    ],
    credit: '依据刘慈欣《三体》第一部中三体游戏“牛顿、冯·诺伊曼、秦始皇、三日连珠”一章创作。原著里，冯·诺伊曼先用三名士兵演示与门、或门等门部件，再把三千万秦军排成边长六公里的方阵，组成人列计算机“秦一号”：中心是 CPU，外围是内存，总线贯穿阵列，最远处是外存“硬盘”，离金字塔最近的是显示阵列。白旗代表 0，黑旗代表 1。本页的阶梯金字塔造型、各模块的具体排布、士兵与人物造型均为同人推演，比例为便于观看而夸大。本页为非官方同人作品。'
  }
};

// 编号锚点都放在 x ≤ 0 一侧，剖切 50% 后仍可见；剖切更深、锚点被切掉时移出画面，由外壳隐藏。
const partAnchors = [
  new Vector3(-0.1, TOP + 0.01, PYRAMID.z - 0.06),
  new Vector3(-0.55, 0.035, -1.05),
  new Vector3(-0.3, 0.04, -0.46),
  new Vector3(-0.03, 0.006, 0.66),
  new Vector3(-0.9, 0.038, 0.32),
  new Vector3(-0.8, 0.03, 1.04)
];
export function partAnchor(id, groups) {
  const cut = groups?.[id]?.userData.cut ?? 9;
  return partAnchors[id].x > cut ? null : partAnchors[id];
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: computeEffects,
  anchors: {
    center: new Vector3(0, 0, -0.2),
    part: partAnchor,
    exterior: [
      { id: 0, label: '金字塔观礼台', labelOn: '四鼎燃起的观礼台', side: 'left', point: new Vector3(-0.2, 0.2, PYRAMID.z + 0.1) },
      { id: 2, label: 'CPU 核心区', labelOn: '旗浪最汹涌的 CPU', side: 'right', point: new Vector3(0.4, 0.03, -0.1) }
    ]
  },
  sound: {
    tones: [[41.2, .45], [61.7, .22], [82.4, .12], [123.5, .05], [164.8, .02]],
    wind: { freq: 420, q: 0.6, gain: 0.3 },
    chime: [293.66, 329.63, 392, 440, 523.25, 587.33]
  },
  enterPart: 2
};

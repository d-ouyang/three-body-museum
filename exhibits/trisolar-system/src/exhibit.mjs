import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { aloftEffects } from './effects.mjs';
import { PLINTH, SUNS, hoops } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%2308060a'/%3E%3Ccircle cx='20' cy='21' r='4' fill='none' stroke='%23e8f2ff' stroke-width='2.2'/%3E%3Ccircle cx='9' cy='11' r='3.4' fill='%23ffd890'/%3E%3Ccircle cx='31' cy='12' r='2.6' fill='%23ff9a52'/%3E%3Ccircle cx='28' cy='32' r='2' fill='%23bcd6ff'/%3E%3C/svg%3E";

export const text = {
  title: '三体星系 · 星系仪观测台｜三体档案',
  description: '一台以三体行星为原点的星系仪：三颗太阳、最后一颗行星、轨道导轨、刻度环与远征舰队航向针。旋转、四维剖视、拆解六组部件，并模拟“三日凌空”。',
  icon,
  dossier: '星系仪档案',
  eyebrow: '半人马座三星 · 星系仪',
  name: '三体星系',
  english: 'ALPHA CENTAURI',
  facts: [
    { icon: 'pin', label: '位置', value: '半人马座三星' },
    { icon: 'length', label: '距太阳系', value: '约 4', unit: '光年' },
    { icon: 'clock', label: '太阳', value: '3', unit: '颗' },
    { icon: 'wave', label: '天象', effect: true }
  ],
  archive: '三体星系',
  directoryNote: '演示仪的造型与机构为同人推演',
  partWord: '部件',
  canvas: {
    whole: '三体星系仪三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '三体星系仪内部结构，点击选择部件'
  },
  hint: { whole: '点击星系仪拆解', inside: '点击部件查看' },
  effect: {
    label: '三日凌空',
    tipOff: '模拟三日凌空',
    tipOn: '回到恒纪元',
    stateOff: '恒纪元',
    stateOn: '三日凌空',
    notifyOn: '三日凌空：三颗太阳同时逼近，绕着天空中一个看不见的原点旋转；行星地表被照得发白，大气被剥离吹散。',
    notifyOff: '三颗太阳退回远方，回到恒纪元：近处只剩一颗太阳，另外两颗化作飞星。'
  },
  about: {
    paragraphs: [
      '拖动星系仪旋转，滚轮或双指缩放。轻点模型，三颗太阳与行星向上升起，底座向下分开，舰队航向针向外滑出；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面从前向后推进：行星剖开后露出地壳、地幔与炽热的核心，太阳剖开后能看到致密的发光内核和外围稀薄的气层，黑漆底座里藏着驱动托臂的齿轮组。',
      '默认是恒纪元：只有一颗太阳在近处，另外两颗远在外侧，气层几乎看不见，只剩内核，就像三体人看到的“飞星”。开启左下角「三日凌空」，托臂收拢，三颗太阳同时显形、逼近行星，围绕一个看不见的原点缓缓旋转；行星的白昼面被照得发白，大气膨胀、被吹成一条长尾。'
    ],
    credit: '依据刘慈欣《三体》创作。原著中，三体世界位于距太阳系约四光年的半人马座三星，三颗太阳由致密灼热的内核与稀薄的外围气层构成，远离时会变成“飞星”；三体行星是被它们争夺的最后一颗行星；“三日凌空”是游戏中描写的最恐怖的灾难；首批三体舰队只能以百分之一光速航行。星系仪这件仪器本身、以行星为中心的演示方式、太阳的颜色与比例、导轨、刻度环、齿轮组与舰队造型均为同人推演，大小比例不代表真实尺度。本页为非官方同人作品。'
  }
};

// Number anchors sit where the 50 % cut (z <= 0) keeps them; anchors that a
// deeper cut removes return null so the shell hides the label.
const ring = hoops();
const lowGuide = ring.reduce((a, b) => (a.low.z < b.low.z ? a : b)).low;
const staticAnchors = [
  null,
  new Vector3(0.02, 0.11, -0.04),
  lowGuide.clone(),
  null,
  new Vector3(-0.42, PLINTH.top, -0.5),
  new Vector3(0.73, -0.46, 0.62)
];
export function partAnchor(id, groups) {
  const group = groups?.[id];
  const point = staticAnchors[id] ?? group?.userData.anchor ?? SUNS[1].rest;
  const cut = group?.userData.cut ?? 9;
  return point.z > cut + 1e-6 ? null : point.clone();
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: aloftEffects,
  anchors: {
    center: new Vector3(0, -0.2, 0),
    part: partAnchor,
    exterior: [
      { id: 1, label: '三体行星', labelOn: '大气被剥离的行星', side: 'left', point: new Vector3(-0.1, 0.16, 0.08) },
      { id: 4, label: '刻度环：恒纪元 / 乱纪元', side: 'right', point: new Vector3(0.45, PLINTH.top, 0.42) }
    ]
  },
  sound: {
    tones: [[41.2, .45], [61.7, .22], [82.4, .12], [123.5, .05], [164.8, .025]],
    wind: { freq: 900, q: 0.6, gain: 0.05 },
    chime: [329.63, 392, 440, 493.88, 587.33, 659.25]
  },
  enterPart: 1
};

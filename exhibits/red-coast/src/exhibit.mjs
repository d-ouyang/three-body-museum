import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { emissionEffects } from './effects.mjs';
import { dishPoint } from './components.mjs';
import { DISH, SITES } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23050b16'/%3E%3Cpath d='M8 17a12 12 0 0 0 24 0' fill='none' stroke='%23e8f2ff' stroke-width='3'/%3E%3Cpath d='M20 25v8M14 33h12' stroke='%23e8f2ff' stroke-width='2.4'/%3E%3Ccircle cx='20' cy='10' r='2.6' fill='%23ff5a4e'/%3E%3C/svg%3E";

const text = {
  title: '红岸基地 · 雷达峰观测台｜三体档案',
  description: '在大兴安岭雷达峰顶观察《三体》红岸基地。旋转、四维剖视、拆解六组结构并开启 25 MW 微波发射。',
  icon,
  dossier: '基地档案',
  eyebrow: '地球文明的第一声呼喊',
  name: '红岸基地',
  english: 'RED COAST',
  facts: [
    { icon: 'pin', label: '大兴安岭', value: '雷达峰' },
    { icon: 'length', label: '天线口径', value: '≈ 90', unit: 'm · 推演' },
    { icon: 'clock', label: '发射功率', value: '25', unit: 'MW' },
    { icon: 'wave', label: '系统状态', effect: true }
  ],
  archive: '红岸基地',
  directoryNote: '设备布局含同人推演',
  partWord: '部件',
  canvas: {
    whole: '红岸基地雷达峰三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '红岸基地内部结构，点击选择部件'
  },
  hint: { whole: '点击峰顶拆解', inside: '点击部件查看' },
  effect: {
    label: '25 MW 微波发射',
    tipOff: '开启 25 MW 微波发射',
    tipOn: '停止微波发射',
    stateOff: '监听待命',
    stateOn: '发射中',
    notifyOn: '25 MW 微波发射开始，天线上的红灯急剧闪烁。',
    notifyOff: '发射结束，红岸系统恢复监听。'
  },
  about: {
    paragraphs: [
      '拖动雷达峰旋转，滚轮或双指缩放。轻点峰顶，六组部件会向上分层抬起，两座建筑的屋顶随之掀开；点选任一部件可单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面会从山前推向山后，切开发射主控室与监听部，并露出山顶十几米厚的胶泥层。开启左下角「25 MW 微波发射」，天线红灯急闪，波束沿天线指向射入夜空。'
    ],
    credit: '依据刘慈欣《三体》中的描写创作。红岸基地位于大兴安岭雷达峰顶，巨型抛物面天线“占据了半个夜空”，发射功率 25 兆瓦，山顶胶泥迫使接地线沿悬崖垂下。原著未给出尺寸，天线口径、建筑与设备布局均为同人推演。本页为非官方同人作品。'
  }
};

// Number anchors sit on surfaces that stay visible at the 50 % cut (z <= 0).
const partAnchors = [
  new Vector3(1.5, -0.2, -0.3),
  dishPoint(DISH.radius * 0.62, Math.PI * 0.75),
  new Vector3(SITES.pedestal.x, 0.3, SITES.pedestal.z),
  new Vector3(SITES.control.x, SITES.control.size[1] * 0.6, -0.05),
  new Vector3(SITES.yard.x, 0.09, SITES.yard.z),
  new Vector3(SITES.listening.x, SITES.listening.size[1] * 0.6, -0.04)
];

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: emissionEffects,
  anchors: {
    center: new Vector3(0.1, 0.25, 0),
    part: id => partAnchors[id],
    exterior: [
      { id: 1, label: '巨型抛物面天线', labelOn: '发射中的抛物面天线', side: 'left', point: dishPoint(DISH.radius * 0.9, -Math.PI * 0.6) },
      { id: 3, label: '发射主控室', side: 'right', point: new Vector3(SITES.control.x + 0.1, SITES.control.size[1], SITES.control.size[2] / 2) }
    ]
  },
  sound: {
    tones: [[41, .5], [61.5, .22], [82, .12], [123, .05]],
    wind: { freq: 420, q: .6, gain: .9 },
    chime: [293.66, 392, 440, 493.88, 587.33, 659.25]
  },
  enterPart: 2
};

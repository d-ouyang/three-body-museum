import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { broadcastEffects } from './effects.mjs';
import { ANTENNA, CONTROL } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23182014'/%3E%3Crect x='6' y='16' width='28' height='8' rx='4' fill='none' stroke='%23d7eef8' stroke-width='2'/%3E%3Cpath d='M8 30h24' stroke='%237d9a62' stroke-width='2' stroke-linecap='round'/%3E%3Ccircle cx='31' cy='14' r='2.2' fill='%239ad7ef'/%3E%3C/svg%3E";

export const text = {
  title: '引力波发射台 · 地面天线观测台｜三体档案',
  description: '在华北平原上观察《三体》里地面上的引力波宇宙广播天线。旋转、四维剖视、拆解六组结构，并开启宇宙广播，看引力波环纹向外扩散。',
  icon,
  dossier: '发射台档案',
  eyebrow: '地面引力波宇宙广播天线',
  name: '引力波发射台',
  english: 'GRAVITY WAVE ANTENNA',
  facts: [
    { icon: 'length', label: '天线全长', value: '1500', unit: 'm' },
    { icon: 'clock', label: '振动弦半衰期', value: '≈ 50', unit: '年' },
    { icon: 'pin', label: '部署', value: '地面发射台' },
    { icon: 'wave', label: '广播状态', effect: true }
  ],
  archive: '引力波发射台',
  directoryNote: '支撑、基座与地下舱室含同人推演',
  partWord: '部件',
  canvas: {
    whole: '地面引力波发射台三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '引力波发射台内部结构，点击选择部件'
  },
  hint: { whole: '点击天线拆解', inside: '点击部件查看' },
  effect: {
    label: '宇宙广播',
    tipOff: '开启宇宙广播',
    tipOn: '关闭宇宙广播',
    stateOff: '待命',
    stateOn: '发射中',
    notifyOn: '宇宙广播开启：天线共振，引力波环纹向四周扩散。',
    notifyOff: '宇宙广播关闭，发射台恢复待命。'
  },
  about: {
    paragraphs: [
      '拖动发射台旋转，滚轮或双指缩放。轻点镜面圆柱，外壳会向上抬起，振动弦、支撑结构、基座、地下设施与控制中心随之分开；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面会从天线前方推向后方。剖到一半时，圆柱外壳和地层的前半被去掉，能看见中轴上的振动弦、支撑环和地下舱室；实心切口显示为斜线剖面。开启左下角「宇宙广播」，天线微微振动，环纹以天线为轴向外扩开，上方聚起一层云。'
    ],
    credit: '依据刘慈欣《三体Ⅱ·黑暗森林》与《三体Ⅲ·死神永生》创作。华北引力波天线是横放的镜面圆柱，长 1500 米，整体悬浮；引力波由简并态振动弦发出。地面发射台后来缩减并深埋。本页表现的是地面发射台，不是万有引力号——那艘船的整个舰体本身就是一座引力波天线，另有展品。模型比例、支撑结构、基座外形、地下舱室与露出地面的控制站均为同人推演，并把不同年代的特征收在一座示意发射台里。本页为非官方同人作品。'
  }
};

const partAnchors = [
  new Vector3(0, ANTENNA.y + ANTENNA.radius * 0.15, -ANTENNA.radius * 0.2),
  new Vector3(0.1, ANTENNA.y, -0.01),
  new Vector3(-0.35, ANTENNA.y + 0.08, -0.08),
  new Vector3(-0.95, 0.1, -0.05),
  new Vector3(0, -0.28, -0.08),
  new Vector3(CONTROL.x, CONTROL.y, Math.min(CONTROL.z, -0.02))
];
const OFFSTAGE = new Vector3(0, 1e5, 0);
export function partAnchor(id, groups) {
  const cut = groups?.[id]?.userData.cut ?? 9;
  return partAnchors[id].z > cut ? OFFSTAGE : partAnchors[id];
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: broadcastEffects,
  anchors: {
    center: new Vector3(0, 0.1, 0),
    part: partAnchor,
    exterior: [
      { id: 0, label: '镜面圆柱天线', labelOn: '共振中的镜面天线', side: 'left', point: new Vector3(-0.4, ANTENNA.y + ANTENNA.radius, ANTENNA.radius * 0.4) },
      { id: 5, label: '发射控制中心', side: 'right', point: new Vector3(CONTROL.x, CONTROL.y + 0.12, CONTROL.z) }
    ]
  },
  sound: {
    tones: [[32.7, .46], [49, .2], [65.4, .1], [98, .04]],
    wind: { freq: 180, q: 0.7, gain: 0.04 },
    chime: [196, 246.94, 293.66, 329.63, 392, 493.88]
  },
  enterPart: 1
};

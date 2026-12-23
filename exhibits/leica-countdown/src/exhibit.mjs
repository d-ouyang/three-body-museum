import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { developEffects } from './effects.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23120607'/%3E%3Crect x='7' y='13' width='26' height='16' rx='3' fill='none' stroke='%23f2ded8' stroke-width='2.2'/%3E%3Ccircle cx='20' cy='21' r='5' fill='none' stroke='%23f2ded8' stroke-width='2.2'/%3E%3Ccircle cx='29' cy='17' r='1.8' fill='%23ff6b52'/%3E%3C/svg%3E";

export const text = {
  title: '幽灵倒计时 · 莱卡 M2 与暗室胶卷｜三体档案',
  description: '在暗室红灯下观察《三体》中汪淼的莱卡 M2 旁轴相机、黑白胶卷条与显影用具。旋转、四维剖视、拆解五组结构，并开启显影让 1200:00:00 幽灵倒计时逐帧浮现。',
  icon,
  dossier: '暗室物证档案',
  eyebrow: '智子威慑 · 暗室物证',
  name: '幽灵倒计时',
  english: 'GHOST COUNTDOWN',
  facts: [
    { icon: 'pin', label: '器材', value: '莱卡 M2' },
    { icon: 'clock', label: '起始读数', value: '1200:00:00' },
    { icon: 'length', label: '胶卷规格', value: '36', unit: '张黑白' },
    { icon: 'wave', label: '冲洗状态', effect: true }
  ],
  archive: '幽灵倒计时',
  directoryNote: '镜头焦段、内部机件与显影罐样式为同人推演',
  partWord: '部件',
  canvas: {
    whole: '莱卡 M2 相机与黑白胶卷三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '莱卡 M2 与暗室用具结构，点击选择部件'
  },
  hint: { whole: '点击相机拆解', inside: '点击部件查看' },
  effect: {
    label: '显影',
    tipOff: '开启暗室显影',
    tipOn: '关闭暗室显影',
    stateOff: '暗室待冲',
    stateOn: '幽灵显影',
    notifyOn: '暗室显影开启：黑白胶卷逐帧浮现 1200:00:00 幽灵倒计时，快门帘同步开合。',
    notifyOff: '暗室显影关闭，胶卷回到待冲状态。'
  },
  about: {
    paragraphs: [
      '拖动模型旋转，滚轮或双指缩放。轻点展品，旁轴镜头向前脱离、内部机械快门与过片机构向上提起、黑白胶卷条与暗室显影罐向两侧分离；点选任一部件可单独放大查看。',
      '在「四维剖视」中拖动滑块，竖直剖切面会从镜头前方推向后方，剖开镜片组、机身、快门与显影罐内部卷片轴。开启左下角「显影」，暗室红光下胶卷画格会逐帧浮现自适应反差的倒计时数字（包含沿枯树树身弯曲竖排的画格），相机快门帘随之开合。'
    ],
    credit: '依据刘慈欣《三体》第 6 章《射手和农场主》创作。汪淼使用全机械手动的 1988 年产莱卡 M2 相机拍摄 36 张黑白胶卷，在壁橱改造的暗室红灯下冲洗出从 1200 小时开始的幽灵倒计时——数字会自动适应背景反差、在第 16 张沿枯树弯曲，扣上镜头盖拍摄仍会出现，且只出现在汪淼本人拍摄的照片上。镜头焦段、内部机械布局、显影罐造型与摆台构图为同人推演。本页为非官方同人作品。'
  }
};

// Anchors placed on surfaces at z <= 0 so they stay visible at 50 % slice.
const partAnchors = [
  new Vector3(-0.25, 0.28, -0.05),  // 01 机身
  new Vector3(-0.25, -0.03, 0.0),   // 02 镜头（卡口附近）
  new Vector3(-0.25, -0.02, -0.04), // 03 快门与过片机构
  new Vector3(0.95, -0.05, -0.02),  // 04 胶卷条与暗盒
  new Vector3(-1.26, 0.14, -0.08)   // 05 显影罐与放大镜
];

export function partAnchor(id, groups) {
  const cut = groups?.[id]?.userData.cut ?? 9;
  return partAnchors[id].z > cut ? null : partAnchors[id];
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: developEffects,
  anchors: {
    center: new Vector3(-0.1, -0.05, 0),
    part: partAnchor,
    exterior: [
      { id: 0, label: '莱卡 M2 机身', side: 'left', point: new Vector3(-0.55, 0.28, 0.06) },
      { id: 3, label: '黑白胶卷条', labelOn: '显影中的倒计时胶卷', side: 'right', point: new Vector3(1.18, 0.02, 0.16) }
    ]
  },
  sound: {
    tones: [[44, 0.42], [66, 0.2], [88, 0.1], [132, 0.045]],
    chime: [329.63, 392.0, 440.0, 493.88, 587.33, 659.25]
  },
  enterPart: 3
};

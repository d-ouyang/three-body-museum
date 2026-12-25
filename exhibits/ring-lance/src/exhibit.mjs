import { Vector3 } from 'three';
import { catalog, createProbe, cutFor } from './model.mjs';
import { frame } from './framing.mjs';
import { chargeEffects } from './effects.mjs';
import { CORE, RING } from './layout.mjs';

// Spell the asset token dynamically so build.mjs inlines the baked plate once.
const SKY_PLATE = ['SKY', 'PLATE'].join('_');
const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23060a12'/%3E%3Ccircle cx='19' cy='20' r='10' fill='none' stroke='%23e8f2ff' stroke-width='2.4'/%3E%3Cpath d='M5 20h30M29 20l-5-3.2M29 20l-5 3.2' fill='none' stroke='%23e8f2ff' stroke-width='2.2' stroke-linecap='round'/%3E%3Ccircle cx='19' cy='20' r='3' fill='%237fd3ff'/%3E%3C/svg%3E";

export const text = {
  title: '环矛级重巡 · 亚洲舰队观测台｜三体博物馆',
  description: '参考《三体 · 全球 3D 战舰共创计划》百强作品 NO.042（亚洲舰队，TOP 10）官方三视图，用程序化 3D 模型重制的环矛级重巡洋舰。旋转、楔形剖视、拆解六组结构，并开启光矛充能。',
  icon,
  sky: `<img id="sky" alt="" src="${SKY_PLATE}" draggable="false">`,
  dossier: '战舰档案',
  eyebrow: '亚洲舰队 · 百大战舰 NO.042',
  name: '环矛级重巡',
  english: 'RING-LANCE',
  facts: [
    { icon: 'pin', label: '所属', value: '亚洲舰队' },
    { icon: 'length', label: '百强名次', value: 'TOP 10' },
    { icon: 'clock', label: '名册编号', value: 'NO.042' },
    { icon: 'wave', label: '充能状态', effect: true }
  ],
  archive: '环矛级重巡',
  directoryNote: '据官方三视图简化重制，非原作者资产',
  partWord: '部件',
  canvas: {
    whole: '环矛级重巡三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '环矛级重巡内部结构，点击选择部件'
  },
  hint: { whole: '点击战舰拆解', inside: '点击部件查看' },
  effect: {
    label: '光矛充能',
    tipOff: '开启光矛充能',
    tipOn: '停止光矛充能',
    stateOff: '待机',
    stateOn: '充能',
    notifyOn: '光矛充能：主环节点依次点亮，能量沿三条导轨汇向矛尖并射出光束，推进喷口转为待机。',
    notifyOff: '停止充能，主环与导轨恢复待机辉光，推进喷口重新点火。'
  },
  about: {
    paragraphs: [
      '拖动战舰旋转，滚轮或双指缩放。轻点舰体，球形核心舱向上抬起，前矛主炮组向前伸出，球形贮舱群与聚合推进舱逐级后退，散热稳定翼向下脱离；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，朝向观察者的径向楔形外壳会连续掀开：主环只剩后半圈，核心球壳、前矛外壳与推进舱切面依次打开，露出内衬肋条、控制台、中央聚变火炬与推进回路。开启左下角「光矛充能」，主环二十四组节点依次点亮并沿环爬行，能量沿三条导轨汇向矛尖，先出现矛尖光团再射出光束；同时推进舱的待机蓝焰逐渐熄灭。'
    ],
    credit: '本页参考《三体 · 全球 3D 战舰共创计划》官方百强名册 NO.042（创作者 Anonymous1793155488，所属亚洲舰队，TOP 10）公开的三视图，由三体博物馆用程序化几何重新建模呈现。官方原作品与设计的版权归原作者及三体宇宙 / Tripo 所有，本页不是原作者资产，也不代表官方设定；外形、比例、分缝、舱段划分与功能均为简化重制与同人推演。本页为非官方同人作品，首发于 3body.nianan.site，仅作非商业展示。'
  }
};

// Number anchors stay on surfaces visible after the 50 % radial cut (z < 0).
const partAnchors = [
  new Vector3(0, RING.mid * Math.cos(-0.6), RING.mid * Math.sin(-0.6)),
  new Vector3(CORE.x, -0.13, -0.15),
  new Vector3(1.0, -0.075, -0.075),
  new Vector3(-0.445, 0.05, -0.15),
  new Vector3(-1.02, -0.14, -0.21),
  new Vector3(-0.5, -0.215, -0.215)
];
const OFFSTAGE = new Vector3(0, 1e5, 0);

export function partAnchor(id, groups, ctx) {
  const p = partAnchors[id];
  const cut = cutFor(ctx?.slice ?? 0);
  if (cut < 0.999) {
    const lon = p.z / Math.max(Math.hypot(p.y, p.z), 1e-5);
    if (lon > cut - 0.02) return OFFSTAGE;
  }
  return p;
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: chargeEffects,
  anchors: {
    center: new Vector3(0.25, 0, 0),
    part: partAnchor,
    exterior: [
      { id: 0, label: '中央环阵', labelOn: '充能中的中央环阵', side: 'left', point: new Vector3(0, 0.47, 0.34) },
      { id: 2, label: '前矛主炮组', labelOn: '充能中的前矛主炮组', side: 'right', point: new Vector3(1.04, 0.1, 0.07) },
      { id: 4, label: '聚合推进舱', side: 'left', point: new Vector3(-1.0, 0.18, 0.18) }
    ]
  },
  sound: {
    tones: [[41.2, .5], [61.7, .24], [82.4, .12], [123.5, .05], [164.8, .025]],
    chime: [329.63, 392, 493.88, 587.33, 659.25, 783.99]
  },
  enterPart: 2
};

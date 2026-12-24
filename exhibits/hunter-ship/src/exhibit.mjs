import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { tombEffects } from './effects.mjs';
import { CORE, faceCenter, tetraVertices } from './layout.mjs';

// Spell the asset token dynamically so the baked plate is not inlined twice.
const SKY_PLATE = ['SKY', 'PLATE'].join('_');
const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23040912'/%3E%3Cpath d='M20 7 L33 31 H7 Z' fill='none' stroke='%23e8f2ff' stroke-width='2.2'/%3E%3Cpath d='M20 7 L20 31' stroke='%23e8f2ff' stroke-width='1.4'/%3E%3Ccircle cx='20' cy='22' r='2.4' fill='%237fd3ff'/%3E%3C/svg%3E";

export const text = {
  title: '亨特号 · 四面体飞船观测台｜三体档案',
  description: '观察《死神永生》里关一帆命名的亨特号：四面体小金字塔飞船。旋转、四维剖视、拆解六组结构，并开启光墓，看它陷入降低光速的黑域。',
  icon,
  dossier: '飞船档案',
  eyebrow: 'DX3906 · 光速小飞船',
  name: '亨特号',
  english: 'HUNTER',
  facts: [
    { icon: 'pin', label: '命名', value: '关一帆' },
    { icon: 'length', label: '外形', value: '四面体' },
    { icon: 'clock', label: '驻泊', value: '蓝星同步轨道' },
    { icon: 'wave', label: '光速环境', effect: true }
  ],
  archive: '亨特号',
  directoryNote: '舱内布局与设备外形为同人推演',
  partWord: '部件',
  canvas: {
    whole: '亨特号三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '亨特号内部结构，点击选择部件'
  },
  hint: { whole: '点击飞船拆解', inside: '点击部件查看' },
  effect: {
    label: '光墓',
    tipOff: '开启光墓',
    tipOn: '关闭光墓',
    stateOff: '正常光速',
    stateOn: '低光速黑域',
    notifyOn: '光墓合拢：死线扩散成黑域，周围星光被拉成蓝红两极，飞船变成无法点亮的死船。',
    notifyOff: '光墓关闭，亨特号回到正常光速下的深空。'
  },
  about: {
    paragraphs: [
      '拖动飞船旋转，滚轮或双指缩放。轻点舰体，四片舰壳会绕棱边外翻，冬眠舱、推进器、曲率引擎、对接口与监视系统沿分层引导线展开；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面从舰体前方推向后方。剖到一半时，后半舱壳露出加强筋、管线与冷光导轨，开放的冬眠舱内可见床位和束缚结构，实心切口保留斜线与材质分层。开启左下角「光墓」，舰壳反射先衰减，黑域边缘辉光随后浮现，全景显示切换成蓝红星点，聚变尾焰最后熄灭。'
    ],
    credit: '依据刘慈欣《死神永生》创作。亨特号是关一帆停泊在蓝星同步轨道上的小型光速飞船，外形为四面体、像一座小金字塔，内部狭窄、没有装饰，四人冬眠舱占去大部分空间。它同时配备曲率驱动与聚变发动机，并带有能在低光速下运行的神经元计算机。灰星死线扩散后，DX3906 星系落入黑域；当时程心与关一帆在穿梭机里，亨特号也成了死船。原著没有描写舱内设备的具体外形与尺寸，喷管、对接环、传感器与场核均为同人推演。本页为非官方同人作品。'
  },
  sky: `<img id="sky" alt="" src="${SKY_PLATE}" draggable="false">`
};

const verts = tetraVertices(1);
const partAnchors = [
  new Vector3(0.02, 0.18, -0.02),
  new Vector3(0.16, -0.02, -0.08),
  new Vector3(0.0, -0.48, -0.12),
  new Vector3(0.0, CORE.y, -0.02),
  new Vector3(faceCenter(verts, 2)[0], faceCenter(verts, 2)[1], -0.04),
  new Vector3(verts[0][0], verts[0][1] + 0.08, -0.02)
];

export function partAnchor(id, groups) {
  const cut = groups?.[id]?.userData.cut ?? 9;
  const point = partAnchors[id];
  return point.z > cut ? null : point;
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: tombEffects,
  anchors: {
    center: new Vector3(0, 0.08, 0),
    part: partAnchor,
    exterior: [
      { id: 0, label: '四面体舰体', labelOn: '坠入光墓的舰体', side: 'right', point: new Vector3(0.38, 0.08, 0.18) },
      { id: 4, label: '穿梭机对接口', side: 'left', point: new Vector3(...faceCenter(verts, 2)) }
    ]
  },
  sound: {
    tones: [[41.2, .46], [61.7, .22], [82.4, .1], [123.5, .04]],
    wind: { freq: 180, q: 0.7, gain: 0.04 },
    chime: [349.23, 392, 440, 523.25, 587.33, 659.25]
  },
  enterPart: 1
};

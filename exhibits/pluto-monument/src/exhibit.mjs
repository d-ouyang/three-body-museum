import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { lampEffects } from './effects.mjs';
import { GROUND, MONO, MONO_CENTER, SEAT, TUNNEL } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23050810'/%3E%3Cpath d='M5 30h30' stroke='%23dfe9f7' stroke-width='2.2' stroke-linecap='round'/%3E%3Crect x='14' y='7' width='11' height='23' fill='%23000' stroke='%23dfe9f7' stroke-width='2'/%3E%3Ccircle cx='22' cy='26' r='1.8' fill='none' stroke='%23dfe9f7' stroke-width='1.2'/%3E%3Ccircle cx='31' cy='10' r='2.4' fill='%23f0c27a'/%3E%3C/svg%3E";

export const text = {
  title: '冥王星方碑 · 地球文明博物馆｜三体档案',
  description: '在冥王星的白色着陆场上观察《死神永生》里的地球文明博物馆：黑色方碑、过渡舱与坡道、刻满文字的地下隧洞和擎火炬之手的十万年灯。旋转、剖视、拆解六组结构，并点亮长明灯。',
  icon,
  dossier: '方碑档案',
  eyebrow: '人类的墓碑',
  name: '冥王星方碑',
  english: 'PLUTO MONUMENT',
  facts: [
    { icon: 'pin', label: '位置', value: '冥王星', unit: '“球”字之点' },
    { icon: 'clock', label: '设计保存', value: '一亿', unit: '年' },
    { icon: 'length', label: '守墓人', value: '罗辑' },
    { icon: 'wave', label: '十万年灯', effect: true }
  ],
  archive: '地球文明博物馆',
  directoryNote: '比例与地下布局为同人推演',
  partWord: '部件',
  canvas: {
    whole: '冥王星方碑三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '方碑与地下隧洞的内部结构，点击选择部件'
  },
  hint: { whole: '点击方碑拆解', inside: '点击部件查看' },
  effect: {
    label: '十万年灯',
    tipOff: '点亮十万年灯',
    tipOn: '熄灭十万年灯',
    stateOff: '幽暗',
    stateOn: '长明',
    notifyOn: '十万年灯点亮：方碑大门滑开，冰晶在门口闪烁；隧洞里擎火炬之手亮起，照出石壁上的刻字。',
    notifyOff: '十万年灯熄灭，方碑重新沉入冥王星的星光里。'
  },
  about: {
    paragraphs: [
      '拖动模型旋转，滚轮或双指缩放。轻点模型，方碑向上升起，地表切片随之抬起，坡道、隧洞、长明灯与座位依次向下、向前分开；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面从地表前缘推向后方。剖到一半时，方碑被从中剖开，露出碑内扁狭的过渡舱；地下的坡道与拱形隧洞也被剖开，后壁上的浮雕、刻字、擎火炬之手和守墓人的石椅都会露出来；实心结构的切口显示为斜线剖面。开启左下角「十万年灯」，方碑大门滑开、冰晶飘出，冰原上星光闪烁，隧洞里的长明灯把刻字照亮。'
    ],
    credit: '依据刘慈欣《死神永生》创作。掩体纪元，太阳系联邦在冥王星建造了对外称为“地球文明博物馆”的设施，由罗辑任委员会主席；它的使命是把人类文明的信息保存一亿年，研究的结论是“把字刻在石头上”。罗辑说，这里不是博物馆，而是人类的墓碑。原著写到了“地球文明”巨字、白色着陆场与放射状箭头、黑色方碑与手动转轮、过渡舱、四十五度坡道、刻字隧洞和擎火炬之手的灯，但没有给出方碑与隧洞的尺寸和具体布局；本页的比例、截面、灯的数量与守墓人的座位均为同人推演。本页为非官方同人作品。'
  }
};

// Number anchors sit on surfaces that stay visible at the 50 % cut (z <= 0).
// A deeper cut removes an anchor and its label is hidden.
const partAnchors = [
  new Vector3(MONO_CENTER, 0.85, 0),
  new Vector3(0.75, GROUND.top, -0.35),
  new Vector3(-0.6, -0.34, -0.06),
  new Vector3(0.25, -0.66, -TUNNEL.inner),
  new Vector3(0.4, -0.5, -0.145),
  new Vector3((SEAT.x[0] + SEAT.x[1]) / 2, TUNNEL.floor + 0.12, SEAT.z + 0.03)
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
  effects: lampEffects,
  anchors: {
    center: new Vector3(0.1, -0.1, 0),
    part: partAnchor,
    exterior: [
      { id: 0, label: '黑色方碑', labelOn: '大门滑开的方碑', side: 'left', point: new Vector3(MONO.x[0] + 0.05, 0.9, MONO.z[1]) },
      { id: 1, label: '“球”字之点 · 着陆场', side: 'right', point: new Vector3(1.2, GROUND.top, 0.45) }
    ]
  },
  sound: {
    tones: [[32.7, .45], [49, .2], [65.4, .1], [98, .04], [130.8, .02]],
    chime: [329.63, 392, 440, 493.88, 587.33, 659.25]
  },
  enterPart: 3
};

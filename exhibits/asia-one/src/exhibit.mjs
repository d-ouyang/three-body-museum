import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { sunEffects } from './effects.mjs';
import { HULL, NORTH, PORT } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23040914'/%3E%3Cpath d='M9 14h22M9 26h22' stroke='%23e8f2ff' stroke-width='2.4' stroke-linecap='round'/%3E%3Cellipse cx='9' cy='20' rx='3' ry='6' fill='none' stroke='%23e8f2ff' stroke-width='2.2'/%3E%3Cellipse cx='31' cy='20' rx='3' ry='6' fill='none' stroke='%23e8f2ff' stroke-width='2.2'/%3E%3Ccircle cx='20' cy='20' r='2.6' fill='%23ffc46b'/%3E%3C/svg%3E";

export const text = {
  title: '亚洲一号 · 圆筒太空城观测台｜三体档案',
  description: '观察《死神永生》里藏在木星背面的圆筒形太空城亚洲一号。旋转、四维剖视、拆解六组结构，点亮中轴的人造太阳，看内壁城市经历白昼、黄昏与灯海初上的夜晚。',
  icon,
  dossier: '太空城档案',
  eyebrow: '掩体纪元 · 木星背面的圆筒太空城',
  name: '亚洲一号',
  english: 'ASIA ONE',
  facts: [
    { icon: 'pin', label: '位置', value: '木星背面' },
    { icon: 'length', label: '长 × 直径', value: '45 × 8', unit: '千米' },
    { icon: 'clock', label: '昼夜', value: '24', unit: '小时' },
    { icon: 'wave', label: '人造太阳', effect: true }
  ],
  archive: '亚洲一号',
  directoryNote: '尺寸依原著，结构细节为同人推演',
  partWord: '部件',
  canvas: {
    whole: '亚洲一号太空城三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '亚洲一号内部结构，点击选择部件'
  },
  hint: { whole: '点击太空城拆解', inside: '点击部件查看' },
  effect: {
    label: '人造太阳',
    tipOff: '点亮人造太阳',
    tipOn: '熄灭人造太阳',
    stateOff: '尚未点亮',
    stateOn: '昼夜运转',
    notifyOn: '人造太阳点亮：圆筒缓缓旋转，内壁城市依次经历白昼、橘红的黄昏和灯海初上的夜晚。',
    notifyOff: '人造太阳熄灭，圆筒停止旋转。'
  },
  about: {
    paragraphs: [
      '拖动太空城旋转，滚轮或双指缩放。轻点太空城，舱壁向上抬起、人造太阳向下移出，北端圆盘与太空港、南端推进器沿长轴分开；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面从圆筒前方推向后方。剖到一半时，前半圈舱壁连同城市被切开，能看到铺满后半圈内壁的街区和悬在中轴上的三个太阳；实心结构的切口显示为斜线剖面。开启左下角「人造太阳」，太阳亮起，圆筒缓缓旋转，城市在昼夜之间轮转，入夜后亮起万家灯火，中轴浮现白色云轴，南端推进器不时点火做位置维持。'
    ],
    credit: '依据刘慈欣《死神永生》创作。亚洲一号是掩体工程最早建成的太空城之一，位于木星背面的阴影中，长四十五千米、直径八千米，靠旋转模拟重力，中轴上悬着三个核聚变人造太阳，北端是出入口与太空港，南端是城市推进器。原著没有写舱壁结构、街区布局、电梯辐条数量和推进器造型，这些以及太空艇的大小均为同人推演，模型中的舱壁厚度与太空艇也作了示意放大。本页为非官方同人作品。'
  }
};

// Number anchors sit on surfaces that stay visible at the 50 % cut (z <= 0):
// the hull section edge, the far inner wall, the top of the middle sun, the
// cut faces of both end caps and the spaceport deck. Once a deeper cut removes
// an anchor the shell hides that number.
const partAnchors = [
  new Vector3(-1.55, (HULL.inner + HULL.outer) / 2, 0),
  new Vector3(0.55, -0.2, -0.3),
  new Vector3(0, 0.066, 0),
  new Vector3((NORTH.inner + NORTH.outer) / 2, 0.3, 0),
  new Vector3(PORT.top + 0.002, 0.16, -0.12),
  new Vector3(-2.5, 0.148, 0)
];
export function partAnchor(id, groups) {
  const cut = groups?.[id]?.userData.cut ?? 9;
  if (cut < -8) return null;
  return partAnchors[id].z > cut + 1e-6 ? null : partAnchors[id];
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: sunEffects,
  anchors: {
    center: new Vector3(0, 0, 0),
    part: partAnchor,
    exterior: [
      { id: 0, label: '旋转圆筒', labelOn: '缓缓旋转的圆筒', side: 'left', point: new Vector3(-1.2, HULL.outer * 0.8, HULL.outer * 0.6) },
      { id: 4, label: '北端太空港', side: 'right', point: new Vector3(PORT.top, 0.12, 0.16) }
    ]
  },
  sound: {
    tones: [[41.2, .5], [61.7, .22], [82.4, .12], [123.5, .05], [164.8, .02]],
    wind: { freq: 320, q: 0.6, gain: 0.3 },
    chime: [349.23, 392, 440, 523.25, 587.33, 698.46]
  },
  enterPart: 1
};

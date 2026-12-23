import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { siegeEffects } from './effects.mjs';
import { CITY, COIL, polar, SCULPT } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23040914'/%3E%3Ccircle cx='20' cy='20' r='12' fill='none' stroke='%23e8f2ff' stroke-width='2.4'/%3E%3Ccircle cx='20' cy='20' r='4' fill='none' stroke='%23e8f2ff' stroke-width='2'/%3E%3Cpath d='M20 8v4M20 28v4M8 20h4M28 20h4M11.5 11.5l2.8 2.8M25.7 25.7l2.8 2.8M11.5 28.5l2.8-2.8M25.7 14.3l2.8-2.8' stroke='%23e8f2ff' stroke-width='1.8'/%3E%3Ccircle cx='31' cy='12' r='2.2' fill='%23f0b45a'/%3E%3C/svg%3E";

export const text = {
  title: '星环城 · 轮辐太空城观测台｜三体档案',
  description: '观察《死神永生》里星环集团的轮辐形太空城。旋转、四维剖视、拆解六组结构，并开启封锁，看联邦舰队的光点环绕城市。',
  icon,
  dossier: '太空城档案',
  eyebrow: '掩体纪元 · 星环集团的科学城',
  name: '星环城',
  english: 'HALO CITY',
  facts: [
    { icon: 'pin', label: '位置', value: '木星 L2' },
    { icon: 'length', label: '辐条', value: '8', unit: '千米' },
    { icon: 'clock', label: '封锁', value: '两周' },
    { icon: 'wave', label: '城市状态', effect: true }
  ],
  archive: '星环城',
  directoryNote: '城市比例与建筑布局为同人推演',
  partWord: '部件',
  canvas: {
    whole: '星环城三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '星环城内部结构，点击选择部件'
  },
  hint: { whole: '点击城市拆解', inside: '点击部件查看' },
  effect: {
    label: '封锁',
    tipOff: '开启联邦封锁',
    tipOn: '解除封锁示意',
    stateOff: '尚未合围',
    stateOn: '舰队合围',
    notifyOn: '封锁开始：二十多艘恒星级战舰的光点环绕星环城，城市防御灯亮起。',
    notifyOff: '封锁示意关闭，城市回到被围前的静默星野。'
  },
  about: {
    paragraphs: [
      '拖动城市旋转，滚轮或双指缩放。轻点城市，环形隧道、街区、雕塑、加速器线圈、轴心港与武器库会沿各自方向分开；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面从城市前方推向后方。剖到一半时，前半侧隧道被切开，能看到草坪、白色科学院、蓝色工程院和希腊废墟；实心结构的切口显示为斜线剖面。开启左下角「封锁」，联邦舰队的光点环绕城市，防御灯亮起。'
    ],
    credit: '依据刘慈欣《死神永生》创作。星环城是星环集团建在木星保护范围边缘第二拉格朗日点的太空科学城，采用轮辐构型；从轴心经长达八千米的辐条进入长达三十多千米的环形隧道。附近的环日加速器由三千二百个线圈组成，单个线圈直径约二百米。请注意区分：星环号是星环集团的曲率飞船，曲率驱动实验平台另作展出，本件只表现城市、加速器线圈、雕塑、武器库与封锁。原著没有写城市直径、辐条数量和建筑布局，这些均为同人推演；模型中加速器只示意三个线圈，间距也经过压缩。本页为非官方同人作品。'
  }
};

const [sx, sy] = polar(SCULPT.angle, SCULPT.radius);
const partAnchors = [
  new Vector3(CITY.R, 0.02, -0.02),
  new Vector3(-0.2, -(CITY.R + 0.08), -0.06),
  new Vector3(sx, sy, SCULPT.z + 0.04),
  new Vector3(COIL.origin[0] - COIL.gap, COIL.origin[1], COIL.origin[2] - 0.02),
  new Vector3(0.04, 0.04, -0.02),
  new Vector3(...polar(3.55, CITY.R + 0.04, -0.05))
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
  effects: siegeEffects,
  anchors: {
    center: new Vector3(-0.3, 0.05, 0),
    part: partAnchor,
    exterior: [
      { id: 0, label: '轮辐形城市环', labelOn: '防御灯亮起的城市环', side: 'right', point: new Vector3(CITY.R + CITY.tube, 0.1, 0.08) },
      { id: 3, label: '环日加速器线圈', side: 'left', point: new Vector3(COIL.origin[0], COIL.origin[1] + COIL.r, COIL.origin[2]) }
    ]
  },
  sound: {
    tones: [[38.9, .48], [58.3, .22], [77.8, .1], [116.5, .04], [155.6, .02]],
    wind: { freq: 280, q: 0.55, gain: 0.26 },
    chime: [329.63, 392, 440, 493.88, 587.33, 659.25]
  },
  enterPart: 1
};

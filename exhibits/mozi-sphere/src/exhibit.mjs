import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { sunEffects } from './effects.mjs';
import { LAMP_DIR, TABLE, rollerCentre } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%230c0a10'/%3E%3Ccircle cx='20' cy='17' r='11' fill='none' stroke='%23e9a66a' stroke-width='2.4'/%3E%3Cpath d='M9 17h22M20 6c-5 6-5 16 0 22' stroke='%23e9a66a' stroke-width='1.4' fill='none'/%3E%3Cpath d='M11 34l4-6m14 6l-4-6M9 34h22' stroke='%23e9a66a' stroke-width='2' stroke-linecap='round'/%3E%3Ccircle cx='16' cy='13' r='2' fill='%23a8ffcc'/%3E%3C/svg%3E";

export const text = {
  title: '墨子的宇宙铜球 · 宇宙机器观测台｜三体档案',
  description: '在三体游戏第141号文明的观星台上，观察墨子按双层球壳理论造出的宇宙机器大铜球。旋转、四维剖视、拆解六组结构，并点燃球内的冷光“太阳”。',
  icon,
  dossier: '宇宙机器档案',
  eyebrow: '三体游戏 · 第141号文明',
  name: '墨子的宇宙铜球',
  english: "MOZI'S COSMOS",
  facts: [
    { icon: 'pin', label: '所在', value: '观星台' },
    { icon: 'length', label: '直径', value: '约 2', unit: '米' },
    { icon: 'clock', label: '预言', value: '四年', unit: '恒纪元' },
    { icon: 'wave', label: '光源', effect: true }
  ],
  archive: '宇宙机器',
  directoryNote: '机械细部与人物比例为同人推演',
  partWord: '部件',
  canvas: {
    whole: '墨子宇宙铜球三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '宇宙铜球内部结构，点击选择部件'
  },
  hint: { whole: '点击铜球拆解', inside: '点击部件查看' },
  effect: {
    label: '点燃太阳',
    tipOff: '点亮球内冷光源',
    tipOn: '熄灭球内冷光源',
    stateOff: '冷光熄灭',
    stateOn: '太阳点燃',
    notifyOn: '太阳点燃：外壳内壁的冷光带先亮起，继而星孔透光、内壁泛起冷色反光；萤火冷光照亮齿轮与滑轮架，铜球缓缓转动、收缩。',
    notifyOff: '冷光熄灭，宇宙机器停止运转。'
  },
  about: {
    paragraphs: [
      '拖动铜球旋转，滚轮或双指缩放。轻点模型进入拆解：铜质外壳移到左侧，冷光源从外壳内壁取出，记录员滑轮架移到右侧，齿轮托架与方坑向下分开；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面从铜球前方推向后方。剖到一半时，铜壳与石膏内壳呈现各自材质的实心断面，发光刀口标出切缘；外壳内壁可见加强筋与冷光带，也能看到夹层、星孔和球心的记录员。开启左下角「点燃太阳」，内壁光带先亮，继而星孔透出一道道光束汇向球心，内壁反光与“太阳”光斑增强，周围泛起“晴空”的蓝光；冷光同时照亮齿轮与滑轮架，铜球筋缝透光，机器缓缓运转。'
    ],
    credit: '依据刘慈欣《三体》第一部“三体、墨子、烈焰”一章创作。原著中，汪淼在三体游戏第141号文明的观星台上见到墨子的宇宙机器：直径两米左右的大铜球由许多齿轮托举转动，下方方坑里有人推动转盘；铜球有内外两层壳，内壳是半透明石膏球层，外壳内壁装着萤火虫荧光材料制成的冷光源，记录员站在带滑轮的架子上保持在球心，据此编写万年历。墨子预言的四年恒纪元只持续了十七天，第141号文明毁于巨日的烈焰。星孔分布、齿轮与机架构造、光源位置、方坑形制等细部均为同人推演，人物为示意小人。本页为非官方同人作品。'
  }
};

// Anchors sit on surfaces that stay visible at the 50 % cut (z <= 0); the
// turning shell, plaster and lamp anchors follow their mesh's motion.
const partAnchors = [
  new Vector3(-0.73, 0.68, -0.02).setLength(0.978),
  new Vector3(0.58, 0.48, -0.02).setLength(0.765),
  LAMP_DIR.clone().multiplyScalar(0.9),
  rollerCentre(-Math.PI / 4).add(new Vector3(0, 0.22, 0)),
  new Vector3(-0.056, 0.05, -0.02),
  new Vector3(0.5, TABLE.y, -0.4)
];
const anchor = new Vector3();
export function partAnchor(id, groups) {
  const point = anchor.copy(partAnchors[id]);
  const mesh = groups?.[id]?.userData.pieces?.[0];
  if (mesh && id < 3) point.applyMatrix4(mesh.matrix);
  const cut = groups?.[id]?.userData.cut ?? 9;
  return point.z > cut + 0.02 ? null : point.clone();
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: sunEffects,
  anchors: {
    center: new Vector3(0, -0.6, 0),
    part: partAnchor,
    exterior: [
      { id: 0, label: '铜质外壳', labelOn: '透出冷光的铜球', side: 'right', point: new Vector3(0.62, 0.42, 0.66) },
      { id: 3, label: '齿轮托架', side: 'left', point: rollerCentre(Math.PI * 0.75).add(new Vector3(0, 0.15, 0)) }
    ]
  },
  sound: {
    tones: [[41.2, .4], [61.7, .2], [82.4, .1], [123.5, .04]],
    wind: { freq: 520, q: 0.6, gain: 0.05 },
    chime: [329.63, 392, 440, 523.25, 587.33, 659.25]
  },
  enterPart: 1
};

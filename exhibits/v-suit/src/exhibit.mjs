import { Vector3 } from 'three';
import { catalog, createProbe, cutFor } from './model.mjs';
import { frame } from './framing.mjs';
import { gameEffects } from './effects.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23090608'/%3E%3Cpath d='M9 19a11 11 0 0 1 22 0v4H9z' fill='none' stroke='%23e8f2ff' stroke-width='2.4' stroke-linejoin='round'/%3E%3Cpath d='M10 20h20' stroke='%23ff9a5c' stroke-width='3' stroke-linecap='round'/%3E%3Cpath d='M14 27v6M26 27v6M14 30h12' stroke='%23e8f2ff' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E";

export const text = {
  title: 'V装具 · 全视角头盔与感应服｜三体档案',
  description: '在展台上观察《三体》中汪淼登录三体游戏所用的V装具：全视角显示头盔与感应服。旋转、四维剖视、拆解六组部件，并「进入游戏」点亮面罩里的三颗太阳。',
  icon,
  dossier: '装具档案',
  eyebrow: '《三体》游戏专用体感装具',
  name: 'V装具',
  english: 'V-SUIT',
  facts: [
    { icon: 'pin', label: '构成', value: '头盔 + 感应服' },
    { icon: 'wave', label: '体感', value: '击打 · 冷热 · 风雪' },
    { icon: 'clock', label: '登录', value: '《三体》' },
    { icon: 'wave', label: '游戏状态', effect: true }
  ],
  archive: 'V装具',
  directoryNote: '分件与外形为同人推演',
  partWord: '部件',
  canvas: {
    whole: 'V装具三维模型，穿在展示人台上，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: 'V装具内部结构，点击选择部件'
  },
  hint: { whole: '点击装具拆解', inside: '点击部件查看' },
  effect: {
    label: '进入游戏',
    tipOff: '戴上头盔，进入《三体》',
    tipOn: '退出游戏',
    stateOff: '待机',
    stateOn: '游戏中',
    notifyOn: '进入游戏：面罩亮起，乱纪元的天空里三颗太阳游移不定；感应点阵从胸口开始依次点亮，压缩机启动。',
    notifyOff: '已退出游戏，V装具回到待机。'
  },
  about: {
    paragraphs: [
      '拖动装具旋转，滚轮或双指缩放。轻点模型，头盔向上升起，上衣与手套移到左侧，背包与护腿移到右侧，只留下人台与主机；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面会从人台的右侧推向左侧。剖到一半时正好沿身体中线剖开：能看到面罩内侧那一圈显示层、上衣与背包贴合的方式，感应服、护腿与人台的切口显示为斜线剖面。开启左下角「进入游戏」，面罩里出现三颗太阳游移的乱纪元天空，感应点阵从胸口向四肢依次亮起，液冷管与线缆里流过脉冲，背包的风扇转动起来。'
    ],
    credit: '依据刘慈欣《三体》创作。原著中，V装具是在游戏玩家中流行的体感装备，由一个全视角显示头盔和一套感应服构成；感应服能让人感到击打、刀刺、火烧、酷热与严寒，里面的压缩机启动时会带来逼人的寒气。《三体》游戏只支持以V装具登录，汪淼正是穿着它见到了周文王、墨子与人列计算机。原著没有描写V装具的外形与尺寸，本页的头盔造型、感应点阵、背包、手套、护腿与人台展陈均为同人推演。本页为非官方同人作品。'
  }
};

// Number anchors for the whole and apart views sit on the front; in the cut
// view they move onto the midline section, and an anchor the current cut has
// removed (-x > cut) is hidden.
const front = [
  new Vector3(0.1, 0.79, 0.17),
  new Vector3(0.08, 0.08, 0.14),
  new Vector3(0.13, 0.36, -0.24),
  new Vector3(0.362, -0.2, 0.06),
  new Vector3(0.12, -0.72, 0.07),
  new Vector3(0.58, -0.72, -0.22)
];
const inside = [
  [new Vector3(0.01, 0.9, 0.06)],
  [new Vector3(0.01, -0.05, 0.13)],
  [new Vector3(0.01, 0.4, -0.31)],
  [new Vector3(0.327, -0.24, 0.05)],
  [new Vector3(0.11, -0.72, 0.07)],
  [new Vector3(0.01, 0.3, 0.02), new Vector3(0.58, -0.72, -0.22)]
];
export function partAnchor(id, groups, { mode, slice = 0 } = {}) {
  const cut = groups?.[id]?.userData.cut ?? cutFor(slice);
  const kept = point => -point.x <= cut;
  if (mode !== 'cut' && cut > 8) return front[id];
  return inside[id].find(kept) ?? null;
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: gameEffects,
  anchors: {
    center: new Vector3(0, 0.05, 0),
    part: partAnchor,
    exterior: [
      { id: 0, label: '全视角显示头盔', labelOn: '面罩里的三体世界', side: 'left', point: new Vector3(-0.06, 0.8, 0.19) },
      { id: 1, label: '感应服点阵', labelOn: '感应点阵依次点亮', side: 'right', point: new Vector3(0.12, 0.04, 0.14) }
    ]
  },
  sound: {
    tones: [[49, .42], [73.4, .2], [98, .1], [146.8, .05], [196, .025]],
    wind: { freq: 900, q: 0.7, gain: 0.05 },
    chime: [329.63, 392, 440, 493.88, 587.33, 659.25]
  },
  enterPart: 1
};

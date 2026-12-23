import { Vector3 } from 'three';
import { catalog, createProbe, cutFor } from './model.mjs';
import { frame } from './framing.mjs';
import { observeEffects } from './effects.mjs';
import { BAY, MIRROR, PANEL, SCREEN, SHADE, TUBE } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23040914'/%3E%3Crect x='8' y='16' width='22' height='8' rx='2' fill='none' stroke='%23e8f2ff' stroke-width='2.2'/%3E%3Cpath d='M30 14v12' stroke='%23e8f2ff' stroke-width='2.2'/%3E%3Cpath d='M6 20h4' stroke='%239ad4ff' stroke-width='2'/%3E%3Cpath d='M14 28v6M24 28v6' stroke='%23e8f2ff' stroke-width='1.8'/%3E%3Ccircle cx='33' cy='12' r='2.2' fill='%23f0c27a'/%3E%3C/svg%3E";

export const text = {
  title: '哈勃二号 · 太空望远镜观测台｜三体档案',
  description: '在危机纪元观察哈勃二号空间望远镜：遮光罩、主镜筒、组合主镜、仪器舱、太阳能帆板与观测成像屏。旋转、四维剖视、拆解六组结构，并开启观测，看成像屏上出现舰队航迹。',
  icon,
  dossier: '望远镜档案',
  eyebrow: '看见刷子的太空望远镜',
  name: '哈勃二号',
  english: 'HUBBLE II',
  facts: [
    { icon: 'pin', label: '装配', value: '近地轨道' },
    { icon: 'length', label: '主镜口径', value: '21', unit: '米' },
    { icon: 'clock', label: '指向', value: '三体世界' },
    { icon: 'wave', label: '观测状态', effect: true }
  ],
  archive: '哈勃二号',
  directoryNote: '遮光罩、帆板与成像屏外形为同人推演',
  partWord: '部件',
  canvas: {
    whole: '哈勃二号三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '哈勃二号内部结构，点击选择部件'
  },
  hint: { whole: '点击望远镜拆解', inside: '点击部件查看' },
  effect: {
    label: '观测舰队',
    tipOff: '把镜筒对准三体方向',
    tipOn: '结束本次观测',
    stateOff: '测试待机',
    stateOn: '正在观测',
    notifyOn: '镜筒对准远方：成像屏放大三体恒星附近的暗痕，尘埃里拖出约一千根刷子状航迹。',
    notifyOff: '观测结束，成像屏回到待机星场。'
  },
  about: {
    paragraphs: [
      '拖动望远镜旋转，滚轮或双指缩放。轻点镜筒，遮光罩向前分开，组合主镜向上抽出，仪器舱退到后方，帆板与成像屏各自移开；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面从镜筒前方推向后方。剖到一半时，厚壁镜筒露出挡光环与组合主镜的切口，仪器舱里的机柜也会露出来；实心结构的切口显示为斜线剖面。开启左下角「观测舰队」，遮光罩口沿亮起，一道瞄准光束指向远方，成像屏上三团恒星光晕旁浮现刷子状航迹。在系统设置了“减少动态效果”时，光束与航迹保持静止。'
    ],
    credit: '依据刘慈欣《黑暗森林》创作。哈勃二号是哈勃空间望远镜的第二代：主镜直径扩大到二十一米，观测能力提高了五十倍；镜片在地面制造，经多次发射后在轨道上装配成整镜，外形是直径二十多米、长上百米的圆柱体。危机纪元初它被军方征用。林格等人本以为它绝不可能看见三体行星或舰队本身，测试期却在三颗恒星附近拍到不规则暗痕——舰队高速穿过星际尘埃留下的航迹，约有一千根，被人称作“刷子”。原著没有描写遮光罩、太阳能帆板、仪器舱内部或展台上的独立成像屏，这些均为同人推演；模型也压缩了镜筒的长径比。本页为非官方同人作品。'
  }
};

const partAnchors = [
  new Vector3(SHADE.fore - 0.06, SHADE.rOut * 0.2, -SHADE.rOut * 0.55),
  new Vector3(0.1, TUBE.rOut * 0.15, -TUBE.rOut * 0.7),
  new Vector3(MIRROR.x, 0.04, -MIRROR.r * 0.55),
  new Vector3((BAY.aft + BAY.fore) / 2, 0.04, -BAY.r * 0.55),
  new Vector3(PANEL.x, PANEL.outer * 0.55, -0.02),
  new Vector3(SCREEN.cx, SCREEN.cy, SCREEN.cz - 0.02)
];

export function partAnchor(id, groups, { slice = 0 } = {}) {
  const cut = groups?.[id]?.userData.cut ?? cutFor(slice);
  return partAnchors[id].z <= cut ? partAnchors[id] : null;
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: observeEffects,
  anchors: {
    center: new Vector3(0.05, -0.12, 0),
    part: partAnchor,
    exterior: [
      { id: 1, label: '主镜筒', labelOn: '对准远方的主镜筒', side: 'left', point: new Vector3(0.2, TUBE.rOut, 0.04) },
      { id: 5, label: '观测成像屏', labelOn: '刷子状航迹', side: 'right', point: new Vector3(SCREEN.cx + SCREEN.w * 0.4, SCREEN.cy, SCREEN.cz) }
    ]
  },
  sound: {
    tones: [[41.2, .42], [61.7, .2], [82.4, .1], [123.5, .04]],
    chime: [349.23, 392, 440, 523.25, 587.33, 659.25]
  },
  enterPart: 2
};

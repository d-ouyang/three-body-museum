import { Vector3 } from 'three';
import { catalog, createProbe, cutFor } from './model.mjs';
import { frame } from './framing.mjs';
import { driftEffects } from './effects.mjs';
import { BOTTLE, FISH_BALLS, ALGAE_BALLS, LANDS, OPEN, SUN } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23020406'/%3E%3Ccircle cx='20' cy='21' r='13' fill='none' stroke='%23d8f4ff' stroke-width='2.2'/%3E%3Ccircle cx='15' cy='23' r='4' fill='none' stroke='%237fd3ff' stroke-width='1.6'/%3E%3Ccircle cx='24' cy='26' r='3' fill='none' stroke='%237fd3ff' stroke-width='1.6'/%3E%3Ccircle cx='20' cy='11' r='2.6' fill='%23ffd98a'/%3E%3C/svg%3E";

export const text = {
  title: '生态球 · 小宇宙里的最后光芒｜三体档案',
  description: '在 647 号小宇宙的黑暗中观察程心留下的生态球与漂流瓶。旋转、四维剖视、拆解六组部件，并开启「漂流」看小鱼跃水、露珠飘起。',
  icon,
  dossier: '生态球档案',
  eyebrow: '647 号小宇宙里的生命',
  name: '生态球',
  english: 'ECOSPHERE',
  facts: [
    { icon: 'pin', label: '制作', value: '程心与智子' },
    { icon: 'length', label: '直径', value: '约半米' },
    { icon: 'clock', label: '留下的质量', value: '五公斤' },
    { icon: 'wave', label: '状态', effect: true }
  ],
  archive: '生态球与漂流瓶',
  directoryNote: '部件造型与布局含同人推演',
  partWord: '部件',
  canvas: {
    whole: '生态球三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '生态球内部结构，点击选择部件'
  },
  hint: { whole: '点击生态球拆解', inside: '点击部件查看' },
  effect: {
    label: '漂流',
    tipOff: '让生态球漂流',
    tipOn: '停止漂流',
    stateOff: '静置',
    stateOn: '漂流中',
    notifyOn: '漂流开启：生态球与漂流瓶在失重中缓缓旋转，小鱼游动跃水，阳光穿过水球洒下焦散。',
    notifyOff: '漂流停止，生态球回到静置状态。'
  },
  about: {
    paragraphs: [
      '拖动生态球旋转，滚轮或双指缩放。轻点生态球，玻璃球壳会分成上下两半，水球、陆地和小太阳各自散开，漂流瓶退到一旁；点选任一部件可以单独放大查看。透明的玻璃与水不会挡住点选，点到的是后面看得见的东西。',
      '在「四维剖视」里拖动滑块，竖直剖面从球体前方推向后方：玻璃壁显出一圈截面，被剖开的水球显出水面，土块与漂流瓶的金属壁显示为斜线剖面，盒里的电路板和存储核心也露了出来。开启左下角「漂流」，生态球与漂流瓶在失重中缓缓旋转，小鱼在水球里绕游，其中一条会跃到另一只水球里；小太阳洒下光束，水的焦散在陆地与水草上流动，一滴露珠离开草叶旋转着飘起。'
    ],
    credit: '依据刘慈欣《死神永生》创作。回归运动开始后，程心与关一帆决定把 647 号小宇宙的质量还给大宇宙，只留下装着文明记忆的漂流瓶；程心又请求留下五公斤——她与智子做的生态球，让这个小宇宙不至于成为没有生命的黑暗世界。原著写了透明球体、约半米的直径、顶部的小太阳、飘浮的水球、小鱼、绿藻和长着青草的两块微型陆地；玻璃半球、密封环、灯具造型、水球数量与漂流瓶的外观均为同人推演。另：更早时，在奥尔特星云外的四维碎块里，关一帆曾把随身带着的一只比拳头稍大的生态球送给“魔戒”，那是另一只生态球。本页为非官方同人作品。'
  }
};

// Number anchors on surfaces that stay visible at the 50 % cut (z <= 0), in a
// part's local frame. The shell anchor rides on the upper hemisphere.
const partAnchors = [
  new Vector3(-0.66, 0.6, -0.45),
  new Vector3(0.05, SUN.bulb[1] - 0.02, -0.065),
  new Vector3(FISH_BALLS[0].c[0] - 0.2, FISH_BALLS[0].c[1] + 0.1, FISH_BALLS[0].c[2] - 0.15),
  new Vector3(ALGAE_BALLS[1].c[0] + 0.1, ALGAE_BALLS[1].c[1] - 0.1, ALGAE_BALLS[1].c[2] + 0.15),
  new Vector3(LANDS[0].c[0] - 0.04, LANDS[0].c[1] + 0.06, LANDS[0].c[2] - 0.02),
  new Vector3(BOTTLE.c[0] - 0.05, BOTTLE.c[1] + 0.16, BOTTLE.c[2] - 0.05)
];
const test = new Vector3();

// Anchor relative to the part group's position, following its turn and scale.
// Anchors removed by the section plane hide their label.
export function partAnchor(id, groups, { spread = 0, slice = 0 } = {}) {
  const local = partAnchors[id].clone();
  const group = groups?.[id];
  if (!group) return local;
  if (id === 0) local.y += OPEN.upper * spread;
  local.multiplyScalar(group.scale.x).applyQuaternion(group.quaternion);
  if (test.copy(local).add(group.position).z > cutFor(slice) + 1e-4) return null;
  return local;
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: driftEffects,
  anchors: {
    center: new Vector3(0.25, 0, 0),
    part: partAnchor,
    exterior: [
      { id: 1, label: '小太阳', labelOn: '洒下光束的小太阳', side: 'left', point: new Vector3(-0.07, SUN.bulb[1] + 0.02, 0.06) },
      { id: 5, label: '漂流瓶', side: 'right', point: new Vector3(BOTTLE.c[0] + 0.12, BOTTLE.c[1] + 0.12, BOTTLE.c[2] + 0.1) }
    ]
  },
  sound: {
    tones: [[65.4, .34], [98, .2], [130.8, .1], [196, .04], [261.6, .02]],
    wind: { freq: 900, q: 0.6, gain: 0.025 },
    chime: [523.25, 587.33, 659.25, 783.99, 880, 1046.5]
  },
  enterPart: 2
};

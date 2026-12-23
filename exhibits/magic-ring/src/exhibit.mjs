import { Vector3 } from 'three';
import { catalog, createProbe, SHRINK } from './model.mjs';
import { frame } from './framing.mjs';
import { collapseEffects } from './effects.mjs';
import { BOAT, DEBRIS, ECHOES, ECOSPHERE, RING, WINDOWS } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23060812'/%3E%3Cellipse cx='20' cy='20' rx='13' ry='11' fill='none' stroke='%23c9955a' stroke-width='4.2'/%3E%3Cellipse cx='23' cy='20' rx='12' ry='10' fill='none' stroke='%23f4cf8a' stroke-opacity='.45' stroke-width='1'/%3E%3Ccircle cx='20' cy='21' r='1.8' fill='%238fd8ff'/%3E%3C/svg%3E";

export const text = {
  title: '魔戒 · 四维墓地观测台｜三体档案',
  description: '在四维碎块中观察《死神永生》里的“魔戒”——一座四维物体在三维中的投影。旋转、四维剖视、拆解六组展品，并开启四维坍缩，看它跌入三维、化作横贯太空的长线。',
  icon,
  dossier: '魔戒档案',
  eyebrow: '四维碎块中的四维实体',
  name: '魔戒',
  english: 'THE RING',
  facts: [
    { icon: 'pin', label: '所在', value: '四维碎块' },
    { icon: 'length', label: '三维直径', value: '80–100', unit: '千米（原著估计）' },
    { icon: 'clock', label: '自称', value: '墓地' },
    { icon: 'wave', label: '维度状态', effect: true }
  ],
  archive: '魔戒与探险队',
  directoryNote: '环箍据原著；叠影、太空艇与窗口造型为推演',
  partWord: '部件',
  canvas: {
    whole: '魔戒三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '魔戒与探险队的结构，点击选择部件'
  },
  hint: { whole: '点击魔戒拆解', inside: '点击部件查看' },
  effect: {
    label: '四维坍缩',
    tipOff: '让魔戒跌入三维',
    tipOn: '回到四维碎块',
    stateOff: '四维封闭',
    stateOn: '跌落三维',
    notifyOn: '四维坍缩：碎块边界退过魔戒，环体收缩，展开成一条横贯太空的发光长线，由蓝白转红，最后弯曲散成尘埃带。',
    notifyOff: '回到四维碎块：魔戒恢复封闭的四维形态，缓慢自转。'
  },
  about: {
    paragraphs: [
      '拖动画面旋转，滚轮或双指缩放。轻点魔戒，四维叠影沿轴向退开，太空艇、生态球与点阵窗从环心移出；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，剖面从叠影前方推向后方。剖到一半时，环箍被拦腰切开，截面显示为层层嵌套的金色环纹——用来示意“方寸之间，深不见底”的四维纵深。开启左下角「四维坍缩」，环箍收缩、叠影并拢，一条长线从环上展开，横过整个视野，由蓝白变红，再弯曲断裂成银灰色的尘埃带；碎块边缘还会闪现一些短线。'
    ],
    credit: '依据刘慈欣《死神永生》创作。“蓝色空间”号与“万有引力”号在四维碎块中用望远镜发现了“魔戒”：三维直径估计八十至一百千米，环箍直径约二十千米，封闭、不可见其内部，是人类见到的第一个四维实体。关一帆、卓文与韦斯特乘太空艇前往，以质数点阵互致问候，它自称“我是墓地”，并说不同维度之间没有黑暗森林。约二十二天后，碎块边界退过魔戒，它跌入三维，化为一条长近一个天文单位的长线，最终成为尘埃带。原著没有写太空艇与信息窗口的外形；四维叠影的排列、剖面环纹、各物的比例与位置均为同人推演。本页为非官方同人作品。'
  }
};

const OUTER = RING.radius + RING.tube;
// Lies on the inner rim at rest and on the outer rim once the hoop shrinks.
const INNER_RIM = RING.radius - RING.tube + 0.01;
const [, , deepEcho] = ECHOES;
// Model-space anchors on the side that survives a 50 % cut where possible.
// Anchors removed by the section plane return null so the shell hides them.
export function partAnchor(id, groups, { effect = 0 } = {}) {
  const s = 1 - SHRINK * effect;
  const points = [
    new Vector3(Math.cos(-1.3) * OUTER * s, Math.sin(-1.3) * OUTER * s, 0),
    new Vector3(Math.cos(0.5) * (RING.radius + deepEcho[1]) * s, Math.sin(0.5) * (RING.radius + deepEcho[1]) * s, -ECHOES[0][0] * s * (1 - 0.9 * effect)),
    new Vector3(BOAT.x, BOAT.y + 0.042, BOAT.z),
    new Vector3(WINDOWS.reply.x + 0.12, WINDOWS.reply.y + 0.05, WINDOWS.reply.z + 0.005),
    new Vector3(ECOSPHERE.x, ECOSPHERE.y + ECOSPHERE.radius, ECOSPHERE.z),
    new Vector3(DEBRIS.pyramid.x, DEBRIS.pyramid.y + 0.06, DEBRIS.pyramid.z)
  ];
  const cut = groups?.[id]?.userData.cut ?? 9;
  return points[id].z > cut ? null : points[id];
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: collapseEffects,
  anchors: {
    center: new Vector3(0, 0, 0),
    part: partAnchor,
    exterior: [
      { id: 0, label: '魔戒环箍', labelOn: '跌入三维的魔戒', side: 'left', point: new Vector3(Math.cos(2.5) * INNER_RIM, Math.sin(2.5) * INNER_RIM, 0) },
      { id: 2, label: '探险太空艇', side: 'right', point: new Vector3(BOAT.x + 0.1, BOAT.y, BOAT.z) }
    ]
  },
  sound: {
    tones: [[32.7, .5], [49, .26], [65.4, .12], [98, .05], [130.8, .02]],
    wind: { freq: 220, q: 0.7, gain: 0.05 },
    chime: [329.63, 369.99, 440, 493.88, 554.37, 659.25]
  },
  enterPart: 0
};

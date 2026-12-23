import { Vector3 } from 'three';
import { catalog, createProbe, cutFor } from './model.mjs';
import { frame } from './framing.mjs';
import { sailEffects } from './effects.mjs';
import { BAR, BOAT, CHIP, TOOLS } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%2308141c'/%3E%3Cpath d='M8 26h24' stroke='%237fd3ff' stroke-width='1.8' fill='none'/%3E%3Cpath d='M12 24 L20 12 L28 24 Z' fill='none' stroke='%23e8f2ff' stroke-width='1.8'/%3E%3Crect x='10' y='22' width='4' height='3' fill='%23f4f0e4'/%3E%3C/svg%3E";

export const text = {
  title: '香皂小船 · 浴缸里的曲率隐喻｜三体档案',
  description: '观察程心与 AA 用来读出曲率驱动的纸船实验。旋转、四维剖视、拆解六组部件，并开启「香皂入水」看表面张力把小船拉向对岸。',
  icon,
  dossier: '香皂小船档案',
  eyebrow: '童话的第二层隐喻',
  name: '香皂小船',
  english: 'SOAP BOAT',
  facts: [
    { icon: 'pin', label: '实验者', value: '程心与 AA' },
    { icon: 'wave', label: '原理', value: '表面张力差' },
    { icon: 'clock', label: '读出', value: '曲率驱动' },
    { icon: 'length', label: '航行状态', effect: true }
  ],
  archive: '香皂小船',
  directoryNote: '浴缸、纸船折法与张力示意为同人推演',
  partWord: '部件',
  canvas: {
    whole: '香皂小船三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '香皂小船各部件，点击选择部件'
  },
  hint: { whole: '点击展品拆解', inside: '点击部件查看' },
  effect: {
    label: '香皂入水',
    tipOff: '让船尾香皂入水',
    tipOn: '停止航行',
    stateOff: '静泊',
    stateOn: '驶向彼岸',
    notifyOn: '香皂入水：船尾张力下降，纸船被前方水面拉向对岸，身后留下涟漪与航迹。',
    notifyOff: '航行停止，纸船回到起点，水面重新平静。'
  },
  about: {
    paragraphs: [
      '拖动展品旋转，滚轮或双指缩放。轻点模型，纸船会升起，船尾香皂片、古董香皂和切片工具各自散开，张力示意上浮；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面从浴缸前方推向后方：搪瓷壁与水体显出截面，香皂块显示斜线剖面，纸船露出折纸内侧。开启左下角「香皂入水」，船尾那一小片香皂开始溶化，前方仍绷紧的水面把纸船拉向对岸，身后泛起涟漪与航迹。'
    ],
    credit: '依据刘慈欣《死神永生》创作。云天明的第三个童话里，露珠公主把赫尔辛根默斯肯香皂浸进饕餮海，船尾涌起泡沫，小船得以穿过死亡之海。后来 AA 从博物馆买来一块古董香皂，请程心叠了一只带篷的纸船，在船尾插上一小片香皂放进浴缸，小船自己向前驶去。两人同时读出：童话小船指向肥皂纸船，纸船再指向空间曲率驱动。原著写了浴缸、平静的水面、带篷纸船、船尾小孔与那一小片香皂；浴缸外形、纸船折法、张力箭头和展陈布局均为同人推演。本页为非官方同人作品。'
  }
};

const partAnchors = [
  new Vector3(-0.2, 0.26, -0.22),
  new Vector3(BOAT.x, BOAT.y + BOAT.hull + 0.12, -0.04),
  new Vector3(BOAT.x + CHIP.dx, 0.22, -0.02),
  new Vector3(BAR.x, BAR.y + 0.08, BAR.z),
  new Vector3(-0.1, 0.22, -0.4),
  new Vector3(TOOLS.x, 0.1, TOOLS.z)
];

export function partAnchor(id, groups, { slice = 0 } = {}) {
  const local = partAnchors[id].clone();
  const group = groups?.[id];
  if (!group) return local;
  const worldZ = local.z + group.position.z;
  if (worldZ > cutFor(slice) + 1e-4) return null;
  return local;
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: sailEffects,
  anchors: {
    center: new Vector3(0, 0.06, 0),
    part: partAnchor,
    exterior: [
      { id: 1, label: '带篷纸船', labelOn: '驶向彼岸的纸船', side: 'left', point: new Vector3(BOAT.x + 0.12, BOAT.y + 0.28, 0.1) },
      { id: 3, label: '古董香皂', side: 'right', point: new Vector3(BAR.x, BAR.y + 0.1, BAR.z) }
    ]
  },
  sound: {
    tones: [[49, .28], [73.4, .16], [98, .08], [146.8, .04], [196, .02]],
    wind: { freq: 640, q: 0.7, gain: 0.03 },
    chime: [392, 440, 523.25, 587.33, 659.25, 784]
  },
  enterPart: 1
};

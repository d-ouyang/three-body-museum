import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { alarmEffects } from './effects.mjs';
import { HALL, HOLO, SEAT, SWITCH } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%2307090d'/%3E%3Cpath d='M6 22a14 14 0 0 1 28 0' fill='none' stroke='%23e8f2ff' stroke-width='2.4' stroke-linecap='round'/%3E%3Crect x='11' y='26' width='18' height='5' rx='2.4' fill='%23ff4a3d'/%3E%3Ccircle cx='17' cy='25' r='1.3' fill='%23e8f2ff'/%3E%3Ccircle cx='21' cy='25' r='1.3' fill='%23e8f2ff'/%3E%3C/svg%3E";

export const text = {
  title: '执剑人的红色开关 · 威慑控制中心观测台｜三体档案',
  description: '走进《死神永生》中地下四十五千米的黑暗森林威慑控制中心。旋转、四维剖视、拆解六组结构，并开启“最后十分钟”：白墙变红、倒计时走秒、开关护盖缓缓开启。',
  icon,
  dossier: '控制中心档案',
  eyebrow: '执剑人 · 威慑控制中心',
  name: '红色开关',
  english: 'SWORDHOLDER',
  facts: [
    { icon: 'pin', label: '位置', value: '地下 45', unit: '千米' },
    { icon: 'clock', label: '最高警报', value: '16:17:34' },
    { icon: 'length', label: '钢门厚度', value: '一米多' },
    { icon: 'wave', label: '威慑状态', effect: true }
  ],
  archive: '威慑控制中心',
  directoryNote: '开关座、护盖与大厅比例为同人推演',
  partWord: '部件',
  canvas: {
    whole: '威慑控制中心三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '威慑控制中心内部结构，点击选择部件'
  },
  hint: { whole: '点击大厅拆解', inside: '点击部件查看' },
  effect: {
    label: '最后十分钟',
    tipOff: '进入最后十分钟',
    tipOn: '解除警报',
    stateOff: '威慑值守',
    stateOn: '最高警报',
    notifyOn: '最高警报：弧形白墙变成红色，时钟从 16:17:34 起走秒，全息按钮亮起，开关护盖缓缓开启。',
    notifyOff: '警报解除，回到交接完成后的值守时刻。'
  },
  about: {
    paragraphs: [
      '拖动模型旋转，滚轮或双指缩放。轻点大厅，黑色钢门向外滑出、弧形白墙向后退开，红色开关从开关座上升起，全息按钮浮向左上方；点选任一部件可以单独放大查看。模型揭去了顶板，并把开关与开关座大幅放大，方便看清。',
      '在「四维剖视」里拖动滑块，竖直剖面从大厅右侧推向左侧。剖到一半时正好切过钢门、开关座与红色开关的中线：一米多厚的钢门、地幔岩基与墙体的切口显示为斜线剖面，开关的空心握把里露出按键柱和电路板。开启左下角「最后十分钟」，白墙变红，时钟从 16:17:34 起走秒，下方倒数预计到达时间，警示灯闪烁，护盖缓缓掀开；开启“减少动态效果”时画面定格在警报响起的那一秒。'
    ],
    credit: '依据刘慈欣《死神永生》创作。威慑纪元62年11月28日，罗辑在地下四十五千米的威慑控制中心把引力波广播的红色开关交给程心；十几分钟后，弧形白墙变成红色，六个水滴扑向地球，程心最终把开关扔了出去，黑暗森林威慑在16:27:58终止。原著写明了钢门、半圆大厅、弧形白墙、红色开关的四个按钮与五个绿色全息数字；开关座与护盖、墙面时钟版式、警示灯、冷却管及整体比例均为同人推演。本页为非官方同人作品。'
  }
};

// Number anchors sit on surfaces left of the 50 % cut (x <= 0). Once the cut
// removes an anchor, the label is hidden instead of pointing at empty space.
const partAnchors = [
  new Vector3(-0.012, SWITCH.y + SWITCH.radius, SEAT.z + 0.07),
  new Vector3(-0.058, 0.11, SEAT.z + 0.02),
  new Vector3(HOLO.x - 0.08, HOLO.y + 0.05, HOLO.z + 0.02),
  new Vector3(-0.6, 0.3, -0.8),
  new Vector3(-0.09, 0.2, 0.117),
  new Vector3(-0.78, 0, -0.25)
];
export function partAnchor(id, groups) {
  const cut = groups?.[id]?.userData.cut ?? 9;
  return partAnchors[id].x > cut ? null : partAnchors[id];
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: alarmEffects,
  anchors: {
    center: new Vector3(0, 0.15, -0.35),
    part: partAnchor,
    exterior: [
      { id: 3, label: '弧形白墙', labelOn: '变成红色的白墙', side: 'left', point: new Vector3(-0.7, 0.32, -HALL.R * Math.sqrt(1 - 0.49)) },
      { id: 0, label: '执剑人的红色开关', labelOn: '护盖开启的红色开关', side: 'right', point: new Vector3(0.02, SWITCH.y + SWITCH.radius, SEAT.z + 0.05) }
    ]
  },
  sound: {
    tones: [[41.2, .5], [61.7, .2], [82.4, .1], [123.5, .04]],
    wind: { freq: 220, q: .6, gain: .35 },
    chime: [329.63, 392, 440, 493.88, 587.33, 659.25]
  },
  enterPart: 0
};

import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { forwardFour } from './effects.mjs';
import { BRIDGE, DRIVE, HAB, RAIL, TANK, hullRadius } from './layout.mjs';

// Spell the asset token dynamically so the baked plate is not inlined twice.
const SKY_PLATE = ['SKY', 'PLATE'].join('_');
const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23050b16'/%3E%3Cpath d='M13 20c4-4.2 13-4.2 22 0c-9 4.2-18 4.2-22 0z' fill='none' stroke='%23e8f2ff' stroke-width='2.2' stroke-linejoin='round'/%3E%3Cellipse cx='11' cy='20' rx='3' ry='9' fill='none' stroke='%23e8f2ff' stroke-width='2.2'/%3E%3Ccircle cx='5' cy='20' r='2.4' fill='%237fd3ff'/%3E%3C/svg%3E";

const text = {
  title: '自然选择号 · 深空观测台｜三体档案',
  description: '在深空中观察《三体Ⅱ·黑暗森林》中的恒星级战舰自然选择号。旋转、四维剖视、拆解六组结构，并下达“前进四”。',
  icon,
  dossier: '战舰档案',
  eyebrow: '前进四，脱离舰队',
  name: '自然选择号',
  english: 'NATURAL SELECTION',
  facts: [
    { icon: 'pin', label: '危机纪元', value: '恒星级' },
    { icon: 'length', label: '舰长', value: '≈ 860', unit: 'm · 推演' },
    { icon: 'clock', label: '最大推力', value: '前进四' },
    { icon: 'wave', label: '推进状态', effect: true }
  ],
  archive: '自然选择号',
  directoryNote: '外形与舱室布局为同人推演',
  partWord: '部件',
  canvas: {
    whole: '自然选择号三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '自然选择号内部结构，点击选择部件'
  },
  hint: { whole: '点击舰体拆解', inside: '点击部件查看' },
  effect: {
    label: '前进四',
    tipOff: '下达“前进四”',
    tipOn: '恢复巡航',
    stateOff: '巡航',
    stateOn: '前进四',
    notifyOn: '前进四！聚变推进段全功率点火，舰体共振流光与扩散环出现，深海加速液注满液舱。',
    notifyOff: '推进段降回巡航功率，加速液排空。'
  },
  about: {
    paragraphs: [
      '拖动舰体旋转，滚轮或双指缩放。轻点舰体，舰桥、深海加速液舱与生态环会向上抽出，武器系统向下脱离，聚变推进段向后退开；点选任一部件可单独放大查看。',
      '在「四维剖视」里拖动滑块，朝向观察者的径向楔形外壳会连续掀开，露出完整的舱内结构与发光内衬。开启左下角「前进四」，尾部推进环的喷口全功率点火并拖出尾焰与扩散环，舰体出现共振流光，加速液舱注满发光的深海加速液。'
    ],
    credit: '依据刘慈欣《三体Ⅱ·黑暗森林》中的描写创作。自然选择号是危机纪元的恒星级战舰，章北海以“前进四”劫持它脱离舰队、驶离太阳系；高加速时舰员需进入浸没在深海加速液中的“深海状态”。原著几乎没有描写舰体外形，舰体外形、尺寸、舱室与武器布局均为同人推演。本页为非官方同人作品。'
  },
  sky: `<img id="sky" alt="" src="${SKY_PLATE}" draggable="false">`
};

// Number anchors sit on surfaces that stay visible at the 50 % cut (z <= 0).
const partAnchors = [
  new Vector3(1.62, hullRadius(1.62), -0.005),
  new Vector3(BRIDGE.x, BRIDGE.radius, -0.005),
  new Vector3((TANK.x0 + TANK.x1) / 2, TANK.radius, -0.005),
  new Vector3((HAB.x0 + HAB.x1) / 2, HAB.radius, -0.005),
  new Vector3(0.9, RAIL.y - 0.02, 0),
  new Vector3((DRIVE.ring.x0 + DRIVE.ring.x1) / 2, DRIVE.ring.radius + DRIVE.ring.lip * 0.5, -0.005)
];

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: forwardFour,
  anchors: {
    center: new Vector3(0.3, 0, 0),
    part: (id, groups) => {
      const point = partAnchors[id].clone();
      if (id === 0) point.y += groups[0].children[0].position.y;
      return point;
    },
    exterior: [
      { id: 5, label: '聚变推进段', labelOn: '全功率聚变推进段', side: 'left', point: new Vector3(DRIVE.ring.x1, DRIVE.ring.radius + DRIVE.ring.lip, 0) },
      { id: 0, label: '主舰体外壳', side: 'right', point: new Vector3(1.2, hullRadius(1.2), 0) }
    ]
  },
  sound: {
    tones: [[38, .5], [57, .24], [76, .12], [114, .05]],
    wind: { freq: 160, q: .8, gain: .5 },
    chime: [261.63, 329.63, 392, 440, 523.25, 659.25]
  },
  enterPart: 2
};

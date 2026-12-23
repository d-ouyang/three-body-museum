import { Vector3 } from 'three';
import { catalog, createProbe, cutFor, CAR_INDEX } from './model.mjs';
import { frame } from './framing.mjs';
import { climbEffects } from './effects.mjs';
import { CAR, COUNTER, ISLAND, TERMINAL } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23040914'/%3E%3Cpath d='M20 5v30' stroke='%23e8f2ff' stroke-width='2.2'/%3E%3Cellipse cx='20' cy='11' rx='13' ry='3.6' fill='none' stroke='%23e8f2ff' stroke-width='2.2'/%3E%3Cpath d='M11 35l9-6 9 6' fill='none' stroke='%23e8f2ff' stroke-width='2.2' stroke-linejoin='round'/%3E%3Crect x='21.5' y='17' width='5' height='8' rx='2.5' fill='%238ff0c0'/%3E%3C/svg%3E";

export const text = {
  title: '太空电梯 · 天梯观测台｜三体档案',
  description: '观察《黑暗森林》《死神永生》里连接地球与同步轨道的太空电梯：海上基点、导轨、运载舱、终端站与配重站。旋转、四维剖视、拆解五组结构，并让运载舱沿导轨上升。',
  icon,
  dossier: '太空电梯档案',
  eyebrow: '地球到同步轨道的天梯',
  name: '太空电梯',
  english: 'SPACE ELEVATOR',
  facts: [
    { icon: 'pin', label: '基点', value: '赤道海上浮岛' },
    { icon: 'length', label: '终点', value: '同步轨道终端站' },
    { icon: 'clock', label: '上升', value: '约二十', unit: '小时' },
    { icon: 'wave', label: '运载舱', effect: true }
  ],
  archive: '太空电梯',
  directoryNote: '分段示意，比例不按实物',
  partWord: '部件',
  canvas: {
    whole: '太空电梯三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '太空电梯内部结构，点击选择部件'
  },
  hint: { whole: '点击电梯拆解', inside: '点击部件查看' },
  effect: {
    label: '上升',
    tipOff: '让运载舱上升',
    tipOn: '让运载舱停靠',
    stateOff: '停靠导轨',
    stateOn: '上升中',
    notifyOn: '运载舱沿导轨匀速上升，经过的信号灯依次点亮；接近终端站时转为黄灯减速进站，随后返回地面。',
    notifyOff: '运载舱回到停靠位置，导轨信号灯熄灭。'
  },
  about: {
    paragraphs: [
      '拖动模型旋转，滚轮或双指缩放。轻点电梯，浮岛向下、终端站与配重站向上分开，运载舱从导轨侧面移出；点选任一部件可以单独放大查看。',
      '真实的太空电梯从赤道海面直抵三万多千米高的同步轨道，导轨却不到一米宽，无法按比例摆进一个画面。本页把它做成分段示意：导轨上的白色半环表示中间省略了极长的一段。在「四维剖视」里拖动滑块，剖面从前向后推进，可以看到基座内的楼层、运载舱的四层舱室、终端站各环的管道断面。开启左下角「上升」，运载舱沿导轨上升，导轨两面的信号灯随之依次点亮，舱侧的指示灯由绿转黄减速进站。'
    ],
    credit: '依据刘慈欣《三体》《黑暗森林》《死神永生》创作。原著设定：危机纪元初期同时开建三部太空电梯，天梯三号的基点是太平洋赤道上的核动力浮岛“凡尔纳岛”；导轨由纳米材料制成，起初只铺设一条初级导轨；车轮形的黄河空间站作为配重位于电梯终点上方；程心乘坐的第一部电梯运载舱为四层胶囊，终端站由五根辐条连接的同心圆环组成并缓缓旋转。同人推演：各部件的具体外形、比例、内部陈设、导轨信号灯与舱侧三色灯。原著里的“三盏灯”其实装在程心与云天明会面所乘的太空艇上，本页只借用其意象。本页为非官方同人作品。'
  }
};

// Anchors sit on surfaces that survive a 50 % cut (z <= 0). Deeper cuts hide
// them; the car's number is hidden while it is climbing.
const partAnchors = [
  new Vector3(-0.34, ISLAND.deck + 0.004, -0.36),
  new Vector3(-0.01, 0.02, -0.02),
  new Vector3(CAR.x - 0.02, CAR.rest + 0.05, -0.04),
  new Vector3(-0.52, TERMINAL.y, -0.42),
  new Vector3(-COUNTER.wheel * 0.72, COUNTER.y, -COUNTER.wheel * 0.72)
];
export function partAnchor(id, groups, { slice = 0, effect = false } = {}) {
  if (id === CAR_INDEX && effect) return null;
  return partAnchors[id].z > cutFor(slice) ? null : partAnchors[id];
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: climbEffects,
  anchors: {
    center: new Vector3(0, 0, 0),
    part: partAnchor,
    exterior: [
      { id: 0, label: '海上基点 · 凡尔纳岛', side: 'left', point: new Vector3(-0.2, -1.4, 0.12) },
      { id: 3, label: '同步轨道终端站', side: 'right', point: new Vector3(0.62, TERMINAL.y, 0.6) }
    ]
  },
  sound: {
    tones: [[41.2, .5], [61.7, .22], [82.4, .12], [123.5, .05], [164.8, .02]],
    wind: { freq: 220, q: 0.7, gain: 0.12 },
    chime: [349.23, 392, 466.16, 523.25, 587.33, 698.46]
  },
  enterPart: 2
};

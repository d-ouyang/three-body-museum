import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { swingEffects } from './effects.mjs';
import { BOB, BRIDGE, HALL, PIVOT, STONE, TOWER, WINCH, towerHalf } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%2306091a'/%3E%3Cpath d='M6 35 10 7M14 35 10 7M26 35 30 7M34 35 30 7M9 9h22' fill='none' stroke='%23e8f2ff' stroke-width='2' stroke-linecap='round'/%3E%3Cpath d='M20 9 24 26' stroke='%23e8f2ff' stroke-width='1.2'/%3E%3Cellipse cx='24.6' cy='28.6' rx='5' ry='2.8' transform='rotate(14 24.6 28.6)' fill='%23ffb86b'/%3E%3C/svg%3E";

export const text = {
  title: '巨摆 · 三体纪念碑观测台｜三体档案',
  description: '在晨曦中观察《三体》游戏里的巨摆纪念碑：全金属双塔、天桥、细缆与电镀镜面摆锤。旋转、四维剖视、拆解六组结构，并启动巨摆让它以大振幅摆动。',
  icon,
  dossier: '巨摆档案',
  eyebrow: '三体纪念碑 · 也是一座墓碑',
  name: '巨摆',
  english: 'GIANT PENDULUM',
  facts: [
    { icon: 'pin', label: '位置', value: '联合国大厦后', unit: '游戏' },
    { icon: 'length', label: '塔高', value: '与埃菲尔铁塔相当' },
    { icon: 'clock', label: '本义', value: '为太阳神催眠' },
    { icon: 'wave', label: '摆动状态', effect: true }
  ],
  archive: '巨摆纪念碑',
  directoryNote: '构造细节与机房布局为同人推演',
  partWord: '部件',
  canvas: {
    whole: '巨摆纪念碑三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '巨摆纪念碑内部结构，点击选择部件'
  },
  hint: { whole: '点击巨摆拆解', inside: '点击部件查看' },
  effect: {
    label: '摆动',
    tipOff: '启动巨摆',
    tipOn: '关闭动力电源',
    stateOff: '静止',
    stateOn: '摆动中',
    notifyOn: '单摆启动：绞车松开细缆，镜面摆锤沿弧线滑落，摆动周期随巨月的引力缓缓起伏。',
    notifyOff: '动力电源已关闭，巨摆将在空气阻力下慢慢停下。'
  },
  about: {
    paragraphs: [
      '拖动巨摆旋转，滚轮或双指缩放。轻点模型，天桥会升起、摆锤向前移出、绞车后退、基座下沉；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面会从右塔外侧推向左塔。剖到一半时正好切过摆动平面：镜面摆锤露出内部的配重核与隔框，基座露出机房里的驱动线圈和储能柜，实心结构的切口显示为斜线剖面。开启左下角「摆动」，摆锤以大振幅往复，平台上的影子与空中的轨迹弧随之移动，旁边的朝歌石摆同步摆动；系统设置为“减少动态效果”时，摆锤停在绞车一侧的释放位置。'
    ],
    credit: '依据刘慈欣《三体》创作。《三体》游戏里，伏羲在朝歌竖起一座座石摆为太阳神催眠；第 192 号文明在联合国大厦后重建了现代化的巨摆，作为三体纪念碑，也作为近两百个文明求解三体问题之努力的墓碑。巨摆纪念碑在三体世界中真实存在，元首曾在它的基座上关掉动力电源。原著给出的是全金属双塔、天桥、细缆、流线型电镀镜面摆锤、高架绞车与红色开关；塔身格构、桁架、摆锤内部、机房与刻度带等细节均为同人推演，原著也没有给出精确尺寸。本页为非官方同人作品。'
  }
};

const towerAt = y => new Vector3(-TOWER.x + towerHalf(y), y, towerHalf(y));
const partAnchors = [
  towerAt(1.2),
  new Vector3(-0.45, BRIDGE.high, BRIDGE.depth + 0.016),
  new Vector3(-0.06, BOB.y + 0.1, 0.22),
  new Vector3(-0.1, 1.15, WINCH.z + 0.11),
  new Vector3(-HALL.x, 0.24, HALL.z),
  new Vector3(STONE.x - STONE.gap - 0.03, 0.6, STONE.z + 0.04)
];

// 摆锤的编号跟着摆动；被剖切掉的锚点返回 null，由外壳隐藏编号。
export function partAnchor(id, groups) {
  const cut = groups?.[id]?.userData.cut ?? 9;
  const point = partAnchors[id].clone();
  const angle = groups?.[2]?.userData.swing?.rotation.x ?? 0;
  if (id === 2 && angle) {
    const y = point.y - PIVOT.y, z = point.z, c = Math.cos(angle), s = Math.sin(angle);
    point.set(point.x, PIVOT.y + y * c - z * s, y * s + z * c);
  }
  return point.x > cut ? null : point;
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: swingEffects,
  anchors: {
    center: new Vector3(0, 1.2, -0.4),
    part: partAnchor,
    exterior: [
      { id: 0, label: '全金属高塔', side: 'left', point: towerAt(1.9) },
      { id: 4, label: '纪念碑基座', labelOn: '动力电源已接通', side: 'right', point: new Vector3(HALL.x + 0.04, HALL.deck, HALL.z + 0.04) }
    ]
  },
  sound: {
    tones: [[41.2, .46], [61.7, .22], [82.4, .1], [123.5, .05], [164.8, .02]],
    wind: { freq: 260, q: 0.7, gain: 0.05 },
    chime: [293.66, 349.23, 392, 440, 523.25, 587.33]
  },
  enterPart: 2
};

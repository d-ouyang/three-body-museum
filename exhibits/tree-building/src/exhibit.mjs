import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { cityEffects } from './effects.mjs';
import { BILLBOARD, leafCenter, LEAVES, TRUNK } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23040b14'/%3E%3Cpath d='M20 34V12' fill='none' stroke='%23e6f2fa' stroke-width='2.4'/%3E%3Cpath d='M20 16h10M20 21H11M20 26h8' fill='none' stroke='%23e6f2fa' stroke-width='2'/%3E%3Crect x='27' y='14' width='6' height='5' rx='1' fill='none' stroke='%23e6f2fa' stroke-width='1.6'/%3E%3Crect x='6' y='19' width='6' height='5' rx='1' fill='none' stroke='%23e6f2fa' stroke-width='1.6'/%3E%3Ccircle cx='31' cy='10' r='2.2' fill='%23ffd27a'/%3E%3C/svg%3E";

export const text = {
  title: '树形建筑 · 地下城观测台｜三体档案',
  description: '观察《三体》危机纪元罗辑苏醒后看见的树形建筑：旋转、四维剖视、拆解树干、树枝、悬挂建筑、空中交通、信息墙与穹顶广场，并唤醒城市，看信息层亮起、车流穿行。',
  icon,
  dossier: '树形建筑档案',
  eyebrow: '危机纪元 · 地下的新世界',
  name: '树形建筑',
  english: 'TREE BUILDINGS',
  facts: [
    { icon: 'pin', label: '所见地点', value: '北京', unit: '地下城' },
    { icon: 'clock', label: '苏醒年代', value: '危机纪元205年' },
    { icon: 'wave', label: '天空', value: '高空影像投影' },
    { icon: 'length', label: '城市状态', effect: true }
  ],
  archive: '树形建筑',
  directoryNote: '巨树外形与布局为同人推演',
  partWord: '部件',
  canvas: {
    whole: '树形建筑三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '树形建筑内部结构，点击选择部件'
  },
  hint: { whole: '点击巨树拆解', inside: '点击部件查看' },
  effect: {
    label: '城市苏醒',
    tipOff: '唤醒地下城',
    tipOn: '让城市重新沉睡',
    stateOff: '沉睡待命',
    stateOn: '城市已醒',
    notifyOn: '城市苏醒：叶子与广告牌上的信息层依次亮起，空中车流开始在巨树间穿行。',
    notifyOff: '城市沉睡：信息层回暗，流动的车队散去。'
  },
  about: {
    paragraphs: [
      '拖动巨树旋转，滚轮或双指缩放。轻点模型，树枝上移，叶子与车流向两侧分开，信息墙外移，广场下沉；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面从树前推向树后。剖到一半时，树干壁与叶子的切口显示为斜线剖面，并能看到树干中的电梯井。开启左下角「城市苏醒」，悬挂建筑的窗带与广告牌依次亮起，圆盘飞车沿巨树周围的航线流动。'
    ],
    credit: '依据刘慈欣《三体》系列创作。原著设定：危机纪元中许多城市迁入地下；树干既支撑地下世界穹顶，也悬挂建筑；树枝垂直伸出且一端悬空；建筑像叶子挂在枝上，地址按树、枝、叶编排；飞车与伞式螺旋桨自行车穿行其间；天空由高空影像投影而成；地面是宽阔的广场与真正的树林。原著没有给出巨树的施工图与精确尺寸，本页的造型、比例与布局均为同人推演。本页为非官方同人作品。'
  }
};

const frontLeaf = leafCenter(LEAVES[3]);
const partAnchors = [
  new Vector3(0, 0.72, -TRUNK.r1),
  new Vector3(-0.42, 0.82, -0.18),
  new Vector3(frontLeaf[0] * 0.2, frontLeaf[1], -0.12),
  new Vector3(-0.58, 0.96, -0.42),
  new Vector3(BILLBOARD.x, BILLBOARD.y, BILLBOARD.z),
  new Vector3(0.2, -1.18, -0.4)
];

export function partAnchor(id, groups) {
  const cut = groups?.[id]?.userData.cut ?? 9;
  return partAnchors[id].z > cut + 1e-6 ? null : partAnchors[id];
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: cityEffects,
  anchors: {
    center: new Vector3(0, 0.2, 0),
    part: partAnchor,
    exterior: [
      { id: 0, label: '树干', labelOn: '支撑穹顶的基柱', side: 'left', point: new Vector3(-0.18, 0.9, 0.05) },
      { id: 2, label: '悬挂建筑', labelOn: '信息层亮起', side: 'right', point: new Vector3(frontLeaf[0], frontLeaf[1], frontLeaf[2]) }
    ]
  },
  sound: {
    tones: [[46, .32], [92, .16], [184, .06], [368, .02]],
    wind: { freq: 1400, q: 0.7, gain: 0.18 },
    chime: [392, 440, 523.25, 587.33, 659.25, 783.99]
  },
  enterPart: 2
};

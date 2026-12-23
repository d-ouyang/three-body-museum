import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { flickerEffects } from './effects.mjs';
import { BIG, GLASSES, LAB, SMALL, cutFor, glassesPoint, rowPoint } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23090510'/%3E%3Cpath d='M7 25a13 13 0 0 1 26 0' fill='none' stroke='%23ff7a5c' stroke-width='2' stroke-dasharray='3 2'/%3E%3Crect x='8' y='24' width='24' height='8' rx='4' fill='none' stroke='%23e8f2ff' stroke-width='2.4'/%3E%3Ccircle cx='15' cy='28' r='2' fill='%23ff5a40'/%3E%3Ccircle cx='25' cy='28' r='2' fill='%23ff5a40'/%3E%3C/svg%3E";

export const text = {
  title: '宇宙闪烁 · 3K 眼镜观测台｜三体档案',
  description: '在《三体》“宇宙闪烁”的那一夜，观察 3K 眼镜与密云射电天文基地。旋转、四维剖视、拆解六组部件，并开启「宇宙闪烁」，看整片微波天幕按莫尔斯电码的节奏同步明暗。',
  icon,
  dossier: '展品档案',
  eyebrow: '戴上 3K 眼镜看宇宙',
  name: '宇宙闪烁',
  english: 'COSMIC FLICKER',
  facts: [
    { icon: 'pin', label: '观测地', value: '密云' },
    { icon: 'clock', label: '闪烁时段', value: '1–5', unit: '时' },
    { icon: 'length', label: '背景辐射', value: '2.726', unit: 'K' },
    { icon: 'wave', label: '宇宙状态', effect: true }
  ],
  archive: '宇宙闪烁',
  directoryNote: '眼镜内部结构与展台布局为同人推演',
  partWord: '部件',
  canvas: {
    whole: '3K 眼镜与密云射电天线阵列的三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '3K 眼镜与射电天文基地的内部结构，点击选择部件'
  },
  hint: { whole: '点击展台拆解', inside: '点击部件查看' },
  effect: {
    label: '宇宙闪烁',
    tipOff: '让宇宙开始闪烁',
    tipOn: '让宇宙恢复平静',
    stateOff: '背景平稳',
    stateOn: '整体闪烁',
    notifyOn: '凌晨一点：整片微波天幕按莫尔斯电码的节奏同步明暗，3K 眼镜的镜片随之发光，终端曲线变红。',
    notifyOff: '闪烁停止，宇宙背景辐射回到一条平直的绿线。'
  },
  about: {
    paragraphs: [
      '拖动展台旋转，滚轮或双指缩放。轻点展台，3K 眼镜的外壳向上抬起，镜片与转换模块朝你抽出，天线与实验室各自分开，实验室屋顶随之掀开；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面从展台前缘推向后方：前半程剖开 3K 眼镜，露出喇叭天线、转换管和镜片；后半程依次剖开实验室和天线阵列，实心结构的切口显示为斜线剖面。开启左下角「宇宙闪烁」，罩住展台的半球天幕会按倒计时的莫尔斯电码整体明暗，镜片同步发光；在系统设置了“减少动态效果”时，天幕保持静止的暗红。'
    ],
    credit: '依据刘慈欣《三体》第一部“宇宙闪烁”一章创作。原著中，密云射电天文观测基地有二十八面九米天线一字排开，尽头是两台五十米口径的射电望远镜；沙瑞山用三颗卫星和乌鲁木齐地面站的数据证实宇宙背景辐射在整体波动，波动按莫尔斯电码读出来正是倒计时；3K 眼镜是为天文馆做的科普装置，能把厘米波段的背景辐射转换成红光。原著没有描写 3K 眼镜的具体构造与尺寸，本页的眼镜内部结构、展台布局与天线比例均为同人推演，天线数量也做了缩减。本页为非官方同人作品。'
  }
};

// Number anchors in model space; an anchor in front of the section plane is
// hidden rather than left pointing at empty space.
const lensAnchor = glassesPoint(GLASSES.eye + 0.05, 0.05, GLASSES.depth + 0.03);
const hornAnchor = glassesPoint(GLASSES.eye, 0.07, -GLASSES.depth - 0.12);
const anchorPoints = [
  glassesPoint(-0.24, GLASSES.height, -0.05),
  null,
  rowPoint(4 * 0.19).setY(SMALL.mast + 0.1),
  rowPoint(BIG.at[1]).setY(BIG.mast + 0.22),
  new Vector3(LAB.x - 0.12, LAB.size[1] + 0.03, LAB.z + 0.1),
  new Vector3(-1.2, 0, 0.95)
];
export function partAnchor(id, groups, { slice = 0 } = {}) {
  const cut = cutFor(slice);
  const point = id === 1 ? (lensAnchor.z <= cut ? lensAnchor : hornAnchor) : anchorPoints[id];
  return point.z <= cut ? point : null;
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: flickerEffects,
  anchors: {
    center: new Vector3(0, 0.3, 0.2),
    part: partAnchor,
    exterior: [
      { id: 0, label: '3K 眼镜', labelOn: '镜片随宇宙闪烁发光', side: 'right', point: glassesPoint(GLASSES.half - 0.02, GLASSES.height, 0) },
      { id: 3, label: '五十米射电望远镜', side: 'left', point: rowPoint(BIG.at[1]).setY(BIG.mast + 0.3) }
    ]
  },
  sound: {
    tones: [[32.7, .45], [49, .2], [65.4, .1], [98, .04]],
    wind: { freq: 300, q: .5, gain: .5 },
    chime: [329.63, 392, 440, 493.88, 587.33, 659.25]
  },
  enterPart: 0
};

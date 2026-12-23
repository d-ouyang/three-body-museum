import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { snowEffects } from './effects.mjs';
import { ENGINE, RECEIVER } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23060a14'/%3E%3Ccircle cx='20' cy='20' r='12' fill='none' stroke='%23e8f2ff' stroke-width='2.2'/%3E%3Crect x='17.5' y='12' width='5' height='16' rx='2' fill='%23e8f2ff'/%3E%3Ccircle cx='20' cy='20' r='2.4' fill='%23ffb35c'/%3E%3C/svg%3E";

export const text = {
  title: '恒星型氢弹 · 雪地工程观测台｜三体档案',
  description: '观察《黑暗森林》里雪地工程部署在太阳轨道上的油膜恒星型氢弹。旋转、四维剖视、拆解六组结构，并模拟引爆后油膜汽化成星际尘埃云。',
  icon,
  dossier: '氢弹档案',
  eyebrow: '包裹油膜物质的恒星级氢弹',
  name: '恒星型氢弹',
  english: 'STELLAR H-BOMB',
  facts: [
    { icon: 'length', label: '弹体', value: '长 5 · 径 1.5', unit: '米' },
    { icon: 'pin', label: '部署轨道', value: '距太阳 2', unit: '天文单位' },
    { icon: 'clock', label: '摇篮信号', value: '每秒 1 次' },
    { icon: 'wave', label: '工程状态', effect: true }
  ],
  archive: '油膜氢弹',
  directoryNote: '弹芯构造与附属设备为同人推演',
  partWord: '部件',
  canvas: {
    whole: '油膜恒星型氢弹三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '油膜恒星型氢弹内部结构，点击选择部件'
  },
  hint: { whole: '点击油膜球拆解', inside: '点击部件查看' },
  effect: {
    label: '雪地工程',
    tipOff: '模拟引爆，生成尘埃云',
    tipOn: '复位为待命状态',
    stateOff: '轨道待命',
    stateOn: '尘埃云扩散',
    notifyOn: '模拟引爆：弹芯燃成一颗小太阳，油膜物质汽化扩散，在冷却中凝成星际尘埃云。',
    notifyOff: '已复位：油膜氢弹回到轨道待命状态。'
  },
  about: {
    paragraphs: [
      '拖动油膜球旋转，滚轮或双指缩放。轻点模型，透明的油膜球会移到一旁，弹体、弹芯、发动机、接收器与机械臂依次分开；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面从球体前方推向后方。油膜球的切口显示为琥珀色斜线截面，弹体外壳剖开后露出里面的分层弹芯。开启左下角「雪地工程」，弹芯燃成一颗小太阳，油膜物质汽化外涌，由炽白冷却成带油彩的微粒，再变成灰蓝色的尘埃，循环扩散。'
    ],
    credit: '依据刘慈欣《黑暗森林》创作。恒星型氢弹源于面壁者雷迪亚兹的计划，水星试验后大量制造；雪地工程把它包上海王星的油膜物质，部署在距太阳两个天文单位的轨道上，引爆后可形成星际尘埃云，用来显示水滴的踪迹，后来又成为黑暗森林威慑的一部分。透明球体、极点上的等离子发动机、圆柱形弹体及其长径比来自原著；弹芯分层、接收器、机械臂与各处细节为同人推演。本页为非官方同人作品。'
  }
};

// Number anchors sit on surfaces that stay visible at the 50 % cut (z <= 0);
// once a deeper cut removes an anchor the shell hides that label.
const partAnchors = [
  new Vector3(0.74, 0.46, -0.49),
  new Vector3(0.2, 0.42, 0),
  new Vector3(0.15, 0, 0),
  new Vector3(0.12, ENGINE.exit + 0.02, 0),
  new Vector3(0.15, RECEIVER.mast + 0.06, 0),
  new Vector3(-2.0, -0.17, 0)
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
  effects: snowEffects,
  anchors: {
    center: new Vector3(-0.3, 0, 0),
    part: partAnchor,
    exterior: [
      { id: 0, label: '油膜物质包裹层', labelOn: '汽化扩散的油膜物质', side: 'right', point: new Vector3(0.72, 0.52, 0.46) },
      { id: 1, label: '恒星型氢弹弹体', side: 'left', point: new Vector3(-0.08, 0.5, 0.18) }
    ]
  },
  sound: {
    tones: [[41.2, .5], [61.7, .22], [82.4, .1], [123.5, .04], [164.8, .02]],
    chime: [349.23, 415.3, 466.16, 523.25, 622.25, 698.46]
  },
  enterPart: 1
};

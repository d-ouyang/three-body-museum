import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { callEffects } from './effects.mjs';
import { LIGHTS, SHIP, SOPHON } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23050a12'/%3E%3Ccircle cx='14' cy='21' r='8' fill='none' stroke='%23e8f2ff' stroke-width='2.2'/%3E%3Cpath d='M14 13a8 8 0 0 1 0 16' fill='none' stroke='%237fd3ff' stroke-width='2'/%3E%3Ccircle cx='28' cy='20' r='6.5' fill='none' stroke='%23e8f2ff' stroke-width='2.2'/%3E%3Ccircle cx='28' cy='20' r='2.2' fill='%23e8c56b'/%3E%3C/svg%3E";

export const text = {
  title: '拉格朗日会面舱 · 太空艇与智子观测台｜三体档案',
  description: '观察《死神永生》里程心在地日拉格朗日点与云天明会面的现场：旋转、四维剖视、拆解球形太空艇、透明舷窗、智子显示球、三色灯、座椅与展台，并接通通话，看智子球面从镜面变成麦田。',
  icon,
  dossier: '会面现场档案',
  eyebrow: '广播纪元 · 跨越光年的通话',
  name: '拉格朗日会面舱',
  english: 'LAGRANGE MEETING',
  facts: [
    { icon: 'pin', label: '地点', value: '地日拉格朗日点' },
    { icon: 'clock', label: '会面', value: '约两个小时' },
    { icon: 'wave', label: '显示', value: '智子球体' },
    { icon: 'length', label: '通话状态', effect: true }
  ],
  archive: '会面现场',
  directoryNote: '太空艇外形与展台为同人推演',
  partWord: '部件',
  canvas: {
    whole: '拉格朗日会面现场三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '会面现场内部结构，点击选择部件'
  },
  hint: { whole: '点击模型拆解', inside: '点击部件查看' },
  effect: {
    label: '通话',
    tipOff: '接通与云天明的通话',
    tipOn: '结束通话',
    stateOff: '镜面待命',
    stateOn: '通话中',
    notifyOn: '通话接通：智子球面掠过白噪声，麦田与管道天空渐渐清晰，舷窗绿灯亮起。',
    notifyOff: '通话结束：影像散去，智子球回到全反射镜面。'
  },
  about: {
    paragraphs: [
      '拖动现场旋转，滚轮或双指缩放。轻点模型，透明舷窗与三色灯分开，智子球外移，座椅向后弹出，展台下沉；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面从前方向后方推进。剖到一半时，舱壳与智子球只剩后半，切口显示为斜线剖面，舱内座椅与乘员剪影露出来。开启左下角「通话」，智子球先出现白噪声，再渐显金色麦田与乱麻般的管道天空，绿灯亮起，舱内灯光随对话起伏。'
    ],
    credit: '依据刘慈欣《死神永生》创作。广播纪元七年，程心乘太空艇抵达地日拉格朗日点，与云天明通话约两个小时。原著写到球形太空艇、对着智子的一半全透明、智子低维展开成直径有三四米的球体、球面从全反射到白噪声再到麦田影像，以及舷窗上的绿黄红三盏灯。原著没有描写单独的会面舱、通信天线或座椅；本页把现场复原为太空艇对着智子球，展台、比例与内部陈设均为同人推演。本页为非官方同人作品。'
  }
};

const partAnchors = [
  new Vector3(-0.42, SHIP.y + 0.18, -0.06),
  new Vector3(0.38, SHIP.y + 0.28, -0.08),
  new Vector3(SOPHON.x, SOPHON.y + SOPHON.r * 0.55, -0.08),
  new Vector3(LIGHTS.x + 0.04, LIGHTS.y + 0.04, LIGHTS.z),
  new Vector3(0.02, 0.02, -0.08),
  new Vector3(0.3, -0.5, -0.08)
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
  effects: callEffects,
  anchors: {
    center: new Vector3(0.34, 0.04, 0),
    part: partAnchor,
    exterior: [
      { id: 1, label: '透明舷窗', labelOn: '对着智子的透明半球', side: 'left', point: new Vector3(0.42, 0.28, -0.04) },
      { id: 2, label: '智子显示球', labelOn: '麦田影像', side: 'right', point: new Vector3(SOPHON.x + 0.2, SOPHON.y + 0.2, 0.1) }
    ]
  },
  sound: {
    tones: [[42, .42], [84, .16], [126, .06], [210, .02]],
    wind: { freq: 1400, q: 0.7, gain: 0.08 },
    chime: [392, 440, 523.25, 587.33, 659.25, 783.99]
  },
  enterPart: 2
};

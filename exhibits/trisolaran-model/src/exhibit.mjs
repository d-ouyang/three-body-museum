import { Vector3 } from 'three';
import { catalog, createProbe, cutFor } from './model.mjs';
import { frame } from './framing.mjs';
import { orbitEffects } from './effects.mjs';
import { FRAME, restPosition } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23120c0a'/%3E%3Cpath d='M9 33h22M12 33l2-6h12l2 6' fill='none' stroke='%23e8dccb' stroke-width='2' stroke-linejoin='round'/%3E%3Ccircle cx='14' cy='17' r='3.4' fill='%23e8dccb'/%3E%3Ccircle cx='26' cy='15' r='3.4' fill='%23e8dccb'/%3E%3Ccircle cx='20' cy='8' r='3.4' fill='%23ffb86b'/%3E%3C/svg%3E";

export const text = {
  title: '三体运动模型 · 磁悬浮仪器观测台｜三体档案',
  description: '在废弃化工厂食堂的夕照里观察《三体》中地球三体叛军聚会上的三体运动模型。旋转、四维剖视、拆解六组结构，开启「三体运动」看三颗银球按引力数值积分混沌翻飞。',
  icon,
  dossier: '模型档案',
  eyebrow: '地球三体叛军聚会上的艺术品',
  name: '三体运动模型',
  english: 'TRISOLARIS MODEL',
  facts: [
    { icon: 'pin', label: '陈列', value: '化工厂食堂' },
    { icon: 'length', label: '球径', value: '略小于保龄球' },
    { icon: 'wave', label: '原理', value: '磁悬浮', unit: '汪淼推测' },
    { icon: 'clock', label: '球体状态', effect: true }
  ],
  archive: '三体运动模型',
  directoryNote: '内部结构与线圈布置为同人推演',
  partWord: '部件',
  canvas: {
    whole: '三体运动模型三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '三体运动模型内部结构，点击选择部件'
  },
  hint: { whole: '点击模型拆解', inside: '点击部件查看' },
  effect: {
    label: '三体运动',
    tipOff: '开启三体运动',
    tipOn: '关闭三体运动',
    stateOff: '初始构型',
    stateOn: '混沌翻飞',
    notifyOn: '三体运动开启：三颗银球在彼此的引力与线圈磁场中翻飞，轨迹永不重复。',
    notifyOff: '三体运动关闭，三颗银球回到初始构型。'
  },
  about: {
    paragraphs: [
      '拖动模型旋转，滚轮或双指缩放。轻点模型，线圈阵列与银球向上抬起，控制舱和定位支架向两侧移开；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面从模型前方推向后方。剖到一半时，基座的钢壁、内藏的控制舱和三颗银球都被一刀切开：两颗普通球是空心薄壳，核弹球里则是一层层实心的炸药、推挤层与核芯，切口显示为斜线剖面。',
      '开启左下角「三体运动」，三颗球按牛顿引力做真正的三体数值积分（固定步长，同样的时刻总是同样的构型），线圈磁场只负责把它们留在支架之内。每颗球拖出一道渐隐的轨迹，球下方的线圈随之明暗起伏。剖视、拆解或单件查看时，球会回到初始构型；系统设置了“减少动态效果”时，画面停在一个固定时刻。'
    ],
    credit: '依据刘慈欣《三体》创作。地球三体叛军在废弃化工厂食堂聚会时，大厅正中摆着这件表现三体运动的“艺术品”：三颗比保龄球略小的银球在金属基座上空翻飞，汪淼猜测它基于磁悬浮原理。叶文洁曾走到模型前，夕阳透过破窗照在翻飞的球上。围捕时，三颗球被叛军抓起，其中一颗经弹簧秤称重证实藏有核装料，被史强一枪击中、只引爆了外围炸药。原著没有描写基座外形、内部机构与球的内部结构，本页的造型、比例、线圈、支架与剖面分层均为同人推演，轨迹由数值积分生成而非原著描写。本页为非官方同人作品。'
  }
};

// Number anchors sit on the 50 % section plane (z = 0) or behind it, so they
// stay on visible surfaces in the cut view; deeper cuts hide them.
const fixed = [
  new Vector3(-0.48, 0.24, 0),
  new Vector3(0.08, 0.2, 0),
  new Vector3(0.3, 0.5, 0),
  new Vector3(Math.cos(FRAME.angles[0]) * FRAME.radius, 1.2, Math.sin(FRAME.angles[0]) * FRAME.radius)
];
const BALL_OF = { 4: 0, 5: 2 };
export function partAnchor(id, groups, { slice = 0 } = {}) {
  let point;
  if (id in BALL_OF) {
    const ball = groups?.[id]?.children.find(child => child.userData.rest);
    point = ball ? ball.position.clone() : new Vector3(...restPosition(BALL_OF[id]));
  } else {
    point = fixed[id];
  }
  return point.z > cutFor(slice) + 1e-6 ? null : point;
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: orbitEffects,
  anchors: {
    center: new Vector3(0, 0.8, 0),
    part: partAnchor,
    exterior: [
      { id: 0, label: '金属基座', side: 'left', point: new Vector3(-0.26, 0.24, 0.45) },
      { id: 2, label: '磁悬浮线圈阵列', labelOn: '线圈托举着翻飞的银球', side: 'right', point: new Vector3(0.45, 0.6, 0.12) }
    ]
  },
  sound: {
    tones: [[50, .42], [100, .22], [150, .08], [200, .04], [300, .015]],
    chime: [329.63, 392, 440, 493.88, 587.33, 659.25]
  },
  enterPart: 5
};

import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { foldEffects } from './effects.mjs';
import { BOAT, FIELD, FOIL, HULL, TENTACLE } from './layout.mjs';

// Split the placeholder so the bundled module does not retain a second sky.
const SKY_PLATE = ['SKY','PLATE'].join('_');
const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23050612'/%3E%3Cellipse cx='20' cy='29' rx='15' ry='5' fill='none' stroke='%23e8eeff' stroke-width='2'/%3E%3Cpath d='M13 8l13 3-2 8-13-3z' fill='%23f2f5ff'/%3E%3Ccircle cx='20' cy='29' r='2.6' fill='%23c79bff'/%3E%3C/svg%3E";

export const text = {
  title: '二向箔 · 降维打击观测台｜三体档案',
  description: '在深空中观察《死神永生》里歌者掷向太阳系的二向箔：封装态的小纸条、封装力场、力场触角，以及一艘正在跌入二维平面的太空艇。旋转、剖视、拆解，并开启降维打击。',
  icon,
  dossier: '二向箔档案',
  eyebrow: '维度打击 · 清理工具',
  name: '二向箔',
  english: 'DUAL-VECTOR FOIL',
  facts: [
    { icon: 'length', label: '纸条尺寸', value: '8.5 × 5.2', unit: '厘米' },
    { icon: 'pin', label: '投掷者', value: '歌者' },
    { icon: 'clock', label: '逃逸速度', value: '光速' },
    { icon: 'wave', label: '维度状态', effect: true }
  ],
  archive: '二向箔与跌落面',
  directoryNote: '力场、触角与太空艇外形为同人推演',
  partWord: '部件',
  canvas: {
    whole: '二向箔三维场景，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '二向箔场景内部结构，点击选择部件'
  },
  hint: { whole: '点击场景拆解', inside: '点击部件查看' },
  effect: {
    label: '降维打击',
    tipOff: '开启降维打击',
    tipOn: '关闭降维打击',
    stateOff: '封装隔离',
    stateOn: '二维跌落',
    notifyOn: '降维打击开始：封装力场蒸发，空间流向平面，太空艇一层层跌入二维，在平面上摊成绚烂的画。',
    notifyOff: '降维打击关闭，场景回到太空艇刚刚触到平面的一刻。'
  },
  about: {
    paragraphs: [
      '拖动场景旋转，滚轮或双指缩放。轻点场景进入拆解：二向箔从封装力场里移出，力场、触角与太空艇向上分开，二维平面向下沉；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面从前向后推进。剖到一半时，封装力场的晶格外壳只剩后半，露出中间那张发光的纸条——纸条没有厚度，谈不上剖面，所以始终完整显示；太空艇被剖开，能看到舱内的两个座位和操纵台；实心结构的切口显示为斜线剖面。开启左下角「降维打击」，力场黯淡下去，空间像细雪一样落向平面，太空艇一层层沉入平面，熔化处的彩色溅痕在平面上不断扩大。'
    ],
    credit: '依据刘慈欣《死神永生》创作。二向箔是歌者向长老申请、用力场触角掷向太阳系的清理工具；人类在太阳系外围看到的是一张长 8.5 厘米、宽 5.2 厘米、没有厚度、自己发光的“小纸条”。它其实是一小片被封装力场隔开的二维空间，力场蒸发后三维空间开始向二维跌落，逃逸速度是光速。监视太空艇的跌落、二维化后互不重叠的铺展、二维太阳系与凡·高《星空》的重合，均出自原著。力场的晶格外形、触角形态、太空艇外形与平面上的画面为同人推演。本页为非官方同人作品。'
  },
  sky: `<img id="sky" alt="" src="${SKY_PLATE}" draggable="false">`
};

// Anchors sit on surfaces that survive the 50 % cut (z <= 0); a deeper cut
// that removes one returns null so the shell hides its number.
const field = FIELD.radii;
const fixedAnchors = [
  new Vector3(...FOIL.center),
  new Vector3(FOIL.center[0] + field[0] * 0.5, FOIL.center[1] + field[1] * 0.86, -0.02),
  new Vector3(...TENTACLE.path[2]),
  null,
  new Vector3(-0.35, 0, -0.85)
];
export function partAnchor(id, groups) {
  const cut = groups?.[id]?.userData.cut ?? 9;
  const sink = groups?.[3]?.userData.sink ?? BOAT.rest;
  const point = id === 3 ? new Vector3(0.45, HULL.axis + HULL.radius - sink, -0.02) : fixedAnchors[id];
  return id !== 0 && point.z > cut ? null : point;
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: foldEffects,
  anchors: {
    center: new Vector3(-0.1, 0.45, 0),
    part: partAnchor,
    exterior: [
      { id: 0, label: '二向箔（封装态）', labelOn: '力场蒸发中的二向箔', side: 'left', point: new Vector3(...FOIL.center) },
      { id: 4, label: '二维跌落面', labelOn: '正在扩大的二维画面', side: 'right', point: new Vector3(0.95, 0, 0.55) }
    ]
  },
  sound: {
    tones: [[41.2, .5], [61.7, .22], [82.4, .1], [123.5, .05], [164.8, .02]],
    wind: { freq: 900, q: 1.4, gain: .35 },
    chime: [440, 523.25, 659.25, 783.99, 880, 1046.5]
  },
  enterPart: 0
};

import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { unfoldEffects } from './effects.mjs';
import { archPoint } from './components.mjs';
import { SHIPS, SOLIDS, SOPHON } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23040914'/%3E%3Cellipse cx='20' cy='23' rx='15' ry='5' fill='none' stroke='%23e8f2ff' stroke-width='2'/%3E%3Ccircle cx='20' cy='19' r='6.5' fill='%23040914' stroke='%23e8f2ff' stroke-width='2.4'/%3E%3Ccircle cx='17.8' cy='16.8' r='1.8' fill='%23a8e6ff'/%3E%3C/svg%3E";

export const text = {
  title: '智子 · 低维展开观测台｜三体档案',
  description: '在展台上观察《三体》中被二维展开、蚀刻电路后又收缩回高维的质子——智子。旋转、四维剖视、拆解六组结构，并让镜面小球展开成刻满电路的二维镜膜。',
  icon,
  dossier: '智子档案',
  eyebrow: '质子改造的超级智能计算机',
  name: '智子',
  english: 'SOPHON',
  facts: [
    { icon: 'pin', label: '研制', value: '三体世界' },
    { icon: 'length', label: '质量', value: '一个质子' },
    { icon: 'clock', label: '蚀刻', value: '一万五千', unit: '三体时' },
    { icon: 'wave', label: '维度状态', effect: true }
  ],
  archive: '智子',
  directoryNote: '展台布局与内部结构为同人推演',
  partWord: '部件',
  canvas: {
    whole: '智子低维展开模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '智子低维展开模型的内部结构，点击选择部件'
  },
  hint: { whole: '点击展台拆解', inside: '点击部件查看' },
  effect: {
    label: '二维展开',
    tipOff: '把质子展开成二维平面',
    tipOn: '把质子收拢回镜面球',
    stateOff: '六维投影',
    stateOn: '二维展开',
    notifyOn: '二维展开：镜膜从球体赤道铺开，刻满的电路依次亮起，加速器束流奔涌，发电站散热片泛出暗红光。',
    notifyOff: '维度收缩：镜膜旋转着卷回球体，质子重新成为一颗镜面球。',
    defaultOn: true
  },
  about: {
    paragraphs: [
      '拖动展台旋转，滚轮或双指缩放。轻点展台，各层结构会上下分开：镜膜沉到最下方，电路层悬在其上，蚀刻飞船与镜面几何体升起，加速器拱门向后退开；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面从展台前方推向后方。剖到一半时，镜面球被切成两半，露出两层折叠的电路膜和中心发光的核心；实心结构的切口显示为斜线剖面。左下角「二维展开」默认开启：关闭时镜膜旋转着收拢回球体，再次开启时它从赤道重新铺开，电路脉冲由内向外流过，加速器里有束流环行，发电站的长翅散热片泛起暗红色。'
    ],
    credit: '依据刘慈欣《三体》创作。三体世界把一个质子在巨型环形加速器中二维展开，在平面上蚀刻电路，再收缩维度，造出了能锁死人类基础科学、并在胶片与视网膜上制造“神迹”的智子。原著写到了镜面球、包裹行星的二维巨膜、展开失败时的一维丝与三维镜面几何体，以及加速器旁的聚变发电站；本页把巨膜缩成展台上的一圈圆盘，电路排布、飞船外形、球体内部结构与各部件比例均为同人推演。本页为非官方同人作品。'
  }
};

const solidAt = name => {
  const [, degrees, radius, height, size] = SOLIDS.find(([kind]) => kind === name);
  const a = degrees * Math.PI / 180;
  return new Vector3(radius * Math.cos(a), height + size * 0.5, radius * Math.sin(a));
};
const [ship] = SHIPS;

// Number anchors sit on surfaces that stay visible at the 50 % cut (z <= 0).
// Anchors removed by a deeper cut, and the film and circuit anchors while the
// film is folded away, return null so the shell hides those numbers.
const partAnchors = [
  new Vector3(0.2, 0.133, 0).setLength(SOPHON.radius),
  new Vector3(1.2 * Math.cos(-2.0), 0.004, 1.2 * Math.sin(-2.0)),
  new Vector3(0.68 * Math.cos(-1.2), 0.016, 0.68 * Math.sin(-1.2)),
  new Vector3(ship[0], ship[1] + 0.03, ship[2]),
  solidAt('cube'),
  archPoint(Math.PI / 2, 1.3)
];
export function partAnchor(id, groups) {
  const group = groups?.[id];
  if (group) {
    if (partAnchors[id].z > (group.userData.cut ?? 9)) return null;
    if ((id === 1 || id === 2) && group.userData.unfold < 0.6) return null;
  }
  return partAnchors[id];
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: unfoldEffects,
  anchors: {
    center: new Vector3(0, 0.25, -0.3),
    part: partAnchor,
    exterior: [
      { id: 0, label: '智子 · 六维投影', labelOn: '智子与展开的质子平面', side: 'left', point: new Vector3(-0.14, 0.15, 0.13).setLength(SOPHON.radius) },
      { id: 4, label: '三维展开的镜面几何体', side: 'right', point: solidAt('cone') }
    ]
  },
  sound: {
    tones: [[41.2, .45], [61.7, .22], [82.4, .12], [123.5, .05], [164.8, .025]],
    chime: [523.25, 587.33, 698.46, 783.99, 880, 1046.5]
  },
  enterPart: 0
};

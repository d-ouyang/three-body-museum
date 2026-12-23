import { Vector3 } from 'three';
import { catalog, createProbe, routeX } from './model.mjs';
import { frame } from './framing.mjs';
import { pulseEffects } from './effects.mjs';
import { CABLE_ANGLES, CAPSULE, DEWAR, MONITORS, ROUTE, sailX } from './layout.mjs';
import { lugPoint, rimPoint } from './components.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23040914'/%3E%3Cpath d='M27 7q8 13 0 26' fill='none' stroke='%23e8f2ff' stroke-width='2.4' stroke-linecap='round'/%3E%3Cpath d='M27 7L9 20L27 33' fill='none' stroke='%23e8f2ff' stroke-width='1.1'/%3E%3Ccircle cx='8' cy='20' r='2.6' fill='%23e8f2ff'/%3E%3Ccircle cx='31' cy='35' r='2.4' fill='%23ffb46a'/%3E%3C/svg%3E";

export const text = {
  title: '阶梯飞行器 · 核弹航线推进观测台｜三体档案',
  description: '在深空中观察《死神永生》里载着云天明大脑飞向三体舰队的阶梯飞行器。旋转、四维剖视、拆解辐射帆、帆索、球形舱与冷冻大脑容器，并启动航线上的核弹逐一推动巨帆。',
  icon,
  dossier: '飞行器档案',
  eyebrow: '阶梯计划 · 核弹航线推进',
  name: '阶梯飞行器',
  english: 'STAIRCASE PROBE',
  facts: [
    { icon: 'pin', label: '主持', value: 'PIA', unit: '阶梯计划' },
    { icon: 'length', label: '目标速度', value: '1%', unit: '光速' },
    { icon: 'clock', label: '航线核弹', value: '1004', unit: '枚' },
    { icon: 'wave', label: '推进状态', effect: true }
  ],
  archive: '阶梯飞行器',
  directoryNote: '比例大幅压缩，细部为同人推演',
  partWord: '部件',
  canvas: {
    whole: '阶梯飞行器三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '阶梯飞行器内部结构，点击选择部件'
  },
  hint: { whole: '点击飞行器拆解', inside: '点击部件查看' },
  effect: {
    label: '核弹推进',
    tipOff: '引爆航线核弹',
    tipOn: '停止核弹推进',
    stateOff: '静候航线',
    stateOn: '逐枚起爆',
    notifyOn: '核弹推进开始：航线上的核弹在帆后依次起爆，辐射推动巨帆，帆面泛起涟漪。',
    notifyOff: '核弹推进停止，阶梯飞行器静候在航线上。'
  },
  about: {
    paragraphs: [
      '拖动飞行器旋转，滚轮或双指缩放。轻点飞行器，辐射帆向前、太空舱向后分开，冷冻大脑容器从舱里升起，航线核弹与监测器向下错开；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面从飞行器前方推向后方。剖到一半时，太空舱露出蒸发散热层、金箔内壁和舱中的绝热罐与大脑，核弹露出内部装药示意；实心结构的切口显示为斜线剖面。开启左下角「核弹推进」，航线上的核弹依次滑到帆后起爆，火球与辐射前沿扩散开来，帆面被推得鼓起、泛起一圈圈涟漪，太空舱的蒸发层随之闪亮。'
    ],
    credit: '依据刘慈欣《死神永生》创作。阶梯计划由程心提出的“航线推进”构想发展而来：核弹预先布设在航线上，在帆后依次起爆，把一片“像羽毛一样轻”的飞行器推到光速的百分之一。原著给出的数据有：帆面二十五平方千米、重九点三公斤；四根五百千米长的帆索；直径四十五厘米的球形舱，起航八百五十克、加速结束五百一十克；从地球到木星轨道布设一千零四枚核弹。第九百九十七枚核弹起爆时飞行器达到预定速度，随后一根帆索断裂，飞行器偏航失踪，多年后才知它被三体舰队截获。为了能在同一画面中看清，本页把帆、索、舱与核弹的距离和比例大幅压缩；帆面加强缝线、舱内布置、绝热罐与大脑的形态、核弹与监测器的外形均为同人推演。本页为非官方同人作品。'
  }
};

const OFFSTAGE = null;
const along = (a, b, t) => a.clone().lerp(b, t);
const cableAngle = CABLE_ANGLES[3];
const partAnchors = [
  new Vector3(sailX(0.66), 0.66 * Math.cos(-0.95), 0.66 * Math.sin(-0.95)),
  along(rimPoint(cableAngle), lugPoint(cableAngle), 0.42),
  new Vector3(CAPSULE.x + 0.04, CAPSULE.r * 0.98, -0.03),
  new Vector3(CAPSULE.x, DEWAR.h / 2 + 0.028, -0.004),
  null,
  new Vector3(...MONITORS[1].at)
];

// Labels sit on surfaces that survive the 50 % cut (z <= 0). Once a deeper cut
// removes an anchor the label is hidden instead of pointing at empty space.
// The bomb label follows whichever bomb is nearest the middle of the route.
export function partAnchor(id, groups) {
  const cut = groups?.[id]?.userData.cut ?? 9;
  let anchor = partAnchors[id];
  if (id === 4) {
    const middle = routeX(ROUTE.count / 2);
    const bombs = groups?.[4]?.userData.meshes.filter(mesh => mesh.visible) ?? [];
    const near = bombs.sort((a, b) => Math.abs(a.position.x - middle) - Math.abs(b.position.x - middle))[0];
    anchor = new Vector3(near ? near.position.x : middle, ROUTE.y + ROUTE.radius * 0.9, ROUTE.z - 0.02);
  }
  return anchor.z > cut ? OFFSTAGE : anchor;
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: pulseEffects,
  anchors: {
    center: new Vector3(-0.2, -0.3, 0),
    part: partAnchor,
    exterior: [
      { id: 0, label: '辐射帆', labelOn: '被核爆推动的辐射帆', side: 'right', point: new Vector3(sailX(0.85), 0.85 * Math.cos(0.5), 0.85 * Math.sin(0.5)) },
      { id: 2, label: '载着大脑的球形舱', side: 'left', point: new Vector3(CAPSULE.x, -CAPSULE.r * 0.7, CAPSULE.r * 0.7) }
    ]
  },
  sound: {
    tones: [[32.7, .5], [49, .22], [65.4, .12], [98, .05], [130.8, .025]],
    chime: [329.63, 392, 440, 493.88, 587.33, 659.25]
  },
  enterPart: 2
};

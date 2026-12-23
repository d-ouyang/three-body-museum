import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { curvatureEffects } from './effects.mjs';
import { COIL, CORE, GLASS, HEMI, TABLE, cutFor, stageTop } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23060a12'/%3E%3Cpath d='M8 22a12 12 0 0 1 24 0' fill='none' stroke='%23e8f2ff' stroke-width='2.4'/%3E%3Cpath d='M6 22h28' stroke='%23e8f2ff' stroke-width='2.2' stroke-linecap='round'/%3E%3Cpath d='M14 22a6 6 0 0 1 12 0' fill='none' stroke='%237fd3ff' stroke-width='1.8'/%3E%3Cpath d='M17 21h6' stroke='%23ff6b5b' stroke-width='1.4'/%3E%3Ccircle cx='29' cy='12' r='2.2' fill='%23ff7a4a'/%3E%3C/svg%3E";

export const text = {
  title: '曲率驱动实验 · 星环城观测台｜三体档案',
  description: '观察《死神永生》里星环城的曲率驱动实验平台。旋转、四维剖视、拆解六组结构，并开启曲率实验：管道转红，空间网格弯曲，头发越过红线。',
  icon,
  dossier: '实验档案',
  eyebrow: '掩体纪元 · 星环城',
  name: '曲率驱动实验',
  english: 'CURVATURE TEST',
  facts: [
    { icon: 'pin', label: '地点', value: '021 实验室' },
    { icon: 'clock', label: '纪元', value: '掩体', unit: '11 年' },
    { icon: 'length', label: '样本位移', value: '两厘米' },
    { icon: 'wave', label: '实验状态', effect: true }
  ],
  archive: '曲率驱动实验',
  directoryNote: '机器内部与舱内布置为同人推演',
  partWord: '部件',
  canvas: {
    whole: '曲率驱动实验平台三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '曲率驱动实验平台内部结构，点击选择部件'
  },
  hint: { whole: '点击实验平台拆解', inside: '点击部件查看' },
  effect: {
    label: '曲率实验',
    tipOff: '开启曲率实验',
    tipOn: '结束实验',
    stateOff: '待机',
    stateOn: '曲率扰动',
    notifyOn: '曲率实验启动：管道发出红炽光，空间网格弯曲，头发越过红线。',
    notifyOff: '曲率实验结束，头发回到红线一侧。'
  },
  about: {
    paragraphs: [
      '拖动实验平台旋转，滚轮或双指缩放。轻点机器，透明罩向上升起，样本台向前移出，半球下沉，线圈与实验舱向两侧分开；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面从透明罩前方推向后方。剖到一半时，剖面正好穿过样本台中心，半球露出内部汇聚腔，实心结构的切口显示为斜线剖面。开启左下角「曲率实验」，几根管道发出红炽光，罩内的空间网格向样本附近弯曲，台上泛起扰动涟漪，头发越过红线停在另一侧。'
    ],
    credit: '依据刘慈欣《死神永生》创作。掩体纪元十一年，程心在星环城工程院基础技术 021 实验室见到曲率驱动实验：维德剪下她一截两三毫米的头发，放到透明罩中的小平台上；机器启动后，头发越过红线。原著描写了半球、管道、黑色金属平台、透明罩与小平台，但没有给出机器内部结构；本页的内腔、支架、实验舱细节、空间网格与放大后的头发样本均为同人推演。本页为非官方同人作品。'
  }
};

const anchorAt = [
  () => new Vector3(HEMI.r * 0.55, CORE.y - HEMI.r * 0.45, -0.04),
  () => new Vector3(TABLE.r * 0.62, TABLE.y, -0.04),
  () => new Vector3(GLASS.r * 0.55, CORE.y + GLASS.r * 0.45, -0.04),
  () => new Vector3(0.02, stageTop() + 0.01, -0.02),
  () => new Vector3(COIL.x, COIL.y + COIL.r * 0.35, COIL.z),
  () => new Vector3(-0.7, 0.92, 0.18)
];
const OFFSTAGE = new Vector3(0, 1e5, 0);
export function partAnchor(id, groups, { slice } = {}) {
  const cut = groups?.[id]?.userData.cut ?? (slice === undefined ? 9 : cutFor(slice));
  const point = anchorAt[id]();
  return point.z > cut ? OFFSTAGE : point;
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: curvatureEffects,
  anchors: {
    center: new Vector3(0, 0.62, -0.2),
    part: partAnchor,
    exterior: [
      { id: 0, label: '能量汇聚半球', labelOn: '红炽中的汇聚管道', side: 'left', point: new Vector3(-HEMI.r - 0.04, CORE.y - 0.12, 0.08) },
      { id: 3, label: '样本台', labelOn: '越过红线的头发', side: 'right', point: new Vector3(0.08, stageTop(), 0.04) }
    ]
  },
  sound: {
    tones: [[48, .4], [96, .16], [144, .07], [192, .03], [288, .015]],
    wind: { freq: 420, q: 0.7, gain: 0.28 },
    chime: [349.23, 392, 440, 523.25, 587.33, 659.25]
  },
  enterPart: 3
};

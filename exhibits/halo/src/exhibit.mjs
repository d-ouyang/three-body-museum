import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { warpEffects } from './effects.mjs';
import { LANDER, RING } from './layout.mjs';

// Spell the asset token dynamically so build.mjs inlines the JPEG exactly once.
const SKY_PLATE = ['SKY', 'PLATE'].join('_');
const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23040914'/%3E%3Cellipse cx='21' cy='20' rx='7' ry='13' fill='none' stroke='%23e8f2ff' stroke-width='2.6'/%3E%3Cpath d='M6 20h26' stroke='%23e8f2ff' stroke-width='2.4' stroke-linecap='round'/%3E%3Ccircle cx='31' cy='20' r='2.6' fill='%23f4d48a'/%3E%3C/svg%3E";

export const text = {
  title: '星环号 · 曲率飞船观测台｜三体档案',
  description: '在深空中观察《死神永生》里星环集团的曲率驱动飞船星环号。旋转、四维剖视、拆解六组结构，并开启曲率驱动拖出光速航迹。',
  icon,
  sky: `<img id="sky" alt="" src="${SKY_PLATE}" draggable="false">`,
  dossier: '飞船档案',
  eyebrow: '曲率驱动光速飞船',
  name: '星环号',
  english: 'HALO',
  facts: [
    { icon: 'pin', label: '研制', value: '星环集团' },
    { icon: 'length', label: '最高航速', value: '光速' },
    { icon: 'clock', label: '航向', value: 'DX3906', unit: '星系' },
    { icon: 'wave', label: '驱动状态', effect: true }
  ],
  archive: '星环号',
  directoryNote: '外形与舱内布局为同人推演',
  partWord: '部件',
  canvas: {
    whole: '星环号三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '星环号内部结构，点击选择部件'
  },
  hint: { whole: '点击飞船拆解', inside: '点击部件查看' },
  effect: {
    label: '曲率驱动',
    tipOff: '开启曲率驱动',
    tipOn: '关闭曲率驱动',
    stateOff: '常规推进',
    stateOn: '曲率航行',
    notifyOn: '曲率驱动开启：引擎环扭曲周围空间，舰尾拖出光速被降低的航迹。',
    notifyOff: '曲率驱动关闭，星环号恢复常规推进。'
  },
  about: {
    paragraphs: [
      '拖动飞船旋转，滚轮或双指缩放。轻点飞船，中轴舱段会沿航向前后分开，着陆艇向下分离；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面会从舰体前方推向后方。剖到一半时，引擎环只剩后半圈拱门，乘员舱、生态舱与聚变环都会露出来；实心结构的切口按金属、陶瓷与散热材料分层，舱壁内衬露出加强筋、管线与冷光导轨。开启左下角「曲率驱动」，能量节点依次点亮，环面泛起空间扭曲纹，随后舰尾拖出长航迹；航迹里的星光被压暗、拉长，常规尾焰随之熄灭。'
    ],
    credit: '依据刘慈欣《死神永生》创作。星环号是星环集团研制的曲率驱动飞船，能以光速航行；曲率驱动会在身后留下光速被降低的航迹。二维化打击降临时，程心与 AA 乘它逃离太阳系，前往 DX3906 星系。请注意区分：星环城是星环集团在太空中的城市与研究基地，星环号则是飞船。原著没有描写星环号的外形与尺寸，本页的环形外观、比例与舱内布局均为同人推演。本页为非官方同人作品。'
  }
};

// Number anchors sit on surfaces that stay visible at the 50 % cut (z <= 0).
// Once a deeper cut removes an anchor, it moves far off screen and the shell
// hides that label instead of leaving it pointing at empty space.
const partAnchors = [
  new Vector3(0.12, RING.mid * Math.cos(1.06), -RING.mid * Math.sin(1.06)),
  new Vector3(0.48, 0.1, -0.02),
  new Vector3(-0.4, 0.17, -0.06),
  new Vector3(-0.85, 0.2, -0.08),
  new Vector3(-1.4, 0.5 * Math.SQRT1_2, -0.5 * Math.SQRT1_2),
  new Vector3(LANDER.x - 0.05, LANDER.y - 0.02, -0.05)
];
const OFFSTAGE = new Vector3(0, 1e5, 0);
export function partAnchor(id, groups) {
  const cut = groups?.[id]?.userData.cut ?? 9;
  return partAnchors[id].z > cut ? OFFSTAGE : partAnchors[id];
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: warpEffects,
  anchors: {
    center: new Vector3(-0.45, 0, 0),
    part: partAnchor,
    exterior: [
      { id: 0, label: '曲率引擎环', labelOn: '曲率航行中的引擎环', side: 'left', point: new Vector3(0.12, -RING.outer * 0.5, RING.outer * 0.86) },
      { id: 1, label: '乘员舱与驾驶舱', side: 'right', point: new Vector3(0.5, 0.11, 0.04) }
    ]
  },
  sound: {
    tones: [[36.7, .5], [55, .24], [73.4, .12], [110, .05], [146.8, .025]],
    chime: [392, 440, 523.25, 587.33, 659.25, 783.99]
  },
  enterPart: 1
};

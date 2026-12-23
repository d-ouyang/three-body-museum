import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { homecomingEffects } from './effects.mjs';
import { HULL, MAST, PLAZA, POD } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%230a0705'/%3E%3Cpath d='M7 14h20l7 4v4l-7 4H7z' fill='none' stroke='%23f0dcc0' stroke-width='2.2' stroke-linejoin='round'/%3E%3Cpath d='M7 20h27M14 14v12M21 14v12' stroke='%23e3b071' stroke-width='1.6'/%3E%3Ccircle cx='4.5' cy='20' r='2.2' fill='%237fd3ff'/%3E%3C/svg%3E";

export const text = {
  title: '青铜时代号 · 归航观测台｜三体档案',
  description: '观察《三体》中被诱回地球的恒星级战舰青铜时代号。旋转、四维剖视、拆解六组舱段，并开启「归航」看它全功率减速、舱内灯光逐层亮起。',
  icon,
  dossier: '舰船档案',
  eyebrow: '被召回家的恒星级战舰',
  name: '青铜时代号',
  english: 'BRONZE AGE',
  facts: [
    { icon: 'pin', label: '舰长', value: '斯科特' },
    { icon: 'length', label: '舰级', value: '恒星级' },
    { icon: 'clock', label: '返航用时', value: '11', unit: '年' },
    { icon: 'wave', label: '航行状态', effect: true }
  ],
  archive: '青铜时代号',
  directoryNote: '外形与舱内布局为同人推演',
  partWord: '舱段',
  canvas: {
    whole: '青铜时代号三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '青铜时代号内部结构，点击选择舱段'
  },
  hint: { whole: '点击舰体拆解', inside: '点击舱段查看' },
  effect: {
    label: '归航',
    tipOff: '开始归航减速',
    tipOn: '停止归航减速',
    stateOff: '深空巡航',
    stateOn: '归航减速中',
    notifyOn: '归航：舰尾朝向地球，星际引擎全功率减速，舱内灯光一层层亮起。',
    notifyOff: '引擎关闭，青铜时代号回到深空巡航。'
  },
  about: {
    paragraphs: [
      '拖动舰体旋转，滚轮或双指缩放。轻点舰体，舰首装甲向前推出，两条侧舷生态舱段向两侧展开，舰尾广场向下分离，聚变引擎向舰尾退开，通信天线向上抬起；点选任一舱段可单独放大查看。',
      '「四维剖视」用一个竖直剖面从右舷推向左舷，50% 时正好沿中线切开舰体，三层甲板、深海加速舱、弹架与聚变环都会露出来，实心结构的切口显示为斜线剖面。开启左下角「归航」，舰尾的星际引擎全功率反推减速，掠过舰体的星尘由急转缓，舱内灯光从底层到顶层依次亮起，最后点亮舰尾广场的大舷窗。'
    ],
    credit: '依据刘慈欣《黑暗森林》《死神永生》中的情节创作：青铜时代号与量子号在末日战役中逃脱水滴的攻击，随后在黑暗战役中用次声波氢弹袭击了量子号；威慑建立后它被召回地球，全体船员却在欢迎仪式后被以反人类罪逮捕。史耐德在交接时用舰上的超远程通信系统向蓝色空间号发出“不要返航”的警报。舰尾广场、舷窗、球形舱、通信系统、生态与冬眠系统都出自原著，但原著没有描写这艘战舰的外形与尺寸；本页的六棱柱舰体、侧舷舱段、青铜配色与各舱段结构均为同人推演，外观为原创设计。本页为非官方同人作品。'
  },
  sky: '<div id="sky" aria-hidden="true"><i class="home"></i></div>'
};

// Number anchors sit on upward faces at z >= 0, so they survive the 50 % cut
// and face the viewer under the default tilt. The pods' number rides on the
// port pod, which the cut removes first; a removed anchor hides its number.
const partAnchors = [
  new Vector3(-0.45, HULL.top + 0.005, 0.12),
  new Vector3(1.6, 0.37, 0.08),
  new Vector3(0.15, POD.y + POD.r * Math.cos(Math.PI / 6) + 0.01, -POD.z),
  new Vector3(PLAZA.aft + 0.12, HULL.top + 0.005, 0.12),
  new Vector3(-2.08, 0.115, 0.05),
  new Vector3(MAST.x, MAST.top + 0.02, 0.02)
];

export function partAnchor(id, groups) {
  const point = partAnchors[id].clone();
  const cut = groups?.[id]?.userData.cut ?? -9;
  if (point.z < cut) return null;
  if (id === 2 && groups) {
    const port = groups[2].children.find(child => child.userData.side === -1);
    if (port) point.z += port.position.z;
  }
  return point;
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: homecomingEffects,
  anchors: {
    center: new Vector3(0, 0.1, 0),
    part: partAnchor,
    exterior: [
      { id: 5, label: '超远程通信天线', side: 'right', point: new Vector3(MAST.x - 0.08, MAST.top + 0.08, 0) },
      { id: 3, label: '舰尾广场舷窗', labelOn: '亮灯的舰尾舷窗', side: 'right', point: new Vector3(PLAZA.aft - 0.005, -0.3, -0.12) }
    ]
  },
  sound: {
    tones: [[30.9, .5], [46.2, .24], [61.7, .12], [92.5, .05]],
    wind: { freq: 140, q: .6, gain: .45 },
    chime: [293.66, 349.23, 392, 440, 523.25, 587.33]
  },
  enterPart: 0
};

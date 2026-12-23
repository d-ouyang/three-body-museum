import { Vector3 } from 'three';
import { catalog, createProbe, HULL_RADIUS } from './model.mjs';
import { frame } from './framing.mjs';
import { gravitationalEffects } from './effects.mjs';

// buildExhibit replaces every occurrence of the asset key in the finished page,
// including the bundled copy of `text`; spelling the key out only in the page
// keeps the 1 MB sky plate from being inlined twice.
const SKY_PLATE = ['SKY', 'PLATE'].join('_');

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23050b16'/%3E%3Crect x='7' y='15' width='26' height='10' rx='5' fill='%23e8f2ff'/%3E%3C/svg%3E";

const text = {
  title: '万有引力号 · 恒星级战舰观测台｜三体档案',
  description: '在深空中观察《三体》万有引力号恒星级战舰。旋转、四维剖视、拆解六组结构并启动引力波广播。',
  icon,
  dossier: '战舰档案',
  eyebrow: '恒星级引力波发射舰',
  name: '万有引力',
  english: 'GRAVITY',
  facts: [
    { icon: 'length', label: '舰体全长', value: '1500', unit: 'm' },
    { icon: 'clock', label: '振动弦半衰期', value: '≈ 50', unit: '年' },
    { icon: 'wave', label: '广播状态', effect: true }
  ],
  archive: '万有引力号',
  directoryNote: '内部布置含同人推演',
  partWord: '舱段',
  canvas: {
    whole: '万有引力号三维战舰，拖动旋转，点击或按回车拆解',
    inside: '万有引力号内部结构，点击选择舱段'
  },
  hint: { whole: '点击舰体拆解', inside: '点击舱段查看' },
  effect: {
    label: '引力波广播',
    tipOff: '启动引力波宇宙广播',
    tipOn: '停止引力波广播',
    stateOff: '待命',
    stateOn: '发射中',
    notifyOn: '引力波宇宙广播已启动，简并态振动弦全频共振。',
    notifyOff: '引力波广播停止，恢复静默巡航。'
  },
  about: {
    paragraphs: [
      '拖动万有引力号旋转，滚轮或双指缩放。轻点白色圆柱舰体，六组舱段会沿中轴线分离，点选任一舱段可单独放大查看。',
      '在「四维剖视」里拖动滑块，可切开圆柱外壳直视贯穿全舰的简并态振动弦。开启左下角「引力波广播」，即可观察全舰共振并发射引力波涟漪。'
    ],
    credit: '依据刘慈欣《三体Ⅲ·死神永生》中的描写创作。万有引力号长 1500 米，呈规则白色圆柱体，前端为一号广场透明半球罩，尾部为三联聚变喷口与独立球形发射控制舱，中轴贯穿简并态振动弦。内部磁约束环与舱段排布为同人推演。'
  },
  sky: `<img id="sky" alt="" src="${SKY_PLATE}" draggable="false">`
};

// Default views have no roll about the hull axis, so the hull label sits where
// the old view-dependent point (facing + 0.35 rad) was. The engine label leans
// left from the upper rim: on the right, the shell's short portrait leader
// clamps it back over its own dot.
const RIM = 0.35;
const exterior = [
  { id: 0, label: '白色圆柱舰体', labelOn: '引力波共振舰体', side: 'left',
    point: new Vector3(-0.6, HULL_RADIUS * Math.sin(RIM), HULL_RADIUS * Math.cos(RIM)) },
  { id: 5, label: '三联聚变喷口', side: 'left',
    point: new Vector3(1.58, HULL_RADIUS * Math.sin(1), HULL_RADIUS * Math.cos(1)) }
];

// Number anchors sit on the hull axis, alternately above and below it; the hull
// anchor rides on the upper shell as it lifts away.
function part(id, groups) {
  const lift = groups[0].children[0].position.y;
  if (id === 0) return new Vector3(-0.5, HULL_RADIUS - 0.06 + lift, 0);
  const start = lift > 0.0001 ? Math.min(catalog[id].size * 0.18, 0.16) : 0.16;
  return new Vector3(0, (id % 2 === 0 ? 1 : -1) * start, 0);
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: gravitationalEffects,
  anchors: { center: new Vector3(), part, exterior },
  sound: {
    tones: [[48, .54], [72, .26], [96.2, .14], [144.3, .07], [192.5, .04]],
    chime: [293.66, 392, 440, 493.88, 587.33, 659.25]
  },
  enterPart: 2
};

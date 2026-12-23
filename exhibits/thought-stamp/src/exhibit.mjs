import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { stampEffects } from './effects.mjs';
import { CABINET, CLAMP, DESK, HEAD, HOLO, HOOD, cutFor } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23060a12'/%3E%3Cpath d='M9 22a11 11 0 0 1 22 0' fill='none' stroke='%23e8f2ff' stroke-width='2.6' stroke-linecap='round'/%3E%3Cpath d='M6 15h28' stroke='%237fd3ff' stroke-width='2' stroke-linecap='round'/%3E%3Ccircle cx='20' cy='25' r='6' fill='none' stroke='%23e8f2ff' stroke-width='2'/%3E%3Ccircle cx='22' cy='23.5' r='2.4' fill='%23ff6b5b'/%3E%3C/svg%3E";

export const text = {
  title: '思想钢印 · 信念中心观测台｜三体档案',
  description: '观察《黑暗森林》中希恩斯与山杉惠子发明的思想钢印设备。旋转、四维剖视、拆解六组结构，并亲手“打上钢印”：扫描环亮起，全息脑云中的一块区域被锁定变色。',
  icon,
  dossier: '设备档案',
  eyebrow: '危机纪元 · 信念中心',
  name: '思想钢印',
  english: 'MENTAL SEAL',
  facts: [
    { icon: 'pin', label: '发明者', value: '希恩斯夫妇' },
    { icon: 'clock', label: '纪元', value: '危机', unit: '20 年' },
    { icon: 'length', label: '允许命题', value: '1', unit: '条' },
    { icon: 'wave', label: '钢印状态', effect: true }
  ],
  archive: '思想钢印',
  directoryNote: '设备外形与布局为同人推演',
  partWord: '部件',
  canvas: {
    whole: '思想钢印设备三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '思想钢印内部结构，点击选择部件'
  },
  hint: { whole: '点击设备拆解', inside: '点击部件查看' },
  effect: {
    label: '打上钢印',
    tipOff: '打上钢印',
    tipOn: '结束操作',
    stateOff: '待机',
    stateOn: '钢印写入',
    notifyOn: '思想钢印启动：定位装置合拢，扫描环亮起，按钮转为绿光，全息脑云中的一块判断区域被锁定。',
    notifyOff: '思想钢印操作完成，定位装置分离。'
  },
  about: {
    paragraphs: [
      '拖动设备旋转，滚轮或双指缩放。轻点设备，扫描罩向上升起，定位装置向前移出，命题平台、全息脑云与控制机柜向外分开；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面从命题平台前方推向立柱。剖到一半时，剖面正好穿过头部所在的位置，扫描罩只剩后半边，罩内的定位托垫、座椅靠背与机柜的剖面都会露出来；实心结构的切口显示为斜线剖面。开启左下角「打上钢印」，定位托垫合拢，扫描环与扫描带亮起，一道扫描光幕在罩内上下扫过，平台上的按钮由红转绿，信号流向全息脑云，其中一块区域被锁定、染成钢印般的红金色。'
    ],
    credit: '依据刘慈欣《黑暗森林》创作。面壁者希恩斯与妻子山杉惠子在研究思维时，偶然发现解析摄像机的强化扫描能让大脑不经思考就认定一个命题为真，由此造出思想钢印。行星防御理事会只允许它在“信念中心”对自愿的太空军成员使用，命题只有一条，即信念碑上的胜利信念。原著写到了扫描器、定位装置、小平台、信念簿与红色按钮，但没有描写设备的外形与尺寸；本页的造型、比例、全息脑云投影与控制机柜均为同人推演。本页为非官方同人作品。'
  }
};

// Number anchors sit on surfaces that stay visible at the 50 % cut
// (z <= head centre), except the platform, which the cut removes first.
// Once a cut passes an anchor it moves far off screen and the shell hides it.
const reach = CLAMP.open - CLAMP.shut;
const anchorAt = [
  () => new Vector3(HEAD.x + HOOD.ring + 0.01, HOOD.ringY, HEAD.z - 0.02),
  effect => new Vector3(HEAD.x + CLAMP.shut + 0.03 + reach * (1 - effect), HEAD.y + 0.04, HEAD.z - 0.02),
  () => new Vector3(0.14, 1.0, -0.33),
  () => new Vector3(DESK.x + 0.1, DESK.y + 0.03, DESK.z),
  () => new Vector3(HOLO.x, HOLO.y + 0.08, -0.3),
  () => new Vector3(CABINET.x + 0.1, 1.3, -0.3)
];
const OFFSTAGE = new Vector3(0, 1e5, 0);
export function partAnchor(id, groups, { slice, effect = 0 } = {}) {
  const cut = groups?.[id]?.userData.cut ?? (slice === undefined ? 9 : cutFor(slice));
  const point = anchorAt[id](effect);
  return point.z > cut ? OFFSTAGE : point;
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: stampEffects,
  anchors: {
    center: new Vector3(0, 0.95, -0.2),
    part: partAnchor,
    exterior: [
      { id: 0, label: '扫描罩', labelOn: '扫描中的扫描罩', side: 'left', point: new Vector3(HEAD.x - HOOD.ring - 0.02, HOOD.ringY, HEAD.z) },
      { id: 4, label: '全息脑云', labelOn: '被锁定的判断区域', side: 'right', point: new Vector3(HOLO.x + HOLO.size[0], HOLO.y, HOLO.z) }
    ]
  },
  sound: {
    tones: [[60, .32], [120, .18], [180, .08], [240, .04], [480, .015]],
    wind: { freq: 900, q: 0.6, gain: 0.4 },
    chime: [523.25, 587.33, 659.25, 783.99, 880, 1046.5]
  },
  enterPart: 1
};

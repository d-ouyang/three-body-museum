import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { cradleEffects } from './effects.mjs';
import { ANCHOR, VITALS, WATCH, cutFor } from './layout.mjs';

const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23080a10'/%3E%3Crect x='12' y='10' width='16' height='20' rx='3' fill='none' stroke='%23e8f2ff' stroke-width='2.2'/%3E%3Cpath d='M14 20h3l2-5 2 10 2-6h3' fill='none' stroke='%237CFFB0' stroke-width='1.6'/%3E%3Ccircle cx='30' cy='14' r='2.4' fill='%23ff5a48'/%3E%3C/svg%3E";

export const text = {
  title: '摇篮系统 · 反触发装置观测台｜三体档案',
  description: '观察《黑暗森林》里连着心跳的摇篮系统。旋转、四维剖视、拆解六组结构，并模拟心跳停止：心电变平，倒计时开始，信号链路依次变红。',
  icon,
  dossier: '摇篮档案',
  eyebrow: '危机纪元 · 黑暗森林威慑',
  name: '摇篮系统',
  english: 'CRADLE SYSTEM',
  facts: [
    { icon: 'pin', label: '执掌', value: '罗辑' },
    { icon: 'clock', label: '维持信号', value: '每秒 1', unit: '次' },
    { icon: 'wave', label: '部署', value: '日轨核弹' },
    { icon: 'length', label: '链路状态', effect: true }
  ],
  archive: '摇篮系统',
  directoryNote: '装置外形与链路布局为同人推演',
  partWord: '部件',
  canvas: {
    whole: '摇篮系统三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '摇篮系统内部结构，点击选择部件'
  },
  hint: { whole: '点击摇篮拆解', inside: '点击部件查看' },
  effect: {
    label: '心跳停止',
    tipOff: '模拟心跳停止',
    tipOn: '恢复维持信号',
    stateOff: '维持信号中',
    stateOn: '反触发中断',
    notifyOn: '心跳停止：心电曲线逐渐变平，倒计时开始，连接核弹的信号链路依次变红。',
    notifyOff: '心跳恢复，摇篮系统重新发出维持信号。'
  },
  about: {
    paragraphs: [
      '拖动模型旋转，滚轮或双指缩放。轻点展品，腕表、体征台、发射器、链路节点与日轨示意会分开；点选任一部件可以单独放大查看。',
      '在「四维剖视」里拖动滑块，竖直剖面从腕表前方推向太阳。剖到一半时，表壳只剩后半，电路板与传感器露出来，链路节点也会切开看见芯核；实心结构的切口显示为斜线剖面。开启左下角「心跳停止」，体征台上的心电曲线逐渐变平，倒计时开始走秒，从腕表到核弹的信号弧依次由青转红。'
    ],
    credit: '依据刘慈欣《黑暗森林》创作。摇篮是反触发系统：维持信号不断发出，一旦中断，受控核弹就会引爆。雷迪亚兹在听证会上展示过腕上的“摇篮”，事后承认那只是骗局；两个世纪后，罗辑把生命体征监测仪接到雪地工程的日轨核弹上，以自己的生命建立黑暗森林威慑。原著写到手表大小的监测仪、每秒一次的维持信号和通讯链路，但没有描写装置外形与尺寸；本页的表壳、体征台、发射天线、节点造型与日轨示意均为同人推演。单枚油膜氢弹见馆内「恒星型氢弹」展品。本页为非官方同人作品。'
  }
};

const OFFSTAGE = new Vector3(0, 1e5, 0);
export function partAnchor(id, groups, { slice } = {}) {
  const cut = groups?.[id]?.userData.cut ?? (slice === undefined ? 9 : cutFor(slice));
  const point = new Vector3(...ANCHOR[id]);
  return point.z > cut ? OFFSTAGE : point;
}

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: cradleEffects,
  anchors: {
    center: new Vector3(-0.05, 0.36, -0.02),
    part: partAnchor,
    exterior: [
      { id: 0, label: '手腕监测器', labelOn: '停止跳动的监测器', side: 'left', point: new Vector3(WATCH.x, WATCH.y + 0.14, WATCH.z + 0.08) },
      { id: 1, label: '生命体征台', labelOn: '变平的心电曲线', side: 'right', point: new Vector3(VITALS.x + 0.2, VITALS.y + 0.12, VITALS.z + 0.04) }
    ]
  },
  sound: {
    tones: [[48, .28], [72, .14], [96, .07], [144, .03], [48.5, .04]],
    wind: { freq: 420, q: 0.5, gain: 0.25 },
    chime: [392, 440, 493.88, 523.25, 587.33, 659.25]
  },
  enterPart: 0
};

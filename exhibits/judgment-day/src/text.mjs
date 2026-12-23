const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23050b16'/%3E%3Cpath d='M7 24h22l4-5H11z' fill='none' stroke='%23e8f2ff' stroke-width='2.2' stroke-linejoin='round'/%3E%3Cpath d='M14 19v-6h7v6' fill='none' stroke='%23e8f2ff' stroke-width='2'/%3E%3Cpath d='M5 15h30M5 20h30M5 29h30' stroke='%23ffc46b' stroke-width='.9' opacity='.8'/%3E%3C/svg%3E";

export const text = {
  title: '审判日号 · 盖拉德水道观测台｜三体档案',
  description: '在巴拿马运河盖拉德水道观察《三体》中的审判日号。旋转、四维剖视、拆解六组结构，并开启“古筝行动”查看纳米飞刃切开船体的结果。',
  icon,
  dossier: '巨轮档案',
  eyebrow: '古筝行动的目标',
  name: '审判日号',
  english: 'JUDGMENT DAY',
  facts: [
    { icon: 'pin', label: '巴拿马运河', value: '盖拉德水道' },
    { icon: 'length', label: '飞刃间距', value: '≈ 0.5', unit: 'm' },
    { icon: 'clock', label: '船长', value: '≈ 170', unit: 'm · 推演' },
    { icon: 'wave', label: '行动状态', effect: true }
  ],
  archive: '审判日号',
  directoryNote: '船体尺寸与舱室布局为同人推演',
  partWord: '部件',
  canvas: {
    whole: '审判日号与盖拉德水道三维模型，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。',
    inside: '审判日号内部结构，点击选择部件'
  },
  hint: { whole: '点击巨轮拆解', inside: '点击部件查看' },
  effect: {
    label: '古筝行动',
    tipOff: '开启古筝行动',
    tipOn: '复原航行状态',
    stateOff: '航行中',
    stateOn: '切割完成',
    notifyOn: '两岸立柱间的纳米飞刃已就位，船体被水平切成一片片薄层。',
    notifyOff: '复原为切割之前的航行状态。'
  },
  about: {
    paragraphs: [
      '拖动模型旋转，滚轮或双指缩放。轻点巨轮，船体会按分段分层抬起：船首、船尾向两端略微分开，计算机中心从船体中段升出，上层建筑位于最高处；点选任一部件可单独放大查看。',
      '「四维剖视」中的竖直剖面沿船宽方向推进，50% 时正好切过船体中线，露出货舱、计算机中心与机舱，水下部分以半透明水体显示。左下角「古筝行动」显示两岸立柱之间的飞刃细丝阵列：船体沿每根细丝所在高度被水平切开，各层薄片向船首方向错开，切口以暖金色细线标出。展品定格在巨轮刚刚驶过立柱的时刻。'
    ],
    credit: '依据刘慈欣《三体》中“古筝行动”的情节创作：审判日号是 ETO 降临派的巨轮，船上的计算机中心存有与三体世界的通信记录；行动在巴拿马运河最窄的盖拉德水道两岸立柱之间张设间距约半米的纳米材料“飞刃”，巨轮驶过后被切成薄片，数据得以保全。船体尺寸、舱室布局、立柱结构与细丝数量均为同人推演，外观为原创设计。本页为非官方同人作品。'
  }
};

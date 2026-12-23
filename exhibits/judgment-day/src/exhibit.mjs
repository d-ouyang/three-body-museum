import { Vector3 } from 'three';
import { catalog, createProbe } from './model.mjs';
import { frame } from './framing.mjs';
import { guzhengEffects } from './effects.mjs';
import { text } from './text.mjs';
import { COMPUTER, FUNNEL, PILLAR, SUPER } from './layout.mjs';

// Number anchors sit on surfaces that stay visible at the 50 % cut (z <= 0).
const partAnchors = [
  new Vector3(PILLAR.x, PILLAR.top - 0.08, -PILLAR.z),
  new Vector3(0.95, 0.24, -0.1),
  new Vector3(SUPER.x1, 0.42, -0.1),
  new Vector3((COMPUTER.x0 + COMPUTER.x1) / 2, 0.0, -0.16),
  new Vector3(FUNNEL.x, 0.56, -FUNNEL.rz),
  new Vector3(-1.6, 0.24, -0.05)
];

export default {
  text,
  catalog,
  createProbe,
  frame,
  effects: guzhengEffects,
  anchors: {
    center: new Vector3(-0.2, 0.2, 0),
    part: id => partAnchors[id],
    exterior: [
      { id: 0, label: '两岸飞刃立柱', labelOn: '纳米飞刃阵列', side: 'left', point: new Vector3(PILLAR.x, PILLAR.top - 0.05, PILLAR.z) },
      { id: 2, label: '上层建筑与驾驶台', side: 'right', point: new Vector3(SUPER.x1, SUPER.mast - 0.2, 0.2) }
    ]
  },
  sound: {
    tones: [[36.7, .5], [55, .24], [73.4, .12], [110, .05]],
    wind: { freq: 260, q: .5, gain: .8 },
    chime: [293.66, 329.63, 369.99, 440, 493.88, 587.33]
  },
  enterPart: 3
};

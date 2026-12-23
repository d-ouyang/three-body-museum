import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import {
  accelerationPods, bridge, commArray, ecology, hull, propulsion, radiators, reactorCore
} from '../src/components.mjs';
import { ECO, HULL, beam, insideHull } from '../src/layout.mjs';

function points(geometry) {
  const p = geometry.getAttribute('position');
  return Array.from({ length: p.count }, (_, i) => new Vector3().fromBufferAttribute(p, i));
}
function span(vs, axis) {
  const values = vs.map(v => v[axis]);
  return { min: Math.min(...values), max: Math.max(...values) };
}

const skin = points(hull().shell);
const sx = span(skin, 'x'), sy = span(skin, 'y'), sz = span(skin, 'z');
const length = sx.max - sx.min, width = sz.max - sz.min, thickness = sy.max - sy.min;

test('舰体：扁平箭形，全长 ≥ 3 × 舰宽，舰宽 ≥ 2 × 厚度', () => {
  assert.ok(length >= 3 * width, `全长 ${length.toFixed(2)} 不足舰宽 ${width.toFixed(2)} 的 3 倍`);
  assert.ok(width >= 2 * thickness, `舰宽 ${width.toFixed(2)} 不足厚度 ${thickness.toFixed(2)} 的 2 倍`);
});

test('舰体：最宽处位于舰体后半部，舰艏收成尖端', () => {
  const widest = skin.reduce((a, b) => (Math.abs(b.z) > Math.abs(a.z) ? b : a));
  assert.ok(widest.x < (sx.min + sx.max) / 2, `最宽处 x = ${widest.x.toFixed(2)} 不在后半部`);
  for (const v of skin.filter(v => v.x > HULL.bow - 0.05)) {
    assert.ok(Math.abs(v.z) < 0.02, `舰艏附近过宽: z = ${v.z.toFixed(3)}`);
  }
  assert.ok(Math.abs(sx.max - HULL.bow) < 1e-6 && Math.abs(sx.min - HULL.stern) < 1e-6);
});

test('舰体内部：舱壁、甲板、龙骨与弹舱都在舰体横截面以内', () => {
  for (const v of points(hull().core)) {
    assert.ok(insideHull(v.x, v.y, v.z, -1e-4), `舰体内部结构穿出外壳: (${v.x.toFixed(3)}, ${v.y.toFixed(3)}, ${v.z.toFixed(3)})`);
  }
});

test('舰桥：深海加速舱阵列位于舰体横截面以内，且跨越中线 z = 0', () => {
  const pods = points(accelerationPods());
  assert.ok(pods.length > 0);
  for (const v of pods) {
    assert.ok(insideHull(v.x, v.y, v.z, 0.005), `加速舱穿出舰体: (${v.x.toFixed(3)}, ${v.y.toFixed(3)}, ${v.z.toFixed(3)})`);
  }
  const z = span(pods, 'z');
  assert.ok(z.min < 0 && z.max > 0);
  const shell = points(bridge().shell);
  assert.ok(span(shell, 'y').max > HULL.top + 0.08, '舰桥上层建筑应高出舰背');
});

test('生态循环舱：位于舰体中点之前，内部结构都在穹顶椭球内，穹顶露出舰背', () => {
  assert.ok(ECO.x > (HULL.stern + HULL.bow) / 2, '生态舱应位于前半部');
  const { core, glass } = ecology();
  for (const v of points(core)) {
    const e = ((v.x - ECO.x) / ECO.rx) ** 2 + ((v.y - ECO.y) / ECO.ry) ** 2 + (v.z / ECO.rz) ** 2;
    assert.ok(e <= 1.0001, `生态舱内部结构穿出穹顶: (${v.x.toFixed(3)}, ${v.y.toFixed(3)}, ${v.z.toFixed(3)})`);
  }
  const dome = points(glass);
  assert.ok(span(dome, 'y').max > HULL.top, '穹顶应露出舰背');
  for (const v of dome.filter(v => v.y < -0.02)) {
    assert.ok(insideHull(v.x, v.y, v.z, -1e-3), '穹顶下半部应藏在舰体内');
  }
});

test('散热板：左右两翼对称，总翼展 > 2.5 × 舰宽，翼根贴合舰体侧缘', () => {
  const { port, starboard } = radiators();
  const left = points(port), right = points(starboard);
  const total = span(right, 'z').max - span(left, 'z').min;
  assert.ok(total > 2.5 * width, `翼展 ${total.toFixed(2)} 不足舰宽的 2.5 倍`);
  assert.ok(span(left, 'z').max < 0 && span(right, 'z').min > 0, '两翼应分居左右舷');
  assert.ok(Math.abs(span(right, 'z').max + span(left, 'z').min) < 1e-6, '两翼应对称');
  const rootGap = Math.min(...right.map(v => v.z - beam(v.x)));
  assert.ok(rootGap < 0.02, `翼根离舰体侧缘过远: ${rootGap.toFixed(3)}`);
});

test('聚变推进段：反应堆在舰体内，喷口位于舰尾之后', () => {
  for (const v of points(reactorCore())) {
    assert.ok(insideHull(v.x, v.y, v.z, 0.005), `反应堆穿出舰体: (${v.x.toFixed(3)}, ${v.y.toFixed(3)}, ${v.z.toFixed(3)})`);
  }
  const engine = points(propulsion().core);
  assert.ok(span(engine, 'x').min < HULL.stern - 0.25, '喷口应伸出舰尾');
});

test('通讯阵列：桅杆立在舰背上，高于舰桥顶部', () => {
  const mast = points(commArray().core);
  const y = span(mast, 'y');
  assert.ok(y.min < HULL.top && y.min > HULL.top - 0.05, '桅杆底座应贴合舰背');
  assert.ok(y.max > span(points(bridge().shell), 'y').max, '天线应高于舰桥');
});

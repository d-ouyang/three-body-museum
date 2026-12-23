import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { assertFramed } from '@three-body/shell/testing.mjs';
import { extents, frame } from '../src/framing.mjs';
import { bounds, catalog } from '../src/model.mjs';

test('取景：六种视口 × 整体 / 剖视 / 拆解 / 单件，模型都完整落在可视区域内', () => {
  assertFramed(frame, extents, [
    ['whole', -1], ['cut', -1], ['apart', -1],
    ['whole', 0], ['whole', 1], ['whole', 2], ['apart', 3], ['whole', 4], ['cut', 5]
  ]);
});

test('取景：拆解视图包含每个部件加上拆解位移后的包围盒', () => {
  extents('apart').forEach((box, i) => {
    const moved = bounds()[i].clone().translate(new Vector3(...catalog[i].travel));
    assert.ok(box.equals(moved), `${catalog[i].digit} 拆解包围盒错误`);
  });
});

test('取景：包围盒按完全展开的镜膜计算，开关切换不会改变取景', () => {
  const area = { left: 0, right: 1200, top: 0, bottom: 800 };
  const a = frame(area, 'whole', false, -1, undefined, { effect: true });
  const b = frame(area, 'whole', false, -1, undefined, { effect: false });
  assert.equal(a.scale, b.scale);
  assert.ok(bounds()[1].max.x >= 1.29, '镜膜包围盒应为展开尺寸');
});

test('取景：单件模式以部件包围盒中心为旋转中心，并比整体视图放得更大', () => {
  const area = { left: 0, right: 1200, top: 0, bottom: 800 };
  const whole = frame(area, 'whole', false);
  for (const id of [0, 3]) {
    const solo = frame(area, 'whole', false, id);
    assert.ok(solo.scale > whole.scale * 1.8, `${catalog[id].digit} 单件放大不足`);
    assert.ok(solo.pivot.distanceTo(bounds()[id].getCenter(new Vector3())) < 1e-9);
  }
});

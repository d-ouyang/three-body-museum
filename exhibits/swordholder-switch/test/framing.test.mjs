import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { assertFramed } from '@three-body/shell/testing.mjs';
import { extents, frame } from '../src/framing.mjs';
import { bounds, catalog } from '../src/model.mjs';

test('取景：六种视口 × 整体 / 剖视 / 拆解 / 六个单件，模型都完整落在可视区域内', () => {
  assertFramed(frame, extents, [
    ['whole', -1], ['cut', -1], ['apart', -1],
    ['whole', 0], ['whole', 1], ['whole', 2], ['apart', 3], ['cut', 4], ['whole', 5]
  ]);
});

test('取景：拆解视图包含每个部件加上拆解位移后的包围盒', () => {
  extents('apart').forEach((box, i) => {
    const moved = bounds()[i].clone().translate(new Vector3(...catalog[i].travel));
    assert.ok(box.equals(moved), `${catalog[i].digit} 拆解包围盒错误`);
  });
});

test('取景：剖视只需容纳剖面左侧保留的部分，滑杆归零时恢复整体范围', () => {
  const area = { left: 0, right: 1200, top: 0, bottom: 800 };
  const q = frame(area, 'whole', false).q;
  const whole = frame(area, 'whole', false, -1, q).scale;
  assert.ok(frame(area, 'whole', false, -1, q, { slice: 0.5 }).scale === whole, '整体视图不受滑杆影响');
  assert.ok(frame(area, 'cut', false, -1, q, { slice: 0.5 }).scale > whole * 1.1, '剖切后模型应放大入镜');
  assert.ok(Math.abs(frame(area, 'cut', false, -1, q, { slice: 0 }).scale - whole) < 1e-9);
  for (const box of extents('cut', -1, 0.5)) assert.ok(box.max.x <= 1e-9);
  assert.equal(extents('cut', -1, 0).length, 6);
});

test('取景：开关座的包围盒同时容纳关闭与完全开启的护盖', () => {
  const cradle = bounds()[1];
  assert.ok(cradle.min.x < -0.12, '开启的护盖翻向左侧');
  assert.ok(cradle.max.y > 0.3, '开启的护盖竖起后高出关闭时的顶面');
});

test('取景：单件模式以部件包围盒中心为旋转中心，红色开关单件放大到整体的 4 倍以上', () => {
  const area = { left: 0, right: 1200, top: 0, bottom: 800 };
  const whole = frame(area, 'whole', false);
  for (const id of [0, 1, 2]) {
    const solo = frame(area, 'whole', false, id);
    assert.ok(solo.scale > whole.scale * 1.8, `${catalog[id].digit} 单件放大不足`);
    assert.ok(solo.pivot.distanceTo(bounds()[id].getCenter(new Vector3())) < 1e-9);
  }
  assert.ok(frame(area, 'whole', false, 0).scale > whole.scale * 4);
});

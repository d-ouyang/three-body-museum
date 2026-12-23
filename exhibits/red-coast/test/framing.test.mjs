import test from 'node:test';
import assert from 'node:assert/strict';
import { assertFramed } from '@three-body/shell/testing.mjs';
import { extents, frame } from '../src/framing.mjs';


test('取景：六种视口 × 整体 / 剖视 / 拆解 / 单件，模型都完整落在可视区域内', () => {
  assertFramed(frame, extents, [['whole', -1], ['cut', -1], ['apart', -1], ['whole', 1], ['whole', 3]]);
});

test('取景：单件模式以部件包围盒中心为旋转中心，并比整体视图放得更大', () => {
  const area = { left: 0, right: 1200, top: 0, bottom: 800 };
  const whole = frame(area, 'whole', false);
  const solo = frame(area, 'whole', false, 3);
  assert.ok(solo.scale > whole.scale * 2);
  assert.ok(solo.pivot.length() > 0.1);
});

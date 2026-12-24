import test from 'node:test';
import assert from 'node:assert/strict';
import { assertFramed } from '@three-body/shell/testing.mjs';
import { extents, frame } from '../src/framing.mjs';
import { WING } from '../src/layout.mjs';
import { bounds } from '../src/model.mjs';

test('取景：六种视口 × 整体 / 剖视 / 拆解 / 单件，模型都完整落在可视区域内', () => {
  assertFramed(frame, extents, [
    ['whole', -1], ['cut', -1], ['apart', -1],
    ['whole', 0], ['whole', 1], ['whole', 2], ['whole', 3], ['whole', 4], ['whole', 5]
  ]);
});

test('取景：拆解包围盒包含部件位移与两翼外展', () => {
  const apart = extents('apart');
  const whole = bounds();
  assert.ok(apart[1].max.y > whole[1].max.y + 0.6, '舰桥上抬应计入取景');
  assert.ok(apart[4].min.x < whole[4].min.x - 0.7, '推进段后移应计入取景');
  assert.ok(apart[3].max.z >= whole[3].max.z + WING.split - 1e-9, '右翼外展应计入取景');
  assert.ok(apart[3].min.z <= whole[3].min.z - WING.split + 1e-9, '左翼外展应计入取景');
});

test('取景：单件模式以部件包围盒中心为旋转中心，并比整体视图放得更大', () => {
  const area = { left: 0, right: 1200, top: 0, bottom: 800 };
  const whole = frame(area, 'whole', false);
  const solo = frame(area, 'whole', false, 2);
  assert.ok(solo.scale > whole.scale * 2.5);
  assert.ok(solo.pivot.distanceTo(bounds()[2].getCenter(solo.pivot.clone())) < 1e-9);
  assert.ok(solo.pivot.length() > 0.3);
});

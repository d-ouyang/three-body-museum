import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { assertFramed } from '@three-body/shell/testing.mjs';
import { extents, frame } from '../src/framing.mjs';
import { bounds, catalog } from '../src/model.mjs';

test('取景：六种视口 × 整体 / 剖视 / 拆解 / 六个单件，模型都完整落在可视区域内', () => {
  assertFramed(frame, extents, [
    ['whole', -1], ['cut', -1], ['apart', -1],
    ['whole', 0], ['whole', 1], ['whole', 2], ['apart', 3], ['apart', 4], ['cut', 5]
  ]);
});

test('取景：拆解视图包含每个部件加上拆解位移后的包围盒', () => {
  extents('apart').forEach((box, i) => {
    const moved = bounds()[i].clone().translate(new Vector3(...catalog[i].travel));
    assert.ok(box.equals(moved), `${catalog[i].digit} 拆解包围盒错误`);
  });
});

test('取景：推进器包围盒预留点火尾焰，单件模式以部件中心为旋转中心并放大', () => {
  assert.ok(bounds()[5].min.x < -2.9);
  const area = { left: 0, right: 1200, top: 0, bottom: 800 };
  const whole = frame(area, 'whole', false);
  for (const id of [3, 4, 5]) {
    const solo = frame(area, 'whole', false, id);
    assert.ok(solo.scale > whole.scale * 2, `${catalog[id].digit} 单件放大不足`);
    assert.ok(solo.pivot.distanceTo(bounds()[id].getCenter(new Vector3())) < 1e-9);
  }
});

test('取景：竖屏时长轴竖立', () => {
  const { q } = frame({ left: 0, right: 390, top: 0, bottom: 844 }, 'whole', true);
  const axis = new Vector3(1, 0, 0).applyQuaternion(q);
  assert.ok(Math.abs(axis.y) > Math.abs(axis.x), '竖屏时圆筒应大致竖直');
});

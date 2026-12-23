import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { assertFramed } from '@three-body/shell/testing.mjs';
import { extents, frame } from '../src/framing.mjs';
import { bounds, catalog } from '../src/model.mjs';

const STATES = [
  ['whole', -1], ['cut', -1], ['apart', -1], ['whole', 0], ['whole', 2], ['apart', 3], ['cut', 5], ['whole', 4]
];

test('取景：六种视口 × 整体 / 剖视 / 拆解 / 单件，模型都完整落在可视区域内', () => {
  assertFramed(frame, extents, STATES);
});

test('取景：摆动开启时，摆锤扫过的整个范围也都在可视区域内', () => {
  const moving = (area, mode, tall, solo) => frame(area, mode, tall, solo, undefined, { effect: true });
  assertFramed(moving, (mode, solo) => extents(mode, solo, solo < 0), [['whole', -1], ['cut', -1], ['apart', -1], ['whole', 2]]);
});

test('取景：摆动范围包含静止范围，并沿摆动方向（z）明显扩大', () => {
  const rest = bounds(false)[2], swept = bounds(true)[2];
  assert.ok(swept.containsBox(rest));
  assert.ok(swept.max.z - swept.min.z > (rest.max.z - rest.min.z) * 3);
  assert.ok(Math.abs(swept.max.x - rest.max.x) < 1e-9, '摆动不改变 x 范围');
});

test('取景：拆解视图包含每个部件加上拆解位移后的包围盒', () => {
  extents('apart').forEach((box, i) => {
    const moved = bounds()[i].clone().translate(new Vector3(...catalog[i].travel));
    assert.ok(box.equals(moved), `${catalog[i].digit} 拆解包围盒错误`);
  });
});

test('取景：单件模式以部件包围盒中心为旋转中心，并比整体视图放得更大', () => {
  const area = { left: 0, right: 1200, top: 0, bottom: 800 };
  const whole = frame(area, 'whole', false);
  for (const id of [1, 5]) {
    const solo = frame(area, 'whole', false, id);
    assert.ok(solo.scale > whole.scale * 1.4, `${catalog[id].digit} 单件放大不足`);
    assert.ok(solo.pivot.distanceTo(bounds()[id].getCenter(new Vector3())) < 1e-9);
  }
});

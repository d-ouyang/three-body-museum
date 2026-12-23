import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { assertFramed, VIEWPORTS, areaFor } from '@three-body/shell/testing.mjs';
import { extents, frame, orientationFor } from '../src/framing.mjs';
import { bounds, catalog } from '../src/model.mjs';

test('取景：六种视口 × 整体 / 剖视 / 拆解 / 单件，模型都完整落在可视区域内', () => {
  assertFramed(frame, extents, [
    ['whole', -1], ['cut', -1], ['apart', -1], ['whole', 0], ['whole', 2], ['apart', 3], ['cut', 5], ['apart', 4], ['whole', 1]
  ]);
});

test('取景：开启雪地工程时整体视图把尘埃云内圈一并纳入', () => {
  for (const [w, h] of VIEWPORTS) {
    const area = areaFor(w, h), tall = h > w;
    const plain = frame(area, 'whole', tall, -1);
    const fx = frame(area, 'whole', tall, -1, orientationFor('whole', tall), { effect: true });
    assert.ok(fx.scale <= plain.scale + 1e-9);
  }
  assert.equal(extents('whole', -1, { effect: true }).length, catalog.length + 1);
  assert.equal(extents('apart', -1, { effect: true }).length, catalog.length);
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
  for (const id of [2, 3, 4]) {
    const solo = frame(area, 'whole', false, id);
    assert.ok(solo.scale > whole.scale * 1.8, `${catalog[id].digit} 单件放大不足`);
    assert.ok(solo.pivot.distanceTo(bounds()[id].getCenter(new Vector3())) < 1e-9);
  }
});

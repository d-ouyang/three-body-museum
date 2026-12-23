import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { assertFramed } from '@three-body/shell/testing.mjs';
import { extents, frame } from '../src/framing.mjs';
import { bounds, catalog } from '../src/model.mjs';
import { VOYAGE } from '../src/layout.mjs';

const STATES = [['whole', -1], ['cut', -1], ['apart', -1], ['whole', 0], ['whole', 1], ['whole', 2], ['apart', 4], ['cut', 5]];

test('取景：六种视口 × 整体 / 剖视 / 拆解 / 单件，模型都完整落在可视区域内', () => {
  assertFramed(frame, extents, STATES);
});

test('取景：开启香皂入水时使用加宽的包围盒，六种视口下仍不越界', () => {
  const sailing = (area, mode, tall, solo) => frame(area, mode, tall, solo, undefined, { effect: 1 });
  assertFramed(sailing, (mode, solo) => extents(mode, solo, true), STATES);
});

test('取景：拆解视图包含每个部件加上拆解位移后的包围盒', () => {
  const apart = extents('apart');
  apart.forEach((box, i) => {
    const moved = bounds()[i].clone().translate(new Vector3(...catalog[i].travel));
    assert.ok(box.equals(moved), `${catalog[i].digit} 拆解包围盒错误`);
  });
});

test('取景：航行包围盒覆盖航程', () => {
  const rest = extents('whole');
  const wide = extents('whole', -1, true);
  assert.ok(wide[1].max.x >= rest[1].max.x + VOYAGE - 1e-9);
});

test('取景：单件模式以部件包围盒中心为旋转中心，并比整体视图放得更大', () => {
  const area = { left: 0, right: 1200, top: 0, bottom: 800 };
  const whole = frame(area, 'whole', false);
  for (const id of [1, 3]) {
    const solo = frame(area, 'whole', false, id);
    assert.ok(solo.scale > whole.scale * 1.4, `${catalog[id].digit} 单件放大不足`);
    assert.ok(solo.pivot.distanceTo(bounds()[id].getCenter(new Vector3())) < 1e-9);
  }
});

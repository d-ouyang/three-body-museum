import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { assertFramed } from '@three-body/shell/testing.mjs';
import { extents, frame } from '../src/framing.mjs';
import { bounds } from '../src/model.mjs';
import { SPLIT, TRAVEL } from '../src/layout.mjs';

test('取景：六种视口 × 整体 / 剖视 / 拆解 / 六个单件，模型都完整落在可视区域内', () => {
  assertFramed(frame, extents, [
    ['whole', -1], ['cut', -1], ['apart', -1],
    ['whole', 0], ['whole', 1], ['whole', 2], ['whole', 3], ['whole', 4], ['whole', 5],
    ['apart', 2], ['cut', 4]
  ]);
});

test('取景：拆解视图包含拆解位移，侧舷舱段两侧各展开 SPLIT', () => {
  const apart = extents('apart');
  apart.forEach((box, i) => {
    const moved = bounds()[i].clone().translate(new Vector3(...TRAVEL[i]));
    if (i === 2) { moved.min.z -= SPLIT; moved.max.z += SPLIT; }
    assert.ok(box.equals(moved), `${i} 号拆解包围盒错误`);
  });
});

test('取景：单件模式以部件中心为旋转中心，较小的舱段比整体视图放得更大', () => {
  const area = { left: 0, right: 1200, top: 0, bottom: 800 };
  const whole = frame(area, 'whole', false);
  for (let id = 0; id < 6; id++) {
    const solo = frame(area, 'whole', false, id);
    assert.ok(solo.pivot.distanceTo(bounds()[id].getCenter(new Vector3())) < 1e-9);
    if (id !== 0 && id !== 2) assert.ok(solo.scale > whole.scale * 1.5, `${id} 号单件放大不足`);
  }
});

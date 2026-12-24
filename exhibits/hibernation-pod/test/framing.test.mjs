import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { assertFramed } from '@three-body/shell/testing.mjs';
import { extents, frame, orientationFor, pivotFor } from '../src/framing.mjs';
import { bounds, canopyMatrix, catalog } from '../src/model.mjs';

test('取景：六种视口 × 整体 / 剖视 / 拆解 / 六个单件，模型都完整落在可视区域内', () => {
  assertFramed(frame, extents, [
    ['whole', -1], ['cut', -1], ['apart', -1],
    ['whole', 0], ['whole', 1], ['whole', 2], ['apart', 3], ['cut', 4], ['whole', 5]
  ]);
});

test('取景：拆解视图包含每个部件加上拆解位移后的包围盒', () => {
  extents('apart').forEach((box, i) => {
    const moved = i === 0 ? bounds()[i].clone().applyMatrix4(canopyMatrix(1)) :
      bounds()[i].clone().translate(new Vector3(...catalog[i].travel));
    assert.ok(box.equals(moved), `${catalog[i].digit} 拆解包围盒错误`);
  });
});

test('取景：六组单件使用不同 yaw/tilt 与各自 pivot', () => {
  const poses = new Set();
  for (let i = 0; i < 6; i++) {
    const q = orientationFor('whole', false, i);
    poses.add(q.toArray().map(v => v.toFixed(5)).join(','));
    assert.ok(pivotFor(i).distanceTo(bounds()[i].getCenter(new Vector3())) < 1e-9);
  }
  assert.equal(poses.size, 6);
});

test('取景：单件模式以部件包围盒中心为旋转中心，并比整体视图放得更大', () => {
  const area = { left: 0, right: 1200, top: 0, bottom: 800 };
  const whole = frame(area, 'whole', false);
  for (const id of [3, 4]) {
    const solo = frame(area, 'whole', false, id);
    assert.ok(solo.scale > whole.scale * 1.6, `${catalog[id].digit} 单件放大不足`);
    assert.ok(solo.pivot.distanceTo(bounds()[id].getCenter(new Vector3())) < 1e-9);
  }
});

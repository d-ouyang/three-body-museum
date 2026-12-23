import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { assertFramed } from '@three-body/shell/testing.mjs';
import { extents, frame, pivotFor } from '../src/framing.mjs';
import { bounds, catalog } from '../src/model.mjs';

test('取景：六种视口 × 整体 / 剖视 / 拆解 / 六个单件，模型都完整落在可视区域内', () => {
  assertFramed(frame, extents, [
    ['whole', -1], ['cut', -1], ['apart', -1],
    ['whole', 0], ['whole', 1], ['apart', 2], ['apart', 3], ['cut', 4], ['whole', 5]
  ]);
});

test('取景：拆解视图包含每个部件加上拆解位移后的包围盒', () => {
  const apart = extents('apart');
  apart.forEach((box, i) => {
    const moved = bounds()[i].clone().translate(new Vector3(...catalog[i].travel));
    assert.ok(box.equals(moved), `${catalog[i].digit} 拆解包围盒错误`);
  });
});

test('取景：航线核弹的包围盒覆盖整段循环航线', () => {
  const box = bounds()[4];
  assert.ok(box.max.x - box.min.x > 2.4, '航线段过短');
});

test('取景：单件模式以部件包围盒中心为旋转中心，并比整体视图放得更大', () => {
  const area = { left: 0, right: 1200, top: 0, bottom: 800 };
  const whole = frame(area, 'whole', false);
  for (const id of [2, 3]) {
    const solo = frame(area, 'whole', false, id);
    assert.ok(solo.scale > whole.scale * 3, `${catalog[id].digit} 单件放大不足`);
    assert.ok(solo.pivot.distanceTo(bounds()[id].getCenter(new Vector3())) < 1e-9);
  }
  assert.ok(pivotFor(-1).x > 0, '整体视图应绕整组模型的中心旋转');
});

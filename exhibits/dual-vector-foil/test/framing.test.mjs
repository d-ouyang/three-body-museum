import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { assertFramed } from '@three-body/shell/testing.mjs';
import { extents, frame } from '../src/framing.mjs';
import { bounds, catalog } from '../src/model.mjs';

test('取景：六种视口 × 整体 / 剖视 / 拆解 / 单件，模型都完整落在可视区域内', () => {
  assertFramed(frame, extents, [
    ['whole', -1], ['cut', -1], ['apart', -1],
    ['whole', 0], ['whole', 1], ['apart', 2], ['cut', 3], ['whole', 4]
  ]);
});

test('取景：拆解视图包含每个部件加上拆解位移后的包围盒', () => {
  extents('apart').forEach((box, i) => {
    const moved = bounds()[i].clone().translate(new Vector3(...catalog[i].travel));
    assert.ok(box.equals(moved), `${catalog[i].digit} 拆解包围盒错误`);
  });
});

test('取景：拆解后部件包围盒互不重叠（平面与太空艇除外的上方部件彼此分开）', () => {
  const apart = extents('apart');
  for (const [a, b] of [[0, 1], [0, 2], [1, 2], [0, 3], [1, 3], [3, 4]]) {
    assert.ok(!apart[a].intersectsBox(apart[b]), `${catalog[a].digit} 与 ${catalog[b].digit} 拆解后仍重叠`);
  }
});

test('取景：单件模式以部件包围盒中心为旋转中心，并比整体视图放得更大', () => {
  const area = { left: 0, right: 1200, top: 0, bottom: 800 };
  const whole = frame(area, 'whole', false);
  for (const id of [0, 1, 3]) {
    const solo = frame(area, 'whole', false, id);
    assert.ok(solo.scale > whole.scale * 1.8, `${catalog[id].digit} 单件放大不足`);
    assert.ok(solo.pivot.distanceTo(bounds()[id].getCenter(new Vector3())) < 1e-9);
  }
});

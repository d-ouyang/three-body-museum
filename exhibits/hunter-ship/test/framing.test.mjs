import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { assertFramed } from '@three-body/shell/testing.mjs';
import { extents, frame, orientationFor } from '../src/framing.mjs';
import { bounds, catalog, openedHullBounds } from '../src/model.mjs';

test('取景：六种视口 × 整体 / 剖视 / 拆解 / 单件，模型都完整落在可视区域内', () => {
  assertFramed(frame, extents, [
    ['whole', -1], ['cut', -1], ['apart', -1],
    ['whole', 0], ['whole', 1], ['whole', 2], ['whole', 3], ['whole', 4], ['whole', 5]
  ]);
});

test('取景：拆解视图包含部件位移，并为四片外翻舰壳预留空间', () => {
  const apart = extents('apart');
  apart.forEach((box, i) => {
    const moved = i === 0 ? openedHullBounds() : bounds()[i].clone().translate(new Vector3(...catalog[i].travel));
    assert.ok(box.equals(moved), `${catalog[i].digit} 拆解包围盒错误`);
  });
});

test('取景：单件模式以部件包围盒中心为旋转中心，并比整体视图放得更大', () => {
  const area = { left: 0, right: 1200, top: 0, bottom: 800 };
  const whole = frame(area, 'whole', false);
  for (const id of [1, 4]) {
    const solo = frame(area, 'whole', false, id);
    assert.ok(solo.scale > whole.scale * 1.5, `${catalog[id].digit} 单件放大不足`);
    assert.ok(solo.pivot.distanceTo(bounds()[id].getCenter(new Vector3())) < 1e-9);
  }
});

test('机位：六组 solo 均有不同 yaw/tilt，特效不改变整体取景', () => {
  const angles = catalog.map((_, i) => orientationFor('whole', false, i).toArray().map(v => v.toFixed(5)).join(','));
  assert.equal(new Set(angles).size, 6);
  const plain = extents('whole', -1, 0).map(box => box.clone());
  const tomb = extents('whole', -1, 1);
  tomb.forEach((box, i) => assert.ok(box.equals(plain[i]), '光墓特效不应进入取景包围盒'));
});

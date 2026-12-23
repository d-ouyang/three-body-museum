import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { assertFramed } from '@three-body/shell/testing.mjs';
import { extents, frame } from '../src/framing.mjs';
import { bounds, catalog, createProbe } from '../src/model.mjs';

test('取景：六种视口 × 整体 / 剖视 / 拆解 / 单件，模型都完整落在可视区域内', () => {
  assertFramed(frame, extents, [
    ['whole', -1], ['cut', -1], ['apart', -1], ['whole', 0], ['whole', 1], ['whole', 2],
    ['apart', 3], ['whole', 4], ['cut', 5]
  ]);
});

test('取景：部件包围盒覆盖恒纪元与三日凌空的所有位置', () => {
  const probe = createProbe();
  for (const state of [{}, { effect: 1, time: 1.3 }, { effect: 0.4, time: 4.1 }, { effect: 1, time: 9.7 }]) {
    probe.pose(state);
    probe.root.updateMatrixWorld(true);
    probe.suns.forEach(({ core, envelope }) => {
      for (const mesh of [core, envelope]) {
        const box = mesh.geometry.boundingBox ?? (mesh.geometry.computeBoundingBox(), mesh.geometry.boundingBox);
        const world = box.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(-1e-6);
        assert.ok(bounds()[0].containsBox(world), '太阳超出 01 号包围盒');
      }
    });
  }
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
    assert.ok(solo.scale > whole.scale * 1.8, `${catalog[id].digit} 单件放大不足`);
    assert.ok(solo.pivot.distanceTo(bounds()[id].getCenter(new Vector3())) < 1e-9);
  }
});

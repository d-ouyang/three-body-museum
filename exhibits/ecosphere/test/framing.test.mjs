import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { assertFramed } from '@three-body/shell/testing.mjs';
import { extents, frame } from '../src/framing.mjs';
import { bounds, catalog, createProbe } from '../src/model.mjs';

const STATES = [['whole', -1], ['cut', -1], ['apart', -1], ['whole', 0], ['whole', 1], ['whole', 2], ['apart', 4], ['cut', 5]];

test('取景：六种视口 × 整体 / 剖视 / 拆解 / 单件，模型都完整落在可视区域内', () => {
  assertFramed(frame, extents, STATES);
});

test('取景：开启漂流时使用加宽的包围盒，六种视口下仍不越界', () => {
  const drifting = (area, mode, tall, solo) => frame(area, mode, tall, solo, undefined, { effect: 1 });
  assertFramed(drifting, (mode, solo) => extents(mode, solo, true), STATES);
});

test('取景：漂流中任意时刻的实际包围盒都落在加宽的包围盒内', () => {
  const probe = createProbe();
  for (const [mode, spread] of [['whole', 0], ['apart', 1]]) {
    const wide = extents(mode, -1, true);
    for (let t = 0; t < 60; t += 1.7) {
      probe.pose({ effect: 1, time: t, spread });
      probe.root.updateMatrixWorld(true);
      probe.parts.forEach((part, i) => {
        const box = new Box3().setFromObject(part, true);
        assert.ok(wide[i].containsBox(box), `${mode} t=${t.toFixed(1)} ${catalog[i].digit} 超出漂流包围盒`);
      });
    }
  }
});

test('取景：拆解视图包含每个部件拆开后的包围盒', () => {
  const apart = extents('apart');
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.root.updateMatrixWorld(true);
  apart.forEach((box, i) => {
    const moved = new Box3().setFromObject(probe.parts[i]);
    assert.ok(box.containsBox(moved), `${catalog[i].digit} 拆解包围盒错误`);
  });
});

test('取景：单件模式以部件包围盒中心为旋转中心，并比整体视图放得更大', () => {
  const area = { left: 0, right: 1200, top: 0, bottom: 800 };
  const whole = frame(area, 'whole', false);
  for (const id of [1, 2, 5]) {
    const solo = frame(area, 'whole', false, id);
    assert.ok(solo.scale > whole.scale * 1.5, `${catalog[id].digit} 单件放大不足`);
    assert.ok(solo.pivot.distanceTo(bounds().rest[id].getCenter(new Vector3())) < 1e-9);
  }
});

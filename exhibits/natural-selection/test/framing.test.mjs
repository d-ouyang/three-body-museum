import test from 'node:test';
import assert from 'node:assert/strict';
import { assertFramed } from '@three-body/shell/testing.mjs';
import { extents, frame } from '../src/framing.mjs';

test('取景：六种视口 × 整体 / 剖视 / 拆解 / 单件，模型都完整落在可视区域内', () => {
  assertFramed(frame, extents, [
    ['whole', -1], ['cut', -1], ['apart', -1],
    ['whole', 0], ['whole', 1], ['apart', 2], ['whole', 3], ['whole', 4], ['whole', 5]
  ]);
});

test('取景：单件模式以部件包围盒中心为旋转中心，并比整体视图放得更大', () => {
  const area = { left: 0, right: 1200, top: 0, bottom: 800 };
  const whole = frame(area, 'whole', false);
  const solo = frame(area, 'whole', false, 1);
  assert.ok(solo.scale > whole.scale * 1.5);
  assert.ok(solo.pivot.length() > 0.5);
});

test('取景：六个单件使用独立机位和各自旋转中心', () => {
  const area = { left: 0, right: 1200, top: 0, bottom: 800 };
  const views = Array.from({ length: 6 }, (_, solo) => frame(area, 'whole', false, solo));
  assert.equal(new Set(views.map(v => `${v.q.x.toFixed(4)},${v.q.y.toFixed(4)},${v.q.z.toFixed(4)}`)).size, 6);
  assert.equal(new Set(views.map(v => v.pivot.toArray().map(n => n.toFixed(4)).join(','))).size, 6);
});

test('取景：竖屏时舰体斜置，比横屏朝向放得更大', () => {
  const area = { left: 12, right: 378, top: 120, bottom: 664 };
  const tall = frame(area, 'whole', true);
  const flat = frame(area, 'whole', false, -1, frame({ left: 0, right: 1000, top: 0, bottom: 600 }, 'whole', false).q);
  assert.ok(tall.scale > flat.scale * 1.2, `竖屏 ${tall.scale.toFixed(1)} 横屏朝向 ${flat.scale.toFixed(1)}`);
});

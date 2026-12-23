import test from 'node:test';
import assert from 'node:assert/strict';
import { assertFramed } from '@three-body/shell/testing.mjs';
import { extents, frame } from '../src/framing.mjs';
import { bounds } from '../src/model.mjs';
import { BANDS, bandOf, shiftOf } from '../src/layout.mjs';

test('取景：六种视口 × 整体 / 剖视 / 拆解 / 单件，模型都完整落在可视区域内', () => {
  assertFramed(frame, extents, [['whole', -1], ['cut', -1], ['apart', -1], ['whole', 0], ['whole', 2], ['whole', 3], ['whole', 4]]);
});

test('取景：单件模式以部件包围盒中心为旋转中心，并比整体视图放得更大', () => {
  const area = { left: 0, right: 1200, top: 0, bottom: 800 };
  const whole = frame(area, 'whole', false);
  const solo = frame(area, 'whole', false, 3);
  assert.ok(solo.scale > whole.scale * 2);
  assert.ok(solo.pivot.distanceTo(bounds()[3].getCenter(solo.pivot.clone())) < 1e-9);
});

test('切片包络：船体部件的取景包围盒已包含最高薄层的最大位移', () => {
  const plain = bounds();
  for (let i = 1; i < 6; i++) {
    const [box] = extents('whole', i);
    const k = bandOf(plain[i].max.y);
    assert.ok(k < BANDS);
    assert.ok(Math.abs(box.max.x - (plain[i].max.x + shiftOf(k))) < 1e-9, `0${i + 1} 未包含切片位移`);
  }
  assert.ok(extents('whole', 0)[0].equals(plain[0]), '运河不切片，不应扩展');
});

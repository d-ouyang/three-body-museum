import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { extents, frame } from '../src/framing.mjs';

const viewports = [[1440, 900], [1280, 720], [1024, 768], [768, 1024], [390, 844], [844, 390]];
const states = [['whole', -1], ['cut', -1], ['apart', -1], ['whole', 1], ['whole', 3]];

test('取景：六种视口 × 整体 / 剖视 / 拆解 / 单件，模型都完整落在可视区域内', () => {
  for (const [w, h] of viewports) {
    const tall = h > w;
    const area = tall ? { left: 12, right: w - 12, top: 120, bottom: h - 180 } : { left: 24, right: w - 360, top: 90, bottom: h - 90 };
    for (const [mode, solo] of states) {
      const { q, scale, cx, cy, pivot } = frame(area, mode, tall, solo);
      assert.ok(scale > 0 && Number.isFinite(scale));
      for (const box of extents(mode, solo)) {
        for (let i = 0; i < 8; i++) {
          const p = new Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z)
            .sub(pivot).applyQuaternion(q);
          const x = cx + p.x * scale, y = cy - p.y * scale;
          const label = `${w}×${h} ${mode}/${solo}`;
          assert.ok(x >= area.left - 0.5 && x <= area.right + 0.5, `${label} 横向越界 ${x.toFixed(1)}`);
          assert.ok(y >= area.top - 0.5 && y <= area.bottom + 0.5, `${label} 纵向越界 ${y.toFixed(1)}`);
        }
      }
    }
  }
});

test('取景：单件模式以部件包围盒中心为旋转中心，并比整体视图放得更大', () => {
  const area = { left: 0, right: 1200, top: 0, bottom: 800 };
  const whole = frame(area, 'whole', false);
  const solo = frame(area, 'whole', false, 3);
  assert.ok(solo.scale > whole.scale * 2);
  assert.ok(solo.pivot.length() > 0.1);
});

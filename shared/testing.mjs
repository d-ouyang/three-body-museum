import assert from 'node:assert/strict';
import { Vector3 } from 'three';

export const VIEWPORTS = [[1440, 900], [1280, 720], [1024, 768], [768, 1024], [390, 844], [844, 390]];

// Roughly the canvas area the shared viewer leaves for the model.
export function areaFor(w, h) {
  return h > w
    ? { left: 12, right: w - 12, top: 120, bottom: h - 180 }
    : { left: 24, right: w - 360, top: 90, bottom: h - 90 };
}

// states: [[mode, solo], ...]; extents(mode, solo) -> Box3[] in model space.
export function assertFramed(frame, extents, states = [['whole', -1], ['cut', -1], ['apart', -1], ['whole', 1]]) {
  for (const [w, h] of VIEWPORTS) {
    const tall = h > w, area = areaFor(w, h);
    for (const [mode, solo] of states) {
      const { q, scale, cx, cy, pivot } = frame(area, mode, tall, solo);
      const label = `${w}×${h} ${mode}/${solo}`;
      assert.ok(scale > 0 && Number.isFinite(scale), `${label} 缩放无效`);
      for (const box of extents(mode, solo)) {
        for (let i = 0; i < 8; i++) {
          const p = new Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z)
            .sub(pivot ?? new Vector3()).applyQuaternion(q);
          const x = cx + p.x * scale, y = cy - p.y * scale;
          assert.ok(x >= area.left - 0.5 && x <= area.right + 0.5, `${label} 横向越界 ${x.toFixed(1)}`);
          assert.ok(y >= area.top - 0.5 && y <= area.bottom + 0.5, `${label} 纵向越界 ${y.toFixed(1)}`);
        }
      }
    }
  }
}

function snapshot(probe) {
  const values = [], visible = [];
  probe.root.updateMatrixWorld(true);
  probe.root.traverse(node => {
    values.push(...node.matrixWorld.elements);
    visible.push(node.visible);
  });
  return { values, visible };
}

// Disassembling, cutting and isolating repeatedly must return every node to rest.
export function assertRoundTrip(createProbe, rounds = 4) {
  const probe = createProbe();
  probe.pose({});
  const rest = snapshot(probe);
  const count = probe.parts.length;
  for (let round = 0; round < rounds; round++) {
    probe.pose({ spread: 1, slice: 0.5, effect: 1, time: round });
    probe.pose({ spread: 0.37, isolated: (round + 1) % count, isolation: 0.6, time: round + 0.5 });
    probe.pose({});
  }
  const back = snapshot(probe);
  assert.equal(back.values.length, rest.values.length, '往复后节点数量变化');
  assert.ok(back.values.every((v, i) => Math.abs(v - rest.values[i]) < 1e-7), '往复拆合后出现漂移');
  assert.deepEqual(back.visible, rest.visible, '往复拆合后节点可见性未复原');
}

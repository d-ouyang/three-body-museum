import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Raycaster, Vector3 } from 'three';
import { createProbe, HALF_LEN, HULL_RADIUS, radiusAt } from '../src/model.mjs';

test('3.6 单位规则圆柱体（1500m 比例），两端平滑收边', () => {
  assert.equal(radiusAt(-HALF_LEN), 0);
  assert.equal(radiusAt(HALF_LEN), 0);
  assert.equal(radiusAt(0), HULL_RADIUS);
  assert.equal(radiusAt(-1.2), HULL_RADIUS);
  assert.equal(radiusAt(1.2), HULL_RADIUS);
});

test('合拢时所有内件严格在圆柱舰体内，拆开后可逐一拾取', () => {
  const probe = createProbe();
  assert.equal(probe.parts.length, 6);
  probe.pose({ spread: 0, slice: 0 });
  probe.root.updateMatrixWorld(true);
  const point = new Vector3();
  for (const piece of probe.parts.slice(1)) {
    piece.traverse(mesh => {
      if (!mesh.isMesh) return;
      const vertices = mesh.geometry.getAttribute('position');
      for (let i = 0; i < vertices.count; i++) {
        point.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld);
        const r = Math.hypot(point.y, point.z);
        if (Math.abs(point.x) > HALF_LEN + 0.001 || r > HULL_RADIUS + 0.001) {
          assert.fail(`${piece.name} 穿出圆柱舰体: x=${point.x.toFixed(3)}, r=${r.toFixed(3)}`);
        }
      }
    });
  }
  probe.pose({ spread: 1, slice: 0 });
  probe.root.updateMatrixWorld(true);
  for (const piece of probe.parts.slice(1)) {
    const bounds = new Box3().setFromObject(piece, true);
    const center = bounds.getCenter(new Vector3());
    const ray = new Raycaster(new Vector3(center.x, 0, 5), new Vector3(0, 0, -1));
    assert.ok(ray.intersectObject(piece).length, `无法拾取 ${piece.name}`);
  }
});

test('四维剖视下可穿透前壳拾取简并态振动弦，往复拆合不漂移', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(-0.45, 0, 5), new Vector3(0, 0, -1));
  function pick(spread, slice) {
    probe.pose({ spread, slice });
    probe.root.updateMatrixWorld(true);
    return probe.pick(ray);
  }
  assert.equal(pick(0, 0), 0);
  assert.equal(pick(0, 0.5), 2);
  const before = probe.parts.map(p => p.position.clone());
  for (let i = 0; i < 4; i++) {
    pick(1, 0);
    pick(0.4, 0);
    assert.equal(pick(0, 0), 0);
  }
  probe.parts.forEach((p, i) => assert.ok(p.position.distanceTo(before[i]) < 1e-7));
});

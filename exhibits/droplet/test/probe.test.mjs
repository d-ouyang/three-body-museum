import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Raycaster, Vector3 } from 'three';

const model = await import('../src/model.mjs').catch(e => {
  if (e.code === 'ERR_MODULE_NOT_FOUND' && e.url?.endsWith('/src/model.mjs')) return {};
  throw e;
});

function assembly() {
  assert.equal(typeof model.createProbe, 'function', '缺少可操作的三维模型');
  return model.createProbe();
}

test('3.5 米长的外形，头圆、尾尖，中间只有一个最宽截面', () => {
  assert.equal(typeof model.radiusAt, 'function');
  const radii = Array.from({ length: 201 }, (_, i) => model.radiusAt(i * 3.5 / 200 - 1.75));
  const max = radii.indexOf(Math.max(...radii));
  assert.equal(radii[0], 0);
  assert.equal(radii[200], 0);
  assert.ok(max > 20 && max < 70 && radii[1] > 20 * radii[199]);
  for (let i = 1; i <= 200; i++) {
    assert.ok(i <= max ? radii[i] > radii[i - 1] : radii[i] < radii[i - 1]);
  }
});

test('合拢时所有内件都在曲面内，拆开后可分别拾取', () => {
  const probe = assembly();
  assert.equal(probe.parts.length, 6);
  probe.pose({ spread: 0, slice: 0 });
  const box = new Box3().setFromObject(probe.root, true);
  assert.equal(box.min.x, -1.75);
  assert.equal(box.max.x, 1.75);
  const point = new Vector3();
  for (const piece of probe.parts.slice(1)) {
    piece.traverse(mesh => {
      if (!mesh.isMesh) return;
      const vertices = mesh.geometry.getAttribute('position');
      for (let i = 0; i < vertices.count; i++) {
        point.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld);
        const gap = model.radiusAt(point.x) - Math.hypot(point.y, point.z);
        if (gap < -0.0001 || !Number.isFinite(gap)) assert.fail(`${piece.name} 穿出外壳：${gap}`);
      }
    });
  }
  probe.pose({ spread: 1, slice: 0 });
  probe.root.updateMatrixWorld(true);
  let edge = -Infinity;
  for (const piece of probe.parts.slice(1)) {
    const bounds = new Box3().setFromObject(piece, true);
    assert.ok(bounds.min.x > edge, `${piece.name} 未充分分离`);
    edge = bounds.max.x;
    const center = bounds.getCenter(new Vector3());
    const ray = new Raycaster(new Vector3(center.x, 0, 5), new Vector3(0, 0, -1));
    assert.ok(ray.intersectObject(piece).length, `无法拾取 ${piece.name}`);
  }
});

test('剖开后能穿过前壳选择内件，往复拆解不累积位移', () => {
  const probe = assembly();
  const ray = new Raycaster(new Vector3(-0.77, 0, 5), new Vector3(0, 0, -1));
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
    pick(0.3, 0);
    assert.equal(pick(0, 0), 0);
  }
  probe.parts.forEach((p, i) => assert.ok(p.position.distanceTo(before[i]) < 1e-7));
});

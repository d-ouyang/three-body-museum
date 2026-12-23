import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor } from '../src/model.mjs';
import { VOYAGE, voyageAt } from '../src/layout.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '静水浴缸', '带篷纸船', '船尾香皂片', '古董香皂', '表面张力示意', '切片与真空包装'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 20 && part.note.length > 5, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演') || part.tag === '原著设定', `${part.title} 注记应说明推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
    assert.equal(part.travel[2], 0, `${part.title} 拆解位移 z 应为 0`);
  }
});

test('部件目录：不把具体尺寸数字当作原著事实', () => {
  for (const part of catalog) {
    assert.ok(!/\d\s*(米|厘米|毫米|公里|千米|m\b|cm\b|mm\b|km\b)/.test(part.detail + part.note), `${part.title} 出现了尺寸数字`);
  }
});

test('往复：拆解、剖切、隔离 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 travel × spread，浴缸保持不动', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    const [x, y, z] = catalog[i].travel;
    assert.ok(part.position.distanceTo(new Vector3(x, y, z)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  assert.equal(probe.parts[0].position.length(), 0);
});

test('航行：开启开关后纸船与香皂片沿 +x 移动，关闭后回到起点', () => {
  const probe = createProbe();
  probe.pose({ effect: 1, time: 0, steady: true });
  const mid = voyageAt(1, 0, true, 0, -1);
  assert.ok(mid > VOYAGE * 0.4 && mid < VOYAGE * 0.6);
  assert.ok(Math.abs(probe.parts[1].position.x - mid) < 1e-9);
  assert.ok(Math.abs(probe.parts[2].position.x - mid) < 1e-9);
  probe.pose({});
  assert.ok(probe.parts[1].position.length() < 1e-12);
});

function sweep(probe, direction, range) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster();
  const found = new Set();
  const [x0, x1, y0, y1] = range;
  for (let x = x0; x <= x1; x += 0.04) {
    for (let y = y0; y <= y1; y += 0.04) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.add(probe.pick(ray));
    }
  }
  return found;
}

test('拾取：拆解 100% 时 6 组部件都能被射线选中', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  const found = sweep(probe, new Vector3(0.25, -0.35, -1).normalize(), [-2.6, 2.8, -0.6, 1.6]);
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

test('拾取：剖切后被剖掉的部分不拦截', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(0, 0.12, 4), new Vector3(0, 0, -1));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 0);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(cutFor(0.5), 0);
  const hit = ray.intersectObjects(probe.parts, true).find(h => {
    const local = h.object.worldToLocal(h.point.clone());
    return local.z <= 1e-5;
  });
  assert.ok(hit && hit.point.z <= 1e-5, '剖切后第一个有效命中应在剖面之后');
  const id = probe.pick(ray);
  assert.ok(id >= 0, '剖切后仍应能点中后方实体');
});

test('单件隔离：其余部件缩小并最终隐藏，被选部件保持原位', () => {
  const probe = createProbe();
  probe.pose({ isolated: 3, isolation: 1 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 3));
  assert.equal(probe.parts[3].scale.x, 1);
  probe.pose({ isolated: 3, isolation: 0.5 });
  assert.ok(probe.parts[0].visible && probe.parts[0].scale.x < 0.51);
});

test('航行：减少动态效果时姿态不随时间变化', () => {
  const probe = createProbe();
  const capture = () => {
    probe.root.updateMatrixWorld(true);
    const values = [];
    probe.root.traverse(node => values.push(...node.matrixWorld.elements));
    return values;
  };
  probe.pose({ effect: 1, time: 1, steady: true });
  const a = capture();
  probe.pose({ effect: 1, time: 7.3, steady: true });
  assert.deepEqual(capture(), a);
});

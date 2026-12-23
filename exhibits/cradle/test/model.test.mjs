import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor } from '../src/model.mjs';
import { WATCH } from '../src/layout.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '手腕监测器', '生命体征台', '信号发射器', '太空链路节点', '日轨核弹示意', '展台'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40 && part.note.length > 10, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演'), `${part.title} 注记应说明哪些是推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
});

test('部件目录：原著要点落在对应部件上，且不把外形尺寸当作原著事实', () => {
  assert.match(catalog[0].detail, /手表大小/);
  assert.match(catalog[0].detail, /雷迪亚兹/);
  assert.match(catalog[1].detail, /血压/);
  assert.match(catalog[2].detail, /发射器/);
  assert.match(catalog[3].detail, /节点/);
  assert.match(catalog[4].detail, /三千六百一十四/);
  assert.equal(catalog[5].tag, '同人推演');
  for (const part of catalog) {
    assert.ok(!/\d\s*(米|厘米|毫米|公里|千米|m\b|cm\b|km\b)/.test(part.detail + part.note), `${part.title} 出现了尺寸数字`);
  }
});

test('往复：拆解、剖切、隔离、开关 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 travel × spread，展台保持不动', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(new Vector3(...catalog[i].travel)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  assert.equal(probe.parts[5].position.length(), 0);
  probe.pose({ spread: 0.5 });
  assert.ok(Math.abs(probe.parts[0].position.x - catalog[0].travel[0] / 2) < 1e-9);
});

function sweep(probe, direction, range, step = 0.03) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster();
  const found = new Set();
  const [x0, x1, y0, y1] = range;
  for (let x = x0; x <= x1; x += step) {
    for (let y = y0; y <= y1; y += step) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.add(probe.pick(ray));
    }
  }
  return found;
}

test('拾取：拆解 100% 时 6 组部件都能被射线选中', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  const found = sweep(probe, new Vector3(0.25, -0.28, -1).normalize(), [-2.2, 2.2, -0.8, 1.6]);
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

test('拾取：整体斜视时 6 组部件也都能选中', () => {
  const probe = createProbe();
  probe.pose();
  const found = sweep(probe, new Vector3(0.2, -0.32, -1).normalize(), [-1.8, 1.8, -0.5, 1.4]);
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

test('拾取：正对腕表的射线未剖切时命中监测器；剖切 50% 时穿过切口', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(WATCH.x, WATCH.y, 4), new Vector3(0, 0, -1));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 0);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.ok(Math.abs(cutFor(0.5) - WATCH.z) < 1e-9);
  const hits = ray.intersectObjects(probe.parts, true).filter(h => h.object.userData.index !== undefined);
  const valid = hits.find(h => h.object.worldToLocal(h.point.clone()).z <= cutFor(0.5) + 1e-5);
  assert.ok(valid, '剖切后应有剖面之后的命中');
  assert.equal(probe.pick(ray), valid.object.userData.index);
});

test('拾取：剖切后被剖掉的几何不拦截，第一个有效命中在剖面之后', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(WATCH.x, WATCH.y, 4), new Vector3(0, 0, -1));
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  const hits = ray.intersectObjects(probe.parts, true).filter(h => h.object.userData.index !== undefined);
  assert.ok(hits[0].point.z > 1e-3, '未过滤时最前面的命中应在剖面之前');
  const valid = hits.find(h => h.object.worldToLocal(h.point.clone()).z <= 1e-5 + (cutFor(0.5) - 0));
  assert.ok(valid);
  assert.equal(probe.pick(ray), valid.object.userData.index);
});

test('拾取：剖切 100% 时正面射线拾取不到任何部件', () => {
  const probe = createProbe();
  probe.pose({ slice: 1 });
  const found = sweep(probe, new Vector3(0, 0, -1), [-1.6, 1.6, -0.4, 1.2], 0.06);
  assert.deepEqual([...found], [-1]);
});

test('单件隔离：其余部件缩小并最终隐藏，被选部件保持原位', () => {
  const probe = createProbe();
  probe.pose({ isolated: 3, isolation: 1 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 3));
  assert.equal(probe.parts[3].scale.x, 1);
  assert.equal(probe.parts[3].position.length(), 0);
  probe.pose({ isolated: 3, isolation: 0.5 });
  assert.ok(probe.parts[0].visible && probe.parts[0].scale.x < 0.51);
});

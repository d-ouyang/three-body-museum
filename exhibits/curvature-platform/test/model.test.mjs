import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor } from '../src/model.mjs';
import { CORE, HAIR } from '../src/layout.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '能量汇聚半球', '黑色金属平台', '透明真空罩', '样本台与头发', '环日加速器线圈', '实验舱与控制窗口'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40 && part.note.length > 10, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演') || part.digit === '04', `${part.title} 注记应说明外形或布局为推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
});

test('部件目录：原著要素落在对应部件里，样本台注明放大', () => {
  assert.match(catalog[0].detail, /托卡马克/);
  assert.match(catalog[0].detail, /红炽/);
  assert.match(catalog[1].detail, /黑色金属平台/);
  assert.match(catalog[2].detail, /透明/);
  assert.match(catalog[3].detail, /红线/);
  assert.match(catalog[3].detail, /三毫米/);
  assert.match(catalog[3].detail, /两厘米/);
  assert.match(catalog[3].note, /放大/);
  assert.match(catalog[4].detail, /三千二百/);
  assert.match(catalog[5].detail, /021/);
  assert.equal(catalog[3].tag, '原著设定');
});

test('往复：拆解、剖切、隔离、开关 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 travel × spread，金属平台保持不动', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    const [x, y, z] = catalog[i].travel;
    assert.ok(part.position.distanceTo(new Vector3(x, y, z)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  assert.equal(probe.parts[1].position.length(), 0);
  probe.pose({ spread: 0.5 });
  assert.ok(Math.abs(probe.parts[2].position.y - catalog[2].travel[1] / 2) < 1e-9);
});

test('头发：待机时在红线一侧，开启曲率实验后移到另一侧', () => {
  const probe = createProbe();
  const hair = probe.parts[3].children.find(c => c.userData.index === 3 && c !== probe.parts[3].children[0]);
  const strand = probe.parts[3].children[1];
  probe.pose({});
  assert.ok(Math.abs(strand.position.x) < 1e-12);
  probe.pose({ effect: 1 });
  assert.ok(Math.abs(strand.position.x - HAIR.travel) < 1e-12);
  probe.pose({});
  assert.ok(hair || strand);
});

function sweep(probe, direction, range, step = 0.035) {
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

test('拾取：拆解 100% 时 6 组部件都能被射线选中（正面与斜向两个方向）', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  for (const direction of [new Vector3(0, 0, -1), new Vector3(0.35, -0.3, -1).normalize()]) {
    const found = sweep(probe, direction, [-2.4, 2.4, -0.4, 2.4], 0.02);
    for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
  }
});

test('拾取：正对罩心的射线未剖切时命中透明罩，剖切 50% 时穿过切口落到剖面之后', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(CORE.x, CORE.y + 0.18, 4), new Vector3(0, 0, -1));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 2, '透明罩前壁应先挡住射线');
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.ok(Math.abs(cutFor(0.5) - CORE.z) < 1e-9);
  const hit = ray.intersectObjects(probe.parts, true).find(h => h.object.userData.index !== undefined && h.object.worldToLocal(h.point.clone()).z <= cutFor(0.5) + 1e-5);
  assert.ok(hit, '剖切后应有剖面之后的命中');
  assert.equal(probe.pick(ray), hit.object.userData.index);
  assert.ok(hit.point.z <= cutFor(0.5) + 1e-5);
});

test('拾取：剖切后射线只接受剖面之后的命中，控制窗口被剖掉后不再拦截', () => {
  const probe = createProbe();
  const throughDome = new Raycaster(new Vector3(0, CORE.y + 0.18, 4), new Vector3(0, 0, -1));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(throughDome), 2);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  const cut = cutFor(0.5);
  const hit = throughDome.intersectObjects(probe.parts, true)
    .find(h => h.object.userData.index !== undefined && h.object.worldToLocal(h.point.clone()).z <= cut + 1e-5);
  assert.ok(hit);
  assert.equal(probe.pick(throughDome), hit.object.userData.index);
  assert.ok(hit.point.z <= cut + 1e-5);

  const throughWindow = new Raycaster(new Vector3(-0.7, 0.92, 4), new Vector3(0, 0, -1));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(throughWindow), 5);
  probe.pose({ slice: 0.4 });
  probe.root.updateMatrixWorld(true);
  assert.notEqual(probe.pick(throughWindow), 5);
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

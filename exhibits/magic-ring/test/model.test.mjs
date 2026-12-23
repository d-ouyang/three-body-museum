import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor } from '../src/model.mjs';
import { BOAT, RING } from '../src/layout.mjs';
import { sweep } from './sweep.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '魔戒环箍', '四维叠影', '探险太空艇', '质数点阵窗', '生态球', '碎块深处的残骸'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40 && part.note.length > 10, `${part.title} 档案文字缺失`);
    assert.ok(/推演/.test(part.note), `${part.title} 注记应说明哪些是推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
});

test('部件目录：原著数字只出现原著给出的估计与质数，不编造尺寸', () => {
  const all = catalog.map(p => p.detail + p.note).join('');
  for (const n of ['2、3、5、7、11、13', '17、19、23、29、31、37']) assert.ok(all.includes(n), `缺少质数序列 ${n}`);
  assert.match(catalog[0].detail, /八十至一百千米/);
  assert.match(catalog[0].detail, /二十千米/);
  assert.ok(!/\d+\s*(米|公里|千米|m\b|km\b)/.test(all), '不应出现阿拉伯数字的尺寸');
});

test('往复：拆解、剖切、隔离、坍缩 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 travel × spread，环箍保持不动', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(new Vector3(...catalog[i].travel)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  assert.equal(probe.parts[0].position.length(), 0);
});

test('拾取：拆解 100% 时 6 组部件都能被射线选中', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  const found = new Set(sweep(probe));
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

test('拾取：整体视图中 6 组部件同样都能被选中', () => {
  const probe = createProbe();
  const found = new Set(sweep(probe, new Vector3(0, 0, -1)));
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 整体视图无法被拾取`);
});

test('剖视：正对环箍截面的射线未剖切时命中前方叠影或环箍，剖切 50% 时落在环箍截面之后的内壁', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(RING.radius, 0.02, 4), new Vector3(0, 0, -1));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.ok([0, 1].includes(probe.pick(ray)));
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(cutFor(0.5), 0);
  assert.equal(probe.pick(ray), 0, '剖面处应拾取到环箍（截面）');
  const hit = ray.intersectObjects(probe.parts, true).find(h => h.object.worldToLocal(h.point.clone()).z <= 1e-5);
  assert.ok(hit.point.z < 0, '有效命中应在剖面之后');
});

test('剖视：被剖掉的部分不可拾取；剖切 50% 后仍能穿过环心选中太空艇', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(BOAT.x, BOAT.y, 4), new Vector3(0, 0, -1));
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 2);
  probe.pose({ slice: 0.9 });
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), -1, '剖面越过太空艇后不应再拾取到它');
  const all = new Set(sweep(probe, new Vector3(0, 0, -1)));
  for (const gone of [2, 3, 4]) assert.ok(!all.has(gone), `${catalog[gone].digit} 已被剖掉，不应被拾取`);
});

test('单件隔离：其余部件缩小并最终隐藏，被选部件保持原位', () => {
  const probe = createProbe();
  probe.pose({ isolated: 4, isolation: 1 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 4));
  assert.equal(probe.parts[4].scale.x, 1);
  assert.equal(probe.parts[4].position.length(), 0);
});

test('四维坍缩：环箍收缩、叠影并拢；拾取跟随收缩后的环箍', () => {
  const probe = createProbe();
  probe.pose({ effect: 1 });
  const [hoop] = probe.parts[0].children, [echo] = probe.parts[1].children;
  assert.ok(hoop.scale.x < 0.7);
  assert.ok(echo.scale.z < 0.1);
  probe.root.updateMatrixWorld(true);
  const outer = new Raycaster(new Vector3(RING.radius, 0, 4), new Vector3(0, 0, -1));
  assert.notEqual(probe.pick(outer), 0, '收缩后原位置不再是环箍');
  const inner = new Raycaster(new Vector3(RING.radius * hoop.scale.x, 0, 4), new Vector3(0, 0, -1));
  assert.ok([0, 1].includes(probe.pick(inner)));
});

test('减少动态效果：steady 时自转停止，姿态不随时间变化', () => {
  const probe = createProbe();
  probe.pose({ time: 3, steady: true });
  const a = probe.parts[0].children[0].rotation.z;
  probe.pose({ time: 9, steady: true });
  assert.equal(probe.parts[0].children[0].rotation.z, a);
  probe.pose({ time: 9 });
  assert.notEqual(probe.parts[0].children[0].rotation.z, a, '正常模式下魔戒缓慢自转');
});
